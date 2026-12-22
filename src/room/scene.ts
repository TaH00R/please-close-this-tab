// Original procedural room, texture and character assets.
import * as THREE from 'three'
import { clutter, destinations, eyeAnchors, type Position, type RoomProgress, type Target } from './puzzles'

export const PLAYER_START: Position = [0.15, 1.65, 3.2]
const ROOM_WIDTH = 8
const ROOM_DEPTH = 9
const PLAYER_RADIUS = .24
type Collider = { minX: number; maxX: number; minZ: number; maxZ: number }

const color = {
  wall: 0x777467, floor: 0x61594b, wood: 0x51453a, dark: 0x34372e,
  mattress: 0x93836a, cloth: 0x7798ad, blood: 0x691c1c,
}

function material(value: number, emissive = 0) {
  return new THREE.MeshLambertMaterial({ color: value, emissive, flatShading: true })
}

function texture(base: string, line: string, repeatX: number, repeatY: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 64, 64)
  for (let y = 0; y < 64; y += 16) {
    ctx.fillStyle = line
    ctx.fillRect(0, y, 64, 1)
    ctx.fillRect(y % 32 === 0 ? 0 : 32, y, 1, 16)
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff0c' : '#00000014'
    ctx.fillRect((i * 37) % 64, (i * 19) % 64, 2, 1)
  }
  const result = new THREE.CanvasTexture(canvas)
  result.colorSpace = THREE.SRGBColorSpace
  result.magFilter = result.minFilter = THREE.NearestFilter
  result.wrapS = result.wrapT = THREE.RepeatWrapping
  result.repeat.set(repeatX, repeatY)
  return result
}

