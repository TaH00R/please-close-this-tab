// What the horror is allowed to know: only things that happened on the desktop.
import { posts } from '../assets'
import type { DirectorClient } from '../ai/client'
import { summarizeSession } from '../ai/telemetry'
import type { Session } from '../state'

export interface MemoryItem { id: string; author: string; caption: string; line: string }

const artOf: Record<string, string> = {
  'deadline-cat': 'post-deadline', 'cat-jump': 'post-deadline', 'little-frog': 'post-frog', toast: 'post-frog',
  'brain-loading': 'post-buffering', room: 'post-room',
}

export function recall(session: Session, ai: DirectorClient) {
  const summary = summarizeSession(session)
  const favourites = ai.favourites()
  const ranked = [...new Set(favourites.map(id => artOf[id] ?? id))].filter(id => posts.some(post => post.id === id))
  for (const post of posts) if (!ranked.includes(post.id)) ranked.push(post.id)
  const items = ranked.map((id): MemoryItem => {
    const post = posts.find(entry => entry.id === id)!
    const seen = summary.content.find(entry => entry.id === id)
    const line = summary.likedIds.includes(id) ? 'You gave this one a heart.'
      : seen && seen.revisits > 0 ? 'You came back to this one.'
      : seen ? 'You looked at this one for a while.'
      : 'You never saw this one. It was saved for later.'
    return { id, author: post.author, caption: post.image.caption, line }
  })
  const opened = (id: string) => summary.content.some(entry => entry.id === id)
  return { summary, items, opened, visits: ai.remembered }
}
export type Recall = ReturnType<typeof recall>
