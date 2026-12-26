// Buildings: garrisons and assaults. WAP Rulebook p.78-81 (Buildings; Arcane Architecture p.81).
// A building is a table feature of kind 'building' (or 'arcane', which p.81 allows to be a building). A garrison keeps
// its unit record on the table, parked at the building's centre, with status.garrison = the building's id and
// building.garrison = the unit's id. Distances in inches; every roll goes through game.rng and is logged.
// Not done: template weapons hitting only D6 models of a garrison (p.79), splitting big buildings (p.80-81 is a choice of
// the players: give each part its own feature), characters joining a garrison by moving to it, war machines on top floors.

import { polyDist, pointInPoly } from './geometry.js'
import { corners, centre, alive, distanceBetween, isDead, hasRule } from './units.js'
import { say } from './game.js'
import { rollDice, sumDice } from './dice.js'
import { combatToHit } from './combat.js'
import { toWoundNeed, applyWounds, removeUnit } from './damage.js'
import { saveRolls } from './shooting.js'
import { leadershipFor } from './leadership.js'
import { unitStrength, troopType } from './troops.js'

export const isBuilding = f => f.kind === 'building' || f.kind === 'arcane'
const floorsOf = f => f.floors || 1
export const buildingOf = (game, u) => u.status?.garrison ? (game.terrain || []).find(f => f.id === u.status.garrison) || null : null
const key = game => `${game.round}:${game.active}`

// WAP Rulebook p.78 (Line of Sight): 5 per floor, and models add +5 per floor above the first
export const buildingLos = f => 5 * floorsOf(f)
export const modelLosOnFloor = (base, floor) => base + 5 * Math.max(0, floor - 1)

// WAP Rulebook p.79 (Garrisoning a Building): only infantry, war beasts and swarms; one unit a building; not the turn it
// marched or reformed. It must be able to move into base contact, so the building must be within its Move.
export function canGarrison (game, u, f) {
  if (!isBuilding(f)) return { ok: false, reason: 'that is not a building' }
  if (f.garrison) return { ok: false, reason: 'the building is already occupied (p.79: one unit per building)' }
  if (!['Infantry', 'War Beasts', 'Swarms'].includes(troopType(u).name)) return { ok: false, reason: 'only infantry, war beasts and swarms can garrison (p.79)' }
  if (u.status.marched || u.status.reformed) return { ok: false, reason: 'it marched or reformed this turn (p.79)' }
  if (u.status.engaged || u.status.fleeing || u.status.garrison) return { ok: false, reason: 'it is engaged, fleeing or already garrisoning' }
  if (polyDist(corners(u), f.poly) > (u.movement ?? u.models[0]?.profile?.M ?? 4)) return { ok: false, reason: 'it cannot reach base contact with the building' }
  return { ok: true }
}
export function garrison (game, u, f) {
  const c = canGarrison(game, u, f)
  if (!c.ok) return c
  f.garrison = u.id; u.status.garrison = f.id; u.status.garrisonedOn = key(game); u.status.moved = true
  u.pos = { ...f.at }
  say(game, '', `${u.name} garrisons the ${f.feature || 'building'} (WAP Rulebook p.79). One unit per building.`)
  return { ok: true }
}

// WAP Rulebook p.79 (Abandoning a Building): in Remaining Moves, not the turn it garrisoned; placed with no model within 1" of the
// building; it moves no further. `facing` is the way it ends up facing (default: away from the building).
export function leaveBuilding (game, u, { toward = null } = {}) {
  const f = buildingOf(game, u)
  if (!f) return { ok: false, reason: 'it is not in a building' }
  if (game.phase === 'movement' && game.sub !== 'remaining') return { ok: false, reason: 'a garrison leaves in the Remaining Moves sub-phase (p.79)' }
  // WAP Rulebook p.89 (The Watchtower): the starting garrison may not leave until the first game turn is over
  if (u.status.noLeaveUntilRound && game.round < u.status.noLeaveUntilRound) return { ok: false, reason: 'the garrison cannot leave before the first game turn is over (WAP Rulebook p.89)' }
  if (u.status.garrisonedOn === key(game)) return { ok: false, reason: 'it garrisoned this turn (p.79)' }
  let dx = 0; let dy = 1
  if (toward) { dx = toward.x - f.at.x; dy = toward.y - f.at.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l }
  const reach = Math.max(...f.poly.map(p => Math.hypot(p.x - f.at.x, p.y - f.at.y)))
  const depth = u.base?.d ?? 1
  u.pos = { x: f.at.x + dx * (reach + 1 + depth), y: f.at.y + dy * (reach + 1 + depth) }
  u.facing = Math.atan2(dy, dx) - Math.PI / 2 + Math.PI / 2 // facing along the exit direction (screen-space convention is the view's)
  clear(f, u); u.status.moved = true; u.status.noFurtherMove = true
  say(game, '', `${u.name} leaves the building and may move no further this turn (WAP Rulebook p.79).`)
  return { ok: true }
}
function clear (f, u) { f.garrison = null; delete u.status.garrison; delete u.status.assaulting }

