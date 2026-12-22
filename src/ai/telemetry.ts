import type { Session } from '../state'
import { contentIds, type GameSummary } from './contract'

export function emptySummary(): GameSummary {
  return {
    elapsedSeconds: 0, likedPosts: 0, likedIds: [],
    counts: { windows: 0, files: 0, clips: 0, postViews: 0, likes: 0, scrollPixels: 0, puzzleActions: 0, offersAccepted: 0, offersRejected: 0 },
    content: [], recentIds: [], earlyReveal: false,
  }
}

export function summarizeSession(session: Session): GameSummary {
  const summary = emptySummary()
  const observations = new Map<string, GameSummary['content'][number]>()
  const bump = (key: keyof GameSummary['counts'], amount = 1) => {
    summary.counts[key] = Math.min(key === 'scrollPixels' ? 1_000_000 : 10_000, summary.counts[key] + amount)
  }
  function observe(id: string, like = false, revisit = true) {
    if (!contentIds.includes(id)) return
    const item = observations.get(id) ?? { id, views: 0, likes: 0, revisits: 0 }
    if (like) item.likes = Math.min(10_000, item.likes + 1)
    else {
      if (revisit && item.views > 0) item.revisits = Math.min(10_000, item.revisits + 1)
      item.views = Math.min(10_000, item.views + 1)
    }
    observations.set(id, item)
    summary.recentIds = [id, ...summary.recentIds.filter(value => value !== id)].slice(0, 8)
  }
  for (const event of session.events) {
    if (event.type === 'window' && event.action === 'open') bump('windows')
    else if (event.type === 'file') { bump('files'); observe(event.id) }
    else if (event.type === 'media' && event.action === 'play') { bump('clips'); observe(event.id, false, false) }
    else if (event.type === 'view') { bump('postViews'); observe(event.id) }
    else if (event.type === 'like' && event.liked) { bump('likes'); observe(event.id, true) }
    else if (event.type === 'scroll') bump('scrollPixels', event.pixels)
    else if (event.type === 'puzzle') bump('puzzleActions')
    else if (event.type === 'encounter' && event.action === 'accept') bump('offersAccepted')
    else if (event.type === 'encounter' && event.action === 'reject') bump('offersRejected')
  }
  summary.elapsedSeconds = Math.min(86400, Math.round(session.elapsedMs / 1000))
  summary.likedIds = [...session.likedPostIds]
  summary.likedPosts = summary.likedIds.length
  summary.content = [...observations.values()]
  summary.earlyReveal = session.revealReason === 'early'
  return summary
}
