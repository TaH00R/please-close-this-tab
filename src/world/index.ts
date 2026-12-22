import type { DirectorClient } from '../ai/client'
import type { GameAudio } from '../audio'
import { savePreferences, type Preferences, type Session } from '../state'
import { apartmentAct } from './acts/apartment'
import { eyesAct } from './acts/eyes'
import { heartsAct } from './acts/hearts'
import { streetAct } from './acts/street'
import { factsFrom, voidAct } from './acts/void'
import { Game, preload } from './engine'
import { recall } from './memory'
import { drawCracks } from './textures'
import { Eye } from './things'
import './styles.css'

const MODELS = {
  eyes: ['blue_eyeball_free', 'low_poly_eyeball', 'anatomical_heart_3d_model-2', 'Light_Bulb_Hanging_01', 'Room_Kotatsu_Table', 'NIGHTSTAND', 'Prop_CRT_SecurityMonitor'],
  apartment: ['Bed_01', 'RADIO', 'BOOK', 'BOOK_B', 'BOOK_C', 'DESKLAMP', 'Rocking_Chair_01', 'RUG', 'POLTRONA', 'CRTTV', 'Wardrobe_01', 'Door_Barricaded_01', 'WALLCLOCK', 'CEILINGFAN', 'Lamp_Floor_01', 'simple-character-psx'],
  street: ['Machine_Vending_Outdoor', 'Prop_Payphone', 'Prop_Platform_Bench'],
  void: ['Room_CRT_TV_90s', 'TVREMOTE', 'Doll_01'],
}
const TEXTURES = {
  eyes: ['01_concrete_slime', '07_ceiling_tiles_stained', 'T_Concrete', 'T_BloodTrail', 'T_BloodPool', 'T_Handprints', '03_metal_blood_smear', 'T_MetalRust'],
  apartment: ['04_floorboards_dark', '06_wallpaper_yellow_mold', 'T_Wallpaper', 'T_WoodDark', 'T_WoodLight', 'T_Quilt', 'T_Sheet', 'T_Shirts', 'T_Curtain', 'T_TVStatic', 'T_MetalDark', 'T_Burlap', 'T_Polaroid', 'T_HaveYouSeen', 'T_FamilyPhoto', 'T_CanLabel', 'T_LabNotes', 'T_Paper', 'T_Chips', 'T_ShadowFigure'],
  street: ['T_Asphalt', 'T_BlockWall', 'T_Plaster', 'T_Corrugated', 'T_BasementBlock', 'T_Shutter', 'T_Cans'],
}
const SOUNDS = {
  eyes: ['drone', 'amb_eyes', 'drips', 'buzz', 'distort', 'creak_floor_1', 'scare_a', 'scream', 'glass', 'riser', 'amb_hearts', 'heartbeat', 'squelch', 'stinger_low_boom', 'whisper_1', 'light_flicker', 'drip_1', 'door_locked', ...[1, 2, 3, 4].map(n => `footstep_concrete_${n}`)],
  apartment: ['amb_room', 'breathing', 'door_wood_slam', 'door_wood_open', 'creep_a', 'music_box', 'breath_scared', 'stinger_jump_1', 'crt_off', 'power_down', ...[1, 2, 3, 4].map(n => `footstep_wood_${n}`)],
  street: ['forest_night', 'wind', 'scare_b', 'death', 'amb_void'],
}

/** Called while the player is still on the desktop, so nothing pops in later. */
export function preloadWorld(audio: GameAudio) {
  if (__GAME_FILES__.includes('Gravewire-Regular.ttf') && 'FontFace' in window) {
    document.fonts.add(new FontFace('Gravewire', 'url(/assets/Gravewire-Regular.ttf)'))
  }
  audio.preload(SOUNDS.eyes)
  return preload(MODELS.eyes, TEXTURES.eyes)
}

export interface Outcome { facts: string[] }

