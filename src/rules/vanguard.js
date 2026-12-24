// Vanguard moves (WAP Rulebook p.50-51): after both sides have deployed (Scouts included) and before the roll for the
// first turn, a unit of Vanguard models may move up to 6" (12" with Swiftstride), no march, not to within 12" of the
// enemy. Skirmishers (p.50) and Fast Cavalry (p.43) have the rule automatically; a flyer of Unit Strength above 2
// cannot use it (p.42). Both sides with Vanguard: roll off, then alternate one unit at a time. A unit that moved
// cannot charge in the first turn if its army goes first (p.51).

import { say, sideName, rollOff } from './game.js'
import { hasRule } from './units.js'
import { unitStrength } from './troops.js'
import { makeMove, snapshot, restore } from './movement.js'
import { centre, distanceBetween } from './units.js'
import { vanguardAllowance, vanguardEndLegal } from './specialRules.js'

export const vanguardUnits = (game, side) => game.units.filter(u => u.side === side && u.placed && !u.status.removed && !u.status.joinedTo && (hasRule(u, 'Vanguard') || hasRule(u, 'Fast Cavalry') || u.formation === 'skirmish') && !(hasRule(u, 'Fly') && unitStrength(u) > 2) && !u.status.vanguardDone)

// Begin the Vanguard moves; returns false when no unit has the rule.
export function startVanguard (game) {
  const a = vanguardUnits(game, 0).length; const b = vanguardUnits(game, 1).length
  if (!a && !b) return false
  const first = a && b ? rollOff(game, 'to make the first Vanguard move') : a ? 0 : 1
  game.vanguard = { turn: first }
  say(game, 'h', `VANGUARD MOVES: ${sideName(game, first)} first, then alternating, one unit at a time.`)
  return true
}

function next (game) {
  const t = game.vanguard.turn
  if (vanguardUnits(game, 1 - t).length) game.vanguard.turn = 1 - t
  else if (!vanguardUnits(game, t).length) { game.vanguard = null; say(game, '', 'The Vanguard moves are done.') }
}

// Move one Vanguard unit (forward, wheels, turns, reforms... no march). Returns makeMove's check.
export function vanguardMove (game, u, plan) {
  if (!game.vanguard || u.side !== game.vanguard.turn) return { ok: false, reason: 'it is not its turn for a Vanguard move' }
  if (!vanguardUnits(game, u.side).includes(u)) return { ok: false, reason: 'it has no Vanguard move to make' }
  // WAP Rulebook p.51 (Vanguard): up to 6" (12" with Swiftstride) whatever its Movement, no march, never ending within 12" of the enemy
  const was = snapshot(u); const c0 = centre(u)
  const r = makeMove(game, u, plan)
  if (!r.ok) return r
  const cap = vanguardAllowance({ swiftstride: hasRule(u, 'Swiftstride') })
  const gone = Math.hypot(centre(u).x - c0.x, centre(u).y - c0.y)
  const nearest = Math.min(Infinity, ...game.units.filter(e => e.side !== u.side && e.placed && !e.status.removed).map(e => distanceBetween(u, e)))
  if (gone > cap + 1e-6 || !vanguardEndLegal(nearest)) {
    restore(u, was); Object.assign(u.status, { moved: false, reformed: false })
    return { ok: false, reason: gone > cap + 1e-6 ? `a Vanguard move is at most ${cap}" (WAP Rulebook p.51)` : 'a Vanguard move cannot end within 12" of the enemy (WAP Rulebook p.51)' }
  }
  Object.assign(u.status, { moved: false, reformed: false, vanguardDone: true, vanguarded: true })
  next(game)
  return r
}
// It (or the player) gives up its Vanguard move.
export function vanguardPass (game, u) {
  u.status.vanguardDone = true
  say(game, '', `${u.name} makes no Vanguard move.`)
  next(game)
}
