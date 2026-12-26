// Terrain on the table: the classes of terrain of WAP Rulebook p.73-81 and the pieces the maps are made of.
//
// WAP Rulebook p.73 (Open Ground): anything not classed as something else is open ground and changes nothing.
// WAP Rulebook p.73 (Impassable Terrain): cannot be deployed in, entered or crossed (fleeing units may cross it, with
//   a Dangerous Terrain test); Line of Sight value 5.
// WAP Rulebook p.73-74 (Dangerous Terrain): a model that marches, charges, flees, overruns or pursues into or through it
//   rolls a D6: a 1 is a wound with no armour save. Cavalry, monstrous cavalry, chariots and shrines treat ALL terrain
//   other than open ground as dangerous (a chariot or shrine loses D6 Wounds instead of 1).
// WAP Rulebook p.74 (Hills): open ground; Line of Sight value 2 per level, added by models standing on the top level.
// WAP Rulebook p.74 (Forests): Line of Sight 5 - nothing is seen through more than 5" of forest; soft cover; no rank
//   bonus for a unit mostly in one; Fly units beginning or ending a flying move in one take a Dangerous Terrain test.
// WAP Rulebook p.75 (Rivers): open for sight; no marching through; no rank bonus for a unit even partly in one.
// WAP Rulebook p.76 (Marshland): open for sight; -1 Movement for a unit even partly in it; dangerous for all but
//   Skirmishers (cavalry, monstrous cavalry, chariots and shrines fail on a 1 or 2).
// WAP Rulebook p.76 (Obstacles): Line of Sight 0; a target in base contact behind one is in cover; a firer in base
//   contact leans over; mounted troops crossing one test for Dangerous Terrain; a charge on a defended obstacle loses
//   every charging bonus, and models touching it take a -1 To Hit (by obstacle type).
// WAP Rulebook p.77 (Mystical Monuments): impassable for movement and sight.
// WAP Rulebook p.78-81 (Buildings, Arcane Architecture): impassable here; garrisons are step 29, not done yet.
// Named features (the Anvil of Forgefather, the River of Blood ...) are in terrainFeatures.js.

import { pointInPoly, segDist, dist, add, mul, polysOverlap, normAngle } from './geometry.js'
import { corners, modelSlots, hasRule as hasRuleT, rulesOf, itemAuras } from './units.js'
import { itemFlag } from './items.js'
import { striderIgnoresTerrain } from './specialRules.js'
import { rollDice } from './dice.js'
import { FEATURES } from './terrainFeatures.js'
import { troopType } from './troops.js'

// Each kind is one of the classes above. `los` is the Line of Sight value (p.73-76); `dangerous`: 'all' = dangerous for
// every model that marches, charges, flees, overruns or pursues (p.73), 'nonSkirmish' = marshland (p.76), 'any' = on
// any move; `difficult` here means "-1 Movement" (marshland p.76, Ancient Forest p.74); `cover` is the cover a target
// behind or in it gets; `noRank` = no rank bonus (forests p.74, rivers p.75); `noMarch` = no marching (rivers p.75).
export const TERRAIN_KINDS = {
  wood: { name: 'Forest', cls: 'forest', los: 5, blocksSight: 'forest', cover: 'soft', noRank: 'majority', flyDangerous: true },
  hill: { name: 'Hill', cls: 'hill', los: 2, blocksSight: 'hill' },
  // an obstacle is not difficult ground: it does not slow a unit (p.76)
  wall: { name: 'Wall', cls: 'obstacle', los: 0, blocksSight: false, cover: 'hard', linear: true, chargeToHit: -1 },
  fence: { name: 'Fence or hedge', cls: 'obstacle', los: 0, blocksSight: false, cover: 'soft', linear: true, chargeToHit: -1 },
  rocks: { name: 'Rocks', cls: 'impassable', impassable: true, los: 5, blocksSight: 'solid' },
  marsh: { name: 'Marshland', cls: 'marsh', los: 0, difficult: true, dangerous: 'nonSkirmish', blocksSight: false },
  stream: { name: 'River', cls: 'river', los: 0, blocksSight: false, noMarch: true, noRank: 'partly' },
  // WAP Rulebook p.78: a building has LoS 5 per floor; garrisons are not in yet, so it is impassable (p.78 allows that)
  building: { name: 'Building', cls: 'building', impassable: true, los: 5, blocksSight: 'solid' },
  herdstone: { name: 'Herdstone', cls: 'impassable', impassable: true, los: 5, blocksSight: 'solid' },
  // WAP Rulebook p.77: Mystical Monuments are impassable for movement and Line of Sight; p.81 arcane architecture: a
  // building or impassable terrain
  monument: { name: 'Mystical Monument', cls: 'monument', impassable: true, los: 5, blocksSight: 'solid' },
  arcane: { name: 'Arcane Architecture', cls: 'building', impassable: true, los: 5, blocksSight: 'solid' },
  spiritVortex: { name: 'Elemental Spirit', cls: 'impassable', difficult: true, los: 5, blocksSight: 'solid' },
  // a Magical Vortex its spell calls difficult terrain, not blocking sight
  vortexGround: { name: 'a Magical Vortex', cls: 'open', difficult: true, blocksSight: null }
}