/** Runs from the frozen desktop to the landing. Returns null when WebGL is unavailable. */
export function mountWorld(
  root: HTMLElement, session: Session, preferences: Preferences, ai: DirectorClient, audio: GameAudio,
  onRoom: () => void, onDone: (outcome: Outcome) => void,
): (() => void) | null {
  let game: Game
  try {
    game = new Game(root, session, preferences, ai, audio, () => {
      audio.setMuted(preferences.muted)
      savePreferences(preferences)
    })
  } catch {
    root.querySelector('.world')?.remove()
    return null
  }
  if (import.meta.env.DEV) Object.assign(window, { __game: game })
  const desktop = root.querySelector<HTMLElement>('.desktop')
  if (desktop) desktop.inert = true

  async function reveal() {
    document.title = 'My Computer (Not Responding)'
    game.element.classList.add('behind')
    // The desktop freezes first. The windows argue about it.
    const area = desktop?.querySelector('.window-area')
    const originals = [...desktop?.querySelectorAll<HTMLElement>('.window:not([hidden])') ?? []]
    desktop?.classList.add('frozen')
    audio.scene(.4)
    audio.play('distort', { volume: .25, rate: .5, lowpass: 700, duration: 2.2 })
    for (let i = 0; i < (preferences.reducedEffects ? 3 : 9); i++) {
      await game.wait(.17)
      const source = originals[i % Math.max(1, originals.length)]
      if (!source || !area) continue
      const ghost = source.cloneNode(true) as HTMLElement
      ghost.style.left = `${source.offsetLeft + (i + 1) * 17}px`
      ghost.style.top = `${source.offsetTop + (i + 1) * 13}px`
      ghost.style.zIndex = String(900 + i)
      ghost.querySelector('.window-title')!.textContent = 'Not Responding'
      area.append(ghost)
      audio.tick(i % 2 === 0)
    }
    await game.wait(.7)
    audio.scene(.01)
    await game.wait(1.1)
    const cracks = document.createElement('canvas')
    cracks.className = 'cracks'
    root.append(cracks)
    drawCracks(cracks, innerWidth, innerHeight)
    audio.play('glass', { volume: 1.6 })
    audio.thud(.9)
    await game.wait(1.9)

    // Behind the glass.
    game.begin({ background: 0x000000, ambient: [0x55504a, 0x2a1512, .5], start: [0, 0, 0], bounds: [-1, 1, -1, 1], exposure: 1.1 })
    game.canMove = game.canLook = false
    const eye = new Eye(game, [0, .06, -3.1], 1.3, [0, 0, 1], 4)
    eye.group.rotation.z = -.09
    eye.locked = true
    eye.open = 0
    const lamp = game.spot([1.5, 2.4, 1], [0, 0, -3], 0xffd6b0, 26, .7, false)
    game.point([-1.6, -1, -1], 0x7a96b0, 2, 5)
    const aim = game.camera.position.clone().set(0, 0, 2)
    const follow = (event: PointerEvent) => {
      if (!preferences.reducedEffects) aim.set((event.clientX / innerWidth - .5) * 3.4, (.5 - event.clientY / innerHeight) * 2.2, 0)
    }
    game.element.addEventListener('pointermove', follow)
    game.every(() => eye.update(game, aim))
    game.element.classList.remove('behind')
    game.black(0)
    cracks.classList.add('dim')
    audio.play('drone', { volume: .6, loop: true, fade: 1.5 })
    await game.wait(1.1)
    audio.play('drip_1', { volume: 1, rate: .5 })
    for (const open of [.25, .1, .55, .75]) { eye.open = open; await game.wait(.32) }
    await game.wait(.9)
    document.title = 'It sees you.'
    await game.say('What do you see in me?', 3, 'eye')
    await game.wait(.6)
    await game.say('Just a reflection of yourself?', 3, 'eye')
    await game.wait(1.3)
    audio.play('riser', { volume: 1, offset: 12.5 })
    for (const size of [1.2, 1.5, 2, 2.7]) { eye.dilation = size; await game.wait(.42) }
    lamp.intensity = 4
    eye.open = 1
    await game.wait(.35)
    game.element.removeEventListener('pointermove', follow)
    game.black(1)
    cracks.remove()
    audio.scene(.01)
  }

  async function play() {
    await game.skippable(reveal())
    root.querySelector('.cracks')?.remove()
    desktop?.remove()
    game.element.classList.remove('behind')
    game.hush()
    game.black(1)
    audio.scene(.05)
    onRoom()
    await preload(MODELS.eyes, TEXTURES.eyes)
    audio.preload(SOUNDS.apartment)
    const later = preload(MODELS.apartment, TEXTURES.apartment)
    await game.wake('Open your eyes')
    if (game.ended) return
    const memory = recall(session, ai)
    await eyesAct(game, memory)
    await heartsAct(game, recall(session, ai), ai.puzzles())
    await later
    audio.preload(SOUNDS.street)
    const last = preload([...MODELS.street, ...MODELS.void], TEXTURES.street)
    await apartmentAct(game, memory)
    await last
    await streetAct(game, memory)
    await voidAct(game, memory)
    onDone({ facts: factsFrom(memory, game) })
  }
  void play().catch(error => {
    if (game.ended) return
    // Never strand the player on a black screen.
    console.error(error)
    onDone({ facts: [] })
  })
  return () => {
    root.querySelector('.cracks')?.remove()
    game.dispose()
  }
}