export class BedroomScene {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(69, 16 / 9, .08, 32)
  readonly player = new THREE.Vector3(...PLAYER_START)
  private readonly colliders: Collider[] = []
  private readonly occluders: THREE.Mesh[] = []
  private readonly hearts = new Map<string, THREE.Group>()
  private readonly items = new Map<string, THREE.Group>()
  private readonly veins = new Map<string, THREE.Group>()
  private readonly stains: THREE.Mesh[] = []
  private readonly targetMeshes = new Map<string, THREE.Mesh>()
  private readonly markers = new Map<string, THREE.Mesh>()
  private readonly raycaster = new THREE.Raycaster()
  private readonly eye = new THREE.Group()
  private readonly character = new THREE.Group()
  private readonly ambient = new THREE.HemisphereLight(0x9eaec0, 0x61594b, 1.5)
  private readonly windowLight = new THREE.PointLight(0x7798ad, 7, 12)
  private readonly monitorLight = new THREE.PointLight(0xe0a56e, 6, 6)
  private readonly windowPane = new THREE.MeshBasicMaterial({ color: 0x324d69 })
  private readonly monitorPane = new THREE.MeshBasicMaterial({ color: 0xefa86b })
  private readonly exitPane = new THREE.MeshBasicMaterial({ color: 0x8e7957 })
  private readonly fog = new THREE.Fog(0x252925, 5.5, 14)
  private readonly monitorEye = new THREE.Vector3(...eyeAnchors[0])
  private readonly size = new THREE.Vector2()
  private readonly direction = new THREE.Vector3()
  private readonly temp = new THREE.Vector3()
  private readonly look = new THREE.Vector3()
  private lost = false
  private scrollingThumb: THREE.Mesh | null = null

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' })
    this.renderer.setPixelRatio(1)
    this.renderer.setClearColor(0x141613)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.className = 'room-canvas'
    this.renderer.domElement.setAttribute('aria-label', 'First-person bedroom')
    this.renderer.domElement.tabIndex = 0
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost)
    this.scene.fog = this.fog
    this.scene.add(this.ambient, this.windowLight, this.monitorLight)
    this.windowLight.position.set(-1.35, 2.1, -3.85)
    this.monitorLight.position.set(1.75, 1.6, -2.9)
    this.buildRoom()
    this.buildCharacter()
    this.buildEye()
    this.scene.add(this.character, this.eye)
    this.eye.visible = false
  }

  private onContextLost = (event: Event) => {
    event.preventDefault()
    this.lost = true
  }

  get available() { return !this.lost }

  private box(parent: THREE.Object3D, position: Position, dimensions: Position, surface: number | THREE.Material, collide = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), typeof surface === 'number' ? material(surface) : surface)
    mesh.position.set(...position)
    parent.add(mesh)
    if (collide) {
      const [x, , z] = position
      const [w, , d] = dimensions
      this.occluders.push(mesh)
      this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 })
    }
    return mesh
  }

  private cylinder(parent: THREE.Object3D, position: Position, top: number, bottom: number, height: number, surface: number | THREE.Material, segments = 8) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments), typeof surface === 'number' ? material(surface) : surface)
    mesh.position.set(...position)
    parent.add(mesh)
    return mesh
  }

  private buildRoom() {
    const floor = new THREE.MeshLambertMaterial({ color: 0xb1a38e, map: texture('#716453', '#544a3d', 4, 4) })
    const wall = new THREE.MeshLambertMaterial({ color: color.wall, map: texture('#b4ad9c', '#a6a08e', 3, 2) })
    this.box(this.scene, [0, -.09, 0], [ROOM_WIDTH, .18, ROOM_DEPTH], floor)
    this.box(this.scene, [0, 1.55, -4.55], [8.2, 3.1, .16], wall)
    this.box(this.scene, [0, 1.55, 4.55], [8.2, 3.1, .16], wall)
    this.box(this.scene, [-4.05, 1.55, 0], [.16, 3.1, 9.2], wall)
    this.box(this.scene, [4.05, 1.55, 0], [.16, 3.1, 9.2], wall)
    this.box(this.scene, [0, 3.15, 0], [8.2, .15, 9.2], 0x4b4c43)
    for (const z of [-4.42, 4.42]) this.box(this.scene, [0, .09, z], [7.95, .18, .08], color.wood)
    for (const x of [-3.95, 3.95]) this.box(this.scene, [x, .09, 0], [.08, .18, 8.9], color.wood)

    // Window and desk occupy the far wall. All puzzle anchors sit in the open aisle.
    this.box(this.scene, [-1.35, 1.94, -4.39], [2.6, 1.6, .12], 0x51463b)
    this.box(this.scene, [-1.35, 1.94, -4.31], [2.36, 1.36, .035], this.windowPane)
    this.box(this.scene, [-1.35, 1.94, -4.27], [.055, 1.4, .06], 0x9d9786)
    this.box(this.scene, [-1.35, 1.94, -4.27], [2.4, .055, .06], 0x9d9786)
    this.box(this.scene, [-1.35, 1.19, -4.24], [2.75, .12, .39], color.wood)
    this.box(this.scene, [-2.75, 1.95, -4.21], [.35, 1.75, .16], 0x504a48)
    this.box(this.scene, [-.02, 1.95, -4.21], [.35, 1.75, .16], 0x504a48)
    this.box(this.scene, [1.65, .76, -3.65], [2.65, .16, 1.16], color.wood, true)
    for (const x of [.46, 2.84]) for (const z of [-4.09, -3.2]) {
      this.box(this.scene, [x, .35, z], [.13, .7, .13], color.wood)
    }
    this.box(this.scene, [1.75, 1.27, -3.75], [1.08, .82, .4], 0x323631)
    this.box(this.scene, [1.75, 1.28, -3.53], [.89, .65, .05], this.monitorPane)
    this.box(this.scene, [1.75, .88, -3.67], [.51, .10, .48], color.dark)
    this.box(this.scene, [1.63, .86, -3.23], [.76, .04, .25], 0x878371)
    this.box(this.scene, [.65, .86, -3.45], [.46, .045, .37], 0xb5ac93)
    this.box(this.scene, [2.54, 1.07, -3.87], [.3, .43, .35], 0x3b392c)
    this.box(this.scene, [2.54, 1.34, -3.87], [.52, .17, .42], 0xc9a97b)

    // Bed, wardrobe, mirror, and two marked storage destinations.
    this.box(this.scene, [-2.85, .23, -.55], [1.75, .42, 3.35], color.wood, true)
    this.box(this.scene, [-2.85, .49, -.55], [1.62, .22, 3.18], 0xa39c87)
    this.box(this.scene, [-2.85, .65, -.13], [1.65, .12, 2.45], 0x566c78)
    this.box(this.scene, [-2.85, .73, -1.78], [1.18, .22, .63], 0xc0bcab)
    this.box(this.scene, [-2.85, .78, -2.18], [1.8, 1.15, .14], color.wood)
    this.box(this.scene, [-3.1, .44, 2.08], [1.2, .88, .95], color.wood, true)
    this.box(this.scene, [-3.1, .89, 2.08], [1.27, .09, 1], 0x80715e)
    this.box(this.scene, [-3.1, .62, 2.55], [.72, .05, .05], 0x9e8467)
    this.box(this.scene, [3.45, 1.18, .55], [1.02, 2.36, 2.05], 0x65574a, true)
    this.box(this.scene, [2.93, 1.21, .55], [.045, 2.18, 1.88], 0x766555)
    this.box(this.scene, [2.88, 1.24, .55], [.06, .22, .12], 0x383d39)
    this.box(this.scene, [-3.93, 1.65, -2.48], [.13, 1.62, 1.04], 0x5d4d43)
    this.box(this.scene, [-3.84, 1.65, -2.48], [.04, 1.44, .86], new THREE.MeshBasicMaterial({ color: 0x697977 }))
    this.cylinder(this.scene, [3.1, .3, -1.9], .34, .27, .6, 0x46504a)
    this.cylinder(this.scene, [3.1, .61, -1.9], .365, .365, .055, 0x292c28)
    this.cylinder(this.scene, [2.9, .25, 2.35], .45, .36, .5, 0x8a7152)
    this.cylinder(this.scene, [2.9, .51, 2.35], .46, .46, .04, 0x5a4b38)
    this.colliders.push({ minX: 2.76, maxX: 3.44, minZ: -2.24, maxZ: -1.56 }, { minX: 2.45, maxX: 3.35, minZ: 1.9, maxZ: 2.8 })
    this.box(this.scene, [1.7, 1.24, 4.41], [1.55, 2.48, .13], color.wood)
    this.box(this.scene, [1.7, 1.18, 4.32], [1.34, 2.31, .08], this.exitPane)
    this.box(this.scene, [1.22, 1.11, 4.25], [.14, .08, .08], 0xbda57f)
    this.box(this.scene, [0, .015, 1.15], [2.1, .026, 2.5], 0x474a42)

    for (const [index, item] of clutter.entries()) {
      const group = new THREE.Group()
      group.position.set(item.position[0], item.position[1], item.position[2])
      if (item.id === 'can') {
        this.cylinder(group, [0, 0, 0], .1, .1, .27, 0x9c4339)
        this.cylinder(group, [0, .14, 0], .093, .093, .018, 0xb0b2a9)
      } else if (item.kind === 'trash') {
        this.box(group, [0, 0, 0], [.38, .09, .25], 0xa16c3d).rotation.y = .4
      } else if (item.kind === 'clothes') {
        this.box(group, [0, 0, 0], [.42, .12, .33], item.id === 'shirt' ? 0x657e8b : 0xa5896e).rotation.y = .55
        this.box(group, [.18, 0, -.05], [.22, .09, .16], 0x526575).rotation.y = -.3
      } else {
        this.box(group, [0, 0, 0], [.32, .025, .43], 0xd2c9aa).rotation.y = .2
        for (let i = 0; i < 3; i++) this.box(group, [0, .017, -.12 + i * .08], [.19, .004, .012], 0x747367)
      }
      this.items.set(item.id, group)
      this.scene.add(group)
      const stain = new THREE.Mesh(new THREE.CircleGeometry(.35 + index * .035, 8), new THREE.MeshBasicMaterial({ color: color.blood, transparent: true, opacity: .19, depthWrite: false }))
      stain.rotation.x = -Math.PI / 2
      stain.position.set(item.position[0] + .25, .032, item.position[2] + .1)
      this.stains.push(stain)
      this.scene.add(stain)
    }
    for (const destination of destinations) {
      const marker = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 5, 12), new THREE.MeshBasicMaterial({ color: 0xded3a6 }))
      marker.rotation.x = Math.PI / 2
      marker.position.set(destination.position[0], destination.position[1] + .1, destination.position[2])
      marker.visible = false
      this.markers.set(destination.id, marker)
      this.scene.add(marker)
    }
  }

  private buildCharacter() {
    const group = this.character
    group.position.set(.15, 0, 3.2)
    this.box(group, [0, .37, 0], [.64, .13, .58], 0x51473c)
    for (const x of [-.23, .23]) {
      this.box(group, [x, .17, .2], [.08, .34, .08], 0x51473c)
      this.box(group, [x, .51, -.21], [.23, .22, .5], 0x424946)
      this.box(group, [x, .26, -.39], [.22, .43, .22], 0x424946)
      this.box(group, [x, .08, -.48], [.25, .13, .36], 0x242925)
    }
    this.box(group, [0, .97, .02], [.62, .7, .39], 0x354953)
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.275, 1), material(0xa48b73))
    head.scale.set(.87, 1.15, .9)
    head.position.set(0, 1.48, -.05)
    head.rotation.x = -.24
    group.add(head)
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(.27, 0), material(0x262823))
    hair.scale.set(.95, .66, .94)
    hair.position.set(0, 1.65, 0)
    group.add(hair)
    for (const x of [-.36, .36]) {
      this.box(group, [x, .99, -.11], [.15, .45, .19], 0x354953).rotation.x = -.4
      this.box(group, [x * .65, .9, -.39], [.17, .15, .38], 0xa48b73).rotation.y = x * 1.8
    }
    const phone = this.box(group, [0, .99, -.6], [.25, .39, .045], new THREE.MeshBasicMaterial({ color: 0xd5b8a2 }))
    phone.rotation.x = -.55
    this.scrollingThumb = this.box(group, [.11, .99, -.558], [.065, .11, .075], 0xa48b73)
    this.scrollingThumb.rotation.x = -.55
    const light = new THREE.PointLight(0xd8b68a, 1.6, 1.4)
    light.position.set(0, 1.13, -.5)
    group.add(light)
  }

  private buildEye() {
    const outer = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), material(0xd3bda6, 0x33201e))
    outer.scale.set(.52, .32, .18)
    this.eye.add(outer)
    const iris = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0x792b32 }))
    iris.scale.set(.205, .205, .05)
    iris.position.z = .17
    this.eye.add(iris)
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0x141613 }))
    pupil.scale.set(.085, .13, .035)
    pupil.position.z = .223
    this.eye.add(pupil)
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI * 2 / 10
      const points = [
        new THREE.Vector3(Math.cos(angle) * .47, Math.sin(angle) * .27, .08),
        new THREE.Vector3(Math.cos(angle + .13) * .37, Math.sin(angle + .13) * .24, .13),
        new THREE.Vector3(Math.cos(angle) * .24, Math.sin(angle) * .18, .16),
      ]
      this.eye.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x8d3b39 })))
    }
  }

  private segment(group: THREE.Group, from: THREE.Vector3, to: THREE.Vector3) {
    const distance = from.distanceTo(to)
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.025, .037, distance, 5), material(color.blood))
    mesh.position.copy(from).add(to).multiplyScalar(.5)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())
    group.add(mesh)
  }

  setup(progress: RoomProgress) {
    this.character.visible = false
    this.eye.visible = true
    const shape = new THREE.Shape()
    shape.moveTo(0, -.26)
    shape.bezierCurveTo(-.09, -.17, -.34, .02, -.29, .16)
    shape.bezierCurveTo(-.24, .32, -.06, .3, 0, .16)
    shape.bezierCurveTo(.06, .3, .24, .32, .29, .16)
    shape.bezierCurveTo(.34, .02, .09, -.17, 0, -.26)
    for (const heart of progress.hearts) {
      const group = new THREE.Group()
      group.position.set(...heart.position)
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .10, bevelEnabled: false, curveSegments: 5 }), material(0xb5333c, 0x661e21))
      group.add(mesh)
      this.hearts.set(heart.id, group)
      this.scene.add(group)
      const vein = new THREE.Group()
      const start = new THREE.Vector3(...heart.position)
      const floor = new THREE.Vector3(start.x + .2, .055, start.z + .18)
      const wall = new THREE.Vector3(start.x < 0 ? -3.93 : 3.93, .06, floor.z + .47)
      this.segment(vein, start, floor)
      this.segment(vein, floor, wall)
      this.segment(vein, floor, new THREE.Vector3(floor.x - .53, .06, floor.z + .53))
      this.veins.set(heart.id, vein)
      this.scene.add(vein)
    }
    this.updateProgress(progress)
    this.setPlayer(PLAYER_START, 0, 0)
  }

  updateProgress(progress: RoomProgress) {
    for (const [id, group] of this.hearts) group.visible = !progress.removed.has(id)
    for (const [id, group] of this.veins) group.visible = !progress.removed.has(id)
    for (const [id, group] of this.items) group.visible = !progress.deposited.has(id) && progress.carrying?.id !== id
    for (const [id, marker] of this.markers) marker.visible = progress.puzzle === 1 && progress.carrying?.kind === id
    this.stains.forEach((stain, index) => { stain.visible = index >= Math.floor(progress.progress * this.stains.length) })
    const amount = progress.progress
    this.ambient.intensity = 1.45 + amount * 1.25
    this.ambient.color.set(0x9eaec0).lerp(new THREE.Color(0xffe0b0), amount)
    this.windowLight.color.set(0x7798ad).lerp(new THREE.Color(0xffdeac), amount)
    this.windowLight.intensity = 6 + amount * 11
    this.windowPane.color.set(0x324d69).lerp(new THREE.Color(0xe6c8a2), amount)
    this.monitorLight.intensity = 6 * (1 - progress.disabled.size / 3)
    this.monitorPane.color.set(progress.puzzle === 3 ? 0x171b1b : 0xefa86b)
    this.exitPane.color.set(progress.puzzle === 3 ? 0xd7b784 : 0x8e7957)
    this.fog.far = 13 + amount * 9
    this.eye.visible = progress.puzzle !== 3
    this.setTargets(progress.targets)
  }

  private setTargets(targets: Target[]) {
    for (const [id, mesh] of this.targetMeshes) {
      if (!targets.some(target => target.id === id)) {
        this.scene.remove(mesh)
        mesh.geometry.dispose()
        if (mesh.material instanceof THREE.Material) mesh.material.dispose()
        this.targetMeshes.delete(id)
      }
    }
    for (const target of targets) {
      if (this.targetMeshes.has(target.id)) continue
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(target.radius, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
      mesh.position.set(...target.position)
      mesh.userData.targetId = target.id
      this.scene.add(mesh)
      this.targetMeshes.set(target.id, mesh)
    }
  }

  resize(host: HTMLElement) {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    const ratio = Math.min(1, 640 / width, 480 / height)
    const w = Math.max(1, Math.round(width * ratio))
    const h = Math.max(1, Math.round(height * ratio))
    this.renderer.getSize(this.size)
    if (this.size.x !== w || this.size.y !== h) {
      this.renderer.setSize(w, h, false)
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
    }
  }

  cinematic(progress: number, reducedEffects: boolean) {
    const t = Math.min(1, progress)
    const daylight = reducedEffects ? .36 : .25 + .75 * Math.sin(t * Math.PI * 3) ** 2
    if (this.scrollingThumb) this.scrollingThumb.position.y = .99 + (reducedEffects ? 0 : Math.sin(t * Math.PI * 22) * .065)
    this.windowLight.intensity = 3 + daylight * 13
    this.windowPane.color.set(0x273e57).lerp(new THREE.Color(0xc9b28c), daylight)
    const approach = Math.max(0, (t - .45) / .55)
    const ease = approach * approach * (3 - 2 * approach)
    const beginning = new THREE.Vector3(2.45, 1.85, 1.4)
    const behind = new THREE.Vector3(0.15, 1.75, 3.85)
    const orbit = Math.min(1, t / .45)
    this.camera.position.copy(beginning).lerp(behind, orbit).lerp(new THREE.Vector3(...PLAYER_START), ease)
    this.look.set(.15, 1.27, 3.2).lerp(new THREE.Vector3(.15, 1.65, -2.5), ease)
    this.camera.lookAt(this.look)
    this.render()
  }

  setPlayer(position: Position, yaw: number, pitch: number) {
    this.player.set(...position)
    this.lookAt(yaw, pitch)
  }

  lookAt(yaw: number, pitch: number) {
    this.camera.position.copy(this.player)
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ')
    this.camera.updateMatrixWorld()
  }

  move(dx: number, dz: number) {
    const clear = (x: number, z: number) => {
      if (Math.abs(x) > ROOM_WIDTH / 2 - PLAYER_RADIUS || Math.abs(z) > ROOM_DEPTH / 2 - PLAYER_RADIUS) return false
      return !this.colliders.some(box => x > box.minX - PLAYER_RADIUS && x < box.maxX + PLAYER_RADIUS &&
        z > box.minZ - PLAYER_RADIUS && z < box.maxZ + PLAYER_RADIUS)
    }
    if (clear(this.player.x + dx, this.player.z)) this.player.x += dx
    if (clear(this.player.x, this.player.z + dz)) this.player.z += dz
  }

  targetAtCrosshair(): string | null {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera)
    const hit = this.raycaster.intersectObjects([...this.targetMeshes.values()])
      .find(intersection => intersection.object.position.distanceTo(this.camera.position) <= 2.5)
    if (!hit) return null
    const blocker = this.raycaster.intersectObjects(this.occluders)[0]
    return blocker && blocker.distance < hit.distance ? null : hit.object.userData.targetId
  }

  canReach(target: Target) {
    this.temp.set(...target.position).sub(this.camera.position)
    const distance = this.temp.length()
    if (distance > 2.5) return false
    this.raycaster.set(this.camera.position, this.temp.normalize())
    const blocker = this.raycaster.intersectObjects(this.occluders)[0]
    return !blocker || blocker.distance >= distance - target.radius
  }

  project(position: Position) {
    this.temp.set(...position)
    this.temp.project(this.camera)
    return { x: (this.temp.x + 1) / 2, y: (1 - this.temp.y) / 2, visible: this.temp.z > -1 && this.temp.z < 1 && Math.abs(this.temp.x) < .92 && Math.abs(this.temp.y) < .9 }
  }

  lookingAtEye() {
    this.camera.getWorldDirection(this.direction)
    this.temp.copy(this.monitorEye).sub(this.camera.position).normalize()
    return this.eye.visible && this.direction.dot(this.temp) > .88
  }

  updateEye(anchor: number, visible = true) {
    this.eye.visible = visible
    this.monitorEye.set(...eyeAnchors[anchor])
    this.eye.position.copy(this.monitorEye)
    this.eye.lookAt(this.camera.position)
    for (const heart of this.hearts.values()) if (heart.visible) heart.lookAt(this.camera.position)
  }

  render() {
    if (this.available) this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost)
    const materials = new Set<THREE.Material>()
    const geometries = new Set<THREE.BufferGeometry>()
    this.scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        geometries.add(object.geometry)
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
      }
    })
    for (const geometry of geometries) geometry.dispose()
    for (const mat of materials) {
      if ('map' in mat && mat.map instanceof THREE.Texture) mat.map.dispose()
      mat.dispose()
    }
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

export function createBedroom(): BedroomScene | null {
  try {
    return new BedroomScene()
  } catch {
    return null
  }
}
