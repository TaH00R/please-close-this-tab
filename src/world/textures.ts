// Procedural surface and anatomy textures, including fallbacks for supplied assets.
import * as THREE from 'three'
import { seeded } from '../art'

export function valueNoise(seed: number) {
  const random = seeded(seed)
  const size = 64
  const grid = Float32Array.from({ length: size * size }, () => random())
  const at = (x: number, y: number) => grid[((y % size) + size) % size * size + ((x % size) + size) % size]
  const smooth = (x: number, y: number) => {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = (x - x0) ** 2 * (3 - 2 * (x - x0))
    const fy = (y - y0) ** 2 * (3 - 2 * (y - y0))
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) +
      (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  }
  return (x: number, y: number) => smooth(x, y) * .55 + smooth(x * 2.1, y * 2.1) * .3 + smooth(x * 4.3, y * 4.3) * .15
}

function make(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return [canvas, canvas.getContext('2d')!]
}

export function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

type Rgb = [number, number, number]
const mix = (a: Rgb, b: Rgb, t: number): Rgb => {
  const k = Math.max(0, Math.min(1, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

function pixels(size: number, shade: (x: number, y: number) => Rgb): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const [canvas, ctx] = make(size, size)
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    image.data.set([...shade(x, y), 255], (y * size + x) * 4)
  }
  ctx.putImageData(image, 0, 0)
  return [canvas, ctx]
}

function vein(ctx: CanvasRenderingContext2D, random: () => number, x: number, y: number, angle: number, length: number, width: number) {
  for (let i = 0; i < length; i++) {
    angle += (random() - .5) * .75
    x += Math.cos(angle) * 1.4
    y += Math.sin(angle) * 1.4
    ctx.fillRect(x, y, width, width)
    if (length > 9 && random() < .1) vein(ctx, random, x, y, angle + (random() > .5 ? .8 : -.8), (length - i) * .55, 1)
  }
}

/** Azimuthal map: the pupil is the centre of the image, the back of the eye is the rim. */
export function eyeTexture(seed: number): THREE.CanvasTexture {
  const size = 256
  const noise = valueNoise(seed)
  const random = seeded(seed * 31 + 7)
  const irisTones: [Rgb, Rgb][] = [[[88, 104, 112], [38, 48, 58]], [[108, 82, 44], [46, 30, 17]], [[98, 104, 70], [38, 44, 28]]]
  const [light, dark] = irisTones[seed % irisTones.length]
  const [canvas, ctx] = pixels(size, (x, y) => {
    const dx = x - size / 2 - 2
    const dy = y - size / 2 + 1
    const wobble = (noise(x / 13, y / 13) - .5) * 7
    const r = Math.hypot(dx, dy * 1.05) + wobble
    const n = noise(x / 9 + 20, y / 9)
    if (r < 41) {
      const mottled = noise(x / 5, y / 5 + 40)
      let tone = mix(light, dark, mottled * 1.35 - .15)
      if (r < 25) tone = mix(tone, [120, 84, 38], (25 - r) / 14 * mottled)
      return r > 35 ? mix(tone, [18, 14, 13], (r - 35) / 7) : tone
    }
    let tone = mix([214, 200, 172], [178, 148, 112], n * 1.5 - .3)
    tone = mix(tone, [150, 58, 46], (r - 62) / 72 + (n - .5) * .5)
    return r < 46 ? mix([66, 38, 32], tone, (r - 41) / 5) : tone
  })
  for (let i = 0; i < 44; i++) {
    const angle = random() * Math.PI * 2
    const start = 88 + random() * 38
    ctx.fillStyle = ['#8a1f1ccc', '#a8302a99', '#6b1213cc'][i % 3]
    vein(ctx, random, 128 + Math.cos(angle) * start, 128 + Math.sin(angle) * start, angle + Math.PI, 18 + random() * 32, random() > .74 ? 2 : 1)
  }
  ctx.fillStyle = '#5c0f10aa'
  for (let i = 0; i < 5; i++) ctx.fillRect(70 + random() * 120, 175 + random() * 30, 3 + random() * 8, 2 + random() * 4)
  return toTexture(canvas)
}

export function fleshTexture(seed: number, base: Rgb = [84, 30, 27], deep: Rgb = [28, 9, 10], pale: Rgb = [142, 92, 74]): THREE.CanvasTexture {
  const noise = valueNoise(seed)
  const random = seeded(seed + 99)
  const size = 128
  const [canvas, ctx] = pixels(size, (x, y) => {
    // The grid repeats every 64 units, so these scales tile.
    const n = noise(x / 8, y / 16)
    const ridge = Math.abs(noise(x / 4 + 9, y / 32) - .5) * 2
    let tone = mix(deep, base, n * 1.5 - .1)
    if (ridge < .13) tone = mix(tone, deep, .75)
    return n > .62 ? mix(tone, pale, (n - .62) * 3.4) : tone
  })
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#1c0a16aa' : '#4c1220bb'
    vein(ctx, random, random() * size, random() * size, random() * 7, 46, 1 + i % 2)
  }
  return toTexture(canvas)
}

