import * as THREE from 'three'
import { seeded } from '../../art'
import type { Game } from '../engine'
import type { Recall } from '../memory'
import { summarizeSession } from '../../ai/telemetry'
import { posts } from '../../assets'
import { artTexture, Eye, Heart, phone, rumpled } from '../things'

const CREDITS = [
  ['PLEASE CLOSE THIS TAB', 'a game about five more minutes'],
  ['Props', 'Nickben12 · Ghinem · NehibikiLabo'],
  ['Character', 'JashiPSX'],
  ['Organic models · CC BY 4.0', 'Tom Hodes · BurritoDog · marminap\nSource links in credits.txt'],
  ['Textures', 'Black Star (390mazin) · LESED'],
  ['Music and sound', 'Pablo Alegría · LESED'],
  ['Freesound', 'GlennM · AleXZavesa · RadskullC · insaind · rydra_wong\nsauron974 · martian · SavReese · bassimat · Qvantor'],
]

/** Only statements the event log can prove. */
export function factsFrom(memory: Recall, game: Game): string[] {
  const now = summarizeSession(game.session)
  const facts: string[] = []
  const name = (id: string) => posts.find(post => post.id === id)?.author
  const loved = now.likedIds.map(name).filter(Boolean)
  if (loved.length) facts.push(`You gave a heart to ${loved.map(author => `@${author}`).join(' and ')}.`)
  const again = now.content.filter(item => item.revisits > 0)[0]
  if (again && name(again.id)) facts.push(`You went back to @${name(again.id)}.`)
  if (now.counts.scrollPixels > 400) facts.push(`You scrolled ${now.counts.scrollPixels.toLocaleString('en')} pixels.`)
  if (now.content.some(item => item.id === 'assignment')) facts.push('You opened the assignment. You closed it again.')
  if (now.counts.offersRejected) facts.push(`You said no ${now.counts.offersRejected === 1 ? 'once' : `${now.counts.offersRejected} times`}.`)
  if (now.counts.offersAccepted) facts.push(`You said yes ${now.counts.offersAccepted === 1 ? 'once' : `${now.counts.offersAccepted} times`}.`)
  if (memory.visits) facts.push(`You have been here ${memory.visits === 1 ? 'once' : `${memory.visits} times`} before.`)
  return facts.slice(0, 4)
}

export async function voidAct(game: Game, memory: Recall) {
  game.begin({ background: 0x000000, fog: [5, 17], ambient: [0xa9b4c4, 0x7a4a42, 2.6], start: [0, 0, 0], bounds: [-99, 99, -99, 99], exposure: 1.7 })
  game.canMove = game.canLook = false
  // Looking down the shaft: everything rises towards you and past.
  game.pitch = -1.12
  game.tape = .22
  game.point([0, 0, 0], 0xffd9b8, 16, 16)
  game.point([0, -6, -1], 0x8fb0e8, 14, 9)
  const random = seeded(3003)
  const drifting: { object: THREE.Object3D; speed: number; spin: THREE.Vector3 }[] = []
  const eyes: Eye[] = []
  const hearts: Heart[] = []
  const add = (object: THREE.Object3D, size = 1) => {
    const angle = random() * Math.PI * 2
    const radius = 1.1 + random() * 3.1
    object.position.set(Math.sin(angle) * radius, -11 + random() * 13, Math.cos(angle) * radius)
    object.scale.multiplyScalar(size)
    drifting.push({ object, speed: 1 + random() * 1.1, spin: new THREE.Vector3(random() - .5, random() - .5, random() - .5) })
  }
  for (const name of ['Room_CRT_TV_90s', 'WALLCLOCK', 'WALLCLOCK', 'Bed_01', 'POLTRONA', 'BOOK', 'BOOK_B', 'RADIO', 'DESKLAMP', 'Rocking_Chair_01', 'TVREMOTE', 'Doll_01', 'WALLCLOCK', 'Prop_CRT_SecurityMonitor', 'NIGHTSTAND', 'Prop_Payphone']) add(game.model(name, [0, 0, 0], random() * 6), name.includes('CLOCK') || name === 'TVREMOTE' ? 1.7 : .9)
  for (let i = 0; i < 6; i++) add(phone(game, [0, 0, 0], artTexture(memory.items[i % memory.items.length].id, i % 3 === 2 ? 'eyes' : 'none')), 2.4)
  for (let i = 0; i < 7; i++) add(rumpled(game, [0, 0, 0], .3, .4, .06, game.texture(i % 2 ? 'T_LabNotes' : 'T_Paper'), i + 60))
  for (let i = 0; i < 7; i++) { const eye = new Eye(game, [0, 0, 0], .18 + random() * .3, [0, 0, 1], 60 + i); eyes.push(eye); add(eye.group) }
  for (let i = 0; i < 4; i++) {
    const heart = new Heart(game, [0, 0, 0], 1.5 + i * .2, i, .8)
    heart.veins.forEach(vein => { vein.visible = false })
    hearts.push(heart)
    add(heart.group)
  }
  game.every(dt => {
    for (const { object, speed, spin } of drifting) {
      object.position.y += dt * speed
      if (object.position.y > 2) object.position.y -= 13
      object.rotation.x += spin.x * dt
      object.rotation.z += spin.z * dt
    }
    for (const eye of eyes) eye.update(game, game.camera.position)
    for (const heart of hearts) heart.update(dt)
    game.yaw += dt * (game.calm ? .02 : .1)
    if (!game.calm) game.roll = Math.sin(game.time * .2) * .25
  })
  game.audio.scene()
  game.audio.play('amb_void', { volume: .55, loop: true, fade: 2 })
  game.audio.play('wind', { volume: 1, loop: true, fade: 1 })
  const beat = game.audio.play('heartbeat', { volume: .35, loop: true, rate: .8 })

  const line = async (text: string, seconds: number, className = '') => {
    game.title(text, className)
    await game.wait(seconds)
    game.title(null)
    await game.wait(.45)
  }
  await game.skippable((async () => {
    await game.fade(0, 1.5)
    for (const fact of factsFrom(memory, game)) await line(fact, 2.5, 'fact')
    await line('It began with five more minutes.', 2.8)
    await line('Five minutes became hours.', 2.6)
    await line('You taught it what you loved.', 2.6)
    await line('It learned what kept you here.', 2.9)
    beat.stop(1)
    await line('Breaking the cycle is not something you do once.', 3.3)
    await line('It is something you choose every day.', 3.4)
    await line('SESSION TERMINATED\nENGAGEMENT LOST\nRETENTION FAILED\nRECALCULATING RECOMMENDATIONS', 3.4, 'status')
    for (const [role, names] of CREDITS) await line(`${role}\n${names}`, 2.7, 'credit')
  })())
  game.title(null)
  game.black(1)
  game.audio.scene(.03)
  game.audio.thud(1)
  await game.wait(1.3)
}
