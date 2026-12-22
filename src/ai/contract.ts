import { z } from 'zod'
import { assets, posts } from '../assets.js'

export const contentIds = [
  ...posts.map(post => post.id), ...assets.memes.map(item => item.id),
  ...assets.clips.map(clip => clip.id), 'assignment', 'tomorrow', 'room',
]
export const postIds: string[] = posts.map(post => post.id)
const contentId = z.enum(contentIds)
const postId = z.enum(postIds)
const count = z.number().int().min(0).max(10_000)

export const summarySchema = z.strictObject({
  elapsedSeconds: z.number().int().min(0).max(86400),
  likedPosts: z.number().int().min(0).max(4),
  likedIds: z.array(postId).max(4),
  counts: z.strictObject({
    windows: count, files: count, clips: count, postViews: count, likes: count,
    scrollPixels: z.number().int().min(0).max(1_000_000),
    puzzleActions: count, offersAccepted: count, offersRejected: count,
  }),
  content: z.array(z.strictObject({ id: contentId, views: count, likes: count, revisits: count })).max(contentIds.length),
  recentIds: z.array(contentId).max(8),
  earlyReveal: z.boolean(),
}).refine(summary => {
  const ids = new Set(summary.content.map(item => item.id))
  return ids.size === summary.content.length &&
    summary.content.every(item => item.views + item.likes > 0 && item.revisits <= item.views &&
      (item.likes === 0 || postIds.includes(item.id))) &&
    new Set(summary.recentIds).size === summary.recentIds.length &&
    new Set(summary.likedIds).size === summary.likedIds.length &&
    summary.likedIds.length <= summary.likedPosts &&
    summary.recentIds.every(id => ids.has(id)) &&
    summary.likedIds.every(id => summary.content.some(item => item.id === id && item.likes > 0))
}, 'Inconsistent game observations')

export type GameSummary = z.infer<typeof summarySchema>
export const slots = ['scenario', 'after-likes', 'after-room'] as const
export const requestSchema = z.strictObject({
  sessionId: z.string().uuid(),
  slot: z.enum(slots),
  reducedEffects: z.boolean(),
  summary: summarySchema,
  previous: z.array(summarySchema).max(5),
}).refine(request => request.summary.likedPosts === request.summary.likedIds.length, 'Current likes require observed post IDs')
export type DirectorRequest = z.infer<typeof requestSchema>
export type Slot = DirectorRequest['slot']

export const themes = ['memes', 'neglect', 'curiosity', 'likes'] as const
export const actionTypes = ['relocate', 'whisper', 'flicker', 'hallucination', 'offer_feed', 'hint', 'retreat'] as const
export const eyeTargets = ['monitor', 'mirror', 'window', 'wall'] as const
export const targets = [...eyeTargets, 'eye', 'room', 'feed', 'objective'] as const
const safeText = (max: number) => z.string().min(1).max(max).refine(
  value => !/[<>\x00-\x1f]|https?:\/\/|www\./i.test(value), 'Plain game text required',
)

export const heartTemplates = ['match', 'sequence', 'timing', 'logic', 'refusal'] as const
export type HeartTemplate = typeof heartTemplates[number]
// The model picks the parameters; the engine writes the clue from them, so a
// clue can never contradict its own puzzle.
export const puzzlesSchema = z.strictObject({
  order: z.array(z.enum(heartTemplates)).length(5),
  sequence: z.array(z.number().int().min(0).max(2)).length(3),
  switches: z.array(z.boolean()).length(3),
  pulseMs: z.number().int().min(1900).max(3000),
}).refine(value => new Set(value.order).size === 5 && new Set(value.sequence).size === 3, 'Puzzles must be distinct and solvable')
export type PuzzleConfig = z.infer<typeof puzzlesSchema>

