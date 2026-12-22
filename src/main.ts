import { mountDesktop } from './desktop'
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
let bedroom: BedroomScene | null = null
let unmount: (() => void) | undefined

function reveal(reason: RevealReason): void {
  if (!session.enterReveal(reason)) return
  unmount?.()
  bedroom = createBedroom()
  unmount = mountReveal(root, preferences, bedroom, enterRoom)
}

function enterRoom(): void {
  if (!session.enterRoom()) return
  unmount?.()
  unmount = mountRoom(root, session, preferences, bedroom, enterEnding)
}

function enterEnding(): void {
  if (!session.enterEnding()) return
  unmount?.()
  const saved = saveCompletion(session)
  unmount = mountEnding(root, bedroom, saved, start)
}

function start(): void {
  unmount?.()
  bedroom?.dispose()
  bedroom = null
  session = new Session()
  unmount = mountDesktop(root, session, preferences, reveal)
}

start()
