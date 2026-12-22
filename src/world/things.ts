import * as THREE from 'three'
import { drawArt, seeded, type Corruption } from '../art'
import { characterTexture, eyeTexture, faceTexture, fleshTexture, skinTexture, toTexture, type Face } from './textures'
import { psx, type Game, type Vec3 } from './engine'

const shared = <T extends THREE.Texture>(texture: T) => { texture.userData.shared = true; return texture }
const lazy = <T>(make: () => T) => { let value: T | undefined; return () => value ??= make() }
const eyeMaps = lazy(() => [3, 4, 5].map(seed => shared(eyeTexture(seed))))
const skinMap = lazy(() => shared(skinTexture()))
export const fleshMap = lazy(() => shared(fleshTexture(12)))
const heartMap = lazy(() => shared(fleshTexture(41, [122, 32, 30], [48, 12, 16], [186, 138, 92])))

// ---- Eye --------------------------------------------------------------------

/** A sphere whose texture is centred on +Z, so the pupil never sits on a seam. */
function eyeballGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 20, 14).toNonIndexed()
  geometry.rotateX(Math.PI / 2)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  const p = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).normalize()
    const r = Math.min(1, Math.acos(THREE.MathUtils.clamp(p.z, -1, 1)) / 1.75) * .5
    const flat = Math.hypot(p.x, p.y) || 1
    uv.setXY(i, .5 + p.x / flat * r, .5 + p.y / flat * r)
  }
  geometry.computeVertexNormals()
  return geometry
}

function rimGeometry(random: () => number): THREE.BufferGeometry {
  const geometry = new THREE.TorusGeometry(1.06, .24, 5, 22)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const swell = 1 + (random() - .5) * .22
    position.setXYZ(i, position.getX(i) * swell * 1.05, position.getY(i) * swell * .86, position.getZ(i) * .8)
  }
  geometry.computeVertexNormals()
  return geometry
}

export class Eye {
  readonly group = new THREE.Group()
  readonly ball = new THREE.Group()
  /** 0 is shut, 1 is staring. */
  open = .55
  locked = false
  dead = false
  private readonly pupil: THREE.Mesh
  private readonly upper: THREE.Mesh
  private readonly lower: THREE.Mesh
  private lid = .55
  private next = 0
  private blinkAt: number
  private readonly aim = new THREE.Vector3()
  private readonly random: () => number

