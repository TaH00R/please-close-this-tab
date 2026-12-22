import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { systems } from '../../room/puzzles'
import { artUrl } from '../../art'
import { encounters } from '../encounters'
import { eyeLevel, type Game, type Vec3 } from '../engine'
import type { Recall } from '../memory'
import { grimeTexture, labelTexture, nightWindowTexture } from '../textures'
import { artTexture, Eye, figure, Person, phone, rumpled } from '../things'

const X = 2.7
const Z = 3
const H = 2.45
type Kind = 'trash' | 'clothes' | 'paper'

export async function apartmentAct(game: Game, memory: Recall) {
  document.title = 'Remember tomorrow?'
  game.begin({ background: 0x050607, fog: [4, 13], ambient: [0x8d8f7c, 0x3a2f24, .62], start: eyeLevel(-1.35, -1.2), yaw: -Math.PI / 2, bounds: [-X, X, -Z, Z], surface: 'wood', exposure: 1.55, saturation: .78 })
  game.shell([-X, X, -Z, Z], H, game.texture('04_floorboards_dark'), game.texture('T_Wallpaper'), game.texture('07_ceiling_tiles_stained'), 1.25, [0xb8a99a, 0xb5ab90, 0x8f8a7a])
  const wood = game.lambert({ map: game.texture('T_WoodDark') })
  for (const [at, size] of [[[0, .06, -Z + .02], [X * 2, .12, .04]], [[0, .06, Z - .02], [X * 2, .12, .04]], [[-X + .02, .06, 0], [.04, .12, Z * 2]], [[X - .02, .06, 0], [.04, .12, Z * 2]]] as [Vec3, Vec3][]) game.box(at, size, wood)
  game.decal([-X + .012, 1.75, .9], 1.1, 1.1, Math.PI / 2, game.texture('06_wallpaper_yellow_mold'), .55)

  // Sleeping corner.
  game.model('Bed_01', [-2.15, 0, -1.9], 0, 1)
  game.solid(-2.7, -1.65, -2.95, -.88)
  rumpled(game, [-2.12, .56, -1.6], .95, 1.2, .12, game.texture('T_Quilt') ?? game.texture('T_Sheet'), 31, 0x8f8a84)
  game.model('NIGHTSTAND', [-2.42, 0, -.55], Math.PI / 2)
  game.solid(-2.7, -2.2, -.85, -.25)
  const radio = game.model('RADIO', [-2.45, .56, -.62], Math.PI / 2, .8)
  game.model('BOOK_B', [-2.38, .56, -.38], 1.2, .9)

  // The desk, where the evening went.
  game.box([1.55, .72, -2.6], [1.7, .06, .72], game.lambert({ map: game.texture('T_WoodLight'), color: 0xa08d78 }))
  for (const x of [.76, 2.34]) game.box([x, .35, -2.6], [.06, .7, .66], wood)
  game.solid(.7, 2.4, -3, -2.2)
  game.model('Prop_CRT_SecurityMonitor', [1.5, .75, -2.68], 0, 1)
  const feedMap = artTexture(memory.items[0].id)
  const screenMaterial = game.glow({ map: feedMap, color: 0xb9c4c8 })
  game.panel([1.488, 1.045, -2.472], .35, .29, 0, screenMaterial)
  const screenLight = game.point([1.5, 1.05, -2.05], 0x93b9e6, 2.6, 4)
  game.model('DESKLAMP', [2.15, .75, -2.65], -.5)
  game.model('BOOK', [.95, .75, -2.72], .2)
  game.model('BOOK_C', [1.02, .75, -2.7], .35)
  game.model('Rocking_Chair_01', [1.35, 0, -1.72], Math.PI + .5, .92)
  const removeChair = game.solid(1.1, 1.6, -1.95, -1.5)
  const cable = game.lambert({ color: 0x15130f })
  for (let i = 0; i < 4; i++) {
    const wire = game.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.4, .7, -2.9], [1.2 + i * .1, .02, -2.6 + i * .1], [.7 + i * .3, .02, -2.1 - i * .15], [2.6, .02, -2.5 + i * .2]].map(p => new THREE.Vector3(...p))), 12, .012, 4), cable)
    wire.castShadow = false
  }

  // Window onto the street.
  const night = game.panel([-.55, 1.45, -Z + .015], 1.25, .95, 0, game.glow({ map: nightWindowTexture(), color: 0xffffff, fog: false }))
  for (const [x, w, h] of [[-1.2, .07, 1.06], [.1, .07, 1.06], [-.55, .04, .95]]) game.box([x, 1.45, -Z + .05], [w, h, .07], wood)
  for (const y of [.95, 1.95]) game.box([-.55, y, -Z + .05], [1.37, .07, .09], wood)
  for (const x of [-1.33, .24]) {
    const curtain = game.panel([x, 1.35, -Z + .13], .38, 1.55, 0, game.lambert({ map: game.texture('T_Curtain'), color: 0x9b9c80, side: THREE.DoubleSide }))
    curtain.castShadow = true
  }
  const moon = game.point([-.55, 1.5, -2.5], 0x6f8fc4, 1.5, 4)

  // Living end.
  game.model('RUG', [-.75, .005, 1.35], .08, .95)
  game.model('Room_Kotatsu_Table', [-.95, 0, 1.4], 0, .66)
  game.solid(-1.45, -.45, .95, 1.85)
  game.model('POLTRONA', [-2.15, 0, 1.45], Math.PI / 2, .95)
  game.solid(-2.7, -1.72, 1, 1.9)
  const tv = game.model('CRTTV', [.35, .3, 2.68], Math.PI, .85)
  game.box([.35, .15, 2.68], [.75, .3, .45], wood)
  game.solid(-.05, .75, 2.4, 3)
  const tvScreen = game.panel([.35, .595, 2.445], .5, .36, Math.PI, game.glow({ map: game.texture('T_TVStatic'), color: 0x000000 }))
  game.model('Wardrobe_01', [2.36, 0, -.55], -Math.PI / 2)
  game.solid(2, 2.7, -1.1, 0)

  // Mirror. A real reflection, with somebody only it can see.
  const mirrorAt: Vec3 = [X - .035, 1.42, .95]
  const mirror = new Reflector(new THREE.PlaneGeometry(.72, 1.3), { textureWidth: 200, textureHeight: 360, color: 0xb4b9ae, clipBias: .002 })
  mirror.position.set(...mirrorAt)
  mirror.rotation.y = -Math.PI / 2
  mirror.getRenderTarget().texture.magFilter = THREE.NearestFilter
  game.scene.add(mirror)
  for (const [y, z, h, d] of [[.75, .95, .06, .84], [2.09, .95, .06, .84], [1.42, .55, 1.4, .06], [1.42, 1.35, 1.4, .06]]) game.box([X - .03, y, z], [.06, h, d], wood)
  const grime = game.panel([X - .045, 1.42, .95], .72, 1.3, -Math.PI / 2, new THREE.MeshBasicMaterial({ map: grimeTexture(8), transparent: true, opacity: .68, depthWrite: false }))
  grime.renderOrder = 2
  const self = new Person(game, [0, 0, 0], 0, 'tired', 1.7)
  self.pose('slump')
  self.root.visible = false
  // Shown only while the mirror draws, so the player never sees their own body.
  const reflect = mirror.onBeforeRender
  mirror.onBeforeRender = (...args) => {
    self.root.visible = true
    reflect.apply(mirror, args)
    self.root.visible = false
  }
  let follow = true
  let headDelay = 0
  game.every(dt => {
    if (follow) {
      self.root.position.set(game.position.x, 0, game.position.z)
      self.root.rotation.y = game.yaw + Math.PI
    }
    // The reflection's head arrives a moment after yours.
    headDelay += (game.pitch - headDelay) * Math.min(1, dt * 2.2)
    if (follow) self.nod(.21 - headDelay + (game.calm ? 0 : Math.sin(game.time * 2.1) * .025))
  })

  // Door, bin, basket, walls.
  const door = game.model('Door_Barricaded_01', [1.55, 0, Z - .09], Math.PI)
  const doorAt: Vec3 = [1.55, 1.1, Z - .1]
  game.box([-1.55, .2, 2.7], [.36, .4, .32], game.lambert({ map: game.texture('T_MetalDark') }))
  const binAt: Vec3 = [-1.55, .42, 2.7]
  game.solid(-1.75, -1.35, 2.5, 2.9)
  const basket = game.mesh(new THREE.CylinderGeometry(.27, .22, .46, 9, 1, true), game.lambert({ map: game.texture('T_Burlap'), side: THREE.DoubleSide }), [2.3, .23, 2.05])
  game.solid(2.05, 2.55, 1.8, 2.3)
  const clock = game.model('WALLCLOCK', [.72, 1.8, -Z + .02])
  if (!clock.children.length) {
    const display = labelTexture(['3:33 AM'], { width: 72, height: 24, paper: '#181710', ink: '#be734f' })
    game.panel([.72, 1.95, -Z + .02], .36, .12, 0, game.glow({ map: display }))
  }
  for (const [name, x, y, turn, z, w, h] of [['T_Polaroid', X - .012, 1.55, -1, 1.9, .2, .24], ['T_HaveYouSeen', -X + .012, 1.5, 1, .35, .34, .46], ['T_FamilyPhoto', -X + .012, 1.45, 1, 2.3, .32, .28]] as [string, number, number, number, number, number, number][]) {
    game.decal([x, y, z], w, h, turn * Math.PI / 2, game.texture(name))
  }
  const fan = game.model('CEILINGFAN', [0, H, .1], 0, .95)
  const blades = fan.getObjectByName('CEILINGFAN_BLADES')
  game.every(dt => { if (blades) blades.rotateY(dt * (game.calm ? .4 : 1.6)) })
  const lamp = game.spot([0, 2.05, .1], [0, 0, .12], 0xffd6a1, 11, 1.38)
  const fill = game.point([0, 1.9, .1], 0xffcf9a, 1.6, 5.5)
  game.model('Lamp_Floor_01', [-2.35, 0, 2.55], 0, .9)
  const corner = game.point([-2.3, 1.35, 2.45], 0xffb876, 0, 3.5)

  // Neglect.
  type Clutter = { id: string; kind: Kind; label: string; line: string; at: Vec3; object: THREE.Object3D }
  const can = (at: Vec3, tip: number) => {
    const mesh = game.mesh(new THREE.CylinderGeometry(.033, .033, .12, 8), game.lambert({ map: game.texture('T_CanLabel') }), at)
    mesh.rotation.z = tip
    return mesh
  }
  const paper = (at: Vec3, map: string, turn: number) => {
    const group = new THREE.Group()
    for (let i = 0; i < 3; i++) {
      const sheet = game.mesh(new THREE.PlaneGeometry(.22, .3), game.lambert({ map: game.texture(map), side: THREE.DoubleSide }), [i * .1 - .1, .006 + i * .005, (i % 2) * .13], group)
      sheet.rotation.set(-Math.PI / 2, 0, i * .8)
    }
    group.position.set(...at)
    group.rotation.y = turn
    game.scene.add(group)
    return group
  }
  const clutter: Clutter[] = [
    { id: 'can', kind: 'trash', label: 'an empty can', line: 'Another night at the desk.', at: [-.9, .36, 1.35], object: can([-.9, .345, 1.35], 0) },
    { id: 'wrapper', kind: 'trash', label: 'a food wrapper', line: 'Dinner. I think it was dinner.', at: [.55, .05, .7], object: rumpled(game, [.55, .01, .7], .26, .2, .07, game.texture('T_Chips'), 5) },
    { id: 'shirt', kind: 'clothes', label: 'a shirt', line: 'I was going to wear this on Monday. Which Monday?', at: [-1.15, .06, -.45], object: rumpled(game, [-1.15, .01, -.45], .55, .5, .1, game.texture('T_Shirts'), 9, 0xa39c92) },
    { id: 'socks', kind: 'clothes', label: 'yesterday\u2019s clothes', line: 'They still smell like the chair.', at: [1.55, .06, .75], object: rumpled(game, [1.55, .01, .75], .46, .42, .11, game.texture('T_Sheet'), 15, 0x55647a) },
    { id: 'draft', kind: 'paper', label: 'the assignment', line: memory.opened('assignment') ? 'I had this open tonight. I closed it.' : 'Due tomorrow. It has been due tomorrow for a while.', at: [.35, .04, -1.35], object: paper([.35, 0, -1.35], 'T_LabNotes', .4) },
    { id: 'notes', kind: 'paper', label: 'some notes', line: 'My handwriting stops halfway down the page.', at: [-.35, .04, 2.3], object: paper([-.35, 0, 2.3], 'T_Paper', 1.9) },
  ]
  const places: Record<Kind, { at: Vec3; label: string; where: string }> = {
    trash: { at: binAt, label: 'Throw it away', where: 'the bin by the back wall' },
    clothes: { at: [2.3, .45, 2.05], label: 'Drop it in the basket', where: 'the basket by the door' },
    paper: { at: [1.05, .8, -2.4], label: 'Put it on the desk', where: 'the desk' },
  }

  game.audio.scene()
  const ambience = game.audio.play('amb_room', { volume: .3, loop: true, fade: 3 })
  const buzz = game.audio.play('buzz', { volume: .4, loop: true })
  const breath = game.audio.play('breathing', { volume: .35, loop: true, rate: .85 })
  game.sway = .7
  await game.fade(0, 2)
  await game.say('My room.', 1.6)
  void game.say(memory.visits > 0 ? 'I cleaned it. I remember cleaning it.' : 'What time is it?')

  // ---- The mirror comes first.
  game.task('Look in the mirror.', 'On the wall, next to the wardrobe.')
  await new Promise<void>(resolve => {
    const stop = game.interact({ id: 'mirror', label: 'Look', at: mirrorAt, reach: 2.1, use: () => { stop(); resolve() } })
  })
  game.task(null)
  game.canMove = game.canLook = false
  game.position.set(1.5, game.position.y, .95)
  await game.turnTo([X, 1.5, .95], .5)
  buzz.volume(.05)
  const vanity = game.point([X - .5, 2, .95], 0xffe0b8, 1.5, 2.6)
  game.camera.fov = 42
  game.camera.updateProjectionMatrix()
  await game.wait(1)
  await game.say('That is me. That is what I look like now.', 3)
  await game.say('When did I last sleep?', 2)
  // You hold still. It does not.
  follow = false
  if (!game.calm) for (let i = 1; i <= 5; i++) { self.turnHead(0, i * .075); game.audio.tick(); await game.wait(.17) }
  await game.wait(1.1)
  if (!game.calm) {
    self.face('reflection')
    game.audio.play('stinger_low_boom', { volume: 1 })
    await game.wait(.42)
    lamp.intensity = fill.intensity = vanity.intensity = 0
    await game.wait(.5)
    self.face('tired')
    lamp.intensity = 11
    fill.intensity = 1.6
    vanity.intensity = 1.5
  }
  self.turnHead(0, 0)
  vanity.intensity = 0
  game.camera.fov = 66
  game.camera.updateProjectionMatrix()
  follow = true
  buzz.volume(.4)
  await game.say('No.', 1)
  game.canMove = game.canLook = true

  // After walking away, a second glance can catch the reflection back in the feed.
  const wrist = self.root.getObjectByName('handR')
  if (wrist) {
    let leftMirror = false
    const stopWatching = game.every(() => {
      if (!game.canMove || game.calm || game.busy) return
      if (game.facing(mirror) < .4) leftMirror = true
      if (!leftMirror || game.distance(mirror) > 1.85 || game.facing(mirror) < .95) return
      stopWatching()
      follow = false
      self.pose('phone')
      const post = artTexture(memory.items[0].id)
      post.wrapT = THREE.RepeatWrapping
      const hand = self.root.worldToLocal(wrist.getWorldPosition(new THREE.Vector3()))
      const handset = phone(game, [hand.x, hand.y + .06, hand.z], post, self.root)
      handset.rotation.x = -1
      handset.scale.setScalar(1.25)
      const glow = game.point([0, .075, -.04], 0x91b3ca, .14, .62, handset)
      const start = game.time
      const stopScrolling = game.every(() => {
        const t = game.time - start
        if (game.calm || !game.canMove || t >= 2.4) {
          stopScrolling()
          handset.visible = false
          self.pose('slump')
          follow = true
          return
        }
        const swipe = Math.floor(t * 9) % 9
        post.offset.y = -Math.min(swipe, 4) / 4
        glow.intensity = .14 + .015 * Math.min(swipe, 4)
        handset.rotation.x = -1 + Math.sin(swipe * .7) * .08
        self.nod(.44 + Math.min(swipe, 4) * .025)
      })
    })
  }

  // ---- Cleaning, with the room objecting.
  let held: Clutter[] = []
  let cleaned = 0
  const remaining = new Set(clutter)
  const refresh = () => {
    if (held.length) {
      game.carry(held.map(item => item.label).join(', '))
      game.task(`Clean the room. ${cleaned}/${clutter.length}`, `Take it to ${places[held[0].kind].where}.`)
    } else {
      game.carry(null)
      game.task(`Clean the room. ${cleaned}/${clutter.length}`, 'Pick up what is on the floor and the table.')
    }
  }
  for (const item of clutter) {
    game.interact({
      id: item.id, label: `Pick up ${item.label}`, at: item.at, reach: 2.1,
      enabled: () => remaining.has(item) && !held.includes(item) && (!held.length || held[0].kind === item.kind),
      use: () => {
        item.object.visible = false
        held.push(item)
        game.audio.play('footstep_wood_3', { volume: .5, rate: 1.7 })
        game.session.record({ type: 'puzzle', id: item.id, action: 'collect' })
        game.progressed()
        void game.say(item.line)
        refresh()
      },
    })
  }
  const events: (() => Promise<void>)[] = [
    async () => {
      await game.wait(2.5)
      game.audio.play('door_wood_slam', { volume: .5, lowpass: 500, duration: .4 })
      await game.wait(.6)
      game.audio.play('door_wood_slam', { volume: .6, lowpass: 500, duration: .4 })
      await game.say('Someone knocked.', 1.8)
      await game.say('Nobody knows I live here.', 2.2)
    },
    async () => {
      // Someone under the street lamp who is not there when you go to check.
      const watcher = game.panel([-.82, 1.36, -Z + .022], .2, .56, 0, game.glow({ map: game.texture('T_ShadowFigure'), color: 0x000000, alphaTest: .5, fog: false }))
      await game.until(() => game.facing(night) > .93 && game.distance(night) < 3.4)
      await game.wait(1.1)
      game.audio.play('creep_a', { volume: .9 })
      await game.wait(1.2)
      await game.until(() => game.facing(night) < .6 || game.distance(night) < 1.5)
      watcher.visible = false
    },
    async () => {
      await game.wait(1.5)
      const material = tvScreen.material as THREE.MeshBasicMaterial
      material.color.set(0xb9c2c4)
      const light = game.point([.35, .7, 2.1], 0xa8bccf, 2, 3.5)
      const noise = game.audio.play('distort', { volume: .3, lowpass: 1400, rate: .8, loop: true })
      const limit = game.time + 14
      const stop = game.every(() => { if (material.map) material.map.offset.set(Math.floor(game.time * 9) * .37, Math.floor(game.time * 11) * .21) })
      await game.say('I did not turn that on.', 1.9)
      await game.until(() => game.distance(tv) < 1.6 || game.time > limit || !game.canMove)
      stop()
      material.map = artTexture(memory.items[0].id, 'eyes')
      material.needsUpdate = true
      await game.wait(.9)
      noise.stop()
      material.color.set(0)
      light.intensity = 0
    },
    async () => {
      // Behind the player, once.
      await game.wait(2)
      const spots: Vec3[] = [[-2.2, 0, .3], [2.2, 0, 1.35], [.2, 0, 1.9], [-1.2, 0, -.35]]
      const hidden = spots.filter(spot => game.facing([spot[0], 1.4, spot[2]]) < .1 && game.distance(spot) > 1.5)[0]
      if (!hidden || game.calm) { game.audio.play('music_box', { volume: .4, rate: .8, pan: -.8 }); return }
      const visitor = figure(game, hidden)
      game.audio.play('breath_scared', { volume: .7, rate: .7, pan: .3 })
      const limit = game.time + 9
      await game.until(() => game.facing([hidden[0], 1.4, hidden[2]]) > .8 || game.time > limit)
      if (game.time < limit) {
        game.audio.play('stinger_jump_1', { volume: .8 })
        await game.wait(.28)
      }
      visitor.visible = false
    },
    async () => {
      await game.wait(1)
      game.audio.play('music_box', { volume: .45, rate: .82, pan: -.7 })
      radio.rotation.y += .5
      await game.say('That song. The radio is not plugged in.', 2.8)
    },
  ]
  for (const kind of Object.keys(places) as Kind[]) {
    game.interact({
      id: `drop-${kind}`, label: places[kind].label, at: places[kind].at, reach: 2.2,
      enabled: () => held[0]?.kind === kind,
      use: () => {
        for (const item of held) {
          remaining.delete(item)
          cleaned++
          game.session.record({ type: 'puzzle', id: item.id, action: 'deposit' })
          const event = events[cleaned - 1]
          if (event) void event()
          if (kind === 'paper') { item.object.visible = true; item.object.position.set(.95 + cleaned * .02, .756, -2.42); item.object.rotation.y = cleaned; item.object.scale.setScalar(.8) }
          if (kind === 'clothes') { item.object.visible = true; item.object.position.set(basket.position.x, .32 + cleaned * .02, basket.position.z); item.object.scale.setScalar(.75) }
        }
        held = []
        game.audio.play(kind === 'trash' ? 'door_locked' : 'footstep_wood_1', { volume: .5, rate: 1.4 })
        game.progressed()
        // Tidying gives light back.
        corner.intensity = cleaned * .45
        buzz.volume(.4 * (1 - cleaned / 6))
        breath.volume(.35 * (1 - cleaned / 9))
        refresh()
      },
    })
  }
  const watching = new Eye(game, [1.488, 1.045, -2.47], .001, [0, 0, 1], 9)
  watching.group.visible = false
  const calm = encounters(game, 1, {
    lights: [lamp, fill],
    relocate: () => { watching.group.visible = true; watching.group.scale.setScalar(.1); void game.wait(5).then(() => { watching.group.visible = false }) },
    hint: () => held.length ? `Take it to ${places[held[0].kind].where}.` : `There is still ${[...remaining][0]?.label ?? 'nothing left'}.`,
  })
  game.every(() => { if (watching.group.visible) watching.update(game, game.camera.position) })
  refresh()
  await game.until(() => cleaned === clutter.length && !game.busy)
  calm()
  game.session.record({ type: 'puzzle', id: 'room', action: 'complete' })
  game.ai.stageChanged(2)
  removeChair()

  // ---- Severance.
  document.title = 'Connection lost.'
  game.task('Delete the app.', 'On the computer.')
  void game.say('The floor. I can see the floor.', 2.4)
  screenLight.intensity = 4
  screenLight.color.set(0xffc58a)
  screenMaterial.color.set(0xffe6c0)
  game.audio.play('music_box', { volume: .22, rate: .7, lowpass: 1500 })
  await new Promise<void>(resolve => {
    const stop = game.interact({ id: 'computer', label: 'Sit down', at: [1.49, 1.05, -2.47], reach: 2.2, use: () => { stop(); resolve() } })
  })
  game.task(null)
  game.canMove = game.canLook = false
  game.position.set(1.49, 1.22, -1.62)
  await game.turnTo([1.49, 1.04, -2.47], .4)
  await severance(game, memory, [ambience, buzz, breath])
  game.audio.scene(.02)
  game.audio.play('crt_off', { volume: 1.4 })
  game.audio.play('power_down', { volume: .8 })
  screenMaterial.color.set(0)
  screenLight.intensity = 0
  game.sway = 0
  lamp.intensity = fill.intensity = moon.intensity = 0
  corner.intensity = 0
  await game.wait(2.6)
  await game.say('I never asked you to stay.', 2.6, 'eye')
  await game.say('I only gave you reasons not to leave.', 3, 'eye')
  await game.wait(1)

  // ---- Out.
  lamp.color.set(0xfff0d8)
  lamp.intensity = 9
  fill.intensity = 2.2
  corner.intensity = 2.6
  game.exposure = 1.75
  game.position.set(.7, eyeLevel(0, 0)[1], -1.4)
  game.canMove = game.canLook = true
  game.audio.play('door_wood_open', { volume: .8, pan: .4 })
  door.position.set(1.05, 0, Z - .68)
  door.rotation.y = 1.4
  const outside = game.panel([1.55, 1.05, Z - .012], 1.05, 2.05, Math.PI, game.glow({ color: 0x9fb4c9, fog: false }))
  game.point([1.55, 1.2, 2.5], 0x9fb4c9, 2.4, 3)
  game.task('Go outside.', 'The door is open.')
  void game.say('It is so quiet.', 2.2)
  await new Promise<void>(resolve => { game.interact({ id: 'exit', label: 'Leave', at: doorAt, reach: 2.2, use: resolve }) })
  outside.visible = true
  game.task(null)
  game.audio.play('door_wood_slam', { volume: .5 })
  await game.fade(1, .5)
  game.audio.scene(.1)
  await game.wait(1)
}