// The kind of a placed feature: its base kind, with what its named feature changes (terrainFeatures.js `terrain`)
export const kindOf = f => {
  const k = TERRAIN_KINDS[f.kind] || {}
  const o = f.feature && FEATURES[f.feature]?.terrain
  return o ? { ...k, ...o } : k
}

// Six features, from the seeded rng: two woods, two hills, a wall and a rocky outcrop.
// More of the battlefield: a marsh (dangerous terrain) and a building (impassable) (the stream is left off, below),
// placed clear of what is there already — with their own generator, so the first six features of a seeded battle
// are the same as before they were added
export function generateMoreTerrain (rng, existing, table = { w: 72, h: 48 }) {
  const out = []
  const centreP = { x: table.w / 2, y: table.h / 2 }
  const all = () => [...existing, ...out]
  for (const kind of ['marsh', 'stream', 'building']) {
    for (let tries = 0; tries < 200; tries++) {
      const size = kind === 'stream' ? 10 + rng() * 4 : 4 + rng() * 3
      const at = { x: 8 + rng() * (table.w - 16), y: 14 + rng() * (table.h - 28) }
      if (kind !== 'stream' && dist(at, centreP) < 10 + size / 2) continue
      if (all().some(f => dist(f.at, at) < (f.size + size) / 2 + 3)) continue
      const a = rng() * Math.PI
      let poly
      if (kind === 'stream') {
        // a strip 1.5" wide, bending once in the middle
        const bend = (rng() - 0.5) * 0.6
        const d1 = { x: Math.cos(a), y: Math.sin(a) }; const d2 = { x: Math.cos(a + bend), y: Math.sin(a + bend) }
        const half = size / 2
        const p0 = { x: at.x - d1.x * half, y: at.y - d1.y * half }; const p2 = { x: at.x + d2.x * half, y: at.y + d2.y * half }
        const n1 = { x: -d1.y * 0.75, y: d1.x * 0.75 }; const n2 = { x: -d2.y * 0.75, y: d2.x * 0.75 }
        poly = [{ x: p0.x - n1.x, y: p0.y - n1.y }, { x: at.x - n1.x, y: at.y - n1.y }, { x: p2.x - n2.x, y: p2.y - n2.y }, { x: p2.x + n2.x, y: p2.y + n2.y }, { x: at.x + n1.x, y: at.y + n1.y }, { x: p0.x + n1.x, y: p0.y + n1.y }]
      } else if (kind === 'building') {
        const w = size / 2; const d = size / 2 * 0.7
        const c = Math.cos(a); const s = Math.sin(a)
        poly = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => ({ x: at.x + x * c - y * s, y: at.y + x * s + y * c }))
      } else {
        const n = 10
        const rx = size / 2; const ry = size / 2 * (0.6 + rng() * 0.4)
        poly = []
        for (let i = 0; i < n; i++) {
          const t = i / n * Math.PI * 2
          const k = 0.85 + rng() * 0.3
          const x = Math.cos(t) * rx * k; const y = Math.sin(t) * ry * k
          poly.push({ x: at.x + x * Math.cos(a) - y * Math.sin(a), y: at.y + x * Math.sin(a) + y * Math.cos(a) })
        }
      }
      out.push({ id: `t${existing.length + out.length + 1}`, kind, at, size, poly })
      break
    }
  }
  // TylenRahl, 2026-12-05: no river on the random map ("it's causing too much trouble"). It is still worked out and then
  // left off, so the dice run as before and every seed keeps the rest of its battlefield where it was.
  return out.filter(f => f.kind !== 'stream')
}