/** Deterministic per session, so a run without a provider still varies between visits. */
export function localPuzzles(sessionId: string): PuzzleConfig {
  let state = 2166136261
  for (const char of sessionId) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0
  const next = () => {
    state = Math.imul(state ^ state >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0
    return (state ^ state >>> 13) >>> 0
  }
  const shuffle = <T>(items: T[]) => {
    for (let i = items.length - 1; i > 0; i--) {
      const j = next() % (i + 1)
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    return items
  }
  return {
    order: shuffle([...heartTemplates]), sequence: shuffle([0, 1, 2]),
    switches: [next() % 2 === 0, next() % 2 === 0, next() % 2 === 0], pulseMs: 2100 + next() % 700,
  }
}

export const actionSchema = z.strictObject({
  type: z.enum(actionTypes),
  target: z.enum(targets),
  assetId: postId.optional(),
  durationMs: z.number().int().min(500).max(5000),
  intensity: z.number().min(0).max(1),
  reason: safeText(100),
})
export const scenarioSchema = z.strictObject({
  theme: z.enum(themes),
  memoryIds: z.array(z.string().min(1).max(40)).max(5),
  dialogue: safeText(180),
  actions: z.array(actionSchema).max(2),
  puzzles: puzzlesSchema.optional(),
})
export type DirectorAction = z.infer<typeof actionSchema>
export type Scenario = z.infer<typeof scenarioSchema>

const attemptSchema = z.strictObject({
  provider: z.enum(['groq', 'gemini']),
  model: z.string().min(1).max(100).regex(/^[\w./-]+$/),
  latencyMs: z.number().int().min(0).max(60_000),
  status: z.enum(['ok', 'timeout', 'http_error', 'invalid', 'network', 'unavailable']),
  code: z.number().int().min(100).max(599).optional(),
})
export type ProviderAttempt = z.infer<typeof attemptSchema>
export const resultSchema = z.strictObject({
  sessionId: requestSchema.shape.sessionId,
  slot: requestSchema.shape.slot,
  provider: z.enum(['groq', 'gemini', 'local']),
  model: attemptSchema.shape.model,
  latencyMs: attemptSchema.shape.latencyMs,
  status: z.enum(['validated', 'fallback']),
  attempts: z.array(attemptSchema).max(2),
  scenario: scenarioSchema,
})
export type DirectorResult = z.infer<typeof resultSchema>

export const allowedTargets: Record<DirectorAction['type'], readonly string[]> = {
  relocate: eyeTargets, whisper: ['eye'], flicker: ['room'], hallucination: ['feed'],
  offer_feed: ['feed'], hint: ['objective'], retreat: ['eye'],
}

export function observedIds(request: DirectorRequest): string[] {
  return [...new Set([request.summary, ...request.previous].flatMap(summary => summary.content.map(item => item.id)))]
}
export function memoryIds(request: DirectorRequest): string[] {
  return [...observedIds(request), ...request.previous.map((_, index) => `previous-${index + 1}`)]
}
export function preferenceScore(item: GameSummary['content'][number]): number {
  return item.views + item.likes * 3 + item.revisits * 2
}

export function themeFor(request: DirectorRequest): Scenario['theme'] {
  if (request.summary.likedPosts > 0) return 'likes'
  const ranked = [...request.summary.content].sort((a, b) => preferenceScore(b) - preferenceScore(a))
  if (ranked.some(item => assets.memes.some(meme => meme.id === item.id) || assets.clips.some(clip => clip.id === item.id))) return 'memes'
  if (ranked.some(item => ['assignment', 'tomorrow', 'room'].includes(item.id))) return 'neglect'
  if (request.previous.some(summary => summary.likedPosts > 0)) return 'likes'
  return 'curiosity'
}

// The director chooses from grounded, authored dialogue. The engine never renders
// invented observations about the player or dialogue outside these choices.
export function allowedDialogue(request: DirectorRequest): string[] {
  const lines = [
    'The feed has another page. It always has another page.',
    'The monitor is still warm. One more post?',
    'The eye is waiting for the next choice.',
  ]
  if (request.slot === 'after-likes') lines.push('The hearts are gone. The room is still waiting.')
  if (request.slot === 'after-room') lines.push('The room is clean. The fictional feed is still open.')
  if (request.summary.likedPosts > 0) lines.push('The feed remembers the hearts from this session.')
  if (request.summary.content.some(item => assets.memes.some(meme => meme.id === item.id) || assets.clips.some(clip => clip.id === item.id))) {
    lines.push('The funny files are still waiting on the desktop.')
  }
  if (request.summary.content.some(item => item.id === 'tomorrow')) lines.push('Tomorrow was written down on the desktop. Today is here.')
  if (request.summary.content.some(item => item.id === 'assignment')) lines.push('The assignment draft is waiting on the desktop.')
  if (request.summary.content.some(item => item.id === 'room')) lines.push('The picture of the room was there all along.')
  if (request.summary.content.some(item => item.revisits > 0)) lines.push('Something was opened twice. That was noticed.')
  if (request.summary.counts.offersRejected > 0) lines.push('The last offer was refused. There is always another offer.')
  if (request.previous.length > 0) lines.push('The room has been left before. It remembers a finished session.')
  return lines
}

export function validateScenario(value: unknown, request: DirectorRequest): Scenario | null {
  const parsed = scenarioSchema.safeParse(value)
  if (!parsed.success) return null
  const scenario = parsed.data
  if (request.slot === 'scenario' && !scenario.puzzles) return null
  const allowedMemory = new Set(memoryIds(request))
  const observed = new Set(observedIds(request))
  if (!allowedDialogue(request).includes(scenario.dialogue) ||
      new Set(scenario.memoryIds).size !== scenario.memoryIds.length ||
      scenario.memoryIds.some(id => !allowedMemory.has(id))) return null
  for (const action of scenario.actions) {
    if (!allowedTargets[action.type].includes(action.target)) return null
    if (action.type === 'hallucination' && !action.assetId) return null
    if (action.assetId && (!['offer_feed', 'hallucination'].includes(action.type) || !observed.has(action.assetId))) return null
  }
  return scenario
}

export function fallbackScenario(request: DirectorRequest): Scenario {
  const theme = themeFor(request)
  const ranked = [...request.summary.content, ...request.previous.flatMap(summary => summary.content)]
    .sort((a, b) => preferenceScore(b) - preferenceScore(a))
  const post = ranked.find(item => postIds.includes(item.id))?.id
  const selected = [...new Set(ranked.map(item => item.id))].slice(0, 2)
  const lines = allowedDialogue(request)
  const dialogue = lines.at(-1)!
  const action: DirectorAction = {
    type: 'offer_feed', target: 'feed', durationMs: 5000,
    intensity: request.reducedEffects ? 0 : .4,
    reason: post ? 'Offer a previously observed fictional post.' : 'Offer the local fictional feed.',
    ...(post ? { assetId: post } : {}),
  }
  return {
    theme, memoryIds: selected, dialogue, actions: [action, { ...action }],
    ...(request.slot === 'scenario' ? { puzzles: localPuzzles(request.sessionId) } : {}),
  }
}

export function localResult(request: DirectorRequest, latencyMs = 0, attempts: ProviderAttempt[] = []): DirectorResult {
  return {
    sessionId: request.sessionId, slot: request.slot, provider: 'local', model: 'deterministic-v1',
    status: 'fallback', latencyMs, attempts, scenario: fallbackScenario(request),
  }
}