  constructor(game: Game, at: Vec3, radius: number, normal: Vec3, seed: number, parent: THREE.Object3D = game.scene) {
    const random = this.random = seeded(seed * 7793 + 11)
    this.blinkAt = 1 + random() * 6
    const skin = game.lambert({ map: skinMap(), color: 0xb7a499 })
    this.group.add(this.ball)
    const small = radius < .13
    const model = game.model(small ? 'low_poly_eyeball' : 'blue_eyeball_free', [0, 0, 0], 0, 1, this.ball)
    if (model.children.length && small) {
      model.rotation.x = Math.PI / 2
      model.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        const geometry = object.geometry.clone()
        const position = geometry.attributes.position
        const uv = new Float32Array(position.count * 2)
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
          const r = Math.min(1, Math.acos(THREE.MathUtils.clamp(y / Math.hypot(x, y, z), -1, 1)) / 1.75) * .5
          const flat = Math.hypot(x, z) || 1
          uv.set([.5 + x / flat * r, .5 - z / flat * r], i * 2)
        }
        geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
        object.geometry = geometry
        object.material = game.lambert({ map: eyeMaps()[seed % 3], color: 0xb7a99a, emissive: 0x18100e })
      })
    } else if (!model.children.length) {
      game.mesh(eyeballGeometry(), game.lambert({ map: eyeMaps()[seed % 3], emissive: 0x2a2320 }), [0, 0, 0], this.ball)
    }
    const scanned = model.children.length > 0 && !small
    this.pupil = game.mesh(new THREE.CircleGeometry(scanned ? .115 : .2, 16), game.glow({ color: 0x020202 }), [0, 0, scanned ? .715 : 1.012], this.ball)
    const wet = game.mesh(new THREE.PlaneGeometry(.065, .045), game.glow({ color: 0xa8ada5, transparent: true, opacity: .6 }), [-.17, .2, .985], this.ball)
    wet.rotation.set(-.2, -.17, .2)
    this.ball.traverse(object => { object.castShadow = false })
    const lid = new THREE.SphereGeometry(1.09, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
    this.upper = game.mesh(lid, skin, [0, 0, 0], this.group)
    this.lower = game.mesh(lid.clone().rotateX(Math.PI), skin, [0, 0, 0], this.group)
    game.mesh(rimGeometry(random), skin, [0, 0, .1], this.group)
    this.group.position.set(...at)
    this.group.lookAt(at[0] + normal[0], at[1] + normal[1], at[2] + normal[2])
    this.group.rotateZ((random() - .5) * 1.1)
    this.group.scale.set(radius, radius * (.88 + random() * .2), radius)
    for (const child of this.group.children) child.castShadow = false
    parent.add(this.group)
    this.setLids(.5)
  }

  private setLids(open: number) {
    this.upper.rotation.x = -.08 - open * .95
    this.lower.rotation.x = .05 + open * .62
  }

  set dilation(value: number) { this.pupil.scale.setScalar(value) }

  /** Held poses at irregular intervals: the eye jumps, it does not glide. */
  update(game: Game, target: THREE.Vector3) {
    if (this.dead) { this.setLids(0); return }
    if (game.time >= this.next) {
      this.next = game.time + (this.locked ? .05 : .08 + this.random() * .55)
      const drift = this.locked || game.calm ? 0 : .5
      this.aim.copy(target)
      this.aim.x += (this.random() - .5) * drift
      this.aim.y += (this.random() - .5) * drift
      this.ball.lookAt(this.aim)
      if (!this.locked && !game.calm) this.dilation = .8 + this.random() * .35
    }
    let goal = this.open
    if (!this.locked && game.time > this.blinkAt) {
      goal = 0
      if (game.time > this.blinkAt + .13) this.blinkAt = game.time + (this.random() < .3 ? .2 : 2 + this.random() * 6)
    }
    this.lid += Math.sign(goal - this.lid) * Math.min(Math.abs(goal - this.lid), .2)
    this.setLids(this.lid)
  }
}

// ---- Heart ------------------------------------------------------------------

const heartGeometry = lazy(() => {
  const random = seeded(808)
  const geometry = new THREE.SphereGeometry(1, 18, 14)
  const position = geometry.attributes.position
  const p = new THREE.Vector3()
  const bumps = Array.from({ length: 7 }, () => new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize())
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    let scale = 1
    for (const bump of bumps) scale += Math.max(0, p.dot(bump) - .72) * .55
    const down = Math.max(0, -p.y)
    p.multiplyScalar(scale)
    p.x = p.x * (.8 - down * .42) - down * .3 + Math.max(0, p.y) * .1
    p.z *= .68 - down * .24
    p.y *= 1.12
    // The groove between the ventricles.
    p.z -= Math.exp(-((p.x + p.y * .35 - .08) ** 2) * 60) * .1 * Math.sign(p.z)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  geometry.computeVertexNormals()
  return geometry
})

export function tube(game: Game, points: Vec3[], radius: number, material: THREE.Material, parent: THREE.Object3D = game.scene, segments = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)))
  return game.mesh(new THREE.TubeGeometry(curve, segments, radius, 5), material, [0, 0, 0], parent)
}

export class Heart {
  readonly group = new THREE.Group()
  readonly body = new THREE.Group()
  readonly veins: THREE.Mesh[] = []
  dead = false
  /** 0..1, where 1 is the moment of contraction. */
  beat = 0
  private readonly material: THREE.MeshLambertMaterial
  private fallen = 0
  private retract = 0
  private readonly ceiling: number
  private readonly rise: number