export function generateTerrain (rng, table = { w: 72, h: 48 }) {
  const kinds = ['wood', 'hill', 'wood', 'hill', 'wall', 'rocks']
  const out = []
  const centreP = { x: table.w / 2, y: table.h / 2 }
  for (const kind of kinds) {
    for (let tries = 0; tries < 200; tries++) {
      const size = 4 + rng() * 4 // 4" to 8" across
      const at = { x: 6 + rng() * (table.w - 12), y: 6 + rng() * (table.h - 12) }
      if (dist(at, centreP) < 12 + size / 2) continue
      if (out.some(f => dist(f.at, at) < (f.size + size) / 2 + 3)) continue
      let poly
      if (kind === 'wall') {
        const a = rng() * Math.PI
        const half = size / 2
        const dx = Math.cos(a) * half; const dy = Math.sin(a) * half
        const nx = -Math.sin(a) * 0.25; const ny = Math.cos(a) * 0.25
        poly = [{ x: at.x - dx - nx, y: at.y - dy - ny }, { x: at.x + dx - nx, y: at.y + dy - ny }, { x: at.x + dx + nx, y: at.y + dy + ny }, { x: at.x - dx + nx, y: at.y - dy + ny }]
      } else {
        // a lumpy oval
        const n = 10
        const rx = size / 2; const ry = size / 2 * (0.6 + rng() * 0.4)
        const rot = rng() * Math.PI
        poly = []
        for (let i = 0; i < n; i++) {
          const t = i / n * Math.PI * 2
          const k = 0.85 + rng() * 0.3
          const x = Math.cos(t) * rx * k; const y = Math.sin(t) * ry * k
          poly.push({ x: at.x + x * Math.cos(rot) - y * Math.sin(rot), y: at.y + x * Math.sin(rot) + y * Math.cos(rot) })
        }
      }
      out.push({ id: `t${out.length + 1}`, kind, at, size, poly })
      break
    }
  }
  return out
}

const inside = (p, f) => pointInPoly(p, f.poly)
// Overlapping by more than a whisker (merely touching an edge is not being in it). The features
// are not all convex, so test both ways round with points and edges as well as the separating axis.
function polyTouches (cs, f) {
  if (cs.some(p => inside(p, f)) || f.poly.some(p => pointInPoly(p, cs))) return true
  for (let i = 0; i < cs.length; i++) for (let j = 0; j < f.poly.length; j++) if (segDist(cs[i], cs[(i + 1) % cs.length], f.poly[j], f.poly[(j + 1) % f.poly.length]) < 1e-6 && polysOverlap(cs, f.poly, 0.02)) return true
  return false
}

// The table's terrain, plus spells that act as terrain for a while (an Elemental Spirit blocks sight)
export const terrainOf = game => {
  // (spell__tree-singing.md: its template is a woodland terrain feature)
  const extra = (game.effects || []).filter(e => e.kind === 'vortex' && (e.blocksSight || e.difficult || e.woodland)).map(e => ({ id: 'v' + e.casterId, kind: e.woodland ? 'wood' : e.blocksSight ? 'spiritVortex' : 'vortexGround', side: e.side, at: e.at, poly: Array.from({ length: 12 }, (_, i) => ({ x: e.at.x + Math.cos(i / 12 * Math.PI * 2) * e.r, y: e.at.y + Math.sin(i / 12 * Math.PI * 2) * e.r })) }))
  return extra.length ? [...(game.terrain || []), ...extra] : (game.terrain || [])
}

