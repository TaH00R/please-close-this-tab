import { mountDesktop } from './desktop'
import { DirectorClient } from './ai/client'
import { GameAudio } from './audio'
import { mountReveal } from './cinematic/reveal'
import { mountEnding } from './cinematic/ending'
import { saveCompletion } from './memory'
import { mountRoom } from './room'
import { loadPreferences, Session, type RevealReason } from './state'
import { mountWorld, preloadWorld, type Outcome } from './world'
import './styles.css'
import './room/styles.css'

const root = document.querySelector<HTMLElement>('#app')!
const preferences = loadPreferences()
const audio = new GameAudio(preferences.muted)
let session = new Session()
let ai = new DirectorClient(session, preferences)
let unmount: (() => void) | undefined

function reveal(reason: RevealReason): void {
  if (!session.enterReveal(reason)) return
  ai.reveal()
  // Stops the desktop's timers but leaves its last frame on screen to break.
  unmount?.()
  unmount = mountWorld(root, session, preferences, ai, audio, () => { session.enterRoom() }, finishWorld) ?? undefined
  if (unmount) return
  // No WebGL: the original text-and-map version still plays from start to finish.
  audio.enter('reveal')
  unmount = mountReveal(root, preferences, null, enterFallbackRoom, audio)
}

function finishWorld(outcome: Outcome): void {
  if (!session.enterEnding()) return
  ai.finish()
  const saved = saveCompletion(session)
  unmount?.()
  audio.scene()
  audio.play('crt_off', { volume: .8, rate: .6 })
  audio.startup()
  unmount = mountDesktop(root, session, preferences, () => {}, ai, audio, { ...outcome, saved, onRestart: start })
}

function enterFallbackRoom(): void {
  if (!session.enterRoom()) return
  unmount?.()
  audio.enter('room')
  unmount = mountRoom(root, session, preferences, null, enterFallbackEnding, ai, audio)
}

function enterFallbackEnding(): void {
  if (!session.enterEnding()) return
  ai.finish()
  unmount?.()
  const saved = saveCompletion(session)
  audio.enter('ending')
  unmount = mountEnding(root, null, saved, start, () => ai.openInspector(), () => ai.forgetHistory(), preferences, audio)
}

function start(): void {
  unmount?.()
  ai.dispose()
  session = new Session()
  ai = new DirectorClient(session, preferences)
  audio.enter('desktop')
  unmount = mountDesktop(root, session, preferences, reveal, ai, audio)
}

start()
void preloadWorld(audio)
