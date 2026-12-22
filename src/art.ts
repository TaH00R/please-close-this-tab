// Original pixel art for the fictional feed. Shared by the desktop, the heart
// room, the friend's phone and the void, so one post is recognisable everywhere.
export const ART_WIDTH = 96
export const ART_HEIGHT = 72
export type Corruption = 'none' | 'eyes' | 'mouth' | 'smear'

type Ctx = CanvasRenderingContext2D
const cache = new Map<string, HTMLCanvasElement>()

export function seeded(seed: number) {
  let value = seed >>> 0 || 1
  return () => {
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    return (value >>> 0) / 0x100000000
  }
}

function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  for (let dy = -Math.ceil(ry); dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)))
    if (half > 0) ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2, 1)
  }
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function cat(ctx: Ctx) {
  rect(ctx, 0, 0, 96, 72, '#c9b08a')
  for (let x = 0; x < 96; x += 12) rect(ctx, x, 0, 5, 50, '#bfa47c')
  rect(ctx, 0, 50, 96, 22, '#6d4c33')
  rect(ctx, 0, 50, 96, 2, '#8d6846')
  blob(ctx, 78, 15, 10, 10, '#4b3a2c')
  blob(ctx, 78, 15, 8, 8, '#efe6cf')
  rect(ctx, 78, 9, 1, 7, '#2b211a')
  rect(ctx, 78, 15, 5, 1, '#9c2f24')
  blob(ctx, 38, 58, 23, 17, '#c5793a')
  blob(ctx, 38, 35, 18, 15, '#d88b45')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) rect(ctx, 38 + side * 12 - Math.floor(i / 2), 14 + i, i + 1, 1, '#d88b45')
    blob(ctx, 38 + side * 8, 34, 5, 5, '#f3eccb')
    blob(ctx, 38 + side * 8 + 2, 34, 2, 3, '#17130f')
  }
  for (const y of [22, 25]) rect(ctx, 33, y, 10, 1, '#a65e28')
  rect(ctx, 36, 41, 4, 2, '#8a3d33')
  rect(ctx, 33, 45, 10, 1, '#5e2f1e')
  for (const side of [-1, 1]) for (const y of [42, 45]) rect(ctx, side < 0 ? 15 : 49, y, 12, 1, '#f5e5c9')
}

function frog(ctx: Ctx) {
  rect(ctx, 0, 0, 96, 72, '#26364a')
  rect(ctx, 62, 6, 26, 26, '#101a28')
  rect(ctx, 64, 8, 22, 22, '#e39a55')
  rect(ctx, 74, 8, 2, 22, '#101a28')
  rect(ctx, 64, 18, 22, 2, '#101a28')
  rect(ctx, 0, 48, 96, 24, '#7a7f96')
  rect(ctx, 0, 48, 96, 3, '#9ba0b4')
  blob(ctx, 40, 46, 27, 17, '#5f9a4c')
  blob(ctx, 40, 53, 20, 9, '#8dbd6b')
  for (const side of [-1, 1]) {
    blob(ctx, 40 + side * 14, 27, 10, 9, '#5f9a4c')
    blob(ctx, 40 + side * 14, 28, 7, 6, '#efe7c8')
    blob(ctx, 40 + side * 14, 30, 3, 3, '#1b1a17')
    rect(ctx, 40 + side * 14 - 8, 22, 16, 5, '#4c7f3d')
    rect(ctx, 40 + side * 14 - 6, 36, 12, 1, '#41603a')
  }
  rect(ctx, 26, 46, 28, 1, '#2f4d29')
  rect(ctx, 64, 40, 13, 21, '#15181d')
  rect(ctx, 66, 42, 9, 16, '#a6d8ef')
}

function buffering(ctx: Ctx) {
  rect(ctx, 0, 0, 96, 72, '#191c2b')
  blob(ctx, 48, 25, 21, 17, '#d99aa4')
  for (const [x, y] of [[35, 18], [47, 13], [58, 18], [38, 30], [52, 29], [61, 28]]) {
    blob(ctx, x, y, 7, 5, '#e8b4ba')
    rect(ctx, x - 5, y + 4, 9, 1, '#a55f70')
  }
  rect(ctx, 47, 9, 1, 32, '#a55f70')
  for (const side of [-1, 1]) {
    blob(ctx, 48 + side * 8, 27, 3, 3, '#fff6ec')
    rect(ctx, 48 + side * 8, 27, 2, 2, '#1c1218')
  }
  rect(ctx, 44, 34, 8, 1, '#6e2f3e')
  rect(ctx, 14, 52, 68, 9, '#8590ab')
  rect(ctx, 15, 53, 66, 7, '#0c0f19')
  rect(ctx, 16, 54, 3, 5, '#8fd69a')
  ctx.font = 'bold 8px monospace'
  ctx.fillStyle = '#d3dcec'
  ctx.fillText('1%', 43, 70)
}

