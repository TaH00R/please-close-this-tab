import * as THREE from 'three'
import { artUrl, seeded } from '../../art'
import { eyeLevel, type Game } from '../engine'
import type { Recall } from '../memory'
import { labelTexture } from '../textures'
import { artTexture, Person, phone } from '../things'

export async function streetAct(game: Game, memory: Recall) {
  document.title = '...'
  const item = memory.items[0]
  game.begin({ background: 0x0b1018, fog: [5, 19], ambient: [0x65799c, 0x252420, .62], start: eyeLevel(-.4, 7.2), bounds: [-2.3, 2.3, -7.4, 8], surface: 'concrete', exposure: 1.6, saturation: .9, tint: 0xeef2ff })
  game.tape = .06
  game.grain = .12
  const asphalt = game.texture('T_Asphalt', 8, 16)
  const road = game.mesh(new THREE.PlaneGeometry(8, 20, 8, 20), game.lambert({ map: asphalt, color: 0xa9adb8 }), [0, 0, 0])
  road.rotation.x = -Math.PI / 2
  const block = game.lambert({ map: game.texture('T_BlockWall', 9, 1), color: 0x9c9a94 })
  for (const side of [-1, 1]) {
    game.box([side * 2.65, .8, 0], [.18, 1.6, 20], block)
    game.box([side * 2.3, .05, 0], [.5, .1, 20], game.lambert({ map: game.texture('T_Concrete', 1, 14), color: 0x8f8f8a }))
  }
  // Houses behind the walls, mostly asleep.
  const random = seeded(77)
  const facades = ['T_Plaster', 'T_Corrugated', 'T_BasementBlock']
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1
    const z = -9 + Math.floor(i / 2) * 4.2
    const height = 3.6 + random() * 2.4
    game.box([side * 5, height / 2, z], [3.6, height, 3.9], game.lambert({ map: game.texture(facades[i % 3], 3, 3), color: 0x6d7078 }))
    game.box([side * 4.9, height + .1, z], [4.1, .2, 4.3], game.lambert({ map: game.texture('T_Shutter', 3, 3), color: 0x4a4d55 }))
    for (let w = 0; w < 2; w++) {
      const lit = random() > .72
      game.panel([side * 3.19, 2.3, z - .8 + w * 1.6], .8, .7, side > 0 ? -Math.PI / 2 : Math.PI / 2, lit ? game.glow({ color: 0xc99b55 }) : game.lambert({ color: 0x1a2029 }))
    }
  }
  game.box([0, 1.8, -8.2], [6, 3.6, .3], game.lambert({ map: game.texture('T_Corrugated', 5, 3), color: 0x7b7f86 }))
  const pole = game.lambert({ map: game.texture('T_Concrete', 1, 5), color: 0x77777a })
  const wire = game.lambert({ color: 0x08090b })
  for (const [i, z] of [5, -1, -7].entries()) {
    game.mesh(new THREE.CylinderGeometry(.09, .12, 6, 7), pole, [-2.42, 3, z])
    game.box([-2.42, 5.4, z], [1.3, .08, .08], pole)
    if (i < 2) for (const x of [-3, -2.42, -1.85]) {
      game.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 5.45, z), new THREE.Vector3(x, 5, z - 3), new THREE.Vector3(x, 5.45, z - 6)]), 8, .012, 3), wire)
    }
  }
  const lamps: { light: THREE.Light; bulb: THREE.Mesh }[] = []
  for (const z of [4.7, -1.3]) {
    game.box([-1.95, 3.6, z], [.95, .05, .06], pole)
    const bulb = game.box([-1.5, 3.54, z], [.32, .07, .14], game.glow({ color: 0xffe3ae }))
    lamps.push({ light: game.spot([-1.5, 3.45, z], [-.8, 0, z], 0xffd699, 34, 1), bulb })
  }

  // The bright corner of the street.
  const vending: THREE.Group[] = []
  const vendingLights: THREE.PointLight[] = []
  for (const [i, z] of [-3.4, -4.7].entries()) {
    const machine = game.model('Machine_Vending_Outdoor', [2.02, .1, z], -Math.PI / 2)
    vending.push(machine)
    game.panel([1.655, 1.42, z], .9, .86, -Math.PI / 2, game.glow({ map: game.texture('T_Cans', 2, 2), color: i ? 0x82939b : 0xbac8c9 }))
    vendingLights.push(game.point([1.2, 1.4, z], i ? 0x97abc4 : 0xd5d9d7, 2.5, 5))
  }
  game.solid(1.6, 2.3, -5.4, -2.7)
  game.model('Prop_Payphone', [2.38, 1.35, 1.1], -Math.PI / 2)
  game.model('Prop_Platform_Bench', [-2.1, .1, 1.4], Math.PI / 2, .85)
  game.solid(-2.3, -1.75, .3, 2.5)
  game.decal([-2.55, 1, 3.4], .5, .68, Math.PI / 2, game.texture('T_HaveYouSeen'))
  game.panel([2.55, 1.15, 4], .8, .34, -Math.PI / 2, game.lambert({ map: labelTexture(['NO STOPPING', 'AFTER 3 AM'], { width: 120, height: 50, font: 14 }), emissive: 0x222222 }))

  // Rain, drawn as short falling lines.
  const drops = 260
  const points = new Float32Array(drops * 6)
  const seeds = Array.from({ length: drops }, () => [random() * 7 - 3.5, random() * 5, random() * 14 - 7])
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3)), new THREE.LineBasicMaterial({ color: 0x8b9bb4, transparent: true, opacity: .38 }))
  rain.frustumCulled = false
  game.scene.add(rain)
  const stopRain = game.every(dt => {
    rain.visible = !game.calm
    if (game.calm) return
    seeds.forEach((seed, i) => {
      seed[1] -= dt * 9
      if (seed[1] < 0) seed[1] += 5
      const z = seed[2] + game.position.z
      points.set([seed[0], seed[1], z, seed[0] + .012, seed[1] + .2, z], i * 6)
    })
    rain.geometry.attributes.position.needsUpdate = true
  })

  const friend = new Person(game, [.55, 0, -3.5], Math.PI - .5, 'plain', 1.78)
  friend.pose('phone')
  const handset = phone(game, [.38, 1.16, -3.86], artTexture(item.id))
  handset.rotation.set(-.9, Math.PI - .5, 0, 'YXZ')
  const phoneLight = game.point([.42, 1.25, -3.8], 0xb8d4ff, .8, 1.6)
  game.solid(.3, .8, -3.75, -3.25)

  game.audio.scene()
  const nightSound = game.audio.play('forest_night', { volume: .4, loop: true, fade: 1.5 })
  const rainSound = game.audio.play('wind', { volume: .8, loop: true, fade: 1, rate: 1.5 })
  const hum = game.audio.play('buzz', { volume: .1, loop: true })
  game.every(() => hum.volume(Math.max(0, .5 - game.distance([1.9, 1, -4]) * .09), .2))

  await game.fade(0, 2)
  await game.say('Air.', 1.3)
  await game.say('I forgot it was raining.', 2.2)
  game.task('Walk.', 'Someone is standing by the vending machines.')
  await game.until(() => game.distance(friend.root) < 3.1)
  friend.root.rotation.y = Math.atan2(game.position.x - friend.root.position.x, game.position.z - friend.root.position.z)
  friend.nod(0)
  handset.visible = false
  phoneLight.position.set(friend.root.position.x, 1.2, friend.root.position.z + .4)
  game.audio.play('footstep_concrete_2', { volume: .8 })
  await game.say('Oh, hey! You are alive.', 2.2, 'friend')
  void game.say('Bro. Come here. Look at this.', 3, 'friend')
  game.task('Look.', 'It is only a friend.')
  await new Promise<void>(resolve => {
    const stop = game.interact({ id: 'friend', label: 'Look at the phone', at: [.55, 1.45, -3.5], reach: 2.2, use: () => { stop(); resolve() } })
  })
  game.task(null)
  game.canMove = game.canLook = false
  await game.turnTo([.55, 1.52, -3.5], .4)
  const panel = game.openPanel((host, close) => {
    host.innerHTML = `<div class="feed-lure in-hand"><header>Instagram</header><img class="pixel-art" src="${artUrl(item.id)}" alt=""><p><strong></strong> <span></span></p></div>`
    host.querySelector('strong')!.textContent = item.author
    host.querySelector('span')!.textContent = item.caption
    void game.wait(3.6).then(close)
  })
  // The recording is played clean here; it only turns wrong once he should have stopped.
  const laugh = game.audio.play('distort', { volume: .5, rate: 1.06 })
  await game.wait(1.7)
  void game.say('Ha. ...Okay. That is good.', 2)
  await panel
  await game.say('It is funny, right?', 2, 'friend')
  await game.wait(1.4)
  laugh.stop(.02)
  const wrong = game.audio.play('distort', { volume: .55, rate: .62, lowpass: 1500, offset: 2, loop: true })
  friend.root.rotation.y += Math.PI
  for (const layer of [nightSound, rainSound]) layer.stop(.1)
  stopRain()
  rain.visible = false
  rain.geometry.dispose()
  rain.material.dispose()
  game.scene.remove(rain)
  await game.say('It is so funny.', 2.2, 'friend')
  // The street goes out behind him, one light at a time.
  for (const lamp of lamps) { lamp.light.intensity = 0; lamp.bulb.visible = false; game.audio.play('light_flicker', { volume: .5, duration: .3 }); await game.wait(.75) }
  vendingLights[1].intensity = 0
  friend.face('smile')
  friend.pose('idle')
  phoneLight.color.set(0x9caaaf)
  phoneLight.intensity = .45
  await game.wait(.8)
  await game.say('Do not go home yet.', 2.2, 'friend')
  await game.turnTo([friend.root.position.x, 1.55, friend.root.position.z], .2)
  // Body away from you, face towards you. The view leans in without being asked.
  for (const fov of game.calm ? [54] : [54, 42, 31]) { game.camera.fov = fov; game.camera.updateProjectionMatrix(); await game.wait(.2) }
  for (let i = 1; i <= 7; i++) { friend.turnHead(i / 7 * Math.PI, i === 7 && !game.calm ? .22 : 0); game.audio.tick(); await game.wait(.14) }
  if (!game.calm) game.audio.play('scare_b', { volume: 1.2 })
  await game.wait(1.7)
  wrong.stop(.01)
  await game.wait(1.1)
  await game.say('One more.', 1.3, 'friend')
  // The ground was never there.
  game.audio.play('death', { volume: 1 })
  vendingLights[0].intensity = 0
  const fall = game.time
  game.every(() => { const t = game.time - fall; game.position.y = eyeLevel(0, 0)[1] - t * t * 5; game.pitch = Math.min(1, t * .8); game.roll = game.calm ? 0 : t * .25 })
  await game.fade(1, 1.1)
  game.canMove = game.canLook = true
}
