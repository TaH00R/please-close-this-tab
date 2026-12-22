import * as THREE from 'three'
import { seeded } from '../../art'
import { eyeLevel, type Game, type Vec3 } from '../engine'
import type { Recall } from '../memory'
import { labelTexture } from '../textures'
import { artTexture, bloodDrips, Eye, phone } from '../things'

const W = 2.3
const D = 3.2
const H = 2.45

export async function eyesAct(game: Game, memory: Recall) {
  document.title = 'It sees you.'
  game.audio.scene()
  game.begin({ background: 0x020303, fog: [2.5, 9], ambient: [0x5d6b66, 0x2a1c18, .55], start: eyeLevel(0, 2.55), bounds: [-W, W, -D, D], surface: 'concrete', exposure: 1.9, tint: 0xf0f4e6 })
  game.tape = .3
  const wall = game.texture('01_concrete_slime')
  game.shell([-W, W, -D, D], H, game.texture('T_Concrete'), wall, game.texture('07_ceiling_tiles_stained'), 1.5, [0x8c8c80, 0x9a988c, 0x77756a])

  // One hanging bulb over one phone.
  const bulb = game.model('Light_Bulb_Hanging_01', [0, H, -1.1])
  const lamp = game.spot([0, 1.72, -1.1], [0, 0, -1.1], 0xffd9a0, 16, 1.15)
  const spill = game.point([0, 1.75, -1.1], 0xffcf94, 1.7, 5)
  game.box([0, 1.74, -1.1], [.07, .09, .07], game.glow({ color: 0xffe9bf }))
  game.every(() => {
    const swing = game.calm ? 0 : Math.round(Math.sin(game.time * 1.3) * 5) / 5 * .05
    bulb.rotation.z = swing
    lamp.target.position.x = swing * 6
    spill.position.x = lamp.position.x = swing * -.8
  })
  const table = game.model('Room_Kotatsu_Table', [0, 0, -1.1], 0, .72)
  table.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    if (object.material instanceof THREE.MeshLambertMaterial) {
      const material = game.lambert({ map: object.material.map, color: 0xb0a28a })
      object.material = material
    }
  })
  game.solid(-.6, .6, -1.65, -.55)
  const screen = labelTexture(['1 NEW', 'POST'], { width: 48, height: 96, paper: '#dfe9ef', ink: '#1a2430', font: 14 })
  const handset = phone(game, [0, .33, -1.02], screen)
  handset.rotation.y = .4
  const glow = game.point([0, .55, -1.02], 0xa9ccff, .7, 2)

  // The archive: two monitors replaying what the desktop really recorded.
  for (const [index, x] of [-1.72, 1.72].entries()) {
    const item = memory.items[index]
    game.model('NIGHTSTAND', [x, 0, -2.75], 0)
    game.model('Prop_CRT_SecurityMonitor', [x, .56, -2.75], x < 0 ? .4 : -.4, .95)
    const picture = game.panel([x - Math.sign(x) * .085, .855, -2.54], .31, .27, x < 0 ? .4 : -.4, game.glow({ map: artTexture(item.id, 'none'), color: 0x9fb8b4 }))
    game.solid(x - .3, x + .3, -3, -2.5)
    let told = false
    game.every(() => {
      picture.position.y = .855 + (game.time % 3 < .08 && !game.calm ? .012 : 0)
      if (!told && game.distance(picture) < 1.5 && game.facing(picture) > .8) {
        told = true
        void game.say(item.line, undefined, 'eye')
      }
    })
  }

  // Eyes in every surface.
  const random = seeded(2212)
  const eyes: Eye[] = []
  const dripping: Vec3[] = []
  const taken: THREE.Vector3[] = []
  const surfaces: { normal: Vec3; at: (u: number, v: number) => Vec3; chance: number }[] = [
    { normal: [0, 0, 1], at: (u, v) => [u * W * .92, .4 + v * 1.8, -D], chance: 9 },
    { normal: [0, 0, -1], at: (u, v) => [u * W * .92, .4 + v * 1.8, D], chance: 6 },
    { normal: [1, 0, 0], at: (u, v) => [-W, .3 + v * 1.95, u * D * .93], chance: 10 },
    { normal: [-1, 0, 0], at: (u, v) => [W, .3 + v * 1.95, u * D * .93], chance: 10 },
    { normal: [0, -1, 0], at: (u, v) => [u * W * .9, H, (v * 2 - 1) * D * .9], chance: 7 },
    { normal: [0, 1, 0], at: (u, v) => [u * W * .9, 0, (v * 2 - 1) * D * .9], chance: 4 },
  ]
  let seed = 1
  for (const surface of surfaces) for (let i = 0; i < surface.chance; i++) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const at = surface.at(random() * 2 - 1, random())
      const radius = surface.normal[1] === 1 ? .1 + random() * .05 : .1 + random() ** 2 * .27
      const point = new THREE.Vector3(...at)
      if (taken.some(other => other.distanceTo(point) < radius + .42)) continue
      if (surface.normal[1] !== 0 && Math.hypot(at[0], at[2] + 1.1) < 1.05) continue
      if (surface.normal[1] === 1 && Math.abs(at[0]) < .6) continue
      taken.push(point)
      const eye = new Eye(game, at, radius, surface.normal, seed++)
      eye.open = .35 + random() * .4
      eyes.push(eye)
      if (surface.normal[1] === 0 && random() > .35) {
        const n = surface.normal
        if (at[1] > .6 && dripping.length < 10) dripping.push([at[0] + n[0] * radius * .45, at[1] - radius * .8, at[2] + n[2] * radius * .45])
        game.decal([at[0] + n[0] * .012, at[1] - radius - .3, at[2] + n[2] * .012], radius * 1.3, .75, Math.atan2(n[0], n[2]), game.texture('T_BloodTrail'), .8)
      }
      break
    }
  }
  bloodDrips(game, dripping, 91)
  game.decal([.9, .012, .6], 1.1, 1.1, 'floor', game.texture('T_BloodPool'), .75)
  game.decal([-1.74, .013, -2.1], .88, 1.3, 'floor', game.texture('T_BloodPool'), .65)
  game.decal([1.86, .014, 1.45], .71, .48, 'floor', game.texture('T_BloodPool'), .55)
  game.decal([-W + .012, 1.2, 1.4], 1, 1, Math.PI / 2, game.texture('T_Handprints'), .8)

  // One socket looks down even when the rest turn together.
  const reluctant = eyes[0]
  const averted = reluctant.group.position.clone().add(new THREE.Vector3(.65, -1, 1))
  reluctant.locked = true
  const look = new THREE.Vector3()
  let lookAt: Vec3 | null = null
  game.every(() => {
    for (const eye of eyes) {
      if (eye === reluctant) {
        eye.open = game.facing(eye.group) > .94 ? 0 : .45
        eye.update(game, averted)
        continue
      }
      // They mind being stared at.
      if (!eye.locked) eye.open = game.facing(eye.group) > .985 && game.distance(eye.group) < 2.6 ? .04 : .55
      eye.update(game, lookAt ? look.set(...lookAt) : game.camera.position)
    }
  })

  const ambience = game.audio.play('amb_eyes', { volume: .5, loop: true, fade: 2 })
  const drips = game.audio.play('drips', { volume: .5, loop: true, pan: -.5 })
  const buzz = game.audio.play('buzz', { volume: .35, loop: true })
  let laughs = 0
  let nextLaugh = game.time + 4
  let answered = false
  let nextRing = game.time + 1.5
  game.every(() => {
    if (answered) return
    if (game.time > nextRing) { nextRing = game.time + 2.6; game.audio.ring() }
    if (game.time > nextLaugh) {
      nextLaugh = game.time + 5 + random() * 3
      const eye = eyes[laughs++ % eyes.length]
      const direction = eye.group.position.clone().sub(game.position).normalize()
      const pan = direction.dot(new THREE.Vector3(Math.cos(game.yaw), 0, -Math.sin(game.yaw)))
      game.audio.play('distort', { volume: .27, pan,  rate: .72, lowpass: 900, offset: (laughs * 3.1) % 12, duration: 4 })
    }
  })

  await game.fade(0, 1.2)
  void game.say(memory.visits > 0 ? 'This room. I have been in this room before.' : 'This is not my room.')
  game.task('Answer the phone.', 'It is on the table, under the light.')

  await new Promise<void>(resolve => {
    const stop = game.interact({ id: 'phone', label: 'Answer', at: [0, .4, -1.02], reach: 1.85, use: () => { stop(); resolve() } })
  })

  // Silence first. Then they all look at something else.
  answered = true
  ambience.stop(); drips.stop(); buzz.stop()
  game.task(null)
  game.hush()
  game.canMove = false
  game.audio.tick()
  for (const eye of eyes) { eye.locked = true; eye.open = 1 }
  glow.intensity = 1.6
  await game.turnTo(handset, .5)
  await game.wait(1.3)
  await game.say('...hello?', 1.5)
  await game.say('We were starting to think you had closed us.', 3, 'eye')
  const giant = new Eye(game, [0, 1.3, D + .75], 1.5, [0, 0, -1], 5)
  giant.group.rotation.z = .1
  giant.locked = true
  giant.open = .15
  game.every(() => giant.update(game, game.camera.position))
  lookAt = [0, 1.3, D]
  game.audio.play('creak_floor_1', { volume: .9, pan: .4 })
  const upward = game.spot([.7, .3, .4], [0, 1.4, D], 0xffc79a, 0, .9, false)
  await game.wait(1.3)
  upward.intensity = 13
  game.canLook = true
  await game.say('They are not looking at you.', 2.6, 'note')
  const limit = game.time + 4.5
  giant.open = 1
  await game.until(() => game.facing(giant.group) > .72 || game.time > limit)
  game.canLook = false
  if (game.calm) {
    game.audio.thud(.4)
    await game.fade(1, 1.4)
    return
  }
  if (game.facing(giant.group) <= .72) await game.turnTo([0, 1.45, D], .35)
  await game.wait(.55)
  game.audio.play('scare_a', { volume: 1.1 })
  game.audio.play('scream', { volume: .5, rate: .8, duration: 1.1 })
  game.tape = 1
  giant.dilation = 1.9
  const from = giant.group.position.z
  const start = game.time
  game.every(() => { giant.group.position.z = from + (game.position.z + .55 - from) * Math.min(1, Math.floor((game.time - start) / .42 * 5) / 5) })
  await game.wait(.62)
  game.black(1)
  game.audio.scene(.02)
  await game.wait(1.6)
}