function messyRoom(ctx: Ctx) {
  rect(ctx, 0, 0, 96, 72, '#8f8a6f')
  for (let x = 3; x < 96; x += 9) rect(ctx, x, 0, 1, 46, '#827c60')
  rect(ctx, 0, 46, 96, 26, '#5b4330')
  for (let y = 50; y < 72; y += 6) rect(ctx, 0, y, 96, 1, '#4a3525')
  rect(ctx, 58, 8, 28, 24, '#3d2c20')
  rect(ctx, 60, 10, 24, 20, '#1a2740')
  rect(ctx, 71, 10, 2, 20, '#3d2c20')
  blob(ctx, 78, 15, 3, 3, '#e8e2bc')
  rect(ctx, 4, 36, 44, 20, '#4a3426')
  rect(ctx, 5, 32, 42, 14, '#c9c2ad')
  rect(ctx, 7, 28, 13, 8, '#e4decb')
  blob(ctx, 34, 38, 13, 7, '#6b7c94')
  blob(ctx, 60, 62, 9, 4, '#a0463a')
  blob(ctx, 74, 57, 8, 4, '#4f6280')
  rect(ctx, 50, 66, 8, 4, '#dcd6bd')
  rect(ctx, 84, 62, 5, 7, '#b23a34')
  rect(ctx, 30, 64, 9, 6, '#dcd6bd')
}

const painters: Record<string, (ctx: Ctx) => void> = {
  'post-deadline': cat, 'deadline-cat': cat, 'cat-jump': cat,
  'post-frog': frog, 'little-frog': frog, toast: frog,
  'post-buffering': buffering, 'brain-loading': buffering,
  'post-room': messyRoom, room: messyRoom,
}

function corrupt(ctx: Ctx, kind: Corruption) {
  const random = seeded(kind.length * 7919)
  if (kind === 'eyes') {
    for (let i = 0; i < 13; i++) {
      const x = 6 + random() * 84
      const y = 6 + random() * 60
      const r = 3 + random() * 5
      blob(ctx, x, y, r + 1, r * .75 + 1, '#3b0d0d')
      blob(ctx, x, y, r, r * .7, '#e2d3bd')
      blob(ctx, x + 1, y, r * .45, r * .5, '#5b1414')
      rect(ctx, Math.round(x), Math.round(y) - 1, 2, 2, '#000')
    }
  } else if (kind === 'mouth') {
    ctx.globalCompositeOperation = 'multiply'
    rect(ctx, 0, 0, 96, 72, '#c0504a')
    ctx.globalCompositeOperation = 'source-over'
    blob(ctx, 46, 48, 33, 15, '#1c0505')
    for (let x = 17; x < 76; x += 5) {
      const bend = Math.round(((x - 46) / 33) ** 2 * 9)
      rect(ctx, x, 36 + bend, 4, 7, '#ddd0a8')
      rect(ctx, x, 55 - bend, 4, 6, '#cbbb90')
    }
  } else if (kind === 'smear') {
    for (let y = 0; y < 72; y++) {
      const shift = Math.round(Math.sin(y * .33) * 7 + (random() - .5) * 13)
      ctx.drawImage(ctx.canvas, 0, y, 96, 1, shift, y, 96, 1)
    }
    ctx.globalCompositeOperation = 'difference'
    rect(ctx, 0, 0, 96, 72, '#6c7f86')
    ctx.globalCompositeOperation = 'source-over'
    blob(ctx, 40, 33, 20, 14, '#100c0c')
  }
}

export function drawArt(id: string, corruption: Corruption = 'none'): HTMLCanvasElement {
  const key = `${id}:${corruption}`
  const existing = cache.get(key)
  if (existing) return existing
  const canvas = document.createElement('canvas')
  canvas.width = ART_WIDTH
  canvas.height = ART_HEIGHT
  const ctx = canvas.getContext('2d')!
  ;(painters[id] ?? buffering)(ctx)
  // Compressed, reposted-too-many-times noise.
  const random = seeded(id.length * 131)
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = random() > .5 ? '#ffffff12' : '#00000018'
    ctx.fillRect(Math.floor(random() * 24) * 4, Math.floor(random() * 18) * 4, 4, 4)
  }
  corrupt(ctx, corruption)
  cache.set(key, canvas)
  return canvas
}

export const artUrl = (id: string, corruption: Corruption = 'none') => drawArt(id, corruption).toDataURL()

