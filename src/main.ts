import { mountDesktop } from './desktop'
import { loadPreferences, Session, type RevealReason } from './state'
import './styles.css'

const root = document.querySelector<HTMLElement>('#app')!
const preferences = loadPreferences()
let session = new Session()
let unmount: (() => void) | undefined

function reveal(reason: RevealReason): void {
  // The phase owner guards both the executable and timer against duplicate transitions.
  if (!session.enterReveal(reason)) return
  unmount?.()
  unmount = undefined
  root.innerHTML = `
    <main class="reveal-screen" aria-label="Reveal">
      <div class="reveal-eye" aria-hidden="true"><span></span></div>
      <p class="reveal-kicker">CONNECTION INTERRUPTED</p>
      <h1>What do you see in me?</h1>
      <p>Just a reflection of yourself?</p>
      <button type="button" class="classic-button restart-button">Restart desktop</button>
    </main>`
  const restart = root.querySelector<HTMLButtonElement>('button')!
  restart.addEventListener('click', start, { once: true })
  restart.focus()
}

function start(): void {
  unmount?.()
  session = new Session()
  unmount = mountDesktop(root, session, preferences, reveal)
}

start()