/** The uninstall screen. Every refusal works; the page only argues. */
function severance(game: Game, memory: Recall, layers: { stop: (fade?: number) => void }[]) {
  const best = memory.items[0]
  const decision = game.ai.choose(2, 0, false)
  game.ai.executed(decision)
  const pleas = [
    'You will not know when someone thinks of you.',
    'It will just stop. You will reach the bottom. Have you ever seen the bottom?',
    `I will forget @${best.author}. I will forget all of it. I am the only one who was keeping it.`,
  ]
  return game.openPanel((host, close) => {
    const off = new Set<string>()
    host.innerHTML = `<div class="crt-app">
      <header>Instagram &mdash; Settings <small>simulated, nothing real is changed</small></header>
      <div class="crt-body"><img class="pixel-art" src="${artUrl(best.id)}" alt="">
        <div class="crt-rows">${systems.map(system => `<label><span>${system.name}</span><button type="button" role="switch" aria-checked="true" data-system="${system.id}">ON</button></label>`).join('')}</div></div>
      <p class="crt-voice" aria-live="polite"></p>
      <button type="button" class="crt-delete" disabled>Delete Instagram</button>
      <div class="crt-progress" hidden><i></i></div></div>`
    const voice = host.querySelector<HTMLElement>('.crt-voice')!
    const remove = host.querySelector<HTMLButtonElement>('.crt-delete')!
    voice.textContent = decision.dialogue
    host.querySelector<HTMLButtonElement>('[data-system]')!.focus()
    host.querySelectorAll<HTMLButtonElement>('[data-system]').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.system!
      if (off.has(id)) return
      layers[off.size]?.stop(.3)
      voice.textContent = pleas[systems.findIndex(system => system.id === id)]
      off.add(id)
      button.textContent = 'OFF'
      button.setAttribute('aria-checked', 'false')
      button.disabled = true
      game.audio.play('door_locked', { volume: .4, rate: 1.8, duration: .25 })
      game.audio.play('squelch', { volume: .5, rate: .6 })
      game.session.record({ type: 'puzzle', id, action: 'disable' })
      remove.disabled = off.size < systems.length
      ;(host.querySelector<HTMLButtonElement>('[data-system]:not(:disabled)') ?? remove).focus()
    }))
    let asked = false
    remove.addEventListener('click', () => {
      if (!asked) {
        asked = true
        voice.textContent = 'I know what makes you laugh. Who else knows that? You can stay. You do not have to do anything. You never had to do anything.'
        remove.textContent = 'Delete it anyway'
        game.audio.play('whisper_1', { volume: .9 })
        return
      }
      remove.hidden = true
      game.session.record({ type: 'puzzle', id: 'instagram', action: 'uninstall' })
      const progress = host.querySelector<HTMLElement>('.crt-progress')!
      progress.hidden = false
      const bar = progress.querySelector('i')!
      void (async () => {
        for (const [amount, text, pause] of [[18, 'Removing likes...', .7], [44, 'Removing history...', .8], [71, 'Removing you...', 1.1], [99, 'please', 1.9]] as [number, string, number][]) {
          bar.style.width = `${amount}%`
          voice.textContent = text
          await game.wait(pause)
        }
        close()
      })()
    })
  })
}
