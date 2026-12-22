import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  actionTypes, heartTemplates, allowedDialogue, allowedTargets, localResult, memoryIds, observedIds, postIds,
  preferenceScore, requestSchema, targets, themes, validateScenario,
  type DirectorRequest, type DirectorResult, type ProviderAttempt, type Scenario,
} from '../src/ai/contract.js'

const MAX_BODY_BYTES = 8192
const MAX_PROVIDER_BYTES = 65536
const SYSTEM = [
  'You direct a fictional horror game about reclaiming attention. The Eye wants the CHARACTER to abandon puzzles and return to a simulated feed.',
  'Select only allowed actions and assets using supplied game observations. Contrast menace with false comfort.',
  'Never diagnose, shame, threaten the real player, invent observations, request private information, block progress or change required objectives.',
  'Choose dialogue exactly from allowedDialogue. memoryIds must be from allowedMemoryIds; assetId may only reference an observed post.',
  'Use only target pairs in allowedTargets. Hallucination requires assetId; offer_feed may omit it. Other actions omit assetId.',
  'Choose up to two actions. For the scenario slot also configure puzzles: order holds all five templates once each, putting templates that suit the observed behaviour first; sequence is a permutation of 0,1,2; vary switches and pulseMs from the obvious.',
  ' Keep each reason a short factual game decision rationale, not reasoning steps. Respect reduced effects. Engine controls progress and cooldown.',
  'Return only the requested JSON object.',
].join(' ')

type Provider = { provider: 'groq' | 'gemini'; model: string; key: string }
type DirectorConfig = {
  primary: 'groq' | 'gemini'
  groq?: Provider
  groqFallback?: Provider
  gemini?: Provider
  timeoutMs: number
  maxTokens: number
}

function boundedNumber(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= min ? Math.min(max, Math.floor(parsed)) : fallback
}

export function directorConfig(env: Record<string, string | undefined>): DirectorConfig {
  function provider(kind: Provider['provider'], model: string | undefined, key: string | undefined): Provider | undefined {
    if (!key?.trim() || !model || !/^[\w./-]{1,100}$/.test(model)) return undefined
    return { provider: kind, model, key: key.trim() }
  }
  return {
    primary: env.AI_PRIMARY_PROVIDER === 'gemini' ? 'gemini' : 'groq',
    groq: provider('groq', env.GROQ_MODEL, env.GROQ_API_KEY),
    groqFallback: provider('groq', env.GROQ_FALLBACK_MODEL, env.GROQ_API_KEY),
    gemini: provider('gemini', env.GEMINI_MODEL, env.GEMINI_API_KEY),
    timeoutMs: boundedNumber(env.AI_TIMEOUT_MS, 5000, 500, 10_000),
    maxTokens: boundedNumber(env.AI_MAX_OUTPUT_TOKENS, 1024, 128, 2048),
  }
}

function prompt(request: DirectorRequest) {
  const allowedPosts = observedIds(request).filter(id => postIds.includes(id))
  // Session IDs are used for same-origin deduplication, never sent to providers.
  return JSON.stringify({
    slot: request.slot,
    reducedEffects: request.reducedEffects,
    summary: request.summary,
    previous: request.previous,
    preferenceScores: request.summary.content.map(item => ({ id: item.id, score: preferenceScore(item) })),
    allowedMemoryIds: memoryIds(request),
    allowedDialogue: allowedDialogue(request),
    allowedTargets, allowedPosts,
  })
}