// Does the unit's footprint touch a feature of this sort?
export function touching (game, u, pred) {
  const cs = corners(u)
  return terrainOf(game).filter(f => pred(kindOf(f), f) && polyTouches(cs, f))
}
// WAP Rulebook p.44 (Strider): a model with Strider (or, say, Forest Strider) treats that terrain as open ground for Movement: no
// Movement penalty and no Dangerous Terrain test. It still follows the terrain's combat rules.
export const striderIn = (u, k) => striderIgnoresTerrain(rulesOf(u), k.cls)
export const inDifficult = (game, u) => touching(game, u, k => k.difficult && !striderIn(u, k)).length > 0
// The features whose Dangerous Terrain test this unit takes on this sort of move (dangerRule below). With no unit
// given, the plain dangerous ones (the old call).
export const dangerousHere = (game, u, ctx) => u ? touching(game, u, (k, f) => !!dangerRule(u, f, ctx)) : touching(game, u, k => k.dangerous)
export const onImpassable = (game, u) => touching(game, u, k => k.impassable).length > 0

// WAP Rulebook p.33 (High Ground): the fighting rank's position - most of the front rank on a hill.
export function frontRankOnHill (game, u) {
  const hills = terrainOf(game).filter(f => f.kind === 'hill')
  if (!hills.length) return false
  const front = modelSlots(u).filter(s => s.rank === 0)
  return front.filter(s => hills.some(f => inside(s.at, f))).length > front.length / 2
}

export function onHill (game, u, wholly = false) {
  const hills = terrainOf(game).filter(f => f.kind === 'hill')
  const slots = modelSlots(u)
  const on = slots.filter(s => hills.some(f => inside(s.at, f))).length
  return wholly ? on === slots.length && on > 0 : on > slots.length / 2
}

export function shareInWoods (game, u) {
  const slots = modelSlots(u)
  const woods = terrainOf(game).filter(f => f.kind === 'wood')
  return slots.length ? slots.filter(s => woods.some(f => inside(s.at, f))).length / slots.length : 0
}

// Is the line from a to b blocked by terrain, for a viewer `u` looking at target `t`?
export function terrainBlocks (game, a, b, u, t, high = null) {
  for (const f of terrainOf(game)) {
    // WAP Rulebook p.79: a garrison traces line of sight from any point on its building, and is seen at the building
    if (f.garrison && (u?.status?.garrison === f.id || t?.status?.garrison === f.id)) continue
    const k = kindOf(f)
    if (!k.blocksSight) continue
    const crosses = f.poly.some((p, i) => segDist(a, b, p, f.poly[(i + 1) % f.poly.length]) < 1e-6) || inside(a, f) || inside(b, f)
    if (!crosses) continue
    if (k.blocksSight === 'solid') return f
    // WAP Rulebook p.74 (Forests and Line of Sight): more than 5" of forest on the line blocks it, whoever is inside
    if (k.blocksSight === 'forest') { if (chordIn(a, b, f) > 5) return f; continue }
    // hills block only when neither model is in (on) them
    if (inside(a, f) || inside(b, f)) continue
    if (k.blocksSight === 'hill' && (high ? high.u || high.t : (onHill(game, u, true) || onHill(game, t, true)))) continue
    return f
  }
  return null
}

// Charging: does the unit's footprint, swept from where it is to where it makes contact, cross
// difficult terrain (or impassable terrain)? Sampled every half inch or so.
export function chargePathTerrain (game, u, place) {
  const from = { pos: u.pos, facing: u.facing }
  const steps = Math.max(2, Math.ceil(dist(u.pos, place.pos) / 0.5))
  const turn = normAngle(place.facing - u.facing)
  let difficult = false; let impassable = false
  const dangerous = new Set()
  const chariotWall = !onWall(game, u) // one already against a wall may drive off it
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    u.pos = { x: from.pos.x + (place.pos.x - from.pos.x) * k, y: from.pos.y + (place.pos.y - from.pos.y) * k }
    u.facing = from.facing + turn * k
    if (!difficult && inDifficult(game, u)) difficult = true
    for (const f of dangerousHere(game, u)) dangerous.add(f)
    if (!impassable && i > 0 && onImpassable(game, u)) impassable = true
    // tow: troop-types-in-detail__iron-shod-wheels.md: linear obstacles are impassable to a chariot
    // (special-rules__grinding-wheels.md: open terrain to a Steam Tank; crushing-weight.md: dangerous — not
    // impassable — to a War Wagon: its dangerous terrain test is not made on a charge here, a known gap)
    if (!impassable && i > 0 && chariotWall && /Chariot/.test((u.troopType || []).join(' ')) && !hasRuleT(u, 'Grinding Wheels') && !hasRuleT(u, 'Crushing Weight') && onWall(game, u)) impassable = true
  }
  Object.assign(u, from)
  return { difficult, impassable, dangerous: [...dangerous] }
}
export const chargePathDifficult = (game, u, place) => chargePathTerrain(game, u, place).difficult

