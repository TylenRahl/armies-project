// Night Goblin Fanatics, as WAP Orcs & Goblins p.35 writes them (replaces the known world mechanics).
//
// WAP Orcs & Goblins p.35 "Fanatic":
//   - Hidden in a Night Goblin mob. RELEASED automatically when an enemy unit comes within 8" of the concealing unit's line of
//     sight. The releasing player picks the direction and the point on the mob's front arc it starts from. It moves 2D6" at
//     once; afterwards it is an individual unit.
//   - In its owner's later turns it moves in Compulsory Moves, 2D6", always in a RANDOM direction.
//   - Splat!: contact with another unit = D6 Strength 5 hits, Armour Piercing (1). If that destroys the unit the Fanatic goes
//     on; otherwise it is removed.
//   - Out of Control, removed when: it touches any terrain that is not open ground; it touches another Fanatic (both go); it
//     leaves the table edge; it rolls a double for movement (not on its first move); any unit moves into contact with it (that
//     unit takes the D6 S5 AP(1) hits first).
//   - Twackwheezer Puffshrooms replace the S5 hits: each model hit takes a Toughness test or a Wound ignoring armour; units
//     mostly within 6" of such a Fanatic are in soft cover.
// Limits: the unit that triggers a release is not stopped part-way (the trigger is checked where its move ended); "mostly
// within 6"" of a Puffshroom Fanatic is approximated by the unit's centre being within 6" (terrain.js terrainCover).

import { say, onTable, TABLE } from './game.js'
import { fieldUnit, corners, centre, distanceBetween, isDead, depth } from './units.js'
import { findEntry, newUnit } from './roster.js'
import { equip } from './damage.js'
import { rollDice, d6 } from './dice.js'
import { polysOverlap, dist, add, mul, dirOf, rightOf, normAngle } from './geometry.js'
import { touching } from './terrain.js'
import { spellHits } from './spells.js'
import { targetToughness } from './shooting.js'
import { canSee } from './sight.js'

export const isFanatic = u => !!u?.status?.fanatic
const turnKey = game => `${game.round}:${game.active}`
export const RELEASE_RANGE = 8 // p.35
const live = u => u && !u.status?.removed && !isDead(u)

// A mob can release when it hides Fanatics, is on the table, and an enemy unit is within 8" and in its sight (p.35).
export function releaseTriggers (game, mob) {
  return onTable(game).filter(e => e.side !== mob.side && !isFanatic(e) && distanceBetween(e, mob) <= RELEASE_RANGE && canSee(game, mob, e))
}
export function canRelease (game, mob) {
  if (!mob.fanaticsHidden) return { ok: false, reason: 'it hides no Fanatics' }
  if (!mob.placed || mob.status.removed || isDead(mob)) return { ok: false, reason: 'it is not on the table' }
  if (!releaseTriggers(game, mob).length) return { ok: false, reason: 'Fanatics are released automatically when an enemy comes within 8" of the mob (p.35)' }
  return { ok: true }
}

// Put a Fanatic's footprint with its centre on `p`.
function placeAt (f, p, facing = f.facing) {
  f.facing = facing
  f.pos = add(p, mul(dirOf(facing), depth(f) / 2))
}
const touchingAny = (game, f) => onTable(game).filter(o => o !== f && polysOverlap(corners(f), corners(o), 0.01))
const offTable = f => corners(f).some(q => q.x < 0 || q.y < 0 || q.x > TABLE.w || q.y > TABLE.h)

// Release one Fanatic with its centre at `p` on the mob's front arc (p.35: the player chooses the point).
export function releaseFanatic (game, mob, p, opts = {}) {
  if (!mob.fanaticsHidden) return { ok: false, reason: 'it hides no Fanatics' }
  if (!mob.placed || mob.status.removed || isDead(mob)) return { ok: false, reason: 'it is not on the table' }
  if (!opts.force) { const c = canRelease(game, mob); if (!c.ok) return c }
  const f = fieldUnit(mob.army, newUnit(findEntry(mob.army, 'fanatics')), mob.side, null, game)
  equip(f)
  f.name = 'Fanatic'
  f.formation = 'skirmish'
  const puff = (mob.fanaticsPuff || 0) > 0
  f.status.fanatic = { from: mob.id, released: turnKey(game), moves: 0, puff }
  placeAt(f, p, mob.facing)
  f.placed = true
  if (distanceBetween(f, mob) > 1 + 1e-6) return { ok: false, reason: `it must start on the mob's front edge (that is ${distanceBetween(f, mob).toFixed(1)}" away)` }
  game.units.push(f)
  const hit = touchingAny(game, f).filter(o => o !== mob)
  if (hit.length || offTable(f)) {
    game.units.pop()
    return { ok: false, reason: hit.length ? `it would touch ${hit[0].name}` : 'it would be off the table' }
  }
  mob.fanaticsHidden--
  if (puff) mob.fanaticsPuff--
  say(game, 'h', `${mob.name} RELEASES A FANATIC${puff ? ' (Twackwheezer Puffshrooms)' : ''}! (${mob.fanaticsHidden} still hidden.) (WAP O&G p.35)`)
  return { ok: true, fanatic: f }
}

