import * as THREE from 'three'
import type { Corruption } from '../../art'
import type { PuzzleConfig } from '../../ai/contract'
import { encounters, offerFeed } from '../encounters'
import { eyeLevel, type Game, type Vec3 } from '../engine'
import type { MemoryItem, Recall } from '../memory'
import { labelTexture } from '../textures'
import { switchClue } from './clue'
import { artTexture, bloodDrips, Eye, fleshMap, Heart, tube } from '../things'

const R = 4.5
const H = 3.3
const NODES = ['LIKE', 'COMMENT', 'SHARE']
const SWITCHES = ['ALERTS', 'FEED', 'AUTOPLAY']

/** Local coordinates at a station: x to the side, z towards the middle of the room. */
interface Station {
  index: number
  angle: number
  item: MemoryItem
  heart: Heart
  place: (x: number, y: number, z: number) => Vec3
  yaw: number
  solved: boolean
  fails: number
  hint: string
  clue: string
  fail: (line: string) => void
  finish: () => void
}

function sign(game: Game, station: Station, lines: string[], x: number, y: number, z: number, width = .8, height = .4) {
  // The paper is atmosphere at this resolution; the same words appear in the task line when close.
  station.clue = lines.join(' ')
  const mesh = game.panel(station.place(x, y, z), width, height, station.yaw,
    game.lambert({ map: labelTexture(lines, { width: 112, height: Math.round(112 * height / width), font: 11 }), emissive: 0x55503f, emissiveIntensity: .8 }))
  mesh.rotation.z = (station.index % 2 ? 1 : -1) * .03
  return mesh
}

function matchPuzzle(game: Game, station: Station) {
  const kinds: Corruption[] = ['eyes', 'mouth', 'smear']
  kinds.splice((station.index * 2 + station.item.id.length) % 4, 0, 'none')
  station.hint = 'Look for the picture with nothing added and nothing smeared.'
  sign(game, station, ['Three were altered.', 'Take the one', 'nobody touched.'], 0, .72, .32, .78, .36)
  kinds.forEach((kind, i) => {
    const x = (i - 1.5) * .56
    const frame = game.panel(station.place(x, 1.28, .3), .5, .375, station.yaw, game.lambert({ map: artTexture(station.item.id, kind), emissive: 0x404040, emissiveMap: artTexture(station.item.id, kind) }))
    const stop = game.interact({
      id: `match-${kind}`, label: 'Take this one', at: frame, reach: 2.4, enabled: () => !station.solved,
      use: () => {
        if (kind === 'none') { station.finish(); return }
        frame.visible = false
        stop()
        station.fail('That one looked back.')
      },
    })
  })
}

function sequencePuzzle(game: Game, station: Station, order: number[]) {
  const names = order.map(index => NODES[index])
  let done = 0
  station.hint = `Cut ${names.join(', then ')}.`
  sign(game, station, [`First ${names[0]}.`, `Then ${names[1]}.`, `${names[2]} last.`], 0, .74, .35, .74, .38)
  const skin = game.lambert({ map: fleshMap(), color: 0xc08478, emissive: 0x200505 })
  const cords: THREE.Mesh[] = []
  NODES.forEach((name, i) => {
    const x = (i - 1) * .55
    const knot = game.mesh(new THREE.IcosahedronGeometry(.095, 1), skin, station.place(x, 1.2, .25))
    knot.scale.y = 1.35
    cords.push(tube(game, [station.place(x, 1.24, .25), station.place(x * .8, 1.55, .12), station.place(x * .2, 1.72, 0)], .02, skin))
    game.panel(station.place(x, 1.01, .3), .36, .11, station.yaw, game.lambert({ map: labelTexture([name], { width: 46, height: 14, font: 11 }), emissive: 0x55503f }))
    game.interact({
      id: `sequence-${i}`, label: `Cut ${name}`, at: knot, reach: 2.3,
      enabled: () => !station.solved && knot.visible,
      use: () => {
        if (order[done] !== i) { station.fail('It tightened. Wrong one.'); return }
        done++
        knot.visible = cords[i].visible = false
        game.progressed()
        game.audio.play('drip_1', { volume: 1.4, rate: .6 })
        if (done === 3) station.finish()
      },
    })
  })
}

