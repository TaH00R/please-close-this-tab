import { z } from 'zod'
import { summarySchema, type GameSummary } from './ai/contract'
import { emptySummary, summarizeSession } from './ai/telemetry'
import type { Session } from './state'

const KEY = 'please-close-this-tab.completed'
const memorySchema = z.strictObject({
  version: z.literal(1),
  completed: z.number().int().min(1).max(1_000_000),
  sessions: z.array(summarySchema).min(1).max(5),
})

type Memory = z.infer<typeof memorySchema>

function load(): Memory | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const parsed = memorySchema.safeParse(value)
    if (parsed.success) return parsed.data
    // Preserve the factual fields from the Phase B summary without inventing IDs.
    if (value && Number.isInteger(value.completed) && value.completed > 0 &&
        Number.isInteger(value.elapsedSeconds) && value.elapsedSeconds >= 0 &&
        Number.isInteger(value.likedPosts) && value.likedPosts >= 0) {
      const legacy = emptySummary()
      legacy.elapsedSeconds = Math.min(86400, value.elapsedSeconds)
      legacy.likedPosts = Math.min(4, value.likedPosts)
      return { version: 1, completed: Math.min(1_000_000, value.completed), sessions: [legacy] }
    }
  } catch {
    // Memory is optional when storage is blocked or invalid.
  }
  return null
}

export function readMemoryHistory(): GameSummary[] {
  return load()?.sessions ?? []
}

export function readMemory() {
  const memory = load()
  if (!memory) return null
  const last = memory.sessions[0]
  return { completed: memory.completed, elapsedSeconds: last.elapsedSeconds, likedPosts: last.likedPosts }
}

export function saveCompletion(session: Session): boolean {
  try {
    const previous = load()
    const memory: Memory = {
      version: 1,
      completed: Math.min(1_000_000, (previous?.completed ?? 0) + 1),
      sessions: [summarizeSession(session), ...(previous?.sessions ?? [])].slice(0, 5),
    }
    localStorage.setItem(KEY, JSON.stringify(memory))
    return true
  } catch {
    return false
  }
}

export function resetMemory(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // The game does not depend on persistent storage.
  }
}
