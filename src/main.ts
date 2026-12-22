import { mountDesktop } from './desktop'
import { DirectorClient } from './ai/client'
import { GameAudio } from './audio'
import { mountReveal } from './cinematic/reveal'
import { mountEnding } from './cinematic/ending'
import { saveCompletion } from './memory'
import { mountRoom } from './room'
import { createBedroom, type BedroomScene } from './room/scene'
import { loadPreferences, Session, type RevealReason } from './state'
import './styles.css'
import './room/styles.css'

const root = document.querySelector<HTMLElement>('#app')!
const preferences = loadPreferences()
const audio = new GameAudio(preferences.muted)
let session = new Session()
let ai = new DirectorClient(session, preferences)
let bedroom: BedroomScene | null = null
let unmount: (() => void) | undefined

function reveal(reason: RevealReason): void {
  if (!session.enterReveal(reason)) return
  ai.reveal()
  unmount?.()
  audio.enter('reveal')
  bedroom = createBedroom()
  unmount = mountReveal(root, preferences, bedroom, enterRoom, audio)
}

function enterRoom(): void {
  if (!session.enterRoom()) return
  unmount?.()
  audio.enter('room')
  unmount = mountRoom(root, session, preferences, bedroom, enterEnding, ai, audio)
}

function enterEnding(): void {
  if (!session.enterEnding()) return
  ai.finish()
  unmount?.()
  const saved = saveCompletion(session)
  audio.enter('ending')
  unmount = mountEnding(root, bedroom, saved, start, () => ai.openInspector(), () => ai.forgetHistory(), preferences, audio)
}

function start(): void {
  unmount?.()
  ai.dispose()
  bedroom?.dispose()
  bedroom = null
  session = new Session()
  ai = new DirectorClient(session, preferences)
  audio.enter('desktop')
  unmount = mountDesktop(root, session, preferences, reveal, ai, audio)
}

start()
