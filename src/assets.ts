import { artUrl } from './art.js'

// Fictional content registry. The pictures are drawn in art.ts, in the browser only.
export const assets = {
  wallpaper: { id: 'wallpaper', className: 'wallpaper' },
  room: { id: 'room', className: 'art-room', label: 'A messy bedroom with an unmade bed and scattered clothes' },
  memes: [
    { id: 'deadline-cat', file: 'deadline_cat.jpg', className: 'art-cat', label: 'A cat staring at the clock', caption: 'me opening a new tab to avoid opening my assignment' },
    { id: 'little-frog', file: 'one_more.jpg', className: 'art-frog', label: 'A frog with very tired eyes', caption: 'one more video (the sun is coming up)' },
    { id: 'brain-loading', file: 'brain_loading.jpg', className: 'art-loading', label: 'A progress bar stuck at 1 percent', caption: 'productive thoughts are buffering...' },
  ],
  clips: [
    { id: 'cat-jump', file: 'cat_fails_to_jump.mp4', label: 'Cat versus cardboard box', duration: 8, scene: 'cat' },
    { id: 'toast', file: 'dramatic_toast.mp4', label: 'The most dramatic toast', duration: 6, scene: 'toast' },
  ],
} as const

export const posts = [
  { id: 'post-deadline', author: 'tab.cat', initials: 'TC', color: '#ae7345', image: assets.memes[0], likes: 128 },
  { id: 'post-frog', author: 'frog.after.dark', initials: 'FA', color: '#598b73', image: assets.memes[1], likes: 246 },
  { id: 'post-buffering', author: 'buffering.daily', initials: 'BD', color: '#7c77a9', image: assets.memes[2], likes: 81 },
  { id: 'post-room', author: 'room.check', initials: 'RC', color: '#8b665f', image: { ...assets.room, caption: 'cleaning tomorrow. definitely tomorrow.' }, likes: 34 },
] as const

export function artMarkup(asset: { id: string; label: string }): string {
  return `<div class="placeholder-art"><img class="pixel-art" src="${artUrl(asset.id)}" alt="${asset.label}"></div>`
}