function providerSchema(request: DirectorRequest) {
  const memories = memoryIds(request)
  const observedPosts = observedIds(request).filter(id => postIds.includes(id))
  return {
    type: 'object', additionalProperties: false, required: ['theme', 'memoryIds', 'dialogue', 'actions', ...(request.slot === 'scenario' ? ['puzzles'] : [])],
    properties: {
      theme: { type: 'string', enum: themes },
      memoryIds: { type: 'array', maxItems: Math.min(5, memories.length), items: memories.length ? { type: 'string', enum: memories } : { type: 'string' } },
      dialogue: { type: 'string', enum: allowedDialogue(request) },
      actions: { type: 'array', maxItems: 2, items: {
        type: 'object', additionalProperties: false, required: ['type', 'target', 'durationMs', 'intensity', 'reason'],
        properties: {
          type: { type: 'string', enum: actionTypes },
          target: { type: 'string', enum: targets },
          ...(observedPosts.length ? { assetId: { type: 'string', enum: observedPosts } } : {}),
          durationMs: { type: 'integer', minimum: 500, maximum: 5000 },
          intensity: { type: 'number', minimum: 0, maximum: 1 },
          reason: { type: 'string', maxLength: 100 },
        },
      } },
      ...(request.slot === 'scenario' ? { puzzles: {
        type: 'object', additionalProperties: false, required: ['order', 'sequence', 'switches', 'pulseMs'],
        properties: {
          order: { type: 'array', minItems: 5, maxItems: 5, items: { type: 'string', enum: heartTemplates } },
          sequence: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'integer', minimum: 0, maximum: 2 } },
          switches: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'boolean' } },
          pulseMs: { type: 'integer', minimum: 1900, maximum: 3000 },
        },
      } } : {}),
    },
  }
}

async function readProvider(response: Response): Promise<unknown> {
  if (!response.body) throw new Error('empty')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_PROVIDER_BYTES) throw new Error('oversize')
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } finally {
    void reader.cancel().catch(() => {})
  }
}

