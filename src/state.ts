export type Phase = 'desktop' | 'reveal' | 'room' | 'ending'
export type RevealReason = 'early' | 'timed'
export type Corruption = 'clock' | 'notification' | 'wallpaper' | 'cursor'

export const DESKTOP_DURATION = 60_000
export const CORRUPTION_CUES: readonly { at: number; cue: Corruption }[] = [
  { at: 15_000, cue: 'clock' },
  { at: 25_000, cue: 'notification' },
  { at: 40_000, cue: 'wallpaper' },
  { at: 50_000, cue: 'cursor' },
]

export interface Preferences {
  muted: boolean
  reducedEffects: boolean
}

type Action =
  | { type: 'start' }
  | { type: 'window'; id: string; action: 'open' | 'close' | 'minimize' | 'restore' | 'move' }
  | { type: 'file'; id: string }
  | { type: 'media'; id: string; action: 'play' | 'pause' | 'seek' | 'complete' }
  | { type: 'like'; id: string; liked: boolean }
  | { type: 'scroll'; pixels: number }
  | { type: 'view'; id: string }
  | { type: 'corruption'; cue: Corruption }
  | { type: 'reveal'; reason: RevealReason }
  | { type: 'phase'; phase: 'room' | 'ending' }
  | { type: 'puzzle'; id: string; action: 'unlike' | 'collect' | 'deposit' | 'disable' | 'uninstall' | 'complete' }
  | { type: 'encounter'; puzzle: number; action: 'offered' | 'reject' | 'accept' }

export type TelemetryEvent = Action & { elapsedMs: number }

export class Session {
  phase: Phase = 'desktop'
  startedAt: number | null = null
  endedAt: number | null = null
  revealReason: RevealReason | null = null
  readonly events: TelemetryEvent[] = []
  readonly likedPostIds = new Set<string>()
  readonly corruption = new Set<Corruption>()

  constructor(private readonly now = () => performance.now()) {}

  get elapsedMs(): number {
    if (this.startedAt === null) return 0
    return Math.max(0, (this.endedAt ?? this.now()) - this.startedAt)
  }

  start(): void {
    if (this.startedAt !== null || this.phase !== 'desktop') return
    this.startedAt = this.now()
    this.record({ type: 'start' })
  }

  record(action: Action): void {
    if (this.startedAt === null || this.endedAt !== null) return
    this.events.push({ ...action, elapsedMs: Math.round(this.elapsedMs) })
  }

  toggleLike(id: string): boolean {
    if (this.startedAt === null || this.phase !== 'desktop') return this.likedPostIds.has(id)
    const liked = !this.likedPostIds.has(id)
    if (liked) this.likedPostIds.add(id)
    else this.likedPostIds.delete(id)
    this.record({ type: 'like', id, liked })
    return liked
  }

  advance(): Corruption[] {
    if (this.startedAt === null || this.phase !== 'desktop') return []
    const cues: Corruption[] = []
    for (const { at, cue } of CORRUPTION_CUES) {
      if (this.elapsedMs >= at && !this.corruption.has(cue)) {
        this.corruption.add(cue)
        this.record({ type: 'corruption', cue })
        cues.push(cue)
      }
    }
    return cues
  }

  enterReveal(reason: RevealReason): boolean {
    if (this.phase !== 'desktop' || this.startedAt === null) return false
    if (reason === 'timed' && this.elapsedMs < DESKTOP_DURATION) return false
    this.revealReason = reason
    this.record({ type: 'reveal', reason })
    this.phase = 'reveal'
    return true
  }

  enterRoom(): boolean {
    if (this.phase !== 'reveal') return false
    this.record({ type: 'phase', phase: 'room' })
    this.phase = 'room'
    return true
  }

  enterEnding(): boolean {
    if (this.phase !== 'room') return false
    this.record({ type: 'phase', phase: 'ending' })
    this.endedAt = this.now()
    this.phase = 'ending'
    return true
  }
}

const PREFERENCES_KEY = 'please-close-this-tab.preferences'

export function loadPreferences(): Preferences {
  const defaults = {
    muted: false,
    reducedEffects: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    const stored = JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? 'null')
    return {
      muted: typeof stored?.muted === 'boolean' ? stored.muted : defaults.muted,
      reducedEffects: typeof stored?.reducedEffects === 'boolean' ? stored.reducedEffects : defaults.reducedEffects,
    }
  } catch {
    return defaults
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
  } catch {
    // The desktop still works when local storage is unavailable.
  }
}
