import { assets } from '../assets'
import type { GameAudio } from '../audio'
import type { Session } from '../state'

type Clip = typeof assets.clips[number]

export function createMediaPlayer(container: HTMLElement, clip: Clip, session: Session, audio: GameAudio): () => void {
  container.innerHTML = `
    <div class="media-player">
      <canvas width="480" height="270" aria-label="${clip.label}"></canvas>
      <div class="media-controls">
        <button class="classic-button play-button" type="button">▶ Play</button>
        <input type="range" min="0" max="${clip.duration}" step="0.1" value="0" aria-label="Clip position">
        <output>0:00 / 0:0${clip.duration}</output>
      </div>
      <p class="media-caption">${clip.label} · Local clip</p>
    </div>`
  const canvas = container.querySelector('canvas')!
  const ctx = canvas.getContext('2d')
  const play = container.querySelector('button')!
  const seek = container.querySelector('input')!
  const time = container.querySelector('output')!
  let position = 0
  let frame = 0
  let previous = 0
  let playing = false

  function draw() {
    seek.value = String(position)
    time.value = `0:0${Math.floor(position)} / 0:0${clip.duration}`
    if (!ctx) return
    const progress = position / clip.duration
    ctx.fillStyle = '#e6d9c7'
    ctx.fillRect(0, 0, 480, 270)
    ctx.fillStyle = '#baa88d'
    ctx.fillRect(0, 211, 480, 59)
    if (clip.scene === 'cat') {
      ctx.fillStyle = '#9c7347'
      ctx.fillRect(315, 139, 110, 72)
      ctx.fillStyle = '#c39a61'
      ctx.fillRect(315, 139, 110, 18)
      const jump = Math.sin(Math.PI * Math.min(1, Math.max(0, (progress - 0.2) / 0.5)))
      const x = 75 + progress * 200
      const y = 176 - jump * 92
      ctx.fillStyle = '#b06639'
      ctx.beginPath()
      ctx.ellipse(x, y + 20, 37, 24, 0, 0, 2 * Math.PI)
      ctx.fill()
      ctx.fillStyle = '#db9b57'
      ctx.beginPath()
      ctx.arc(x + 21, y - 6, 23, 0, 2 * Math.PI)
      ctx.fill()
      for (const ear of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x + 21 + ear * 11, y - 22)
        ctx.lineTo(x + 21 + ear * 19, y - 45)
        ctx.lineTo(x + 21 + ear * 22, y - 9)
        ctx.fill()
      }
      ctx.fillStyle = '#30271d'
      ctx.fillRect(x + 27, y - 10, 4, 6)
      ctx.fillText(progress > 0.75 ? 'oh no.' : 'the jump...', 25, 35)
    } else {
      ctx.fillStyle = '#777b82'
      ctx.fillRect(170, 158, 140, 53)
      ctx.fillStyle = '#41454d'
      ctx.fillRect(184, 158, 109, 9)
      const rise = Math.sin(Math.PI * Math.min(1, Math.max(0, (progress - 0.25) / 0.65)))
      ctx.save()
      ctx.translate(240, 153 - rise * 110)
      ctx.rotate(rise * 0.25)
      ctx.fillStyle = '#ac6835'
      ctx.fillRect(-34, -49, 68, 76)
      ctx.fillStyle = '#f5cf8a'
      ctx.fillRect(-26, -41, 52, 60)
      ctx.fillStyle = '#85512e'
      ctx.fillRect(-12, -15, 5, 5)
      ctx.fillRect(7, -15, 5, 5)
      ctx.restore()
      ctx.fillStyle = '#30271d'
      ctx.fillText(progress > 0.25 ? 'TOAST HAS LEFT THE BUILDING' : 'wait for it...', 25, 35)
    }
  }

  function pause(record = true) {
    if (!playing) return
    playing = false
    audio.stopClip(clip.id)
    cancelAnimationFrame(frame)
    play.textContent = '▶ Play'
    if (record) session.record({ type: 'media', id: clip.id, action: 'pause' })
  }

  function animate(now: number) {
    if (!playing) return
    position = Math.min(clip.duration, position + (now - previous) / 1000)
    previous = now
    draw()
    if (position >= clip.duration) {
      pause(false)
      session.record({ type: 'media', id: clip.id, action: 'complete' })
    } else {
      frame = requestAnimationFrame(animate)
    }
  }

  play.addEventListener('click', () => {
    if (playing) {
      pause()
      return
    }
    if (position >= clip.duration) position = 0
    playing = true
    audio.playClip(clip.id, position, pause)
    previous = performance.now()
    play.textContent = '❚❚ Pause'
    session.record({ type: 'media', id: clip.id, action: 'play' })
    frame = requestAnimationFrame(animate)
  })
  seek.addEventListener('input', () => {
    position = Number(seek.value)
    if (playing) audio.playClip(clip.id, position, pause)
    draw()
  })
  seek.addEventListener('change', () => session.record({ type: 'media', id: clip.id, action: 'seek' }))
  if (ctx) ctx.font = 'bold 15px monospace'
  draw()
  return () => pause()
}
