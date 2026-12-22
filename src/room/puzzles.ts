import { posts } from '../assets'
import type { Session } from '../state'

export type Position = readonly [number, number, number]
export type Puzzle = 0 | 1 | 2 | 3
export type ItemKind = 'trash' | 'clothes' | 'assignment'

export const heartAnchors: readonly Position[] = [
  [0.2, 1.42, -2.3], [-1.25, 1.28, -0.5], [2.05, 1.4, 1.3], [-0.95, 1.42, 2.65],
]
export const clutter = [
  { id: 'can', label: 'Soda can', kind: 'trash', position: [0.1, 0.15, -1.45] },
  { id: 'wrapper', label: 'Food wrapper', kind: 'trash', position: [-0.65, 0.08, 1.9] },
  { id: 'shirt', label: 'Shirt', kind: 'clothes', position: [-1.28, 0.08, -1.2] },
  { id: 'socks', label: 'Socks', kind: 'clothes', position: [1.25, 0.1, 2.7] },
  { id: 'draft', label: 'Assignment draft', kind: 'assignment', position: [1.4, 0.065, -1.0] },
  { id: 'notes', label: 'Class notes', kind: 'assignment', position: [-0.45, 0.065, 0.55] },
] as const satisfies readonly { id: string; label: string; kind: ItemKind; position: Position }[]

export const destinations = [
  { id: 'trash', label: 'Bin', position: [3.1, 0.64, -1.9] },
  { id: 'clothes', label: 'Laundry basket', position: [2.9, 0.54, 2.35] },
  { id: 'assignment', label: 'Assignment tray', position: [0.65, 0.91, -3.45] },
] as const satisfies readonly { id: ItemKind; label: string; position: Position }[]

export const systems = [
  { id: 'notifications', name: 'Notifications', detail: 'The alerts that call you back.' },
  { id: 'infinite-feed', name: 'Infinite feed', detail: 'The next post, forever.' },
  { id: 'recommendation-memory', name: 'Recommendation memory', detail: 'The fictional profile that remembers what you watch.' },
] as const

export type Target = { id: string; label: string; position: Position; radius: number }

export class RoomProgress {
  puzzle: Puzzle = 0
  readonly hearts: { id: string; author: string; position: Position; actual: boolean }[]
  readonly removed = new Set<string>()
  readonly deposited = new Set<string>()
  readonly disabled = new Set<string>()
  carrying: typeof clutter[number] | null = null

  constructor(private readonly session: Session) {
    const selected = [...posts.filter(post => session.likedPostIds.has(post.id))]
    for (const post of posts) {
      if (selected.length >= 3) break
      if (!selected.some(item => item.id === post.id)) selected.push(post)
    }
    this.hearts = selected.map((post, index) => ({
      id: post.id, author: post.author, position: heartAnchors[index],
      actual: session.likedPostIds.has(post.id),
    }))
  }

  get totalSteps() {
    return this.hearts.length + clutter.length * 2 + systems.length + 1
  }

  get progress() {
    return (this.removed.size + this.deposited.size * 2 + Number(this.carrying !== null) +
      this.disabled.size + Number(this.puzzle === 3)) / this.totalSteps
  }

  get targets(): Target[] {
    switch (this.puzzle) {
      case 0:
        return this.hearts.filter(heart => !this.removed.has(heart.id)).map(heart => ({
          id: heart.id, label: `Remove like · @${heart.author}`, position: heart.position, radius: .35,
        }))
      case 1:
        if (this.carrying) {
          const destination = destinations.find(item => item.id === this.carrying!.kind)!
          return [{ ...destination, label: `Put ${this.carrying.label.toLowerCase()} in ${destination.label.toLowerCase()}`, radius: .5 }]
        }
        return clutter.filter(item => !this.deposited.has(item.id)).map(item => ({
          id: item.id, label: `Pick up ${item.label.toLowerCase()}`, position: item.position, radius: .32,
        }))
      case 2:
        return [{ id: 'monitor', label: 'Open fictional Instagram settings', position: [1.75, 1.3, -3.52], radius: .54 }]
      case 3:
        return [{ id: 'exit', label: 'Open the door', position: [1.7, 1.2, 4.34], radius: .75 }]
    }
  }