// WAP Rulebook p.79 (Buildings and Shooting): a garrison shoots with up to five models per floor, 360 degrees, range from the
// closest point of the building.
export const garrisonShooters = (game, u) => { const f = buildingOf(game, u); return f ? Math.min(5 * floorsOf(f), alive(u).length) : null }
export const garrisonDistance = (game, u, t) => { const f = buildingOf(game, u); return f ? polyDist(corners(t), f.poly) : distanceBetween(u, t) }
// WAP Rulebook p.79 (Shooting at a Garrison Unit): hard cover; multi-rank weapons (bolt throwers) hit one model only.
export const GARRISON_COVER = -2
export const garrisonOneHitOnly = t => !!t.status?.garrison

// WAP Rulebook p.79 (Charge Reactions, p.80): Hold or Stand and Shoot only; a failed Terror test means Hold, not Flee.
export const garrisonReactions = list => list.filter(r => r === 'hold' || r === 'stand')

// ---- assault: WAP Rulebook p.79-80 ----
// A charge on the garrison (charge.js calls this once the charge roll is made). `M` and `roll` are the charger's.
export function assaultCharge (game, u, t, { M, roll, failMove, rollText }) {
  const f = buildingOf(game, t)
  if (troopType(u).name === 'Chariots') { say(game, 'bad', `${u.name} is a chariot: it cannot assault a building (WAP Rulebook p.79).`); u.status.moved = true; return { result: 'failed' } }
  const need = polyDist(corners(u), f.poly)
  const range = M + roll.result
  // p.79: only one unit may assault a building each Movement phase; the others automatically fail
  const taken = f.assaultedOn === key(game) && f.assaultedBy !== u.id
  const step = d => { const c = centre(u); const l = Math.hypot(f.at.x - c.x, f.at.y - c.y) || 1; u.pos = { x: u.pos.x + (f.at.x - c.x) / l * d, y: u.pos.y + (f.at.y - c.y) / l * d } }
  if (taken || range + 1e-6 < need) {
    say(game, 'roll', `${u.name} assaults the building: ${rollText}, needs ${need.toFixed(1)}" — ${taken ? 'another unit already assaulted it this phase: AUTOMATIC FAIL' : 'FAILED'}. It moves ${failMove}" towards it.`)
    step(Math.min(failMove, Math.max(0, need - 0.1))); u.status.chargeFailed = true; u.status.moved = true
    return { result: 'failed' }
  }
  say(game, 'roll', `${u.name} assaults the building: ${rollText}, needs ${need.toFixed(1)}" — CONTACT (WAP Rulebook p.79).`)
  step(Math.max(0, need - 0.05))
  Object.assign(u.status, { charged: true, moved: true, assaulting: f.id, chargedUnit: t.id })
  f.assaultedOn = key(game); f.assaultedBy = u.id
  return { result: 'contact' }
}
// p.79: if the assaulting unit is itself charged, the assault is abandoned: it is moved back 1" and the two outside fight.
export function abandonAssault (game, u) {
  const f = (game.terrain || []).find(x => x.id === u.status.assaulting)
  if (!f) return
  const c = centre(u); const l = Math.hypot(c.x - f.at.x, c.y - f.at.y) || 1
  u.pos = { x: u.pos.x + (c.x - f.at.x) / l, y: u.pos.y + (c.y - f.at.y) / l }
  delete u.status.assaulting; say(game, '', `${u.name} was charged: its assault on the building is abandoned and it is moved back 1" (WAP Rulebook p.79).`)
}
// each Movement phase a building may be assaulted once: nothing persists across turns except the marker key
export function buildingsStartOfTurn (game) { for (const u of game.units) if (u.status?.assaulting && u.side !== game.active) { /* a pending assault is fought in the active player's Combat phase */ } }

// p.80 (Who Can Strike?): Unit Strength 10 worth of models, at least 1. Characters and champions first (our choice: p.80 leaves
// it to the players), then rank and file. `pick` may be given to override (a list of models).
export function assaultParty (u, pick = null) {
  const live = alive(u)
  if (pick) return pick.filter(m => m.wounds > 0)
  const order = [...live].sort((a, b) => (a.role === 'rank') - (b.role === 'rank'))
  const out = []; let us = 0
  for (const m of order) { if (out.length && us >= 10) break; out.push(m); us += m.us ?? 1 }
  return out
}

// One side's blows at one Initiative step: each party model's attacks, to hit by WS (no charge bonuses), to wound, saves. Returns wounds.
function blows (game, a, b, party, I) {
  const T = (alive(b).find(m => m.role === 'rank') || alive(b)[0])?.profile.T ?? 3
  let hits = 0; const dice = []
  for (const m of party.filter(m => m.wounds > 0 && (m.profile.I ?? 1) === I)) {
    const need = combatToHit(m.profile.WS, (alive(b)[0]?.profile.WS) ?? 3)
    for (const d of rollDice(game.rng, m.profile.A ?? 1)) { dice.push(d); if (d !== 1 && d >= need) hits++ }
  }
  if (!dice.length) return 0
  const S = party[0].profile.S ?? 3
  const wn = toWoundNeed(S, T)
  const wd = rollDice(game.rng, hits)
  const wounded = wd.filter(d => d !== 1 && wn != null && d >= wn).length
  say(game, 'roll', `Assault, Initiative ${I}: ${a.name} ${dice.length} attacks [${dice.join(' ')}] -> ${hits} hits; to wound needs ${wn}+ [${wd.join(' ')}] -> ${wounded} wounds.`)
  return wounded ? saveRolls(game, b, wounded, 0, 0, 0, { S, rules: [] }, a) : 0
}