// Release every hidden Fanatic of the mobs `mover` has come close to, each moving off at once (p.35). The default direction is
// straight at the mover; `choose(f, mob, mover)` may return an angle (radians) instead.
export function releaseNear (game, mover, choose = null) {
  if (!mover || isFanatic(mover) || !live(mover) || !mover.placed) return []
  const out = []
  for (const mob of onTable(game).filter(m => m.side !== mover.side && m.fanaticsHidden > 0 && distanceBetween(m, mover) <= RELEASE_RANGE && canSee(game, m, mover))) {
    say(game, 'h', `${mover.name} comes within 8" of ${mob.name}: its Fanatics are released (WAP O&G p.35).`)
    const n = mob.fanaticsHidden
    const [fl, fr] = corners(mob)
    const mid = mul(add(fl, fr), 0.5); const front = dirOf(mob.facing); const right = rightOf(mob.facing)
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 1.3
      const p = add(add(mid, mul(front, 0.55)), mul(right, off))
      const r = releaseFanatic(game, mob, p, { force: true })
      if (!r.ok) { say(game, 'bad', `A Fanatic cannot be placed: ${r.reason}.`); break }
      const f = r.fanatic
      const toward = Math.atan2(centre(mover).y - centre(f).y, centre(mover).x - centre(f).x)
      moveFanatic(game, f, choose ? (choose(f, mob, mover) ?? toward) : toward)
      out.push(f)
    }
  }
  return out
}

// Hits on a unit the Fanatic contacts (p.35 Splat!): D6 Strength 5, Armour Piercing (1); Puffshrooms: Toughness test or a Wound
// that ignores armour. AP is the engine's old negative number: -1 is AP (1).
function splat (game, f, v, how) {
  if (!live(v)) return
  const n = d6(game.rng)
  if (f.status.fanatic?.puff || f.upgradeFlags?.puff) {
    const T = targetToughness(v)
    const tests = rollDice(game.rng, n)
    const fails = tests.filter(r => r === 6 || r > T).length
    say(game, 'roll', `${how} ${v.name}: D6 = ${n} Puffshroom hits, Toughness tests (T${T}, roll ${T} or less) [${tests.join(' ')}] - ${fails} failed, each a Wound ignoring armour (p.35).`)
    spellHits(game, v, fails, 0, 0, { autoWound: true, noArmour: true, nonMagical: true, label: 'Puffshrooms: ' })
  } else {
    say(game, 'roll', `${how} ${v.name}: D6 = ${n} Strength 5 hits with Armour Piercing (1) (Splat!, p.35).`)
    spellHits(game, v, n, 5, -1, { nonMagical: true, label: 'Splat!: ' })
  }
}

function removeFanatic (game, f, why) {
  if (f.status.removed) return
  f.status.removed = true
  f.status.destroyed = why
  f.models.forEach(m => { m.wounds = 0 })
  say(game, 'bad', `The Fanatic ${why} and is removed (p.35 Out of Control).`)
}

