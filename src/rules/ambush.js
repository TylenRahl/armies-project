// Ambushers: held in reserve, arriving from a battlefield edge.
// WAP Rulebook p.42 (Ambushers): a unit with this rule may be held in reserve. From Turn 2, at the start of its owner's turn, a D6 for each
//   unit still in reserve: 1 or 2 delayed, 3 or more arrives, entering in the Remaining Moves sub-phase (specialRules.js ambusherArrival).
//   An Ambusher that never arrives counts as having fled the table for the victory count (victory.js). There is no automatic arrival.
// (The Green Knight is not an Ambusher: his own arrival rule is kept below and he still comes on in Compulsory Moves.)
// tow: movement-in-detail__reinforcements.md — placed with its rear arc in full contact with the edge,
//   facing the centre; it cannot march and counts as having moved for shooting, but otherwise moves normally.
// tow: unusual-formations__skirmishers-as-reinforcements.md — Skirmishers: each model within 1" of the edge
//   (standing in their usual block against the edge, every model is).
// tow: special-rules__all-sneaky-like.md — with Kiknik Toofsnatcha in the list, 0-1 Goblin Wolf Rider Mob
//   may have Ambushers for free, and its player may apply +1 or -1 to its arrival roll.

import { reinforcementsBarred } from './scenarios.js'
import { say, onTable, onTheTable, solid, TABLE } from './game.js'
import { rollDice } from './dice.js'
import { add, mul, dirOf, polysOverlap, pointInPoly } from './geometry.js'
import { corners, depth, distanceBetween, hasRule, isDead } from './units.js'
import { onImpassable } from './terrain.js'

export const inReserve = u => !!u.reserve && !u.placed && !u.status.removed
// tow: special-rules__guardian-of-the-sacred-sites.md: the Green Knight slumbers instead of being deployed; any Start
// of Turn he is not on the battlefield, a D6 — 3+ he awakens (special-rules__aura-of-the-fay.md: -1 for each time he
// has been slain), and by the start of round five he awakens anyway; he appears completely within a 'natural'
// terrain feature (woods, difficult or dangerous ground; not hills, vortices, walls or buildings), not within 1" of
// an enemy unit
export const isGreenKnight = u => hasRule(u, 'Guardian of the Sacred Sites')
export const NATURAL = ['wood', 'marsh', 'stream']
export const naturalFeatures = game => (game.terrain || []).filter(f => NATURAL.includes(f.kind))
const whollyIn = (u, f) => corners(u).every(p => pointInPoly(p, f.poly))
export const touchingNatural = (game, u) => naturalFeatures(game).some(f => corners(u).some(p => pointInPoly(p, f.poly)) || f.poly.some(p => pointInPoly(p, corners(u))))
export const featureHolding = (game, u) => naturalFeatures(game).find(f => whollyIn(u, f)) || null
// Place the Green Knight at p, wholly within a natural feature (not `not`). { ok, reason }
export function placeInNature (game, u, p, not = null) {
  const was = { pos: u.pos, facing: u.facing, placed: u.placed }
  u.pos = { x: p.x, y: p.y + depth(u) / 2 * (u.side === 0 ? -1 : 1) }
  u.facing = u.side === 0 ? -Math.PI / 2 : Math.PI / 2
  u.placed = true
  const f = featureHolding(game, u)
  let reason = null
  if (!f) reason = 'he must stand completely within a wood, marsh or stream'
  else if (not && f === not) reason = 'it must be a different natural feature'
  else if (solid(game).some(o => o !== u && polysOverlap(corners(u), corners(o), 0.02))) reason = 'there is a unit there'
  else { const near = onTable(game).find(o => o.side !== u.side && o !== u && distanceBetween(u, o) < 1); if (near) reason = `it is within 1" of ${near.name}` }
  if (reason) Object.assign(u, was)
  return { ok: !reason, reason, feature: f }
}

// May this unit be held in reserve now (its turn to deploy, not yet placed)?
export const canReserve = u => hasRule(u, 'Ambushers') && !u.placed && !u.status.removed && !u.status.joinedTo

// Kiknik's packmates: the arrival roll may be modified by one either way
export const sneaky = (game, u) => (u.entryId === 'goblin-wolf-rider-mob' && game.units.some(c => c.side === u.side && hasRule(c, 'All Sneaky Like'))) ||
  // tow: special-rules__peerless-raider.md: with Frydaal as the General, her or a Marauder unit's arrival roll +1 or -1
  // (magic-item__horn-of-the-great-hunt.md: its bearer on the field and not fleeing)
  game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !c.status.fleeing && (c.items || []).includes('horn-of-the-great-hunt')) ||
  ((hasRule(u, 'Peerless Raider') || /^(chaos-marauders|marauder-)/.test(u.entryId || '')) && game.units.some(c => c.side === u.side && c.isGeneral && hasRule(c, 'Peerless Raider')))