// Fight the assault in the Combat phase: p.80 (Fighting the Assault, Who Can Strike?, Allocating Attacks, Combat Resolution), p.80
// (Defender Loses, Other Outcomes), p.80 (Special Attacks, Challenges: not done: no challenges, no stomps, no extra specials).
// Allocating attacks (p.80): blows go at rank and file; the defender's choice of singling out characters is not done.
export function fightAssault (game, a, d) {
  const f = buildingOf(game, d)
  a.status.foughtThisPhase = d.status.foughtThisPhase = true
  say(game, 'h', `ASSAULT: ${a.name} on the garrison of the building (${d.name}). No charge bonuses, no ranks, standards or flank bonus (WAP Rulebook p.80).`)
  const pa = assaultParty(a); const pd = assaultParty(d)
  let lost = [0, 0]
  for (let I = 10; I >= 0; I--) {
    // casualties are taken from the back and others step up (p.80), so the party is re-picked each step
    const x = blows(game, a, d, assaultParty(a, pa), I); const y = blows(game, d, a, assaultParty(d, pd), I)
    if (x) { applyWounds(game, d, x, 'assault'); lost[1] += x }
    if (y) { applyWounds(game, a, y, 'assault'); lost[0] += y }
    if (isDead(a) || isDead(d) || a.status.removed || d.status.removed) break
  }
  // p.80 (Combat Resolution): only wounds count; a musician still wins a draw
  // (+1 for those assaulting over a fallen Giant with Scaling Spikes, WAP Chaos Dwarfs p.37: gearUnits.js)
  const sa = lost[1] + (f.scaled === a.side ? 1 : 0) + (lost[1] === lost[0] && a.musician ? 1 : 0); const sd = lost[0] + (lost[1] === lost[0] && d.musician ? 1 : 0)
  say(game, 'roll', `Assault result: ${a.name} ${sa} wounds scored, ${d.name} ${sd}.`)
  if (isDead(d) || d.status.removed) { clear(f, d); f.garrison = null; return { winner: 'attacker', destroyed: true } }
  if (isDead(a) || a.status.removed) { delete a.status.assaulting; return { winner: 'defender', destroyed: true } }
  if (sa > sd) {
    // p.80 (Defender Loses): Break test, a garrison always steadfast (p.80)
    const diff = sa - sd; const ld = leadershipFor(game, d).value
    const modLd = d.status.sally ? ld - diff : Math.max(ld, ld - diff)
    const auto = d.status.sally && diff >= ld
    const r = auto ? { dice: [], total: 99 } : sumDice(game.rng, 2)
    const broke = auto || r.total > modLd
    say(game, 'roll', `${d.name} Break test: ${auto ? 'automatic fail' : `rolled ${r.dice.join('+')}=${r.total}, needs ${modLd} or less (Leadership ${ld}${d.status.sally ? `, -${diff}` : ', garrison always steadfast'})`} — ${broke ? 'BREAKS' : 'holds'}.`)
    if (broke) {
      clear(f, d); delete a.status.assaulting
      d.pos = { x: f.at.x, y: f.at.y }
      say(game, 'bad', `${d.name} is driven out of the building (WAP Rulebook p.80); it flees. The attacker cannot pursue but may enter the building if it could garrison.`)
      d.status.mustFlee = true
      return { winner: 'attacker', broke: true }
    }
  }
  // p.80 (Other Outcomes): the attacker withdraws 1", no Break test for it
  const c = centre(a); const l = Math.hypot(c.x - f.at.x, c.y - f.at.y) || 1
  a.pos = { x: a.pos.x + (c.x - f.at.x) / l, y: a.pos.y + (c.y - f.at.y) / l }
  delete a.status.assaulting
  say(game, '', `${a.name} withdraws 1" from the building; the combat ends (WAP Rulebook p.80). Another assault is needed next turn.`)
  return { winner: sa > sd ? 'attacker' : 'defender', broke: false }
}

// the assaults to fight this Combat phase (combat.js combatsToFight adds them to its list)
export function assaultsToFight (game) {
  const out = []
  for (const a of game.units) {
    if (!a.status?.assaulting || a.status.removed || isDead(a) || a.status.foughtThisPhase) continue
    const f = (game.terrain || []).find(x => x.id === a.status.assaulting)
    const d = f && game.units.find(x => x.id === f.garrison)
    if (d && !d.status.removed && !isDead(d)) out.push({ units: [a, d], label: `${a.name} assaulting the building held by ${d.name}`, assault: { a, d } })
  }
  return out
}
