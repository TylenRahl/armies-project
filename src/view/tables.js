// THE TABLE'S SURFACE: the ground the battle is fought on, chosen on the Options screen (src/shared/options.js
// TABLES). Each surface is painted once, by the code below, into a square tile that repeats seamlessly across the
// table: no picture files. One tile covers TILE_INCHES of table, so the grass and stones keep their size whatever the
// zoom. board.js lays the tile under the 6" grid lines and the terrain.
//
// Decoration only. The painting uses its own small random source (seeded per surface, so a surface always looks
// the same), never the game's dice: choosing a table can never change a roll.

export const TILE_PX = 1024     // the tile's size in pixels
export const TILE_INCHES = 24   // how much table one tile covers: a third of the table's width, so the repeat is hard to see
// The brushes' counts below are written for a 512-pixel tile; on this bigger one each is drawn AREA times as often,
// so the ground is as busy, inch for inch.
const AREA = (TILE_PX / 512) ** 2
// The size of the tile the brushes paint, and how many times over each brush's count is drawn on it.
let P = TILE_PX
const area = () => (P / 512) ** 2

// a small seeded random source for the painting (mulberry32): the same surface is painted the same every time
function painterRandom (seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Draw `fn(x, y)` at a point and, near an edge, again on the far side too, so the tile has no visible seam.
function wrapped (x, y, reach, fn) {
  for (const dx of [-P, 0, P]) {
    for (const dy of [-P, 0, P]) {
      const px = x + dx; const py = y + dy
      if (px > -reach && px < P + reach && py > -reach && py < P + reach) fn(px, py)
    }
  }
}

// ---- the brushes every surface is painted with ----

// Soft round patches of colour: the light and dark of uneven ground.
function blotches (g, rnd, count, colours, minR, maxR, alpha) {
  for (let i = 0; i < count * area(); i++) {
    const x = rnd() * P; const y = rnd() * P
    const r = minR + rnd() * (maxR - minR)
    const colour = colours[Math.floor(rnd() * colours.length)]
    wrapped(x, y, r, (px, py) => {
      const grad = g.createRadialGradient(px, py, 0, px, py, r)
      grad.addColorStop(0, colour)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      g.globalAlpha = alpha
      g.fillStyle = grad
      g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill()
    })
  }
  g.globalAlpha = 1
}

// Short strokes leaning roughly one way: blades of grass, reeds, dry stalks.
function strokes (g, rnd, count, colours, minLen, maxLen, width, lean = 0) {
  g.lineCap = 'round'
  g.lineWidth = width
  for (let i = 0; i < count * area(); i++) {
    const x = rnd() * P; const y = rnd() * P
    const len = minLen + rnd() * (maxLen - minLen)
    const a = -Math.PI / 2 + lean + (rnd() - 0.5) * 0.9
    g.strokeStyle = colours[Math.floor(rnd() * colours.length)]
    wrapped(x, y, len, (px, py) => {
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke()
    })
  }
}

// Small dots and ovals: flowers, pebbles, ash, sparkles of frost.
function specks (g, rnd, count, colours, minR, maxR, alpha = 1) {
  g.globalAlpha = alpha
  for (let i = 0; i < count * area(); i++) {
    const x = rnd() * P; const y = rnd() * P
    const r = minR + rnd() * (maxR - minR)
    g.fillStyle = colours[Math.floor(rnd() * colours.length)]
    wrapped(x, y, r * 2, (px, py) => { g.beginPath(); g.ellipse(px, py, r, r * (0.6 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2); g.fill() })
  }
  g.globalAlpha = 1
}

// Wandering lines that fork now and then: cracks in dry ground or ice.
function cracks (g, rnd, count, colour, width) {
  g.strokeStyle = colour
  g.lineCap = 'round'
  for (let i = 0; i < count * area(); i++) {
    let x = rnd() * P; let y = rnd() * P
    let a = rnd() * Math.PI * 2
    g.lineWidth = width * (0.5 + rnd())
    const steps = 6 + Math.floor(rnd() * 10)
    for (let s = 0; s < steps; s++) {
      const len = 6 + rnd() * 14
      const nx = x + Math.cos(a) * len; const ny = y + Math.sin(a) * len
      wrapped(x, y, 30, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + (nx - x), py + (ny - y)); g.stroke() })
      x = nx; y = ny
      a += (rnd() - 0.5) * 1.2
    }
  }
}