export function skinTexture(): THREE.CanvasTexture {
  return fleshTexture(77, [96, 62, 50], [40, 21, 19], [140, 104, 84])
}

/** Irregular branching fracture; used once over the frozen desktop. */
export function drawCracks(canvas: HTMLCanvasElement, width: number, height: number) {
  canvas.width = Math.max(1, Math.round(width / 2))
  canvas.height = Math.max(1, Math.round(height / 2))
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const random = seeded(90210)
  const cx = canvas.width * .53
  const cy = canvas.height * .44
  const branch = (x: number, y: number, angle: number, energy: number, wide: number) => {
    while (energy > 0) {
      const step = 5 + random() * 23
      angle += (random() - .5) * (random() > .8 ? 1.7 : .5)
      const nx = x + Math.cos(angle) * step
      const ny = y + Math.sin(angle) * step
      ctx.lineWidth = wide + 1
      ctx.strokeStyle = '#050608d0'
      ctx.beginPath(); ctx.moveTo(x + 1, y + 1); ctx.lineTo(nx + 1, ny + 1); ctx.stroke()
      ctx.lineWidth = wide
      ctx.strokeStyle = random() > .35 ? '#dfe6e6cc' : '#8b9a9c88'
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke()
      if (random() < .26 && energy > 60) branch(nx, ny, angle + (random() > .5 ? 1 : -1) * (.4 + random() * .9), energy * .45, Math.max(.5, wide * .6))
      if (random() < .12) {
        ctx.fillStyle = '#0a0d0fbb'
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny)
        ctx.lineTo(nx + (random() - .5) * 34, ny + (random() - .5) * 34); ctx.fill()
      }
      x = nx
      y = ny
      energy -= step
    }
  }
  for (let i = 0; i < 15; i++) branch(cx + (random() - .5) * 14, cy + (random() - .5) * 14, i * .42 + random() * .5, canvas.width * (.25 + random() * .5), .8 + random() * 1.1)
}

/** Cut irregular translucent stains out of supplied PSX blood textures. */
export function bloodTexture(seed: number, trail: boolean, source?: CanvasImageSource): THREE.CanvasTexture {
  const size = 128
  const [canvas, ctx] = make(size, size)
  if (source) ctx.drawImage(source, 0, 0, size, size)
  else { ctx.fillStyle = '#4b1514'; ctx.fillRect(0, 0, size, size) }
  const image = ctx.getImageData(0, 0, size, size)
  const noise = valueNoise(seed)
  const random = seeded(seed)
  const drops = Array.from({ length: 14 }, () => ({
    x: .2 + random() * .6, y: .23 + random() * .68, r: .012 + random() * .055,
  }))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    const n = noise(x / 7, y / 9)
    const drift = (noise(y / 11, 4) - .5) * .17
    const distance = trail
      ? Math.abs(u - .5 + drift) / (.12 + .14 * (1 - v)) + Math.max(0, .1 - v) * 8 + Math.max(0, v - .76) * 5
      : Math.hypot((u - .48) / .39, (v - .49) / .32)
    const edge = 1 - distance + (n - .5) * 1.15
    const spatter = drops.some(drop => Math.hypot(u - drop.x, v - drop.y) < drop.r * (.65 + n * .7))
    const alpha = Math.max(spatter ? .68 : 0, Math.min(.94, Math.max(0, edge * 4)))
    const index = (y * size + x) * 4
    image.data[index] *= .55 + n * .6
    image.data[index + 1] *= .48 + n * .45
    image.data[index + 2] *= .48 + n * .5
    image.data[index + 3] = Math.round(alpha * 255)
  }
  ctx.putImageData(image, 0, 0)
  const texture = toTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  return texture
}