function timingPuzzle(game: Game, station: Station) {
  station.hint = 'Wait for the thump, then cut. It clenches and glows on every beat.'
  sign(game, station, ['Cut it while', 'it is clenched.'], 0, .78, .3, .74, .34)
  let last = 0
  game.every(() => {
    if (station.solved) return
    // An audible count-in for the beat, only when close.
    if (station.heart.beat > .5 && last <= .5 && game.distance(station.heart.group) < 2.6) game.audio.thud(.45)
    last = station.heart.beat
  })
  game.interact({
    id: 'timing', label: 'Cut', at: station.heart.group, reach: 2.5, enabled: () => !station.solved,
    use: () => {
      // Each miss widens the window; from the third on, any cut lands.
      if (station.heart.beat > .24 - station.fails * .1 || station.fails >= 3) station.finish()
      else station.fail('Too soft. The blade slid off.')
    },
  })
}

function logicPuzzle(game: Game, station: Station, solution: boolean[]) {
  const state = solution.map((on, i) => i === station.index % 3 ? !on : on === (i % 2 === 0))
  if (state.every((on, i) => on === solution[i])) state[0] = !state[0]
  station.hint = SWITCHES.map((name, i) => `${name} ${solution[i] ? 'on' : 'off'}`).join(', ') + '. Then cut it.'
  sign(game, station, switchClue(solution), 0, .68, .36, .98, .36)
  SWITCHES.forEach((name, i) => {
    const x = (i - 1) * .52
    game.box(station.place(x, 1.18, .2), [.2, .28, .09], game.lambert({ map: game.texture('T_MetalRust') })).rotation.y = station.yaw
    const lever = game.box(station.place(x, 1.18, .28), [.05, .15, .06], game.lambert({ color: 0xc9bfa2 }))
    lever.rotation.y = station.yaw
    const lamp = game.box(station.place(x, 1.36, .22), [.06, .05, .05], game.glow({ color: 0xffffff }))
    lamp.rotation.y = station.yaw
    game.panel(station.place(x, .97, .28), .4, .11, station.yaw, game.lambert({ map: labelTexture([name], { width: 52, height: 14, font: 11 }), emissive: 0x55503f }))
    const show = () => {
      lever.position.y = state[i] ? 1.23 : 1.13
      ;(lamp.material as THREE.MeshBasicMaterial).color.set(state[i] ? 0x9fd67c : 0x5a1512)
    }
    show()
    const interaction = {
      id: `switch-${i}`, label: '', at: lever, reach: 2.3, enabled: () => !station.solved,
      use: () => { state[i] = !state[i]; interaction.label = text(); game.audio.play('door_locked', { volume: .5, rate: 1.7, duration: .25 }); show() },
    }
    const text = () => `${name}: ${state[i] ? 'on' : 'off'} · flip`
    interaction.label = text()
    game.interact(interaction)
  })
  game.interact({
    id: 'logic', label: 'Cut', at: station.heart.group, reach: 2.6, enabled: () => !station.solved,
    use: () => {
      if (state.every((on, i) => on === solution[i])) station.finish()
      else station.fail('Still connected to something.')
    },
  })
}

function refusalPuzzle(game: Game, station: Station, memory: Recall) {
  station.hint = 'It will ask you to keep it. You can always say no.'
  sign(game, station, ['It will ask', 'you to stay.'], 0, .8, .3, .74, .34)
  let kept = false
  game.interact({
    id: 'refusal', label: 'Cut', at: station.heart.group, reach: 2.5, enabled: () => !station.solved,
    use: () => void (async () => {
      const first = await game.choose('Not this one. This is the one that waits up for you.', ['Then I will leave it', 'I am cutting it'])
      if (first === 0) {
        void game.say(kept ? 'It is still beating. It will ask again.' : 'It beat faster. It was glad.')
        kept = true
        return
      }
      const line = memory.opened('tomorrow') ? 'You wrote "tomorrow" down. So do it tomorrow.' : 'Five more minutes. Then you can be good.'
      if (await offerFeed(game, 0, line, station.item.id)) return
      station.finish()
    })(),
  })
}