// ---- the surfaces ----
// Each paints the whole tile: a base colour, then its brushes. `base` is also the colour beside the table while the
// tile is being made, and the felt's only colour.
export const SURFACES = {
  felt: {
    base: '#3b4a35',
    paint (g, rnd) { blotches(g, rnd, 80, ['#435240', '#34422f'], 20, 60, 0.25) }
  },
  meadow: {
    base: '#4b6a33',
    paint (g, rnd) {
      blotches(g, rnd, 160, ['#5b7d3c', '#3e5a29', '#6a8a43', '#44612d'], 25, 90, 0.35)
      strokes(g, rnd, 2600, ['#5f8a3c', '#3f6328', '#72984a', '#4f7432'], 3, 8, 1.4)
      specks(g, rnd, 90, ['#6f9a4c', '#5c8a3f'], 4, 7, 0.6) // clover
      specks(g, rnd, 60, ['#f2efe0', '#f3d75a', '#d8c6f0'], 0.9, 1.6) // wild flowers
    }
  },
  plains: {
    base: '#8c8048',
    paint (g, rnd) {
      blotches(g, rnd, 150, ['#9c8f55', '#7a6e3d', '#a89a5c', '#6f6a3a'], 25, 90, 0.4)
      blotches(g, rnd, 25, ['#7c6142', '#8a6e4a'], 20, 45, 0.5) // bare earth
      strokes(g, rnd, 1800, ['#b8a868', '#a0914f', '#8a7d42', '#c4b47a'], 3, 9, 1.2, 0.25)
      specks(g, rnd, 120, ['#6e6250', '#8a7c66'], 0.8, 1.8)
    }
  },
  desert: {
    base: '#c9a66b',
    paint (g, rnd) {
      blotches(g, rnd, 140, ['#d6b57c', '#b8945a', '#dcbf8a', '#c09a60'], 30, 100, 0.4)
      // ripples blown by the wind: wavy lines that repeat exactly across the tile (whole waves per tile)
      g.lineWidth = 1.6
      const ROWS = 34 * TILE_PX / 512
      for (let k = 0; k < ROWS; k++) {
        const y0 = (k + rnd() * 0.4) * (TILE_PX / ROWS)
        const phase = rnd() * Math.PI * 2
        g.strokeStyle = k % 2 ? 'rgba(140,105,60,0.22)' : 'rgba(240,215,165,0.25)'
        g.beginPath()
        for (let x = 0; x <= TILE_PX; x += 4) {
          const y = y0 + Math.sin((x / TILE_PX) * Math.PI * 2 * (3 * TILE_PX / 512) + phase) * 5
          if (x === 0) g.moveTo(x, y); else g.lineTo(x, y)
        }
        g.stroke()
      }
      specks(g, rnd, 140, ['#8a7558', '#a08a6a', '#6e5e48'], 0.8, 2.4)
    }
  },
  winter: {
    base: '#dde4ea',
    paint (g, rnd) {
      blotches(g, rnd, 150, ['#c7d2dc', '#eef2f6', '#b9c6d2', '#e6ecf1'], 30, 100, 0.5)
      blotches(g, rnd, 30, ['#7d817a', '#6b6f68'], 6, 18, 0.35) // frozen ground showing through
      strokes(g, rnd, 300, ['#8a8f86', '#a0a59b'], 2, 5, 1, 0.1) // dead grass poking up
      specks(g, rnd, 220, ['#ffffff'], 0.6, 1.2, 0.8) // frost glints
    }
  },
  badlands: {
    base: '#5a5550',
    paint (g, rnd) {
      blotches(g, rnd, 150, ['#66605a', '#4b4743', '#6e6862', '#423e3b'], 25, 90, 0.45)
      blotches(g, rnd, 18, ['#5a3f35', '#6b4a3a'], 15, 35, 0.35) // scorched patches
      cracks(g, rnd, 70, 'rgba(25,22,20,0.55)', 1.3)
      specks(g, rnd, 260, ['#8a847c', '#3a3633', '#a09a90'], 0.6, 1.8)
    }
  },
  marsh: {
    base: '#3c4129',
    paint (g, rnd) {
      blotches(g, rnd, 150, ['#465030', '#33381f', '#4e5a34', '#2c3019'], 25, 90, 0.45)
      // standing water: dark pools with a lighter edge
      for (let i = 0; i < 14 * AREA; i++) {
        const x = rnd() * TILE_PX; const y = rnd() * TILE_PX
        const rx = 14 + rnd() * 30; const ry = rx * (0.4 + rnd() * 0.4); const rot = rnd() * Math.PI
        wrapped(x, y, rx, (px, py) => {
          g.fillStyle = 'rgba(40,62,66,0.85)'
          g.beginPath(); g.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2); g.fill()
          g.strokeStyle = 'rgba(120,140,120,0.35)'; g.lineWidth = 1.5; g.stroke()
        })
      }
      strokes(g, rnd, 1400, ['#5a6a34', '#3f4a24', '#6b7a3c', '#2f381b'], 4, 11, 1.3)
      specks(g, rnd, 80, ['#7a8a4a', '#5f6e3a'], 2, 4, 0.6) // moss
    }
  }
}

// The painted tile for a surface, as a canvas (board.js makes it a PixiJS texture). Painted once per surface and
// kept: a second battle on the same table does not paint it again.
const painted = {}
export function surfaceTile (id) {
  const surface = SURFACES[id] || SURFACES.meadow
  const key = SURFACES[id] ? id : 'meadow'
  if (painted[key]) return painted[key]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TILE_PX
  const g = canvas.getContext('2d')
  g.fillStyle = surface.base
  g.fillRect(0, 0, TILE_PX, TILE_PX)
  // (the seed is the surface's name, so each looks different but always the same)
  surface.paint(g, painterRandom([...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)))
  painted[key] = canvas
  return canvas
}

// THE HILLS' COLOURS ON EACH SURFACE: a hill is the table's own ground raised, so it takes that ground's colour — a
// little lighter, with a darker edge and a lighter ring near the top (board.js drawTerrain). `fill`, `edge`, `ring`.
export const HILL_LOOKS = {
  felt: { fill: 0x6b7a45, edge: 0x4a5530, ring: 0x86955a },
  meadow: { fill: 0x6a8a3e, edge: 0x45602a, ring: 0x8aac55 },
  plains: { fill: 0xa49a5a, edge: 0x6e663a, ring: 0xbcb274 },
  desert: { fill: 0xd8b67a, edge: 0x9a7a48, ring: 0xe8cc96 },
  winter: { fill: 0xeef2f6, edge: 0xa8b4c0, ring: 0xffffff },
  badlands: { fill: 0x6e6862, edge: 0x3e3a36, ring: 0x86807a },
  marsh: { fill: 0x4e5a34, edge: 0x2e361e, ring: 0x66744a }
}
export const hillLook = id => HILL_LOOKS[id] || HILL_LOOKS.meadow

