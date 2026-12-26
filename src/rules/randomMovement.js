// Random Movement (Cave Beast Hoppers, Mangler Cave Beasts).
//
// tow: special-rules__random-movement.md: no Movement characteristic, a dice roll instead (3D6).
//   The unit moves in the Compulsory Moves sub-phase, rolling its dice for its MAXIMUM move. It
//   cannot march or declare a charge; it may wheel, and make no other manoeuvre. If it can reach an
//   enemy unit it may move into contact: it counts as having charged, aligns to the enemy and
//   stops; the unit charged this way must Hold.
// tow: special-rules__ker-splat.md: Mangler Cave Beasts treat difficult terrain as dangerous terrain
//   (movement.js kerSplat).
// Not yet: a unit whose models have different Random Movement dice (roll each, use the lowest) —
// no unit in these two armies has that; contact made while pursuing.

import { itemFlag } from './items.js'
import { say, solid } from './game.js'
import { armyHooks } from './armies/index.js'
import { hasRule, isDead, rulesOf } from './units.js'
import { rollDice } from './dice.js'
import { canSee } from './sight.js'
import { inFrontArc, chargeDistance, engage, zoneOf, settleArc } from './charge.js'
import { isFanatic, sweptThroughFanatics } from './fanatics.js'
import { kerSplat } from './movement.js'
import { chargePathTerrain } from './terrain.js'
import { polysOverlap } from './geometry.js'
import { corners } from './units.js'

// "3D6" from the model's (or its mount's) profile, or null.
// (flag extraRandomD6: one more D6 of Random Movement — Spawn of Excess, WAP Beastmen p.29, p.35; the Out-rigga, WAP O&G p.57)
export function randomMovementDice (u) {
  const spec = randomMovementBase(u)
  if (!spec || !itemFlag(u, 'extraRandomD6')) return spec
  return spec.replace(/(\d*)D6/i, (m, n) => `${(Number(n) || 1) + 1}D6`)
}
function randomMovementBase (u) {
  // WAP Rulebook p.42-43 (Stupidity): a unit that has failed its test has Random Movement (D6), forward only, until it passes again
  if (u.status?.stupid) return 'D6'
  // (special-rules__spirit-of-galrauch.md: while his spirit rebels, Random Movement (2D6))
  if (u.status?.spiritRebels) return '2D6'
  // (special-rules__drunken.md: Unsteady, Random Movement with a Movement of D6+2)
  if (u.status?.drunk === 'unsteady') return 'D6+2'
  // registry 'randomMove' (dice spec) and 'forcedMove' (must move at random) hooks: Pump Wagon, Chili Pepper, We'll Show 'Em
  const army = armyHooks.randomMove(null, u, {})[0]
  if (army) return army
  if (armyHooks.forcedMove(null, u, {})) return 'D6'
  if (!hasRule(u, 'Random Movement')) return null
  // WAP Rulebook p.49 (Random Movement): models with different values: the slowest is used for the whole unit
  const avg = x => { const m = x.match(/(\d*)D6\s*(?:\+(\d+))?/i); return (m[1] ? Number(m[1]) : 1) * 3.5 + Number(m[2] || 0) }
  const printed = [u.mount?.profile?.M, ...u.models.map(m => m.profile.M)].filter(x => typeof x === 'string' && /D6/i.test(x))
  // (most books print the Movement as "*" and give the dice in the rule: "Random Movement (2D6)")
  const named = rulesOf(u).map(r => /^Random Movement \(([^)]*D6[^)]*)\)/i.exec(r)?.[1]).filter(Boolean)
  return (printed.length ? printed : named).sort((a, b) => avg(a) - avg(b))[0] || null
}
export const hasRandomMovement = u => !!randomMovementDice(u)

// Units of the active side still to make their random move this Compulsory Moves sub-phase.
export const randomMovers = game => solid(game).filter(u => u.side === game.active && hasRandomMovement(u) && !u.status.engaged && !u.status.fleeing && !u.status.randomMove)

export function rollRandomMove (game, u) {
  const spec = randomMovementDice(u)
  const n = Number((spec.match(/(\d*)D6/i)[1]) || 1)
  const dice = rollDice(game.rng, n)
  const total = dice.reduce((a, b) => a + b, 0) + Number((spec.match(/\+(\d+)/) || [])[1] || 0)
  u.status.randomMove = { rolled: total, done: false }
  say(game, 'roll', `${u.name} (Random Movement ${spec}): ${dice.join('+')} = ${total}" at most this turn.`)
  return total
}

// Enemy units it could reach: seen, in its front arc, within the rolled distance (as a charge
// is measured), and not through impassable terrain. Fanatics cannot be charged.
export function randomContactTargets (game, u) {
  const r = u.status.randomMove
  if (!r || r.done) return []
  return solid(game).filter(t => t.side !== u.side && !isFanatic(t) && !isDead(t) && !t.status.fleeing && inFrontArc(u, t) && canSee(game, u, t)).map(t => {
    // (it counts as a charge: the side is the front rank's, WAP Rulebook p.13; a tie's dice, once rolled, stands)
    const rolled = r.arcs?.[t.id]
    const z = rolled ? { arc: rolled, tied: [] } : zoneOf(t, u)
    const { place, needed } = chargeDistance(u, t, z.arc)
    return { t, arc: z.arc, tied: z.tied, place, needed }
  }).filter(x => x.needed <= r.rolled + 1e-6 && !chargePathTerrain(game, u, x.place).impassable)
}

export function randomMoveIntoContact (game, u, t) {
  const opt = randomContactTargets(game, u).find(x => x.t === t)
  if (!opt) return { ok: false, reason: `${t.name} is out of reach` }
  if (opt.tied?.length > 1) {
    opt.arc = settleArc(game, u, t, opt)
    u.status.randomMove.arcs = { ...(u.status.randomMove.arcs || {}), [t.id]: opt.arc }
    Object.assign(opt, chargeDistance(u, t, opt.arc))
    if (opt.needed > u.status.randomMove.rolled + 1e-6 || chargePathTerrain(game, u, opt.place).impassable) return { ok: false, reason: `its ${opt.arc} is out of reach` }
  }
  const was = { pos: u.pos, facing: u.facing }
  Object.assign(u, opt.place)
  if (solid(game).some(o => o !== u && o !== t && polysOverlap(corners(u), corners(o), 0.02))) { Object.assign(u, was); return { ok: false, reason: 'another unit is in the way where it would align' } }
  // the way there: Fanatics on it hit it; difficult terrain is dangerous to a Mangler (Ker-splat)
  sweptThroughFanatics(game, u, was)
  if (u.status.removed) return { ok: true }
  if (hasRule(u, 'Ker-splat') && chargePathTerrain(game, Object.assign(Object.create(u), was), opt.place).difficult) kerSplat(game, u)
  if (u.status.removed) return { ok: true }
  engage(game, u, t, opt.arc)
  u.status.charged = true
  u.status.chargeDistance = opt.needed
  u.status.moved = true
  u.status.randomMove.done = true
  t.status.reaction = 'hold'
  say(game, 'h', `${u.name} bounds ${opt.needed.toFixed(1)}" (of ${u.status.randomMove.rolled}") into ${t.name}'s ${opt.arc} — it counts as having charged; ${t.name} must Hold.`)
  return { ok: true }
}

// It stays where it is (the roll is only a maximum).
export function randomMoveStay (game, u) {
  if (u.status.randomMove) u.status.randomMove.done = true
  u.status.moved = true
  say(game, '', `${u.name} does not move.`)
}