  constructor(private readonly game: Game, at: Vec3, readonly period: number, private readonly phase: number, ceiling: number) {
    this.material = game.lambert({ map: heartMap(), emissive: 0x3a0808 })
    const vessel = game.lambert({ map: fleshMap(), color: 0xc98a80 })
    const vein = game.lambert({ map: fleshMap(), color: 0x8a4a4a })
    const anatomical = game.model('anatomical_heart_3d_model-2', [0, .12, 0], 0, 2.45, this.body)
    if (anatomical.children.length) {
      anatomical.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        this.material.map = (object.material as THREE.MeshLambertMaterial).map
        this.material.color.set(0xc8a19a)
        object.material = this.material
      })
    } else {
      game.mesh(heartGeometry().clone(), this.material, [0, 0, 0], this.body)
      tube(game, [[.1, .8, 0], [.12, 1.35, .02], [-.2, 1.65, .05], [-.52, 1.4, 0], [-.55, 1.05, -.1]], .2, vessel, this.body)
      tube(game, [[-.25, .75, .15], [-.3, 1.2, .3], [.1, 1.4, .42]], .15, vessel, this.body)
      tube(game, [[.5, .55, 0], [.75, 1.05, 0], [.7, 1.5, -.1]], .12, vessel, this.body)
      tube(game, [[.35, .7, .45], [.05, .25, .67], [-.12, -.35, .55], [-.3, -.85, .25]], .035, vein, this.body)
      tube(game, [[.6, .2, .4], [.4, -.1, .55], [.1, -.4, .5]], .025, vein, this.body)
    }
    this.body.scale.setScalar(.27)
    this.group.add(this.body)
    this.group.position.set(...at)
    game.scene.add(this.group)
    this.ceiling = ceiling
    const rise = this.rise = ceiling - at[1]
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + phase
      this.veins.push(tube(game, [
        [Math.sin(a) * .1, .3, Math.cos(a) * .08], [Math.sin(a) * .3, rise * .5, Math.cos(a) * .22], [Math.sin(a + .6) * .6, rise + .05, Math.cos(a + .6) * .6],
      ], .02 + (i % 2) * .014, vein, this.group))
    }
  }

  update(dt: number) {
    if (this.dead) {
      this.retract = Math.min(1, this.retract + dt * 3)
      this.veins.forEach((vein, index) => {
        const scale = 1 - this.retract * (.65 - index * .07)
        vein.scale.y = scale
        vein.position.y = this.ceiling - this.rise * scale
      })
      if (this.group.position.y > .16) {
        this.fallen += dt * 9
        this.group.position.y = Math.max(.16, this.group.position.y - this.fallen * dt)
        this.body.rotation.x += dt * 4
      }
      return
    }
    const t = ((this.game.time + this.phase) % this.period) / this.period
    // A double thump, quantised so it lurches.
    const pulse = Math.max(Math.exp(-(((t - .5) / .09) ** 2)), .55 * Math.exp(-(((t - .7) / .07) ** 2)))
    this.beat = pulse
    const step = this.game.calm ? pulse * .35 : Math.round(pulse * 5) / 5
    for (const vein of this.veins) { vein.scale.x = vein.scale.z = 1 + step * .13 }
    this.body.scale.set(.27 * (1 + step * .13), .27 * (1 - step * .05), .27 * (1 + step * .16))
    this.material.emissive.setRGB(.045 + step * .13, .004 + step * .02, .004 + step * .014)
  }

  sever() {
    this.dead = true
    this.veins.forEach(vein => this.game.scene.attach(vein))
    if (this.game.calm) this.retract = 1
    this.material.emissive.set(0)
    this.material.color.set(0x7a6660)
  }
}