  interact(id: string): 'changed' | 'monitor' | 'exit' | null {
    if (!this.targets.some(target => target.id === id)) return null
    if (this.puzzle === 0) {
      this.removed.add(id)
      this.session.record({ type: 'puzzle', id, action: 'unlike' })
      if (this.removed.size === this.hearts.length) this.advance('likes', 1)
      return 'changed'
    }
    if (this.puzzle === 1) {
      if (this.carrying) {
        this.deposited.add(this.carrying.id)
        this.session.record({ type: 'puzzle', id: this.carrying.id, action: 'deposit' })
        this.carrying = null
        if (this.deposited.size === clutter.length) this.advance('room', 2)
      } else {
        this.carrying = clutter.find(item => item.id === id)!
        this.session.record({ type: 'puzzle', id, action: 'collect' })
      }
      return 'changed'
    }
    return this.puzzle === 2 ? 'monitor' : 'exit'
  }

  disable(id: string): boolean {
    if (this.puzzle !== 2 || !systems.some(system => system.id === id) || this.disabled.has(id)) return false
    this.disabled.add(id)
    this.session.record({ type: 'puzzle', id, action: 'disable' })
    return true
  }

  uninstall(): boolean {
    if (this.puzzle !== 2 || this.disabled.size !== systems.length) return false
    this.session.record({ type: 'puzzle', id: 'instagram', action: 'uninstall' })
    this.advance('instagram', 3)
    return true
  }

  private advance(id: string, puzzle: Puzzle) {
    this.session.record({ type: 'puzzle', id, action: 'complete' })
    this.puzzle = puzzle
  }

  get objective(): string {
    switch (this.puzzle) {
      case 0: return `Remove likes · ${this.removed.size}/${this.hearts.length}`
      case 1: return `Clean the room · ${this.deposited.size}/${clutter.length}`
      case 2: return `Delete Instagram · ${this.disabled.size}/${systems.length} systems`
      case 3: return 'Leave the room'
    }
  }

  get hint(): string {
    switch (this.puzzle) {
      case 0: return 'Find the glowing hearts from your fictional feed and its history.'
      case 1: return this.carrying
        ? `Carrying ${this.carrying.label.toLowerCase()}. Find the marked ${destinations.find(item => item.id === this.carrying!.kind)!.label.toLowerCase()}.`
        : 'Pick up scattered items and put them where they belong.'
      case 2: return 'Approach the desk monitor. Turn off its three systems, then uninstall.'
      case 3: return 'The exit behind you is unlocked.'
    }
  }
}

export const eyeAnchors: readonly Position[] = [
  [1.75, 1.42, -3.48], [-3.87, 1.65, -2.48], [-1.35, 1.92, -4.33], [3.88, 1.8, 3.4],
]

export const encounterLines = [
  'You traded your time for these hearts. What are you going to do without them?',
  'I know what makes you laugh. You could stay with me.',
  'Look at the mess you left behind. You can forget it for one more post.',
  'Rest a little. Let me choose what you see.',
  'If you turn me off, what will you do with the silence?',
  'I can make it easy to forget everything outside this screen.',
] as const

export class EyeDirector {
  anchor = 0
  stage: Puzzle = 0
  private relocationTime = 0
  private stageTime = 0
  private interruptions = 0
  private lastOffer = 0

  advance(dt: number, puzzle: Puzzle, looking: boolean, canInterrupt: boolean): string | null {
    if (puzzle !== this.stage) {
      this.stage = puzzle
      this.stageTime = 0
      this.interruptions = 0
      this.lastOffer = 0
    }
    if (puzzle === 3) return null
    this.relocationTime += dt * (looking ? 0.2 : 1)
    if (this.relocationTime >= 7) {
      this.relocationTime -= 7
      this.anchor = (this.anchor + 1) % eyeAnchors.length
    }
    if (canInterrupt) this.stageTime += dt
    if (canInterrupt && this.interruptions < 2 &&
        this.stageTime >= (this.interruptions === 0 ? 9 : 27) &&
        this.stageTime - this.lastOffer >= 9) {
      this.lastOffer = this.stageTime
      return encounterLines[puzzle * 2 + this.interruptions++]
    }
    return null
  }
}