// Pixel icons for the fictional desktop: 16x16 character maps.
const palette: Record<string, string> = {
  k: '#1c2333', w: '#fbfaf4', y: '#f4c84a', o: '#c98d23', b: '#3f7fd6', l: '#a9cbf5',
  g: '#8d94a5', r: '#c9372c', p: '#c65a92', n: '#5fa04b', d: '#4b5266',
}
const iconRows: Record<string, string> = {
  bin: '................|.....kkkkkk.....|....kwwwwwwk....|..kkkkkkkkkkkk..|.kwwwwwwwwwwlgk.|.kkkkkkkkkkkkkk.|..kwwllwwwllgk..|..kwglwwnwlggk..|..kwglwnnnlggk..|..kwglnwwnlggk..|..kwgnnwwnnggk..|..kwglnnnnlggk..|...kwllwwllgk...|...kggggggggk...|....kkkkkkkk....|................',
  folder: '................|................|.ooooo..........|oyyyyyo.........|oyyyyyyooooooo..|oyyyyyyyyyyyyo..|owwwwwwwwwwwwwo.|oyyyyyyyyyyyyyo.|oyyyyyyyyyyyyyo.|oyyyyyyyyyyyyyo.|oyyyyyyyyyyyyyo.|oyyyyyyyyyyyyyo.|oyyyyyyyyyyyyyo.|.oooooooooooooo.|................|................',
  film: '................|kkkkkkkkkkkkkkkk|kwkwkwkwkwkwkwkk|kkkkkkkkkkkkkkkk|kllllllllllllllk|klllllwllllllllk|klllllwwlllllllk|klllllwwwllllllk|klllllwwwwlllllk|klllllwwwllllllk|kbbbbbwwbbbbbbbk|kbbbbbwbbbbbbbbk|kkkkkkkkkkkkkkkk|kwkwkwkwkwkwkwkk|kkkkkkkkkkkkkkkk|................',
  camera: '................|.pppppppppppppp.|pppppppppppppppp|pppppppppppwwppp|ppppwwwwwwppwwpp|pppwwppppwwppppp|ppwwppwwppwwpppp|ppwppwwwwppwpppp|ppwppwwwwppwoooo|oowwoowwoowwoooo|ooowwoooowwooooo|oooowwwwwwoooooo|oooooooooooooooo|oooooooooooooooo|.oooooooooooooo.|................',
  doc: '..kkkkkkkkkk....|..kwwwwwwwwkk...|..kwwwwwwwwkwk..|..kwbbbbbwwkkkk.|..kwwwwwwwwwwwk.|..kwggggggggwwk.|..kwwwwwwwwwwwk.|..kwgggggggggwk.|..kwwwwwwwwwwwk.|..kwggggggwwwwk.|..kwwwwwwwwwwwk.|..kwgggggggggwk.|..kwwwwwwwwwwwk.|..kwggggwwwwwwk.|..kwwwwwwwwwwwk.|..kkkkkkkkkkkkk.',
  note: '..k.k.k.k.k.k...|..kgkgkgkgkgk...|.kkkkkkkkkkkkk..|.kwwwwwwwwwwwk..|.kwdddddddwwwk..|.kwwwwwwwwwwwk..|.kwddddddddwwk..|.kwwwwwwwwwwwk..|.kwdddddwwwwwk..|.kwwwwwwwwwwwk..|.kwdddddddddwk..|.kwwwwwwwwwwwk..|.kwwwwwwwwwwwk..|.kwwwwwwwwwwwk..|.kkkkkkkkkkkkk..|................',
  picture: '................|kkkkkkkkkkkkkkkk|kwwwwwwwwwwwwwwk|kwllllllllllllwk|kwlllllllllyylwk|kwlllllllllyylwk|kwllllgllllllllk|kwlllgggllllllwk|kwllgggggllnllwk|kwlgggggggnnnlwk|kwggggggnnnnnnwk|kwnnnnnnnnnnnnwk|kwnnnnnnnnnnnnwk|kwwwwwwwwwwwwwwk|kkkkkkkkkkkkkkkk|................',
  clock: '....kkkkkkkk....|..kkwwwwwwwwkk..|.kwwwwwkwwwwwwk.|.kwwwwwkwwwwwwk.|kwwwwwwkwwwwwwwk|kwwwwwwkwwwwwwwk|kwwwwwwkwwwwwwwk|kwwwwwwkkkkkwwwk|kwwwwwwwwwwwwwwk|kwwwwwwwwwwwwwwk|kwwwwwwwwwwwwwwk|.kwwwwwwwwwwwwk.|.kwwwwwwwwwwwwk.|..kkwwwwwwwwkk..|....kkkkkkkk....|................',
  eye: '................|................|.....kkkkkk.....|...kkwwwwwwkk...|..kwwwrrrrwwwk..|.kwwrrrrrrrrwwk.|kwwrrrkkkkrrrwwk|kwwrrkkkkkkrrwrk|krwrrkkwkkkrrwwk|kwwrrrkkkkrrrwwk|.kwrrrrrrrrrwrk.|..kwwwrrrrwwwk..|...kkrwwwwwkk...|.....kkkkkk.....|................|................',
}
const icons = new Map<string, string>()

export function iconMarkup(name: string): string {
  let url = icons.get(name)
  if (!url) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    const ctx = canvas.getContext('2d')!
    iconRows[name].split('|').forEach((row, y) => [...row].forEach((cell, x) => {
      if (palette[cell]) rect(ctx, x, y, 1, 1, palette[cell])
    }))
    url = canvas.toDataURL()
    icons.set(name, url)
  }
  return `<img class="pixel-icon" src="${url}" alt="">`
}