/** Sparse falling droplets. One mesh, tied to the scene clock and reduced-effects setting. */
export function bloodDrips(game: Game, sources: Vec3[], seed: number) {
  const random = seeded(seed)
  const drops = sources.map(at => ({ at, offset: random() * 2, period: .9 + random() * 1.9 }))
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.014, 0),
    game.lambert({ color: 0x541a16, emissive: 0x100303 }), drops.length)
  mesh.frustumCulled = false
  game.scene.add(mesh)
  const pose = new THREE.Object3D()
  game.every(() => {
    mesh.visible = !game.calm
    if (game.calm) return
    drops.forEach(({ at, offset, period }, i) => {
      const t = (game.time + offset) % period
      const distance = t * t * 2.8
      pose.position.set(at[0], at[1] - distance, at[2])
      pose.scale.set(.75, at[1] > distance ? 1.5 + t * 2 : 0, .75)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
}

// ---- Character --------------------------------------------------------------

export class Person {
  readonly root: THREE.Group
  private readonly bones = new Map<string, THREE.Object3D>()
  private readonly materials: THREE.MeshLambertMaterial[] = []
  private readonly rest = new Map<string, THREE.Quaternion>()
  private fallbackFace: THREE.Mesh | null = null

  constructor(private readonly game: Game, at: Vec3, yaw: number, face: Face, height = 1.72) {
    this.root = game.model('simple-character-psx', at, yaw, height / 2.05)
    if (!this.root.children.length) {
      const torso = game.lambert({ color: 0x555047, map: game.texture('T_Shirts') })
      const jeans = game.lambert({ color: 0x24272b })
      const skin = game.lambert({ map: skinMap(), color: 0xc6aaa0 })
      game.box([0, 1.29, 0], [.42, .54, .23], torso, this.root)
      for (const side of [-1, 1]) {
        game.box([side * .11, .49, 0], [.18, .98, .2], jeans, this.root)
        const arm = game.box([side * .29, 1.26, .03], [.15, .49, .15], torso, this.root)
        arm.rotation.z = side * .12
        const elbow = new THREE.Bone()
        elbow.name = side < 0 ? 'forearmR' : 'forearmL'
        elbow.position.set(side * .32, 1.05, .06)
        this.root.add(elbow)
        game.box([0, -.17, 0], [.12, .34, .12], skin, elbow)
        const hand = new THREE.Bone()
        hand.name = side < 0 ? 'handR' : 'handL'
        hand.position.y = -.34
        elbow.add(hand)
      }
      const head = new THREE.Group()
      head.position.set(0, 1.76, 0)
      this.root.add(head)
      this.bones.set('spine005', head)
      const skull = game.mesh(new THREE.SphereGeometry(.18, 8, 6), skin, [0, .08, 0], head)
      skull.scale.set(.84, 1.22, .9)
      this.fallbackFace = game.panel([0, .085, .167], .23, .28, 0, game.lambert({ map: faceTexture(face), transparent: true }), head)
    }
    this.root.traverse(object => {
      if (object instanceof THREE.Bone) {
        this.bones.set(object.name, object)
        this.rest.set(object.name, object.quaternion.clone())
      }
      if (object instanceof THREE.Mesh) {
        object.frustumCulled = false
        const materials = [object.material].flat().map(material => {
          const clone = psx((material as THREE.MeshLambertMaterial).clone())
          this.materials.push(clone)
          return clone
        })
        object.material = Array.isArray(object.material) ? materials : materials[0]
      }
    })
    this.face(face)
    this.pose('idle')
  }

  static original: CanvasImageSource | null = null

  face(kind: Face) {
    if (this.fallbackFace) {
      const material = this.fallbackFace.material as THREE.MeshLambertMaterial
      material.map?.dispose()
      material.map = faceTexture(kind)
      return
    }
    for (const material of this.materials) {
      if (material.transparent && material.name === 'glass') {
        material.opacity = kind === 'plain' ? .2 : .035
        material.depthWrite = false
        material.needsUpdate = true
        continue
      }
      if (!material.map || material.transparent) continue
      Person.original ??= material.map.image as CanvasImageSource
      if (material.map.userData.faceVariant) material.map.dispose()
      material.map = characterTexture(Person.original, kind)
      material.map.userData.faceVariant = true
      material.needsUpdate = true
    }
  }

  /** Points a bone's length along a direction given in the character's own space. */
  private aim(name: string, child: string, x: number, y: number, z: number) {
    const bone = this.bones.get(name)
    const tip = this.bones.get(child)
    if (!bone?.parent || !tip) return
    this.root.updateWorldMatrix(true, true)
    const from = tip.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize()
    const to = new THREE.Vector3(x, y, z).normalize().applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()))
    const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion())
    const turn = new THREE.Quaternion().setFromUnitVectors(from, to)
    bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
  }

  pose(kind: 'idle' | 'phone' | 'slump') {
    for (const [name, rotation] of this.rest) this.bones.get(name)!.quaternion.copy(rotation)
    const slump = kind === 'slump' ? .3 : 0
    if (kind === 'phone') {
      this.aim('upper_armL', 'forearmL', .3, -1, .15)
      this.aim('upper_armR', 'forearmR', -.3, -1, .3)
      this.aim('forearmR', 'handR', .35, .35, 1)
      this.aim('forearmL', 'handL', .05, -1, .2)
    } else {
      this.aim('upper_armL', 'forearmL', .22, -1, slump)
      this.aim('upper_armR', 'forearmR', -.22, -1, slump)
      this.aim('forearmL', 'handL', .02, -1, .22 + slump)
      this.aim('forearmR', 'handR', -.02, -1, .22 + slump)
    }
    this.nod(kind === 'phone' ? .35 : slump)
    if (kind === 'slump') {
      const chest = this.bones.get('spine003') ?? this.bones.get('spine002')
      chest?.rotateX(.07)
    }
  }

  private turned = 0
  private nodded = 0
  private tilted = 0
  private headRest: THREE.Quaternion | null = null
  private applyHead() {
    const head = this.head
    if (!head?.parent) return
    this.headRest ??= head.quaternion.clone()
    head.quaternion.copy(this.headRest)
    this.root.updateWorldMatrix(true, true)
    const root = this.root.getWorldQuaternion(new THREE.Quaternion())
    const local = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.nodded, this.turned, this.tilted, 'YXZ'))
    const world = root.clone().multiply(local).multiply(root.clone().invert())
    const parent = head.parent.getWorldQuaternion(new THREE.Quaternion())
    head.quaternion.premultiply(parent.clone().invert().multiply(world).multiply(parent))
  }
  nod(angle: number) { this.nodded = angle; this.applyHead() }
  turnHead(angle: number, tilt = 0) { this.turned = angle; this.tilted = tilt; this.applyHead() }
  get head() { return this.bones.get('spine005') ?? this.bones.get('spine004') }
}