async function attempt(
  provider: Provider, request: DirectorRequest, budgetMs: number, maxTokens: number, fetcher: typeof fetch,
): Promise<{ attempt: ProviderAttempt; scenario: Scenario | null }> {
  const started = performance.now()
  const signal = AbortSignal.timeout(Math.max(1, Math.floor(budgetMs)))
  const base = { provider: provider.provider, model: provider.model }
  const done = (status: ProviderAttempt['status'], scenario: Scenario | null = null, code?: number) => ({
    attempt: { ...base, status, latencyMs: Math.round(performance.now() - started), ...(code ? { code } : {}) },
    scenario,
  })
  try {
    const content = prompt(request)
    const schema = providerSchema(request)
    const isGroq = provider.provider === 'groq'
    const url = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' :
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.model)}:generateContent`
    const body = isGroq ? {
      model: provider.model, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content }],
      max_completion_tokens: maxTokens, temperature: .2,
      ...(provider.model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
      response_format: { type: 'json_schema', json_schema: { name: 'director', strict: false, schema } },
    } : {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: content }] }],
      generationConfig: {
        maxOutputTokens: maxTokens, temperature: .2, responseMimeType: 'application/json', responseJsonSchema: schema,
        ...(provider.model.startsWith('gemini-3') ? { thinkingConfig: { thinkingLevel: 'MINIMAL' } } : {}),
      },
    }
    const response = await fetcher(url, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', ...(isGroq ? { Authorization: `Bearer ${provider.key}` } : { 'x-goog-api-key': provider.key }) },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      void response.body?.cancel().catch(() => {})
      return done('http_error', null, response.status)
    }
    try {
      const data = await readProvider(response) as {
        choices?: { message?: { content?: string } }[]
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[]
      }
      const text = isGroq ? data.choices?.[0]?.message?.content :
        data.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text ?? '').join('')
      if (typeof text !== 'string' || text.length > 12_000) return done('invalid')
      const scenario = validateScenario(JSON.parse(text), request)
      return scenario ? done('ok', scenario) : done('invalid')
    } catch {
      return done(signal.aborted ? 'timeout' : 'invalid')
    }
  } catch {
    return done(signal.aborted ? 'timeout' : 'network')
  }
}

export async function runDirector(request: DirectorRequest, config: DirectorConfig, fetcher = fetch): Promise<DirectorResult> {
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  const attempts: ProviderAttempt[] = []
  const primary = config.primary === 'gemini'
    ? config.gemini ?? config.groq ?? config.groqFallback
    : config.groq ?? config.gemini ?? config.groqFallback
  if (!primary) return localResult(request)
  const secondary = primary.provider === 'groq' ? config.gemini ?? config.groqFallback : config.groq ?? config.groqFallback
  const hasFallback = Boolean(secondary && (secondary.provider !== primary.provider || secondary.model !== primary.model))
  const first = await attempt(primary, request, hasFallback ? config.timeoutMs * .6 : config.timeoutMs, config.maxTokens, fetcher)
  attempts.push(first.attempt)
  const result = (provider: Provider, scenario: Scenario): DirectorResult => ({
    sessionId: request.sessionId, slot: request.slot, provider: provider.provider, model: provider.model,
    status: 'validated', latencyMs: elapsed(), attempts, scenario,
  })
  if (first.scenario) return result(primary, first.scenario)
  // A model-specific 404 may use the configured smaller Groq model as the
  // single alternate attempt. Other failures prefer the other provider.
  const alternate = primary.provider === 'groq' && first.attempt.code === 404 && config.groqFallback
    ? config.groqFallback : secondary
  const remaining = config.timeoutMs - elapsed()
  if (alternate && remaining >= 250 && (alternate.provider !== primary.provider || alternate.model !== primary.model)) {
    const second = await attempt(alternate, request, remaining, config.maxTokens, fetcher)
    attempts.push(second.attempt)
    if (second.scenario) return result(alternate, second.scenario)
  }
  return localResult(request, elapsed(), attempts)
}

type DirectorHttpRequest = IncomingMessage & { body?: unknown }
type Cached = { body: string; expiry: number; result: Promise<DirectorResult> }

async function readRequest(req: DirectorHttpRequest): Promise<unknown> {
  if (req.body !== undefined) {
    const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new RangeError('body')
    return JSON.parse(body)
  }
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += data.length
    if (size > MAX_BODY_BYTES) throw new RangeError('body')
    chunks.push(data)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function send(res: ServerResponse, status: number, data: unknown) {
  if (res.destroyed || res.writableEnded) return
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

export function createDirectorHandler(config: DirectorConfig) {
  const cache = new Map<string, Cached>()
  const rates = new Map<string, { count: number; expiry: number }>()
  return async (req: DirectorHttpRequest, res: ServerResponse) => {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      send(res, 405, { error: 'POST required' })
      return
    }
    const now = Date.now()
    for (const [key, entry] of cache) if (entry.expiry <= now) cache.delete(key)
    for (const [key, entry] of rates) if (entry.expiry <= now) rates.delete(key)
    // Ephemeral in-process limits; socket/IP is used only for abuse prevention.
    const ip = req.socket.remoteAddress ?? 'unknown'
    const keys = ['global', `client:${ip}`]
    if (keys.some((key, index) => (rates.get(key)?.count ?? 0) >= (index === 0 ? 90 : 18))) {
      send(res, 429, { error: 'Rate limited' })
      return
    }
    for (const key of keys) {
      const entry = rates.get(key) ?? { count: 0, expiry: now + 60_000 }
      entry.count++
      rates.set(key, entry)
    }
    if (Number(req.headers['content-length']) > MAX_BODY_BYTES) {
      send(res, 413, { error: 'Request too large' })
      return
    }
    let body: unknown
    try {
      body = await readRequest(req)
    } catch (error) {
      send(res, error instanceof RangeError ? 413 : 400, { error: 'Invalid request body' })
      return
    }
    const parsed = requestSchema.safeParse(body)
    if (!parsed.success) {
      send(res, 400, { error: 'Invalid game observations' })
      return
    }
    const request = parsed.data
    const key = `${request.sessionId}:${request.slot}`
    const serialized = JSON.stringify(request)
    const existing = cache.get(key)
    if (existing) {
      if (existing.body !== serialized) send(res, 409, { error: 'Request slot already used' })
      else send(res, 200, await existing.result)
      return
    }
    if (cache.size >= 256) {
      send(res, 429, { error: 'Director busy' })
      return
    }
    const result = runDirector(request, config).catch(() => localResult(request))
    cache.set(key, { body: serialized, expiry: now + 10 * 60_000, result })
    send(res, 200, await result)
  }
}