export async function heartsAct(game: Game, memory: Recall, config: PuzzleConfig) {
  document.title = "Don't leave yet."
  game.begin({ background: 0x080303, fog: [2.8, 12], ambient: [0x9a8376, 0x412d29, 1.25], start: eyeLevel(0, 0), bounds: [-R, R, -R, R], surface: 'concrete', exposure: 1.9 })
  game.tape = .16
  const flesh = fleshMap()
  game.shell([-R, R, -R, R], H, game.texture('03_metal_blood_smear'), flesh, flesh, 2.3, [0x6b5148, 0x9a7a70, 0x6d524c])

  // Ribs and cables, so the box does not read as a box.
  const gristle = game.lambert({ map: flesh, color: 0x7d5a50 })
  const cable = game.lambert({ color: 0x141313 })
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + .31
    const [x, z] = [Math.sin(a), Math.cos(a)]
    tube(game, [[x * 4.5, 0, z * 4.5], [x * 4.15, 1.4, z * 4.15], [x * 3.4, 2.75, z * 3.4], [x * 1.7, 3.2, z * 1.7], [0, 3.3, 0]], .13 + (i % 3) * .05, gristle, undefined, 9)
    if (i % 2) tube(game, [[x * 3.9, 3.3, z * 3.9], [x * 2.6, 2.4 + (i % 3) * .2, z * 2.8], [x * -.6, 3.3, z * -.4]], .022, cable)
  }
  game.decal([.3, .012, .5], 1.6, 1.6, 'floor', game.texture('T_BloodPool'), .8)
  game.spot([0, H - .1, 0], [0, 0, 0], 0xffb38a, 9, 1.2)
  const lantern = game.point([0, 1.5, 0], 0xffc9a0, 1.8, 5)
  game.every(() => { lantern.position.copy(game.position) })

  // The one that supervises. The director may move it.
  const anchors: { at: Vec3; normal: Vec3 }[] = [
    { at: [0, H + .3, 0], normal: [0, -1, 0] }, { at: [-R - .2, 2, 0], normal: [1, 0, 0] },
    { at: [0, 2, -R - .2], normal: [0, 0, 1] }, { at: [R + .2, 2, 0], normal: [-1, 0, 0] },
  ]
  const watchers = anchors.map(({ at, normal }, i) => {
    const eye = new Eye(game, at, .85, normal, 20 + i)
    eye.group.visible = i === 0
    return eye
  })
  let away = false
  game.every(() => { for (const eye of watchers) { eye.open = away ? 0 : .7; if (eye.group.visible) eye.update(game, game.camera.position) } })

  game.audio.scene()
  const ambience = game.audio.play('amb_hearts', { volume: .42, loop: true, fade: 1.5 })
  const beat = game.audio.play('heartbeat', { volume: 1, loop: true })
  game.audio.play('drips', { volume: .3, loop: true, rate: .7 })

  // Above the gap behind the spawn. This one has no station or severable connection.
  const engine = new Heart(game, [0, 2.88, 3.92], 3.33, 0, H)
  engine.group.rotation.y = Math.PI
  engine.group.scale.set(.8, 1, .8)
  const tag = game.panel([0, 2.46, 3.84], .69, .16, Math.PI,
    game.lambert({ map: labelTexture(['RECOMMENDATIONS'], { height: 28, font: 12 }), emissive: 0x211913 }))
  game.every(dt => {
    tag.visible = game.distance(engine.group) < 2.4
    engine.update(dt)
  })

  const lights: THREE.PointLight[] = []
  let solved = 0
  const stations = config.order.map((template, index): Station => {
    const angle = index / 5 * Math.PI * 2
    const [dx, dz] = [Math.sin(angle), -Math.cos(angle)]
    const place = (x: number, y: number, z: number): Vec3 => [dx * (3.2 - z) - dz * x, y, dz * (3.2 - z) + dx * x]
    const item = memory.items[index % memory.items.length]
    const heart = new Heart(game, place(0, 1.92, 0), template === 'timing' ? config.pulseMs / 1000 : 1.7 + index * .13, index * .37, H)
    heart.group.rotation.y = -angle
    const [stainX, , stainZ] = place(.12, 0, .16)
    game.decal([stainX, .013, stainZ], .9, .63, 'floor', game.texture('T_BloodPool'), .63)
    const light = game.point(place(0, 2.1, 1), 0xe4b394, 4.5, 4.6)
    lights.push(light)
    const [cx, , cz] = place(0, 0, -.15)
    game.solid(cx - .55, cx + .55, cz - .55, cz + .55)
    game.every(dt => heart.update(dt))
    if (template !== 'match') {
      const map = artTexture(item.id)
      game.panel(place(-1.02, 1.62, .1), .46, .345, -angle, game.lambert({ map, emissive: 0x4a4a4a, emissiveMap: map })).rotation.z = .05
    }
    const station: Station = {
      index, angle, item, heart, place, yaw: -angle, solved: false, fails: 0, hint: '', clue: '',
      fail(line) {
        this.fails++
        game.audio.play('stinger_low_boom', { volume: .5, rate: 1.4, duration: 1.4 })
        void game.say(line).then(() => { if (!this.solved && this.fails >= 2) void game.say(this.hint, undefined, 'note') })
      },
      finish() {
        if (this.solved) return
        this.solved = true
        solved++
        heart.sever()
        light.intensity = .35
        game.progressed()
        game.session.record({ type: 'puzzle', id: item.id, action: 'unlike' })
        game.audio.play('squelch', { volume: 1.6, rate: .8 })
        game.audio.thud(.7)
        beat.volume(1 - solved * .19)
        ambience.volume(.42 - solved * .06)
        const [x, , z] = place(0, 0, .35)
        game.decal([x, .014 + index * .001, z], .9, .9, 'floor', game.texture('T_BloodPool'))
        void game.say(item.line, undefined, 'eye')
      },
    }
    if (template === 'match') matchPuzzle(game, station)
    else if (template === 'sequence') sequencePuzzle(game, station, config.sequence)
    else if (template === 'timing') timingPuzzle(game, station)
    else if (template === 'logic') logicPuzzle(game, station, config.switches)
    else refusalPuzzle(game, station, memory)
    return station
  })

  bloodDrips(game, [[-.8, 3.1, -1.2], [1.2, 2.9, .9], [-2.7, 2.8, .5], [2.6, 2.8, -1.5]], 124)
  let shown = ''
  const readLabels = () => {
    const near = stations.find(station => !station.solved && game.distance(station.heart.group) < 2.7 && game.facing(station.heart.group) > .7)
    const text = near?.clue ?? (solved < 5 ? 'Each one is held differently. Walk up and read the label.' : '')
    if (`${solved}${text}` === shown) return
    shown = `${solved}${text}`
    game.task(`Cut the hearts out. ${solved}/5`, text)
  }

  const calm = encounters(game, 0, {
    lights,
    relocate: index => watchers.forEach((eye, i) => { eye.group.visible = i === index }),
    retreat: value => { away = value },
    hint: () => stations.filter(station => !station.solved).sort((a, b) => game.distance(a.heart.group) - game.distance(b.heart.group))[0]?.hint ?? '',
  })

  await game.fade(0, .8)
  game.every(readLabels)
  void game.say('Every heart I gave away. It kept them warm.')
  await game.until(() => solved === 5 && !game.busy)
  calm()
  game.session.record({ type: 'puzzle', id: 'likes', action: 'complete' })
  game.ai.stageChanged(1)
  beat.stop(.1)
  ambience.stop(.4)
  for (const eye of watchers) { eye.locked = true; eye.open = 1 }
  await game.wait(2.6)
  await game.say('That is all right. You will grow more.', 3, 'eye')
  game.black(1)
  game.audio.scene(.02)
  await game.wait(1.4)
}
