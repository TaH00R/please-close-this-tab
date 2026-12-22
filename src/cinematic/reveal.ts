import { artMarkup, assets } from '../assets'
import type { BedroomScene } from '../room/scene'
import { savePreferences, type Preferences } from '../state'
import type { GameAudio } from '../audio'

const FRACTURE_MS = 6200
const REVEAL_MS = 18000

function drawCracks(canvas: HTMLCanvasElement) {
  canvas.width = Math.min(960, window.innerWidth)
  canvas.height = Math.min(600, window.innerHeight)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const cx = canvas.width / 2
  const cy = canvas.height / 2
  ctx.lineWidth = 1
  for (let i = 0; i < 13; i++) {
    const angle = i * Math.PI * 2 / 13 + .08
    let x = cx
    let y = cy
    ctx.beginPath()
    ctx.moveTo(x, y)
    const distance = Math.max(canvas.width, canvas.height) / 5
    for (let j = 0; j < 6; j++) {
      const rotation = angle + Math.sin(i * 2.8 + j * 1.7) * .24
      x += Math.cos(rotation) * distance
      y += Math.sin(rotation) * distance
      ctx.lineTo(x, y)
      if (j === 1 || j === 3) {
        ctx.lineTo(x + Math.cos(angle + .75) * distance * .4, y + Math.sin(angle + .75) * distance * .4)
        ctx.moveTo(x, y)
      }
    }
    ctx.strokeStyle = '#d6bbb68a'
    ctx.stroke()
  }
}

export function mountReveal(
  root: HTMLElement,
  preferences: Preferences,
  scene: BedroomScene | null,
  onRoom: () => void,
  audio: GameAudio,
): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const frozen = root.querySelector<HTMLElement>('.desktop')
  if (frozen) frozen.inert = true
  const overlay = document.createElement('main')
  overlay.className = `fracture-reveal${preferences.reducedEffects ? ' reduced-effects' : ''}`
  overlay.setAttribute('aria-label', 'Eye reveal')
  overlay.innerHTML = `
    <section class="fracture-frame">
      <canvas class="cracks" aria-hidden="true"></canvas>
      <div class="fracture-shade"></div>
      <div class="fracture-eye" aria-hidden="true">
        <div class="eye-veins"></div><div class="eye-iris"><div class="eye-pupil"></div></div>
      </div>
      <div class="reveal-dialogue"><p>What do you see in me?</p><p class="second-line">Just a reflection of yourself?</p></div>
    </section>
    <section class="cinema-frame" hidden>
      <div class="cinema-view"></div>
      <div class="cinema-fallback" hidden>${artMarkup(assets.room)}<div class="phone-silhouette"><span></span><i></i></div></div>
      <p class="cinema-dialogue">Another minute. Another night.</p>
    </section>
    <button type="button" class="cinema-mute" aria-pressed="${preferences.muted}">${preferences.muted ? 'Muted' : 'Mute sounds'}</button>
    <button type="button" class="cinema-skip">Skip to room →</button>`
  root.append(overlay)
  const cracks = overlay.querySelector<HTMLCanvasElement>('.cracks')!
  const eye = overlay.querySelector<HTMLElement>('.eye-iris')!
  const fracture = overlay.querySelector<HTMLElement>('.fracture-frame')!
  const cinema = overlay.querySelector<HTMLElement>('.cinema-frame')!
  const host = overlay.querySelector<HTMLElement>('.cinema-view')!
  const fallback = overlay.querySelector<HTMLElement>('.cinema-fallback')!
  let frame = 0
  let switched = false
  let finished = false
  const started = performance.now()
  drawCracks(cracks)
  if (scene?.available) host.append(scene.renderer.domElement)
  else fallback.hidden = false

  function finish() {
    if (finished) return
    finished = true
    cancelAnimationFrame(frame)
    onRoom()
  }

  overlay.querySelector('.cinema-skip')!.addEventListener('click', finish, { signal })
  const mute = overlay.querySelector<HTMLButtonElement>('.cinema-mute')!
  mute.addEventListener('click', () => {
    preferences.muted = !preferences.muted
    if (!preferences.muted) audio.unlock()
    audio.setMuted(preferences.muted)
    savePreferences(preferences)
    mute.textContent = preferences.muted ? 'Muted' : 'Mute sounds'
    mute.setAttribute('aria-pressed', String(preferences.muted))
  }, { signal })
  overlay.addEventListener('pointermove', event => {
    if (preferences.reducedEffects) return
    const bounds = overlay.getBoundingClientRect()
    const x = (event.clientX - bounds.width / 2) / bounds.width * 38
    const y = (event.clientY - bounds.height / 2) / bounds.height * 23
    eye.style.transform = `translate(${x}px, ${y}px)`
  }, { signal })
  window.addEventListener('resize', () => {
    drawCracks(cracks)
    if (switched) scene?.resize(host)
  }, { signal })

  function animate(now: number) {
    if (finished) return
    const elapsed = now - started
    if (elapsed >= REVEAL_MS) {
      finish()
      return
    }
    if (elapsed >= FRACTURE_MS) {
      if (!switched) {
        switched = true
        fracture.hidden = true
        cinema.hidden = false
        scene?.resize(host)
      }
      if (scene?.available) scene.cinematic((elapsed - FRACTURE_MS) / (REVEAL_MS - FRACTURE_MS), preferences.reducedEffects)
      else fallback.hidden = false
    } else {
      fracture.classList.toggle('second-visible', elapsed >= 2600)
    }
    frame = requestAnimationFrame(animate)
  }

  frame = requestAnimationFrame(animate)
  return () => {
    finished = true
    cancelAnimationFrame(frame)
    controller.abort()
    overlay.remove()
  }
}