// Start of Turn: the reserves' rolls. Returns [{ unit, roll, auto }] — the caller decides any modifier
// and calls arrive() with the final result.
// (`again`: special-rules__brayhorn.md — a second roll this turn for those still in reserve that did not arrive)
export function ambushRolls (game, side, { again = false } = {}) {
  const key = `${game.round}:${side}${again ? ':brayhorn' : ''}`
  return game.units.filter(u => u.side === side && inReserve(u) && !u.status.scenarioReserve && !u.status.arriving && u.status.ambushRolled !== key && (game.round >= 2 || isGreenKnight(u))).map(u => {
    u.status.ambushRolled = key
    // (special-rules__guardian-of-the-sacred-sites.md: he comes on in round five only if he has not yet been awakened —
    // not once slain and gone again)
    // (the Old World's automatic arrival in round five is gone: WAP Rulebook p.42 has none, a unit that never comes counts as fled)
    if (isGreenKnight(u) && game.round >= 5 && !u.status.faySlain) return { unit: u, roll: null, auto: true }
    return { unit: u, roll: rollDice(game.rng, 1)[0], auto: false, green: isGreenKnight(u) }
  })
}
export function decideArrival (game, { unit: u, roll, auto }, mod = 0) {
  if (auto) {
    u.status.arriving = true
    say(game, 'roll', `${u.name}: round ${game.round} — Ambushers still in reserve arrive automatically.`)
    return true
  }
  if (isGreenKnight(u)) {
    const slain = u.status.faySlain || 0
    const ok = roll - slain >= 3
    say(game, 'roll', `${u.name} slumbers: D6 = ${roll}${slain ? ` -${slain} (slain ${slain} time${slain === 1 ? '' : 's'})` : ''}, needs 3+ — ${ok ? 'he AWAKENS: he appears in the Compulsory Moves sub-phase' : 'he sleeps on'}.`)
    if (ok) u.status.arriving = true
    return ok
  }
  const r = roll + mod
  // WAP Rulebook p.42 (Ambushers): from Turn 2 a D6 each turn, 1-2 delayed, 3 or more arrives (in the Remaining Moves)
  const arrives = r >= 3
  say(game, 'roll', `${u.name} (Ambushers, in reserve): D6 = ${roll}${mod ? ` ${mod > 0 ? '+' : ''}${mod} (All Sneaky Like) = ${r}` : ''}, needs 3+ — ${arrives ? 'it ARRIVES (Remaining Moves sub-phase)' : 'delayed until next turn'}.`)
  if (arrives) u.status.arriving = true
  return arrives
}
export const arrivals = (game, side) => game.units.filter(u => u.side === side && inReserve(u) && u.status.arriving)

// Where the unit would stand if put on the battlefield edge nearest point p, rear on the edge, facing the centre.
function edgePlacement (u, p) {
  const edges = [
    { d: p.y, facing: Math.PI / 2, back: { x: p.x, y: 0 } },
    { d: TABLE.h - p.y, facing: -Math.PI / 2, back: { x: p.x, y: TABLE.h } },
    { d: p.x, facing: 0, back: { x: 0, y: p.y } },
    { d: TABLE.w - p.x, facing: Math.PI, back: { x: TABLE.w, y: p.y } }
  ].sort((a, b) => a.d - b.d)
  const e = edges[0]
  return { facing: e.facing, pos: add(e.back, mul(dirOf(e.facing), depth(u))) }
}

// Put an arriving unit on the edge nearest the clicked point. { ok, reason }
// `dry`: only say whether it could arrive there (the computer player looks for a spot, rules/computer.js)
export function placeReinforcement (game, u, p, { dry = false } = {}) {
  if (!inReserve(u) || !u.status.arriving) return { ok: false, reason: `${u.name} is not arriving` }
  // WAP Rulebook p.42 (Ambushers): they arrive in the Remaining Moves sub-phase (the Green Knight, in Compulsory Moves)
  const when = isGreenKnight(u) ? 'compulsory' : 'remaining'
  if (game.sub !== when || game.active !== u.side) return { ok: false, reason: `reinforcements arrive in their ${when === 'remaining' ? 'Remaining' : 'Compulsory'} Moves sub-phase` }
  // WAP Rulebook p.88 (Bottleneck): reinforcements may not enter by a long table edge; p.89 (Reserves): scenario reserves enter by the
  // long edge of their own deployment zone
  if (reinforcementsBarred(game, u) && !u.status.scenarioReserve) { const e = edgePlacement(u, p); if (e.pos.y < 2 || e.pos.y > TABLE.h - 2) return { ok: false, reason: 'the long table edges are impassable cliffs (Bottleneck, p.88)' } }
  if (isGreenKnight(u)) {
    const before = { pos: u.pos, facing: u.facing, placed: u.placed }
    const r = placeInNature(game, u, p)
    if (dry) Object.assign(u, before)
    if (!r.ok || dry) return r
    u.reserve = false; u.status.arriving = false
    say(game, 'h', `${u.name} AWAKENS, bursting from the ${r.feature.kind}.`)
    return { ok: true }
  }
  const was = { pos: u.pos, facing: u.facing, placed: u.placed }
  Object.assign(u, edgePlacement(u, p), { placed: true })
  let reason = null
  if (!onTheTable(u)) reason = 'it would not be wholly on the battlefield there'
  else if (onImpassable(game, u)) reason = 'it would stand on impassable terrain'
  else if (solid(game).some(o => o !== u && polysOverlap(corners(u), corners(o), 0.02))) reason = 'it would stand on another unit'
  else {
    const near = onTable(game).find(o => o.side !== u.side && !isDead(o) && distanceBetween(u, o) < 8)
    if (near) reason = `it would be within 8" of ${near.name} (${distanceBetween(u, near).toFixed(1)}")`
  }
  if (reason || dry) { Object.assign(u, was); return reason ? { ok: false, reason } : { ok: true } }
  u.reserve = false
  u.status.arriving = false
  u.status.countsAsMoved = true
  u.status.noMarch = true
  say(game, 'h', `${u.name} ARRIVES as reinforcements on the battlefield edge (Ambushers): it cannot march and counts as having moved.`)
  return { ok: true }
}