/** Grime for mirrors and glass. Transparent. */
export function grimeTexture(seed: number, tone = '58,50,36'): THREE.CanvasTexture {
  const noise = valueNoise(seed)
  const [canvas, ctx] = make(64, 64)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const edge = Math.max(Math.abs(x - 32), Math.abs(y - 32)) / 32
    const alpha = Math.max(0, noise(x / 8, y / 8) * .9 - .42 + edge ** 4 * .7)
    ctx.fillStyle = `rgba(${tone},${Math.min(.9, alpha)})`
    ctx.fillRect(x, y, 1, 1)
  }
  return toTexture(canvas)
}

export type Face = 'plain' | 'tired' | 'smile' | 'reflection'
/** Repaints the supplied character texture. On that sheet the face lies on its side: up is +x. */
export function characterTexture(source: CanvasImageSource, kind: Face): THREE.CanvasTexture {
  const [canvas, ctx] = make(512, 512)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source, 0, 0, 512, 512)
  // (u: up the face, v: across the face) from the point between the eyes.
  const dot = (u: number, v: number, ru: number, rv: number, color: string) => {
    ctx.fillStyle = color
    for (let i = -Math.ceil(ru); i <= ru; i++) {
      const half = Math.round(rv * Math.sqrt(Math.max(0, 1 - (i / ru) ** 2)))
      if (half) ctx.fillRect(454 + u + i, 239 + v - half, 1, half * 2)
    }
  }
  // The reflection's grin wears the same stained shirt.
  const grin = kind === 'smile' || kind === 'reflection'
  if (kind !== 'plain') {
    const random = seeded(kind.length * 17)
    for (const side of [-1, 1]) {
      const v = side * 12.5
      if (!grin) {
        dot(-4, v, 7, 9, '#553133a8')
        dot(0, v, 2.5, 6, '#bba08d')
        dot(0, v, 3, 2, '#140c0b')
        ctx.fillStyle = '#a82a25'
        ctx.fillRect(453, 239 + v - 5, 1, 3)
        ctx.fillRect(455, 239 + v + 3, 1, 3)
      } else {
        dot(-1, v, 5, 9, '#321315')
        dot(side * 1.2, v, side === 1 ? 3 : 4.5, 7, '#cfb2a1')
        dot(side * 1.2, v - 1, 2, 2, '#170a09')
        ctx.fillStyle = '#a3231f'
        for (let i = 0; i < 6; i++) ctx.fillRect(449 + random() * 11, 239 + v - 6 + random() * 12, 1, 3)
      }
    }
    if (grin) for (let v = -18; v <= 20; v++) {
      const bend = (v / (v < 0 ? 18 : 20)) ** 2
      const top = Math.round(-19 + bend * 8 + v * .09)
      const depth = Math.round(5 * (1 - bend) + 2)
      ctx.fillStyle = '#160304'
      ctx.fillRect(454 + top - depth, 239 + v, depth, 1)
      if ((v + Math.floor((v + 18) / 7)) % 5 && depth > 4) {
        ctx.fillStyle = '#b5a78a'
        ctx.fillRect(454 + top - depth + 1, 239 + v, Math.floor(depth / 2) - 1, 1)
        ctx.fillRect(454 + top - Math.floor(depth / 2) + 1, 239 + v, Math.floor(depth / 2) - 1, 1)
      }
    }
    if (!grin) {
      dot(-20, 0, 1.4, 9, '#51342d')
      dot(-13, -3, 1.5, 3, '#644039')
    }
    if (kind !== 'smile') {
      const noise = valueNoise(61)
      for (let y = 0; y < 200; y += 2) for (let x = 0; x < 224; x += 2) {
        const n = noise(x / 15, y / 21)
        if (n > .6 - Math.max(0, y - 60) / 900) {
          ctx.fillStyle = n > .7 ? '#3d0c0ce0' : '#64191690'
          ctx.fillRect(x, y, 2, 2)
        }
      }
      ctx.fillStyle = '#2a2a1c40'
      ctx.fillRect(0, 0, 512, 512)
    }
  }
  const texture = toTexture(canvas)
  texture.flipY = false
  return texture
}