export const onWall = (game, u) => touching(game, u, k => k.linear).length > 0

// How many inches of the line a-b lie inside the feature (sampled every 0.1")
export function chordIn (a, b, f) {
  const n = Math.max(1, Math.ceil(dist(a, b) / 0.1)); let c = 0
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (inside({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, f)) c++ }
  return c * dist(a, b) / n
}

// ---- WAP rules by class ----
const MOUNTED = ['Cavalry', 'Monstrous Cavalry', 'Chariots', 'Shrines']
export const isMounted = u => MOUNTED.includes(troopType(u).name) // WAP p.74
const isSkirmisher = u => u.formation === 'skirmish' || hasRuleT(u, 'Skirmish') || hasRuleT(u, 'Skirmishers')

// WAP Rulebook p.73-76: does this feature call for a Dangerous Terrain test from this unit? Returns null or
// { failOn: the highest roll that fails, dice: 'D6' for a chariot or shrine (p.74) else 1 wound, remove: killed outright }.
// ctx: fast (default: marches, charges, flees, overruns, pursues), flying, fleeing, obstacleCrossed
export function dangerRule (u, f, { fast = true, flying = false, fleeing = false } = {}) {
  const k = kindOf(f)
  if (striderIn(u, k)) return null // WAP Rulebook p.44 (Strider)
  const mounted = isMounted(u)
  let on = false
  if (flying) on = !!k.flyDangerous // p.74: Fly units beginning or ending a flying move in a forest
  else if (k.dangerous === 'any') on = true
  else if (fast) {
    if (k.dangerous === 'all') on = true
    else if (k.dangerous === 'nonSkirmish') on = !isSkirmisher(u)
    // p.74: mounted models treat everything but open ground as dangerous (hills are open, p.74)
    else if (mounted && !['open', 'hill'].includes(k.cls)) on = !k.impassable
    if (k.impassable && fleeing) on = true // p.73: fleeing across impassable terrain
  }
  if (!on) return null
  let failOn = k.failOn || 1
  if (mounted && k.cls === 'marsh') failOn = 2 // p.76
  const big = ['Monsters', 'Monstrous Infantry', 'Monstrous Cavalry'].includes(troopType(u).name)
  return { failOn, dice: ['Chariots', 'Shrines'].includes(troopType(u).name) ? 'D6' : 1, remove: !!(k.quicksand && big) }
}

// Resolve already-rolled Dangerous Terrain dice (so the caller can log them). Returns { failed, wounds: [..per failure],
// remove }. A chariot's or shrine's failures cost D6 Wounds each, rolled here from the game's rng.
export function resolveDangerous (game, u, f, dice) {
  const r = dangerRule(u, f, { fast: true, flying: true }) || dangerRule(u, f)
  if (!r) return { failed: 0, wounds: [], remove: false }
  const failed = dice.filter(d => d <= r.failOn).length
  const wounds = Array.from({ length: failed }, () => r.dice === 'D6' ? rollDice(game.rng, 1)[0] : 1)
  return { failed, wounds, remove: r.remove && failed > 0, failOn: r.failOn }
}

// Line of Sight value of a terrain feature (WAP p.73-76, 78)
export const losOfFeature = f => { const k = kindOf(f); return k.cls === 'hill' ? 2 * (f.levels || 1) : k.cls === 'building' && !k.impassable ? 5 * (f.floors || 1) : (k.los ?? 0) }