// The move of one Fanatic: 2D6" at `angle` (radians) on its first move; every later move is in a random direction (p.35).
export function moveFanatic (game, f, angle, label = '') {
  const st = f.status.fanatic
  const first = st.moves === 0
  if (!first) angle = randomAngle(game)
  st.moves++; st.movedKey = turnKey(game)
  const dice = rollDice(game.rng, 2)
  const d = dice[0] + dice[1]
  const start = centre(f)
  const dir = dirOf(angle)
  const double = dice[0] === dice[1]
  say(game, 'roll', `Fanatic${label}: 2D6 = ${dice.join('+')} = ${d}" ${first ? 'in the direction its player chose' : `in a random direction (${Math.round(((angle * 180 / Math.PI) % 360 + 360) % 360)} deg)`}${double ? (first ? ' - a double, but not on its first move' : ' - a double: it is removed after this move') : ''} (p.35).`)
  const hitAlready = new Set()
  let ended = null
  let t = 0
  for (let i = 1; i < 800; i++) {
    t = Math.min(d, i * 0.25)
    placeAt(f, add(start, mul(dir, t)), angle)
    if (offTable(f)) { ended = 'moves off the table edge'; break }
    if (touching(game, f, () => true).length) { ended = 'hits terrain that is not open ground'; break }
    const other = onTable(game).find(o => o !== f && isFanatic(o) && polysOverlap(corners(f), corners(o), 0.01))
    if (other) { removeFanatic(game, other, 'is struck by another Fanatic'); ended = 'crashes into another Fanatic'; break }
    for (const o of touchingAny(game, f).filter(o => !hitAlready.has(o.id))) {
      hitAlready.add(o.id)
      splat(game, f, o, 'The Fanatic crashes into')
      if (live(o)) { ended = `is stopped by ${o.name}`; break }
      say(game, 'good', `${o.name} is destroyed: the Fanatic continues its move (p.35).`)
    }
    if (ended || t >= d) break
  }
  say(game, '', `The Fanatic moved ${t.toFixed(1)}".`)
  if (ended) removeFanatic(game, f, ended)
  else if (double && !first) removeFanatic(game, f, 'rolled a double for movement')
  return { distance: d, ended }
}

// Fanatics that move in this Compulsory Moves sub-phase: the active player's own, not yet moved this turn (p.35).
export const fanaticsToMove = game => onTable(game).filter(f => isFanatic(f) && f.side === game.active && f.status.fanatic.movedKey !== turnKey(game))
// (the direction is chosen only at release, in releaseNear; Compulsory Moves are always random, p.35)
export const choosesDirection = () => false
export function randomAngle (game) { return game.rng() * Math.PI * 2 }

// A unit moved (path of snapshots): any Fanatic it moved into contact with takes effect, after the unit takes the hits (p.35).
export function movedThroughFanatics (game, u, path, apply) {
  if (isFanatic(u)) return
  const fans = onTable(game).filter(o => isFanatic(o) && o !== u)
  if (!fans.length) { releaseNear(game, u); return }
  const final = { pos: u.pos, facing: u.facing, files: u.files, formation: u.formation }
  const hit = new Set()
  for (const snap of path) {
    apply(u, snap)
    for (const f of fans) if (polysOverlap(corners(u), corners(f), 0.01)) hit.add(f)
  }
  Object.assign(u, final)
  for (const f of hit) {
    if (f.status.removed) continue
    splat(game, f, u, `${u.name} moves into a Fanatic:`)
    removeFanatic(game, f, `is run into by ${u.name}`)
  }
  if (live(u)) releaseNear(game, u)
}

// A unit moved by a charge, flee or pursuit from `from`: Fanatics on the straight way between (charge.js, combat.js).
export function sweptThroughFanatics (game, u, from, track = null) {
  if (!from || u.status.removed || !u.placed) return
  if (!onTable(game).some(isFanatic)) { releaseNear(game, u); return }
  const to = { pos: { ...u.pos }, facing: u.facing }
  const n = Math.max(2, Math.ceil(dist(from.pos, to.pos) / 0.25))
  const path = track?.length ? track : Array.from({ length: n + 1 }, (_, i) => ({ pos: { x: from.pos.x + (to.pos.x - from.pos.x) * i / n, y: from.pos.y + (to.pos.y - from.pos.y) * i / n }, facing: from.facing + normAngle(to.facing - from.facing) * i / n }))
  movedThroughFanatics(game, u, path, (x, sn) => { x.pos = sn.pos; x.facing = sn.facing })
}

// A mob destroyed or fled off the table with Fanatics still hidden: they are lost.
export function concealerGone (game, u) {
  if (!u.fanaticsHidden) return
  say(game, 'bad', `${u.fanaticsHidden} Fanatic${u.fanaticsHidden === 1 ? '' : 's'} hidden in ${u.name} ${u.fanaticsHidden === 1 ? 'is' : 'are'} lost with it.`)
  u.fanaticsHidden = 0
}