/** Original face used when the licensed character model is unavailable. */
export function faceTexture(kind: Face): THREE.CanvasTexture {
  const [canvas, ctx] = make(48, 64)
  const noise = valueNoise(92)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) {
    const edge = Math.hypot((x - 23.5) / 23, (y - 32) / 33)
    if (edge > 1) continue
    const n = noise(x / 5, y / 7)
    ctx.fillStyle = `rgba(${Math.floor(158 + n * 22)},${Math.floor(109 + n * 18)},${Math.floor(90 + n * 12)},${Math.min(1, (1 - edge) * 8)})`
    ctx.fillRect(x, y, 1, 1)
  }
  const grin = kind === 'smile' || kind === 'reflection'
  for (const x of [10, 29]) {
    ctx.fillStyle = kind === 'plain' ? '#65483b' : '#644044'
    ctx.fillRect(x - 2, 21, 12, 9)
    ctx.fillStyle = '#c6ae97'
    ctx.fillRect(x, 23, 8, grin ? 4 : 2)
    ctx.fillStyle = '#271916'
    ctx.fillRect(x + 3, 23, 2, grin ? 4 : 2)
  }
  ctx.fillStyle = '#775044'
  ctx.fillRect(23, 28, 3, 12)
  ctx.fillStyle = '#452723'
  ctx.fillRect(19, 40, 9, 2)
  ctx.fillStyle = '#311b19'
  ctx.beginPath()
  ctx.moveTo(14, grin ? 43 : 47); ctx.lineTo(32, grin ? 42 : 46)
  ctx.lineTo(27, grin ? 49 : 48); ctx.lineTo(19, grin ? 50 : 48); ctx.fill()
  if (grin) { ctx.fillStyle = '#b9ac96'; ctx.fillRect(17, 44, 12, 2) }
  return toTexture(canvas)
}

/** Text on a grubby label or screen, drawn small so it stays chunky. */
export function labelTexture(lines: string[], options: { width?: number; height?: number; paper?: string; ink?: string; font?: number } = {}): THREE.CanvasTexture {
  const width = options.width ?? 128
  const height = options.height ?? 64
  const [canvas, ctx] = make(width, height)
  ctx.fillStyle = options.paper ?? '#b7aa84'
  ctx.fillRect(0, 0, width, height)
  const noise = valueNoise(lines.join('').length + 5)
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
    ctx.fillStyle = `rgba(20,14,8,${Math.max(0, noise(x / 9, y / 9) - .4) * .8})`
    ctx.fillRect(x, y, 2, 2)
  }
  const font = options.font ?? 13
  ctx.font = `bold ${font}px "Courier New", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = options.ink ?? '#241a14'
  lines.forEach((line, index) => ctx.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * (font + 3), width - 6))
  const texture = toTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  return texture
}

export function nightWindowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = make(96, 72)
  const sky = ctx.createLinearGradient(0, 0, 0, 72)
  sky.addColorStop(0, '#0a1020')
  sky.addColorStop(1, '#26304a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 96, 72)
  const random = seeded(4)
  for (const [x, y, w] of [[0, 30, 24], [21, 40, 20], [58, 25, 20], [76, 36, 20]]) {
    ctx.fillStyle = '#080b12'
    ctx.fillRect(x, y, w, 72)
    for (let i = 0; i < 9; i++) if (random() > .72) {
      ctx.fillStyle = '#b98f4a'
      ctx.fillRect(x + 3 + (i % 3) * 6, y + 5 + Math.floor(i / 3) * 8, 3, 4)
    }
  }
  return toTexture(canvas)
}
