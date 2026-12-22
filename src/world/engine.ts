// A small PS1-style first-person engine: low internal resolution, vertex
// snapping, 15-bit ordered dither, tape noise, and an async scripting surface
// (`await game.say(...)`, `await game.until(...)`) that the acts are written in.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import type { GameAudio } from '../audio'
import type { DirectorClient } from '../ai/client'
import type { Preferences, Session } from '../state'
import { bloodTexture } from './textures'

const LINES = 360
const EYE_HEIGHT = 1.56
const RADIUS = .24
const WALK_SPEED = 1.75

const snap = { value: new THREE.Vector2(220, 130) }

/** All world materials go through here so everything wobbles the same way. */
export function psx<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = shader => {
    shader.uniforms.uSnap = snap
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform vec2 uSnap;\nvoid main() {')
      .replace('#include <project_vertex>', `#include <project_vertex>
        if (gl_Position.w > 0.0) {
          vec2 ndc = gl_Position.xy / gl_Position.w;
          gl_Position.xy = floor(ndc * uSnap + 0.5) / uSnap * gl_Position.w;
        }`)
  }
  material.customProgramCacheKey = () => 'psx'
  return material
}

const POST_VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const POST_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene;
uniform vec2 uSize;
uniform float uTime, uGrain, uTape, uBlack, uVignette, uSat, uExposure;
uniform vec3 uTint;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bayer(vec2 p){
  vec2 q = mod(floor(p), 4.0);
  vec2 a = mod(q, 2.0); vec2 b = floor(q / 2.0);
  float lo = a.x == a.y ? (a.x > .5 ? 1.0 : 0.0) : (a.x > .5 ? 2.0 : 3.0);
  float hi = b.x == b.y ? (b.x > .5 ? 1.0 : 0.0) : (b.x > .5 ? 2.0 : 3.0);
  return (lo * 4.0 + hi + .5) / 16.0;
}
void main(){
  vec2 px = floor(vUv * uSize);
  float beat = floor(uTime * 12.0);
  float line = hash(vec2(px.y, beat));
  float band = smoothstep(.985, 1.0, sin(vUv.y * 5.0 + uTime * .55)) * uTape;
  vec2 uv = (px + .5) / uSize;
  uv.x += ((line - .5) * band * 9.0 + (line > .994 ? 5.0 * uTape : 0.0)) / uSize.x;
  float split = (.45 + uTape * 1.6) / uSize.x;
  vec3 c;
  c.r = texture2D(tScene, uv + vec2(split, 0.0)).r;
  c.g = texture2D(tScene, uv).g;
  c.b = texture2D(tScene, uv - vec2(split, 0.0)).b;
  c = pow(max(c * uExposure, 0.0), vec3(1.0 / 2.2));
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, uSat) * uTint;
  float n = hash(px + beat * 7.13) - .5;
  c += n * uGrain * (.35 + c);
  c += band * .05;
  vec2 v = vUv - .5;
  c *= 1.0 - uVignette * smoothstep(.12, .62, dot(v, v) * 1.75);
  c *= .965 + .035 * mod(px.y, 2.0);
  c = floor(max(c, 0.0) * 31.0 + bayer(px)) / 31.0;
  gl_FragColor = vec4(c * (1.0 - uBlack), 1.0);
}`

export type Vec3 = readonly [number, number, number]
export interface Interaction {
  id: string
  label: string
  at: THREE.Object3D | Vec3
  reach?: number
  enabled?: () => boolean
  use: () => void
}
interface Collider { minX: number; maxX: number; minZ: number; maxZ: number }
interface SceneOptions {
  background?: number
  fog?: [number, number]
  ambient?: [sky: number, ground: number, intensity: number]
  start: Vec3
  yaw?: number
  bounds: [minX: number, maxX: number, minZ: number, maxZ: number]
  surface?: 'wood' | 'concrete'
  exposure?: number
  tint?: number
  saturation?: number
}

const base = import.meta.env.BASE_URL
const gltf = new GLTFLoader()
const models = new Map<string, Promise<THREE.Group>>()
const images = new Map<string, Promise<THREE.Texture>>()
const loadedModels = new Map<string, THREE.Group>()
const loadedTextures = new Map<string, THREE.Texture>()

function nearest(texture: THREE.Texture | null) {
  if (!texture) return
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
}

function convert(source: THREE.Material): THREE.Material {
  const from = source as THREE.MeshStandardMaterial
  // Bring high-resolution organic scans into the same texture budget as the room.
  const image = from.map?.image as HTMLImageElement | ImageBitmap | undefined
  if (from.map && image && Math.max(image.width, image.height) > 256) {
    const canvas = document.createElement('canvas')
    const scale = 256 / Math.max(image.width, image.height)
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    from.map.image = canvas
  }
  nearest(from.map)
  const glowing = from.emissive && from.emissive.getHex() !== 0
  return psx(new THREE.MeshLambertMaterial({
    name: from.name, map: from.map, color: from.color, side: from.side,
    transparent: from.transparent, opacity: from.opacity, alphaTest: from.transparent ? .025 : from.alphaTest,
    vertexColors: from.vertexColors,
    ...(glowing ? { emissive: from.emissive, emissiveMap: from.emissiveMap ?? from.map, emissiveIntensity: .75 } : {}),
  }))
}

const alternateSurfaces: Record<string, string> = {
  '01_concrete_slime': 'T_PaintGreenM',
  '03_metal_blood_smear': 'T_MetalRust',
  '04_floorboards_dark': 'T_Floorboards',
  '06_wallpaper_yellow_mold': 'T_PaintGreenM',
  '07_ceiling_tiles_stained': 'T_CeilingTile',
}

export function preload(modelNames: string[], textureNames: string[]): Promise<unknown> {
  return Promise.all([
    ...modelNames.map(name => {
      if (!__GAME_FILES__.includes(`models/${name}.glb`)) return
      if (!models.has(name)) models.set(name, gltf.loadAsync(`${base}assets/models/${name}.glb`).then(result => {
        result.scene.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return
          object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material)
          object.castShadow = object.receiveShadow = true
        })
        if (name === 'WALLCLOCK') {
          // The same stopped clock follows the player into the void.
          const hour = result.scene.getObjectByName('WALLCLOCK_HAND_HOUR')
          const minute = result.scene.getObjectByName('WALLCLOCK_HAND_MINUTE')
          if (hour) hour.rotation.z = -(3 + 33 / 60) * Math.PI / 6
          if (minute) minute.rotation.z = -33 * Math.PI / 30
        }
        loadedModels.set(name, result.scene)
        return result.scene
      }))
      // A missing prop must never stop the game.
      return models.get(name)!.catch(() => { models.delete(name) })
    }),
    ...textureNames.map(name => {
      const file = __GAME_FILES__.includes(`textures/${name}.png`) ? name : alternateSurfaces[name]
      if (!file) return
      if (!images.has(name)) images.set(name, new THREE.TextureLoader().loadAsync(`${base}assets/textures/${file}.png`).then(texture => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        nearest(texture)
        if (name === 'T_BloodTrail' || name === 'T_BloodPool') {
          const masked = bloodTexture(name === 'T_BloodTrail' ? 22 : 44, name === 'T_BloodTrail', texture.image as CanvasImageSource)
          texture.dispose()
          loadedTextures.set(name, masked)
          return masked
        }
        loadedTextures.set(name, texture)
        return texture
      }))
      return images.get(name)!.catch(() => { images.delete(name) })
    }),
  ])
}

export class Game {
  readonly element: HTMLElement
  readonly renderer: THREE.WebGLRenderer
  readonly camera = new THREE.PerspectiveCamera(66, 16 / 9, .05, 60)
  scene = new THREE.Scene()
  readonly position = new THREE.Vector3()
  yaw = 0
  pitch = 0
  time = 0
  canMove = true
  canLook = true
  roll = 0
  tape = .12
  grain = .16
  sway = 0
  ended = false
  carrying: string | null = null

  private readonly target = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  private readonly postScene = new THREE.Scene()
  private readonly postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly post: THREE.ShaderMaterial
  private readonly controller = new AbortController()
  private readonly keys = new Set<string>()
  private readonly colliders: Collider[] = []
  private bounds: SceneOptions['bounds'] = [-1, 1, -1, 1]
  private surface: 'wood' | 'concrete' = 'wood'
  private updates = new Set<(dt: number) => void>()
  private waits = new Set<{ test: () => boolean; done: () => void }>()
  private readonly interactions = new Map<string, Interaction>()
  private focus: Interaction | null = null
  private frame = 0
  private last = performance.now()
  private stride = 0
  private lastProgress = 0
  private sayToken = 0
  private choosing: ((index: number) => void) | null = null
  private panels = 0
  private paused = false
  private cinematic = false
  private touch = matchMedia('(pointer: coarse)').matches
  private readonly stick = new THREE.Vector2()
  private readonly temp = new THREE.Vector3()
  private readonly forward = new THREE.Vector3()
  private readonly wantsLock: () => boolean

  constructor(
    root: HTMLElement,
    readonly session: Session,
    readonly preferences: Preferences,
    readonly ai: DirectorClient,
    readonly audio: GameAudio,
    onPreferences: () => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(1)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.BasicShadowMap
    this.post = new THREE.ShaderMaterial({
      vertexShader: POST_VERTEX, fragmentShader: POST_FRAGMENT, depthTest: false, depthWrite: false,
      uniforms: {
        tScene: { value: this.target.texture }, uSize: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
        uGrain: { value: .16 }, uTape: { value: .1 }, uBlack: { value: 1 }, uVignette: { value: .62 },
        uSat: { value: .85 }, uExposure: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) },
      },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post)
    quad.frustumCulled = false
    this.postScene.add(quad)

    const element = document.createElement('main')
    element.className = 'world'
    element.setAttribute('aria-label', 'First-person horror scene')
    element.innerHTML = `
      <div class="world-view"></div>
      <div class="world-flash" aria-hidden="true" hidden></div>
      <div class="world-dot" aria-hidden="true"></div>
      <button type="button" class="world-prompt" hidden><kbd>E</kbd><span></span></button>
      <section class="world-task" aria-live="polite" hidden><strong></strong><p></p></section>
      <p class="world-carry" hidden></p>
      <p class="world-say" aria-live="polite" hidden></p>
      <div class="world-choice" role="dialog" aria-label="Choice" hidden></div>
      <div class="world-title" aria-live="polite" hidden></div>
      <div class="world-panel" hidden></div>
      <button type="button" class="world-skip" hidden>Skip ▸</button>
      <div class="world-start" hidden><p></p></div>
      <div class="world-pause" role="dialog" aria-label="Paused" hidden>
        <h2>Paused</h2>
        <button type="button" data-resume>Continue</button>
        <label><input type="checkbox" data-pref="muted"> Mute sounds</label>
        <label><input type="checkbox" data-pref="reducedEffects"> Reduce flicker, shake and sudden scares</label>
        <button type="button" data-inspect>Behind the Eye</button>
        <p>WASD walk · Mouse look · E interact · 1–4 choose · Esc pause<br>You can close this tab whenever you like.</p>
      </div>`
    this.element = element
    root.append(element)
    const canvas = this.renderer.domElement
    canvas.tabIndex = 0
    this.query('.world-view').append(canvas)

    this.wantsLock = () => !this.touch && !this.panels && !this.choosing && !this.ended && !this.cinematic && this.query('.world-start').hidden
    const { signal } = this.controller
    window.addEventListener('resize', () => this.resize(), { signal })
    document.addEventListener('mousemove', event => {
      if (document.pointerLockElement === canvas) this.look(event.movementX, event.movementY)
    }, { signal })
    let drag: { id: number; x: number; y: number; stick: boolean; ox: number; oy: number } | null = null
    canvas.addEventListener('pointerdown', event => {
      this.audio.unlock()
      if (this.wantsLock() && document.pointerLockElement !== canvas) this.capture()
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: event.clientX, oy: event.clientY, stick: event.pointerType === 'touch' && event.clientX < innerWidth * .4 }
    }, { signal })
    window.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId || document.pointerLockElement === canvas) return
      if (drag.stick) this.stick.set((event.clientX - drag.ox) / 45, (event.clientY - drag.oy) / 45).clampLength(0, 1)
      else this.look((event.clientX - drag.x) * 1.5, (event.clientY - drag.y) * 1.5)
      drag.x = event.clientX
      drag.y = event.clientY
    }, { signal })
    const release = () => { drag = null; this.stick.set(0, 0) }
    window.addEventListener('pointerup', release, { signal })
    window.addEventListener('pointercancel', release, { signal })
    document.addEventListener('pointerlockchange', () => {
      this.keys.clear()
      if (document.pointerLockElement !== canvas && this.wantsLock()) this.pause(true)
    }, { signal })
    window.addEventListener('keydown', event => {
      if (this.ai.inspectorOpen) return
      const key = event.key.toLowerCase()
      if (key === 'escape') {
        if (document.pointerLockElement !== canvas && !this.panels && !this.choosing) this.pause(!this.paused)
        return
      }
      if (this.paused) return
      if (this.choosing && /^[1-4]$/.test(key)) {
        this.element.querySelectorAll<HTMLButtonElement>('.world-choice button')[Number(key) - 1]?.click()
        return
      }
      if ((key === 'e' || key === ' ') && !event.repeat && !this.panels && !this.choosing) {
        if (this.focus) event.preventDefault()
        this.use()
      } else if (/^(w|a|s|d|arrow(up|down|left|right))$/.test(key) && !this.panels) {
        event.preventDefault()
        this.keys.add(key)
      }
    }, { signal })
    window.addEventListener('keyup', event => this.keys.delete(event.key.toLowerCase()), { signal })
    window.addEventListener('blur', () => this.keys.clear(), { signal })
    this.query('.world-prompt').addEventListener('click', () => this.use(), { signal })
    this.query('[data-resume]').addEventListener('click', () => { this.pause(false); this.capture() }, { signal })
    this.query('[data-inspect]').addEventListener('click', () => this.ai.openInspector(), { signal })
    for (const input of element.querySelectorAll<HTMLInputElement>('[data-pref]')) {
      input.addEventListener('change', () => {
        this.preferences[input.dataset.pref as keyof Preferences] = input.checked
        onPreferences()
      }, { signal })
    }
    this.resize()
    this.frame = requestAnimationFrame(this.loop)
  }

  query<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.element.querySelector<T>(selector)!
  }

  get calm() { return this.preferences.reducedEffects }
  /** Seconds since the player last completed something. */
  get idle() { return this.time - this.lastProgress }
  progressed() { this.lastProgress = this.time }

  capture() {
    if (this.touch) return
    try {
      const request = this.renderer.domElement.requestPointerLock() as Promise<void> | undefined
      request?.catch?.(() => { /* Dragging still looks around. */ })
    } catch { /* Dragging still looks around. */ }
  }

  releasePointer() {
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock()
    this.keys.clear()
  }

  private pause(on: boolean) {
    if (this.ended) return
    this.paused = on
    this.audio.setPaused(on)
    this.keys.clear()
    this.query('.world-pause').hidden = !on
    for (const input of this.element.querySelectorAll<HTMLInputElement>('[data-pref]')) input.checked = this.preferences[input.dataset.pref as keyof Preferences]
    if (on) this.releasePointer()
  }

  private look(dx: number, dy: number) {
    if (!this.canLook || this.paused || this.panels) return
    this.yaw -= dx * .0021
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * .0021, -1.35, 1.35)
  }

  private resize() {
    const width = Math.max(1, this.element.clientWidth)
    const height = Math.max(1, this.element.clientHeight)
    const w = Math.max(2, Math.round(LINES * Math.min(2.2, width / height)))
    this.renderer.setSize(w, LINES, false)
    this.target.setSize(w, LINES)
    this.post.uniforms.uSize.value.set(w, LINES)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  // ---- Scene building -------------------------------------------------------

  begin(options: SceneOptions) {
    this.clearScene()
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(options.background ?? 0x000000)
    if (options.fog) this.scene.fog = new THREE.Fog(options.background ?? 0, ...options.fog)
    if (options.ambient) this.scene.add(new THREE.HemisphereLight(...options.ambient))
    this.position.set(options.start[0], options.start[1], options.start[2])
    this.yaw = options.yaw ?? 0
    this.pitch = 0
    this.roll = 0
    this.sway = 0
    this.bounds = options.bounds
    this.surface = options.surface ?? 'wood'
    this.canMove = this.canLook = true
    this.camera.fov = 66
    this.camera.updateProjectionMatrix()
    this.post.uniforms.uExposure.value = options.exposure ?? 1
    this.post.uniforms.uSat.value = options.saturation ?? .85
    this.post.uniforms.uTint.value.set(options.tint ?? 0xffffff).convertLinearToSRGB()
    this.progressed()
  }

  private clearScene() {
    this.updates.clear()
    this.interactions.clear()
    this.colliders.length = 0
    this.focus = null
    this.carry(null)
    this.task(null)
    const shared = new Set<unknown>([...loadedTextures.values()])
    const keep = new Set<unknown>()
    for (const model of loadedModels.values()) model.traverse(object => {
      if (object instanceof THREE.Mesh) {
        keep.add(object.geometry)
        for (const material of [object.material].flat()) {
          keep.add(material)
          const map = (material as THREE.MeshLambertMaterial).map
          if (map) shared.add(map)
        }
      }
    })
    this.scene.traverse(object => {
      if (object instanceof THREE.Light && 'shadow' in object) (object as THREE.SpotLight).shadow?.dispose()
      if (object instanceof Reflector || object instanceof THREE.InstancedMesh) object.dispose()
      if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Sprite)) return
      if (!keep.has(object.geometry)) object.geometry.dispose()
      for (const material of [object.material].flat() as THREE.Material[]) {
        if (keep.has(material)) continue
        const map = (material as THREE.MeshLambertMaterial).map
        if (map && !shared.has(map) && !map.userData.shared) map.dispose()
        material.dispose()
      }
    })
  }

  texture(name: string, repeatX = 1, repeatY = 1): THREE.Texture | null {
    let source = loadedTextures.get(name)
    if (!source && (name === 'T_BloodPool' || name === 'T_BloodTrail')) {
      source = bloodTexture(name === 'T_BloodTrail' ? 22 : 44, name === 'T_BloodTrail')
      loadedTextures.set(name, source)
    }
    if (!source) return null
    if (repeatX === 1 && repeatY === 1) return source
    const texture = source.clone()
    texture.repeat.set(repeatX, repeatY)
    return texture
  }

  image(name: string) { return loadedTextures.get(name)?.image as CanvasImageSource | undefined }

  lambert(options: THREE.MeshLambertMaterialParameters) { return psx(new THREE.MeshLambertMaterial(options)) }
  glow(options: THREE.MeshBasicMaterialParameters) { return psx(new THREE.MeshBasicMaterial(options)) }

  /** Adds a supplied GLB, scaled uniformly, standing at `at` and turned by `yaw`. */
  model(name: string, at: Vec3, yaw = 0, scale = 1, parent: THREE.Object3D = this.scene): THREE.Group {
    const source = loadedModels.get(name)
    const group = new THREE.Group()
    if (source) group.add(cloneSkinned(source))
    else {
      const wood = 0x514438
      const furniture: Record<string, [Vec3, Vec3, number][]> = {
        Room_Kotatsu_Table: [[[0, .43, 0], [1.5, .1, 1.3], wood], ...[-.6, .6].flatMap(x => [-.5, .5].map(z => [[x, .2, z], [.12, .4, .12], wood] as [Vec3, Vec3, number]))],
        Bed_01: [[[0, .25, 0], [.98, .5, 1.98], wood], [[0, .5, 0], [.94, .19, 1.92], 0x797064], [[0, .65, -.94], [.98, .7, .1], wood]],
        NIGHTSTAND: [[[0, .28, 0], [.52, .56, .4], wood]],
        Wardrobe_01: [[[0, .98, 0], [1.05, 1.96, .59], wood]],
        Door_Barricaded_01: [[[0, 1.03, 0], [1.08, 2.06, .1], wood]],
        Prop_CRT_SecurityMonitor: [[[0, .28, 0], [.4, .49, .4], 0x4d4a42]],
        CRTTV: [[[0, .28, 0], [.8, .54, .6], 0x48433e]],
        Rocking_Chair_01: [[[0, .42, 0], [.42, .1, .48], wood], [[0, .76, -.2], [.42, .65, .08], wood], [[0, .19, 0], [.32, .38, .35], wood]],
      }
      for (const [position, size, color] of furniture[name] ?? []) this.box(position, size, this.lambert({ color }), group)
    }
    group.position.set(...at)
    group.rotation.y = yaw
    group.scale.setScalar(scale)
    parent.add(group)
    return group
  }

  mesh(geometry: THREE.BufferGeometry, material: THREE.Material, at: Vec3 = [0, 0, 0], parent: THREE.Object3D = this.scene): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  box(at: Vec3, size: Vec3, material: THREE.Material, parent?: THREE.Object3D) {
    return this.mesh(new THREE.BoxGeometry(...size), material, at, parent)
  }

  /** A flat, single-sided surface. `facing` is the yaw of its normal. */
  panel(at: Vec3, width: number, height: number, facing: number, material: THREE.Material, parent?: THREE.Object3D) {
    const mesh = this.mesh(new THREE.PlaneGeometry(width, height), material, at, parent)
    mesh.rotation.y = facing
    mesh.castShadow = false
    return mesh
  }

  decal(at: Vec3, width: number, height: number, facing: number | 'floor', map: THREE.Texture | null, opacity = 1) {
    const mesh = this.panel(at, width, height, 0, psx(new THREE.MeshLambertMaterial({ map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })))
    mesh.visible = Boolean(map)
    if (facing === 'floor') mesh.rotation.set(-Math.PI / 2, 0, at[0] * 3)
    else mesh.rotation.y = facing
    return mesh
  }

  /** Floor, ceiling and four walls, tiled about once per metre. */
  shell(bounds: [number, number, number, number], height: number, floor: THREE.Texture | null, wall: THREE.Texture | null, ceiling: THREE.Texture | null, tile = 1, colors: [number, number, number] = [0xffffff, 0xffffff, 0xffffff]) {
    const [minX, maxX, minZ, maxZ] = bounds
    const w = maxX - minX
    const d = maxZ - minZ
    const x = (minX + maxX) / 2
    const z = (minZ + maxZ) / 2
    const surface = (map: THREE.Texture | null, rx: number, ry: number, color: number) => {
      const copy = map?.clone() ?? null
      copy?.repeat.set(rx / tile, ry / tile)
      return this.lambert({ map: copy, color })
    }
    const lay = (y: number, material: THREE.Material, turn: number) => {
      const mesh = this.mesh(new THREE.PlaneGeometry(w, d, 4, 4), material, [x, y, z])
      mesh.rotation.x = turn
      mesh.castShadow = false
    }
    lay(0, surface(floor, w, d, colors[0]), -Math.PI / 2)
    lay(height, surface(ceiling, w, d, colors[2]), Math.PI / 2)
    this.panel([x, height / 2, minZ], w, height, 0, surface(wall, w, height, colors[1]))
    this.panel([x, height / 2, maxZ], w, height, Math.PI, surface(wall, w, height, colors[1]))
    this.panel([minX, height / 2, z], d, height, Math.PI / 2, surface(wall, d, height, colors[1]))
    this.panel([maxX, height / 2, z], d, height, -Math.PI / 2, surface(wall, d, height, colors[1]))
  }

  spot(at: Vec3, to: Vec3, color: number, intensity: number, angle = .8, shadow = true) {
    const light = new THREE.SpotLight(color, intensity, 14, angle, .45, 1.5)
    light.position.set(...at)
    light.target.position.set(...to)
    if (shadow) {
      light.castShadow = true
      light.shadow.mapSize.set(512, 512)
      light.shadow.camera.near = .1
      light.shadow.bias = -.004
      light.shadow.normalBias = .02
    }
    this.scene.add(light, light.target)
    return light
  }

  point(at: Vec3, color: number, intensity: number, distance = 6, parent: THREE.Object3D = this.scene) {
    const light = new THREE.PointLight(color, intensity, distance, 1.6)
    light.position.set(...at)
    parent.add(light)
    return light
  }

  solid(minX: number, maxX: number, minZ: number, maxZ: number) {
    const box = { minX, maxX, minZ, maxZ }
    this.colliders.push(box)
    return () => { const i = this.colliders.indexOf(box); if (i >= 0) this.colliders.splice(i, 1) }
  }

  setBounds(bounds: SceneOptions['bounds']) { this.bounds = bounds }

  // ---- Script surface -------------------------------------------------------

  /** Runs every frame until the scene changes; returns a stop function. */
  every(update: (dt: number) => void) {
    this.updates.add(update)
    return () => { this.updates.delete(update) }
  }

  interact(interaction: Interaction) {
    this.interactions.set(interaction.id, interaction)
    return () => { this.interactions.delete(interaction.id) }
  }

  /** Resolves on game time, so pausing pauses the script as well. Never resolves after dispose. */
  until(test: () => boolean): Promise<void> {
    return new Promise(done => this.waits.add({ test, done }))
  }

  wait(seconds: number): Promise<void> {
    const end = this.time + seconds
    return this.until(() => this.time >= end)
  }

  distance(at: THREE.Object3D | Vec3): number {
    this.locate(at)
    return Math.hypot(this.temp.x - this.position.x, this.temp.z - this.position.z)
  }

  private locate(at: THREE.Object3D | Vec3): THREE.Vector3 {
    return at instanceof THREE.Object3D ? at.getWorldPosition(this.temp) : this.temp.set(at[0], at[1], at[2])
  }

  /** 1 when looking straight at the point, falling to -1 behind the player. */
  facing(at: THREE.Object3D | Vec3): number {
    this.locate(at).sub(this.camera.position).normalize()
    return this.camera.getWorldDirection(this.forward).dot(this.temp)
  }

  async say(text: string, seconds = 1.5 + text.length * .052, voice: 'self' | 'eye' | 'friend' | 'note' = 'self') {
    const token = ++this.sayToken
    const line = this.query('.world-say')
    line.textContent = text
    line.dataset.voice = voice
    line.hidden = false
    await this.wait(seconds)
    if (token === this.sayToken) line.hidden = true
  }

  hush() {
    this.sayToken++
    this.query('.world-say').hidden = true
  }

  task(title: string | null, detail = '') {
    const task = this.query('.world-task')
    task.hidden = title === null
    if (title === null) return
    task.querySelector('strong')!.textContent = title
    task.querySelector('p')!.textContent = detail
  }

  carry(label: string | null) {
    this.carrying = label
    const element = this.query('.world-carry')
    element.hidden = label === null
    element.textContent = label ? `Holding: ${label}` : ''
  }

  title(text: string | null, className = '') {
    const title = this.query('.world-title')
    title.hidden = text === null
    title.className = `world-title ${className}`
    title.textContent = text ?? ''
  }

  /** Holds the game on a question. Every option always works. */
  choose(text: string, options: string[], voice: 'eye' | 'friend' = 'eye'): Promise<number> {
    const box = this.query('.world-choice')
    box.dataset.voice = voice
    box.replaceChildren()
    const line = document.createElement('p')
    line.textContent = text
    box.append(line)
    box.hidden = false
    return new Promise(resolve => {
      this.choosing = index => {
        this.choosing = null
        box.hidden = true
        this.capture()
        resolve(index)
      }
      // After `choosing` is set, so losing the mouse does not open the pause menu.
      this.releasePointer()
      options.forEach((option, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.innerHTML = '<kbd></kbd><span></span>'
        button.querySelector('kbd')!.textContent = String(index + 1)
        button.querySelector('span')!.textContent = option
        button.addEventListener('click', () => this.choosing?.(index))
        box.append(button)
      })
    })
  }

  get busy() { return Boolean(this.choosing || this.panels) }

  /** Opens a DOM panel over the frozen player; the callback closes it. */
  openPanel(build: (host: HTMLElement, close: () => void) => void): Promise<void> {
    this.panels++
    this.releasePointer()
    const host = this.query('.world-panel')
    host.replaceChildren()
    host.hidden = false
    return new Promise(resolve => build(host, () => {
      if (host.hidden) return
      this.panels--
      host.hidden = true
      host.replaceChildren()
      this.capture()
      resolve()
    }))
  }

  black(on: boolean | number) { this.post.uniforms.uBlack.value = Number(on) }
  get blackness() { return this.post.uniforms.uBlack.value as number }

  async fade(to: number, seconds: number) {
    const from = this.blackness
    const start = this.time
    // Eight steps: a held-frame fade, not a smooth one.
    const stop = this.every(() => this.black(from + (to - from) * Math.min(1, Math.floor((this.time - start) / seconds * 8) / 8)))
    await this.wait(seconds + .02)
    stop()
    this.black(to)
  }

  set exposure(value: number) { this.post.uniforms.uExposure.value = value }
  get exposure() { return this.post.uniforms.uExposure.value as number }
  set saturation(value: number) { this.post.uniforms.uSat.value = value }

  /** Turns the player's head towards a point in stiff steps. */
  async turnTo(at: THREE.Object3D | Vec3, seconds: number) {
    this.locate(at)
    const dx = this.temp.x - this.position.x
    const dz = this.temp.z - this.position.z
    const yaw = Math.atan2(-dx, -dz)
    const pitch = Math.atan2(this.temp.y - this.position.y, Math.hypot(dx, dz))
    const fromYaw = this.yaw
    const fromPitch = this.pitch
    const delta = Math.atan2(Math.sin(yaw - fromYaw), Math.cos(yaw - fromYaw))
    const start = this.time
    this.canLook = false
    const stop = this.every(() => {
      const t = Math.min(1, (this.time - start) / seconds)
      const k = Math.floor(t * t * (3 - 2 * t) * 24) / 24
      this.yaw = fromYaw + delta * k
      this.pitch = fromPitch + (pitch - fromPitch) * k
    })
    await this.wait(seconds + .02)
    stop()
    this.yaw = fromYaw + delta
    this.pitch = pitch
  }

  /** One picture over everything, briefly. Suppressed to a dim still when effects are reduced. */
  async flash(url: string, seconds: number, opacity = .5) {
    const flash = this.query('.world-flash')
    flash.style.backgroundImage = `url(${url})`
    flash.style.opacity = String(this.calm ? Math.min(.25, opacity) : opacity)
    flash.hidden = false
    await this.wait(seconds)
    flash.hidden = true
  }

  /** Shows a skip button for the length of a cinematic. */
  skippable(run: Promise<void>): Promise<void> {
    const button = this.query<HTMLButtonElement>('.world-skip')
    button.hidden = false
    this.cinematic = true
    this.releasePointer()
    return new Promise(resolve => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        button.hidden = true
        button.onclick = null
        this.cinematic = false
        resolve()
      }
      button.onclick = () => {
        // Drop the rest of the cinematic's script; nothing else is waiting while one plays.
        this.waits.clear()
        finish()
      }
      void run.then(finish)
    })
  }

  /** Browsers only capture the mouse after a click, so waking up is that click. */
  async wake(text: string) {
    const start = this.query('.world-start')
    start.querySelector('p')!.textContent = text
    start.hidden = false
    await new Promise<void>(resolve => {
      const go = () => {
        window.removeEventListener('keydown', key)
        start.removeEventListener('click', go)
        resolve()
      }
      const key = (event: KeyboardEvent) => { if (event.key === 'e' || event.key === 'Enter') go() }
      window.addEventListener('keydown', key, { signal: this.controller.signal })
      start.addEventListener('click', go)
    })
    start.hidden = true
    this.audio.unlock()
    this.capture()
  }

  private use() {
    if (this.paused || this.panels || this.choosing || !this.focus) return
    this.focus.use()
  }

  /** Development and test hook: performs an available interaction by id. */
  trigger(id: string) {
    const item = this.interactions.get(id)
    if (!item || item.enabled?.() === false || this.busy) return false
    item.use()
    return true
  }

  available() {
    return [...this.interactions.values()].filter(item => item.enabled?.() !== false).map(item => item.id)
  }

  // ---- Frame ----------------------------------------------------------------

  private blocked(x: number, z: number) {
    const [minX, maxX, minZ, maxZ] = this.bounds
    if (x < minX + RADIUS || x > maxX - RADIUS || z < minZ + RADIUS || z > maxZ - RADIUS) return true
    return this.colliders.some(box => x > box.minX - RADIUS && x < box.maxX + RADIUS && z > box.minZ - RADIUS && z < box.maxZ + RADIUS)
  }

  private walk(dt: number) {
    if (!this.canMove || this.busy) return
    const key = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
    if (this.canLook) this.yaw += (key('arrowleft', '') - key('arrowright', '')) * dt * 1.7
    const forward = key('w', 'arrowup') - key('s', 'arrowdown') - this.stick.y
    const strafe = Number(this.keys.has('d')) - Number(this.keys.has('a')) + this.stick.x
    const length = Math.max(1, Math.hypot(forward, strafe))
    const dx = (strafe * Math.cos(this.yaw) - forward * Math.sin(this.yaw)) * dt * WALK_SPEED / length
    const dz = (-forward * Math.cos(this.yaw) - strafe * Math.sin(this.yaw)) * dt * WALK_SPEED / length
    const { x, z } = this.position
    if (!this.blocked(x + dx, z)) this.position.x += dx
    if (!this.blocked(this.position.x, z + dz)) this.position.z += dz
    const moved = Math.hypot(this.position.x - x, this.position.z - z)
    const before = Math.floor(this.stride / .78)
    this.stride += moved
    if (Math.floor(this.stride / .78) !== before) this.audio.footstep(this.surface)
  }

  private findFocus() {
    let best: Interaction | null = null
    let score = .86
    if (!this.busy && this.canLook) for (const item of this.interactions.values()) {
      if (item.enabled?.() === false) continue
      const point = this.locate(item.at)
      const distance = point.distanceTo(this.camera.position)
      if (distance > (item.reach ?? 1.9)) continue
      const aim = this.facing(item.at)
      if (aim > score) { score = aim; best = item }
    }
    this.focus = best
    const prompt = this.query('.world-prompt')
    prompt.hidden = !best
    if (best) prompt.querySelector('span')!.textContent = best.label
    const dot = this.query('.world-dot')
    dot.classList.toggle('ready', Boolean(best))
    dot.hidden = this.busy || this.cinematic || !this.canLook
  }

  step(dt: number) {
    this.time += dt
    this.walk(dt)
    const bob = this.calm ? 0 : Math.sin(this.stride / .78 * Math.PI) * .022
    const drift = this.calm ? 0 : this.sway
    this.camera.position.copy(this.position)
    this.camera.position.y += bob
    this.camera.rotation.set(
      this.pitch + (this.calm ? 0 : Math.sin(this.time * .9) * .004) + Math.sin(this.time * .63) * drift * .02,
      this.yaw + (this.calm ? 0 : Math.sin(this.time * .7) * .003) + Math.sin(this.time * .47) * drift * .025,
      this.roll + Math.sin(this.time * .52) * drift * .03, 'YXZ')
    for (const update of [...this.updates]) update(dt)
    this.camera.updateMatrixWorld()
    this.findFocus()
    for (const wait of [...this.waits]) if (wait.test()) { this.waits.delete(wait); wait.done() }
  }

  render() {
    snap.value.set(...(this.calm ? [900, 600] : [220, 130]) as [number, number])
    const uniforms = this.post.uniforms
    uniforms.uTime.value = this.calm ? 0 : this.time
    uniforms.uGrain.value = this.calm ? .05 : this.grain
    uniforms.uTape.value = this.calm ? 0 : this.tape
    this.renderer.setRenderTarget(this.target)
    this.renderer.render(this.scene, this.camera)
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.postScene, this.postCamera)
  }

  private loop = (now: number) => {
    if (this.ended) return
    this.frame = requestAnimationFrame(this.loop)
    const dt = Math.min(.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    if (!this.paused && !document.hidden && !this.ai.inspectorOpen) this.step(dt)
    this.render()
  }

  dispose() {
    if (this.ended) return
    this.releasePointer()
    this.ended = true
    this.audio.setPaused(false)
    cancelAnimationFrame(this.frame)
    this.controller.abort()
    this.waits.clear()
    this.clearScene()
    this.target.dispose()
    this.post.dispose()
    this.renderer.dispose()
    // The cached models live in module scope, so the next run re-uploads them.
    this.renderer.forceContextLoss()
    this.element.remove()
  }
}

export const eyeLevel = (x: number, z: number): Vec3 => [x, EYE_HEIGHT, z]