// -1 Movement: at least partly in marshland or an Ancient Forest (p.76, p.74)
export const slowedByTerrain = (game, u) => inDifficult(game, u)
// No marching through a river (p.75)
export const noMarchHere = (game, u) => touching(game, u, k => k.noMarch && !(k.cls === 'river' && hasRuleT(u, 'Aquatic'))) // (Aquatic units march in water, WAP Rulebook p.46)
// No rank bonus: a unit mostly in a forest (p.74) or even partly in a river (p.75)
export function noRankBonus (game, u) {
  if (touching(game, u, k => k.noRank === 'partly' && !(k.cls === 'river' && hasRuleT(u, 'Aquatic'))).length) return true
  const woods = terrainOf(game).filter(f => kindOf(f).noRank === 'majority')
  const slots = modelSlots(u)
  return !!woods.length && slots.length > 0 && slots.filter(s => woods.some(f => inside(s.at, f))).length > slots.length / 2
}
// The obstacle a charge on `t` is a charge over (t touching it, p.76), or null
export const defendedObstacle = (game, t) => touching(game, t, k => k.linear)[0] || null

// WAP p.74, p.76: the soft (-1) or hard (-2) cover terrain gives a target: it stands mostly in a forest, shots pass
// through a forest, or it is in contact behind an obstacle. 0 for none.
export function terrainCover (game, shooter, t) {
  let best = t.status?.garrison ? -2 : 0 // WAP Rulebook p.79: a garrison is in hard cover
  const worse = k => { const v = k === 'hard' ? -2 : k === 'soft' ? -1 : 0; if (v < best) best = v }
  // (items that make units count as in soft cover: an aura softCover — the Verdian Crown, WAP Wood Elves p.45, friendly Forest
  // Spirit units within 6"; flag softCoverUnit on its bearer, for him and his unit — the Staff of Storms, WAP Northland)
  if (itemAuras(game, t).some(x => x.softCover) || [t, ...(t.joined || [])].some(c => itemFlag(c, 'softCoverUnit', { personal: true }))) worse('soft')
  // (units with most of their models within 6" of a Fanatic's Twackwheezer Puffshrooms are in soft cover, WAP O&G p.35)
  if ((game.units || []).some(f => f.placed && !f.status?.removed && (f.status?.fanatic?.puff || f.upgradeFlags?.puff) && Math.hypot(centreOf(f).x - centreOf(t).x, centreOf(f).y - centreOf(t).y) <= 6)) worse('soft')
  const a = centreOf(shooter); const b = centreOf(t)
  for (const f of terrainOf(game)) {
    const k = kindOf(f)
    if (!k.cover) continue
    if (k.cls === 'forest') {
      const sIn = inside(a, f)
      if (!sIn && (chordIn(a, b, f) > 0 || shareIn(t, f) > 0.5)) worse(k.cover)
    } else if (k.cls === 'obstacle') {
      // in contact with it, and the shooter not leaning over it from the other side of contact
      if (polyTouches(corners(t), f) && !polyTouches(corners(shooter), f)) worse(k.cover)
    } else if (k.cls === 'marsh' || k.cls === 'river') continue
    else if (shareIn(t, f) > 0.5) worse(k.cover) // e.g. mist-wreathed swamp
  }
  // WAP Orcs & Goblins p.35 (Twackwheezer Puffshrooms): a unit mostly within 6" of such a Fanatic is in soft cover
  // (approximated by the unit's centre being within 6")
  if (best > -1 && (game.units || []).some(f => f.status?.fanatic?.puff && f.placed && !f.status.removed && Math.hypot(centreOf(f).x - b.x, centreOf(f).y - b.y) <= 6)) best = -1
  return best
}
const centreOf = u => { const c = corners(u); return { x: c.reduce((n, p) => n + p.x, 0) / c.length, y: c.reduce((n, p) => n + p.y, 0) / c.length } }
const shareIn = (u, f) => { const sl = modelSlots(u); return sl.length ? sl.filter(s => inside(s.at, f)).length / sl.length : 0 }
export const shareInFeature = shareIn
