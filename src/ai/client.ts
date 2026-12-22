import { readMemoryHistory } from '../memory'
import type { Preferences, Session } from '../state'
import {
  allowedDialogue, localPuzzles, localResult, preferenceScore, resultSchema, slots, validateScenario,
  type DirectorAction, type DirectorRequest, type DirectorResult, type GameSummary, type PuzzleConfig, type Slot,
} from './contract'
import { summarizeSession } from './telemetry'

type RequestRecord = {
  input: DirectorRequest
  controller: AbortController
  state: 'pending' | 'validated' | 'fallback' | 'discarded' | 'rejected'
  detail: string
  result?: DirectorResult
}

export type EncounterDecision = {
  slot: Slot
  index: number
  source: DirectorResult
  action: DirectorAction
  dialogue: string
  detail: string
}

type Execution = EncounterDecision & { status: 'executed' | 'fallback' | 'rejected' }

function runId(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`
}

export class DirectorClient {
  private readonly id = runId()
  private readonly requests = new Map<Slot, RequestRecord>()
  private readonly executions: Execution[] = []
  private previous: GameSummary[] | null = null
  private puzzle = 0
  private puzzleNote = 'Not built yet.'
  private stopped = false
  private dialog: HTMLDialogElement | null = null

  constructor(private readonly session: Session, private readonly preferences: Preferences) {}

  get inspectorOpen() { return Boolean(this.dialog?.open) }

  private input(slot: Slot): DirectorRequest {
    this.previous ??= readMemoryHistory()
    return {
      sessionId: this.id, slot, reducedEffects: this.preferences.reducedEffects,
      summary: summarizeSession(this.session), previous: this.previous,
    }
  }

  desktopTick() {
    if (this.session.phase === 'desktop' && this.session.elapsedMs >= 38_000 && this.session.elapsedMs < 60_000) {
      this.request('scenario')
    }
  }

  reveal() {
    this.previous ??= readMemoryHistory()
    this.dialog?.close()
    this.discardPending('scenario', 'Reveal began before the response arrived.')
  }

  stageChanged(puzzle: number) {
    if (puzzle === this.puzzle) return
    for (const slot of slots) this.discardPending(slot, 'The puzzle advanced before the response arrived.')
    this.puzzle = puzzle
    if (puzzle === 1 || puzzle === 2) this.request(slots[puzzle])
  }

  finish() {
    this.stopped = true
    for (const slot of slots) this.discardPending(slot, 'The session ended.')
  }

  private discardPending(slot: Slot, detail: string) {
    const record = this.requests.get(slot)
    if (record?.state !== 'pending') return
    record.state = 'discarded'
    record.detail = detail
    record.controller.abort()
    this.renderInspector()
  }

  private request(slot: Slot) {
    if (this.stopped || this.requests.has(slot)) return
    const record: RequestRecord = {
      input: this.input(slot), controller: new AbortController(), state: 'pending', detail: 'Request in progress',
    }
    this.requests.set(slot, record)
    this.renderInspector()
    const started = performance.now()
    const timer = window.setTimeout(() => record.controller.abort(), 10_500)
    void (async () => {
      try {
        const response = await fetch('/api/director', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record.input), signal: record.controller.signal,
        })
        if (record.state !== 'pending') return
        if (!response.ok) {
          record.state = 'fallback'
          record.detail = `Endpoint HTTP ${response.status}; local fallback available.`
          record.result = localResult(record.input, Math.round(performance.now() - started))
          return
        }
        let payload: unknown
        try {
          payload = await response.json()
        } catch {
          if (record.state !== 'pending') return
          record.state = 'rejected'
          record.detail = 'Malformed JSON from endpoint; local fallback available.'
          record.result = localResult(record.input, Math.round(performance.now() - started))
          return
        }
        const parsed = resultSchema.safeParse(payload)
        if (record.state !== 'pending') return
        const result = parsed.success ? parsed.data : null
        const valid = result && result.sessionId === this.id && result.slot === slot &&
          ((result.status === 'fallback' && result.provider === 'local') ||
            (result.status === 'validated' && result.provider !== 'local' &&
              result.attempts.some(attempt => attempt.status === 'ok' && attempt.provider === result.provider && attempt.model === result.model))) &&
          validateScenario(result.scenario, record.input)
        if (!valid || !result) {
          record.state = 'rejected'
          record.detail = 'Response failed client validation; local fallback available.'
          record.result = localResult(record.input, Math.round(performance.now() - started))
          return
        }
        record.result = result
        record.state = result.status
        record.detail = result.status === 'validated' ? 'Validated provider response.' : 'Provider attempts exhausted or unavailable.'
      } catch {
        if (record.state !== 'pending') return
        record.state = 'fallback'
        record.detail = record.controller.signal.aborted ? 'Client deadline expired.' : 'Endpoint unavailable.'
        record.result = localResult(record.input, Math.round(performance.now() - started))
      } finally {
        clearTimeout(timer)
        this.renderInspector()
      }
    })()
  }

  /** Read once when the heart room is built; a late response never changes a started puzzle. */
  puzzles(): PuzzleConfig {
    const record = this.requests.get('scenario')
    const provided = record?.result?.scenario.puzzles
    const config = provided ?? localPuzzles(this.id)
    const source = provided && record?.state === 'validated' ? `${record.result!.provider}/${record.result!.model}` : 'local/deterministic-v1 (fallback)'
    this.puzzleNote = `${source} · hearts ${config.order.join(' > ')} · cut order ${config.sequence.map(value => value + 1).join('-')} · switches ${config.switches.map(value => value ? 'on' : 'off').join('/')} · pulse ${config.pulseMs}ms`
    this.renderInspector()
    return config
  }

  /** The content the player actually returned to most, across this run and remembered ones. */
  favourites(): string[] {
    const request = this.input('scenario')
    const weight = new Map<string, number>()
    request.previous.forEach(summary => summary.content.forEach(item => weight.set(item.id, (weight.get(item.id) ?? 0) + preferenceScore(item) * .25)))
    request.summary.content.forEach(item => weight.set(item.id, (weight.get(item.id) ?? 0) + preferenceScore(item)))
    return [...weight].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id)
  }

  get remembered() { return (this.previous ??= readMemoryHistory()).length }

  choose(puzzle: number, index: number, stuck: boolean): EncounterDecision {
    const slot = slots[puzzle]
    const record = this.requests.get(slot)
    const current = this.input(slot)
    const ready = record?.result
    let source = ready ?? localResult(current)
    let action = source.scenario.actions[index]
    let detail = ready ? record!.detail : record?.state === 'pending' ? 'Response pending; used local fallback immediately.' :
      record?.detail ?? 'Early reveal or no request; used local fallback.'
    if (!action) {
      source = localResult(current)
      action = source.scenario.actions[index]
      detail = 'No provider action for this encounter; used local fallback.'
    }
    let decision: EncounterDecision = { slot, index, source, action, dialogue: source.scenario.dialogue, detail }
    if (stuck && !['hint', 'retreat'].includes(action.type)) {
      this.log(decision, 'rejected', 'Player idle; prioritize a reachable objective hint.')
      source = localResult(current)
      decision = {
        slot, index, source, dialogue: 'The eye can wait.',
        action: { type: 'hint', target: 'objective', durationMs: 5000, intensity: 0, reason: 'No recent objective progress.' },
        detail: 'Stuck-player safeguard.',
      }
    } else if (this.preferences.reducedEffects && action.type === 'flicker') {
      this.log(decision, 'rejected', 'Reduced effects suppressed the flicker.')
      source = localResult(current)
      decision = {
        slot, index, source, dialogue: allowedDialogue(current)[2],
        action: { type: 'whisper', target: 'eye', durationMs: action.durationMs, intensity: 0, reason: 'Reduced-effects substitute.' },
        detail: 'Reduced-effects safeguard.',
      }
    } else if (this.preferences.reducedEffects) {
      decision = { ...decision, action: { ...decision.action, intensity: 0 } }
    }
    return decision
  }

  log(decision: EncounterDecision, status: Execution['status'], detail = decision.detail) {
    this.executions.push({ ...decision, detail, status })
    this.renderInspector()
  }

  executed(decision: EncounterDecision) {
    this.log(decision, decision.source.provider === 'local' ? 'fallback' : 'executed')
  }

  forgetHistory() {
    this.previous = []
    this.renderInspector()
  }

  openInspector() {
    if (this.dialog?.open) return
    const dialog = document.createElement('dialog')
    dialog.className = 'director-inspector'
    dialog.setAttribute('aria-labelledby', 'inspector-title')
    dialog.innerHTML = `
      <header><h2 id="inspector-title">Behind the Eye</h2><button type="button" aria-label="Close inspector">×</button></header>
      <p class="inspector-notice">Actual fictional game events and director decisions. No personal files or accounts are accessed.</p>
      <div class="inspector-content"></div>`
    dialog.querySelector('button')!.addEventListener('click', () => dialog.close())
    dialog.addEventListener('close', () => {
      dialog.remove()
      if (this.dialog === dialog) this.dialog = null
    }, { once: true })
    document.body.append(dialog)
    this.dialog = dialog
    this.renderInspector()
    dialog.showModal()
  }

  private renderInspector() {
    if (!this.dialog) return
    const content = this.dialog.querySelector<HTMLElement>('.inspector-content')!
    content.replaceChildren()
    const section = (title: string, lines: string[]) => {
      const element = document.createElement('section')
      const heading = document.createElement('h3')
      heading.textContent = title
      element.append(heading)
      for (const line of lines) {
        const p = document.createElement('p')
        p.textContent = line
        element.append(p)
      }
      content.append(element)
    }
    const formatSummary = (summary: GameSummary) => [
      `Elapsed ${summary.elapsedSeconds}s · ${summary.likedPosts} liked posts · ${summary.counts.postViews} post views · ${summary.counts.scrollPixels}px scrolled`,
      `${summary.counts.windows} windows opened · ${summary.counts.files} files opened · ${summary.counts.clips} clips played · ${summary.counts.likes} like actions · ${summary.counts.puzzleActions} puzzle actions · ${summary.counts.offersAccepted} accepted / ${summary.counts.offersRejected} rejected offers`,
      `Content scores: ${summary.content.map(item => `${item.id}=${preferenceScore(item)} (views ${item.views}, likes ${item.likes}, revisits ${item.revisits})`).join(' · ') || 'No observations yet'}`,
      `Recent content: ${summary.recentIds.join(', ') || 'None'} · early reveal: ${summary.earlyReveal ? 'yes' : 'no'}`,
    ]
    section('Current run · game events', formatSummary(summarizeSession(this.session)))
    const previous = this.previous ?? readMemoryHistory()
    section(`Previous sessions · ${previous.length} remembered`,
      previous.length ? previous.flatMap((summary, index) => [`Previous ${index + 1}`, ...formatSummary(summary)]) : ['No completed sessions remembered.'])
    for (const slot of slots) {
      const record = this.requests.get(slot)
      const lines = record ? [`${record.state.toUpperCase()} · ${record.detail}`] : ['No logical request made.']
      if (record?.result) {
        const result = record.result
        lines.push(`${result.provider} / ${result.model} · ${result.latencyMs}ms · ${result.status}`)
        for (const attempt of result.attempts) {
          lines.push(`Attempt: ${attempt.provider} / ${attempt.model} · ${attempt.status}${attempt.code ? ` HTTP ${attempt.code}` : ''} · ${attempt.latencyMs}ms`)
        }
        lines.push(`Theme: ${result.scenario.theme} · memory: ${result.scenario.memoryIds.join(', ') || 'none'}`)
        for (const action of result.scenario.actions) lines.push(`Validated: ${action.type} → ${action.target}${action.assetId ? ` (${action.assetId})` : ''} · ${action.durationMs}ms · intensity ${action.intensity} · ${action.reason}`)
      }
      section(slot, lines)
    }
    section('Heart puzzles built by the engine', [this.puzzleNote])
    section('Room executions', this.executions.length ? this.executions.map(entry =>
      `${entry.status.toUpperCase()} · ${entry.slot} #${entry.index + 1} · ${entry.source.provider}/${entry.source.model} · ${entry.source.latencyMs}ms · ${entry.source.scenario.theme} · ${entry.action.type} → ${entry.action.target}${entry.action.assetId ? ` (${entry.action.assetId})` : ''} · ${entry.action.durationMs}ms · intensity ${entry.action.intensity} · ${entry.action.reason} · ${entry.detail}`) : ['No encounters executed yet.'])
  }

  dispose() {
    this.finish()
    this.dialog?.close()
    this.dialog?.remove()
    this.dialog = null
  }
}
