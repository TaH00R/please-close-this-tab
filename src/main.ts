import { mountDesktop } from './desktop'
import { DirectorClient } from './ai/client'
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
let session = new Session()
let ai = new DirectorClient(session, preferences)
let bedroom: BedroomScene | null = null
let unmount: (() => void) | undefined

function reveal(reason: RevealReason): void {
  if (!session.enterReveal(reason)) return
  ai.reveal()
  unmount?.()
  bedroom = createBedroom()
  unmount = mountReveal(root, preferences, bedroom, enterRoom)
}

function enterRoom(): void {
  if (!session.enterRoom()) return
  unmount?.()
  unmount = mountRoom(root, session, preferences, bedroom, enterEnding, ai)
}

function enterEnding(): void {
  if (!session.enterEnding()) return
  ai.finish()
  unmount?.()
  const saved = saveCompletion(session)
  unmount = mountEnding(root, bedroom, saved, start, () => ai.openInspector(), () => ai.forgetHistory())
}

function start(): void {
  unmount?.()
  ai.dispose()
  bedroom?.dispose()
  bedroom = null
  session = new Session()
  ai = new DirectorClient(session, preferences)
  unmount = mountDesktop(root, session, preferences, reveal, ai)
}

start()
