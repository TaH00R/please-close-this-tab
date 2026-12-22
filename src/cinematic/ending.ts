import { resetMemory } from '../memory'
import { savePreferences, type Preferences } from '../state'
import type { GameAudio } from '../audio'
import type { BedroomScene } from '../room/scene'

export function mountEnding(
  root: HTMLElement,
  scene: BedroomScene | null,
  memorySaved: boolean,
  onRestart: () => void,
  onInspector: () => void,
  onForget: () => void,
  preferences: Preferences,
  audio: GameAudio,
): () => void {
  const controller = new AbortController()
  const { signal } = controller
  root.innerHTML = `
    <main class="ending-screen${preferences.reducedEffects ? ' reduced-effects' : ''}" aria-label="Ending">
      <div class="ending-room"></div>
      <div class="ending-shade"></div>
      <section class="ending-message">
        <p class="ending-prelude">The room is quiet.</p>
        <h1>You have nothing left to unlock.</h1>
        <p class="ending-go">Go live.</p>
        <p class="ending-close">Please close this tab.</p>
        <button type="button" class="finish-button">Finish session</button>
        <div class="ending-actions">
          <button type="button" data-restart>Play again</button>
          <button type="button" data-reset>Forget previous runs</button>
          <button type="button" data-inspect>Behind the Eye</button>
          <button type="button" data-mute aria-pressed="${preferences.muted}">${preferences.muted ? 'Muted' : 'Mute sounds'}</button>
        </div>
        <p class="ending-memory" role="status">${memorySaved ? 'Completed session remembered on this device.' : 'Session complete.'}</p>
      </section>
    </main>`
  const host = root.querySelector<HTMLElement>('.ending-room')!
  if (scene?.available) {
    host.append(scene.renderer.domElement)
    const render = () => {
      scene.resize(host)
      scene.setPlayer([0.15, 1.65, 3.2], 0, -.015)
      scene.render()
    }
    render()
    window.addEventListener('resize', render, { signal })
  }
  const finish = root.querySelector<HTMLButtonElement>('.finish-button')!
  const finishSession = () => {
    audio.finish()
    finish.hidden = true
    root.querySelector<HTMLElement>('.ending-prelude')!.textContent = 'Session finished.'
  }
  const endingTimer = window.setTimeout(finishSession, 15_000)
  finish.addEventListener('click', () => {
    clearTimeout(endingTimer)
    finishSession()
    root.querySelector<HTMLButtonElement>('[data-restart]')!.focus()
  }, { signal })
  root.querySelector('[data-restart]')!.addEventListener('click', onRestart, { signal })
  root.querySelector('[data-inspect]')!.addEventListener('click', onInspector, { signal })
  const mute = root.querySelector<HTMLButtonElement>('[data-mute]')!
  mute.addEventListener('click', () => {
    preferences.muted = !preferences.muted
    if (!preferences.muted) audio.unlock()
    audio.setMuted(preferences.muted)
    savePreferences(preferences)
    mute.textContent = preferences.muted ? 'Muted' : 'Mute sounds'
    mute.setAttribute('aria-pressed', String(preferences.muted))
  }, { signal })
  root.querySelector('[data-reset]')!.addEventListener('click', () => {
    resetMemory()
    onForget()
    root.querySelector<HTMLElement>('.ending-memory')!.textContent = 'Previous runs forgotten.'
  }, { signal })
  finish.focus()
  return () => {
    clearTimeout(endingTimer)
    controller.abort()
  }
}