// ---- Small props ------------------------------------------------------------

export function artTexture(id: string, corruption: Corruption = 'none') {
  const texture = toTexture(drawArt(id, corruption))
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  return texture
}

export function phone(game: Game, at: Vec3, screen: THREE.Texture | null, parent?: THREE.Object3D) {
  const group = new THREE.Group()
  game.box([0, 0, 0], [.085, .014, .17], game.lambert({ color: 0x15171a }), group)
  const face = game.mesh(new THREE.PlaneGeometry(.074, .146), game.glow({ map: screen, color: 0xffffff }), [0, .0085, 0], group)
  face.rotation.x = -Math.PI / 2
  face.castShadow = false
  group.position.set(...at)
  ;(parent ?? game.scene).add(group)
  return group
}

/** Crumpled sheet or garment: a plane pushed around by noise. */
export function rumpled(game: Game, at: Vec3, width: number, depth: number, height: number, map: THREE.Texture | null, seed: number, color = 0xffffff) {
  const random = seeded(seed)
  const geometry = new THREE.PlaneGeometry(width, depth, 5, 5)
  geometry.rotateX(-Math.PI / 2)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const edge = Math.max(Math.abs(position.getX(i)) / width, Math.abs(position.getZ(i)) / depth) * 2
    position.setXYZ(i, position.getX(i) * (.82 + random() * .3), .008 + random() * height * (1.1 - edge * .8), position.getZ(i) * (.82 + random() * .3))
  }
  geometry.computeVertexNormals()
  const mesh = game.mesh(geometry, game.lambert({ map, color, side: THREE.DoubleSide }), at)
  mesh.rotation.y = random() * 6
  return mesh
}

/** A flat silhouette that always faces the player. */
export function figure(game: Game, at: Vec3, height = 1.95) {
  const mesh = game.panel([at[0], at[1] + height / 2, at[2]], height * .36, height, 0,
    game.glow({ map: game.texture('T_ShadowFigure'), color: 0x000000, alphaTest: .5, side: THREE.DoubleSide, fog: false }))
  game.every(() => { mesh.rotation.y = Math.atan2(game.position.x - mesh.position.x, game.position.z - mesh.position.z) })
  return mesh
}
