import type { Session } from './state'

const KEY = 'please-close-this-tab.completed'

export interface CompletionMemory {
  completed: number
  elapsedSeconds: number
  likedPosts: number
}

export function readMemory(): CompletionMemory | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (value && Number.isInteger(value.completed) && value.completed > 0 &&
        Number.isInteger(value.elapsedSeconds) && value.elapsedSeconds >= 0 &&
        Number.isInteger(value.likedPosts) && value.likedPosts >= 0) {
      return value
    }
  } catch {
    // Memory is optional when storage is blocked or invalid.
  }
  return null
}

export function saveCompletion(session: Session): boolean {
  try {
    const memory: CompletionMemory = {
      completed: (readMemory()?.completed ?? 0) + 1,
      elapsedSeconds: Math.round(session.elapsedMs / 1000),
      likedPosts: session.likedPostIds.size,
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
