// Who has won. WAP Rulebook p.86 (Victory Conditions).
//
// THE TWO RESULT SYSTEMS ON p.86 (a design decision): the page gives a simple rule (win by wiping the enemy out or by 100
// Victory Points more; twice as many is a crushing victory) AND a percentage chart (the difference divided by the size of the battle:
// 0-9% Draw, 10-24% Marginal Victory, 25-49% Solid Victory, 50%+ Massacre!). The PERCENTAGE CHART is the primary result (it decides
// `winner`); the plain Victory Point difference and the simple-rule verdict are shown beside it.
//
// Victory Points, p.86 ("What's in a Unit?": the unit's full cost, upgrades, mounts and magic items; separate extra models such as
// Fanatics are scored on their own):
//  - Dead or Fled: destroyed or fled off the table: 100% of its points.
//  - Shattered: half or less of starting Unit Strength AND fleeing, still on the table: 75%.
//  - Decimated: half or less of starting Unit Strength: 50%.
//  - Broken: more than half its Unit Strength but fleeing, still on the table: 50%.
//  - Wounded: a character or monster with half or less of its starting Wounds: 50%.
//  - The King is Dead: enemy General slain or fled the table: +100.
//  - Seized Standards: +25 per enemy standard bearer removed by a successful pursuit or slain in combat; the Battle Standard Bearer
//    instead +100. Not from shooting, spells or anything else outside combat (damage.js records them in game.trophies).
// A unit's points are rounded up to whole points when halved or taken at 75%.

import { herdstoneVP, dtp } from './beastmen.js'
import { isDoomseeker } from './dwarfs.js'
import { say, unitsOf } from './game.js'
import { isDead, hasRule } from './units.js'
import { unitStrength, troopType } from './troops.js'
import { hasBroken, towerControl, fortitude } from './scenarios.js'
import { corners } from './units.js'
import { polyDist } from './geometry.js'

export const unitPoints = u => u.cost ?? 0

function startingUS (u) {
  const tt = troopType(u)
  if (tt.us === 'wounds') return u.models.reduce((a, m) => a + (m.startW || 1), 0)
  return u.models.length * tt.us
}
const woundsLeft = u => u.models.reduce((a, m) => a + Math.max(0, m.wounds || 0), 0)
const woundsStart = u => u.models.reduce((a, m) => a + (m.startW || 1), 0)

// The VP bracket of one enemy unit: { pct, label } or null.
export function unitBracket (u, opts = {}) {
  const gone = u.status.removed || isDead(u) || (u.status.faySlain > 0) || (opts.neverArrived)
  if (gone) return { pct: 1, label: 'dead or fled' }
  const tt = u.troopType || []
  const wounded = (tt.includes('Character') || tt.includes('Monster') || troopType(u).name === 'Monsters') && woundsLeft(u) * 2 <= woundsStart(u)
  // WAP Rulebook p.86: Shattered (75%) needs half or less of starting Unit Strength AND fleeing; Decimated is the same without fleeing (50%)
  const half = unitStrength(u) * 2 <= startingUS(u)
  const fleeing = !!u.status.fleeing
  if (half && fleeing) return { pct: 0.75, label: 'shattered' }
  if (half) return { pct: 0.5, label: 'decimated' }
  // p.86: a character or monster at half Wounds or less is a flat 50%, fleeing or not (never the 75% Shattered)
  if (wounded) return { pct: 0.5, label: 'wounded' }
  if (fleeing) return { pct: 0.5, label: 'broken' }
  return null
}

export function score (game, { final = false } = {}) {
  const vp = [0, 0]
  const why = [[], []]
  const parts = [{ destroyed: 0, shattered: 0, decimated: 0, broken: 0, wounded: 0, general: 0, standards: 0, other: 0 }, { destroyed: 0, shattered: 0, decimated: 0, broken: 0, wounded: 0, general: 0, standards: 0, other: 0 }]
  const KEY = { 'dead or fled': 'destroyed', shattered: 'shattered', decimated: 'decimated', broken: 'broken', wounded: 'wounded' }
  for (const u of game.units) {
    // WAP Rulebook p.42 (Ambushers): a unit that never arrived counts as having fled the table, so it is worth its full points to
    // the enemy (only once the battle is being scored for good: a unit still in reserve mid-game is not lost yet)
    const neverArrived = final && u.reserve && !u.placed && !u.status.removed && hasRule(u, 'Ambushers')
    if (!u.placed && !u.status.offTable && !u.status.removed && !u.status.faySlain && !neverArrived) continue
    if (u.status.fanatic) continue
    const p = unitPoints(u)
    const other = 1 - u.side
    const gone = u.status.removed || isDead(u) || (u.status.faySlain > 0) || neverArrived
    // army-specific: slain Doomseekers score nothing and living ones give the enemy their points (not on p.86; kept from the army books)
    if (isDoomseeker(u) || (u.items || []).includes('rune-of-the-dishonoured')) { if (!gone) { vp[other] += p; parts[other].other += p; why[other].push(`${u.name} still seeks its doom ${p}`) } continue }
    const b = unitBracket(u, { neverArrived })
    if (b) { const v = Math.ceil(p * b.pct); vp[other] += v; parts[other][KEY[b.label]] += v; why[other].push(`${u.name} ${b.label} ${v}`) }
    // The King is Dead: slain or fled the table (fleeing at the end does not count)
    if (u.isGeneral && gone) { vp[other] += 100; parts[other].general += 100; why[other].push('The King is Dead 100') }
  }
  // army-specific: Herdstones (not on p.86)
  for (const c of herdstoneVP(game, dtp)) { vp[c.side] += 200; parts[c.side].other += 200; why[c.side].push(`${c.name} holds the Herdstone 200`) }
  // Seized Standards, p.86: 25 each, the Battle Standard Bearer 100
  for (const s of [0, 1]) for (const t of game.trophies?.[s] || []) { const v = t.value ?? 25; vp[s] += v; parts[s].standards += v; why[s].push(`Seized standard: ${t.name ?? t} ${v}${t.bsb ? ' (Battle Standard Bearer)' : ''}`) }
  return { vp, why, parts }
}

// WAP Rulebook p.86: the percentage chart. difference / size of the battle.
export function resultChart (game, vp) {
  const size = game.battleSize || game.points || 1
  const diff = Math.abs(vp[0] - vp[1])
  const pct = diff / size * 100
  const label = pct < 10 ? 'Draw' : pct < 25 ? 'Marginal Victory' : pct < 50 ? 'Solid Victory' : 'Massacre!'
  return { diff, pct, label, winner: label === 'Draw' ? null : vp[0] > vp[1] ? 0 : 1 }
}
// WAP Rulebook p.86's simple rule: win by wiping the enemy out or by 100+ VP more; twice as many is crushing; otherwise a draw.
export function simpleResult (vp, wiped) {
  let w = null
  if (wiped[1] && !wiped[0]) w = 0; else if (wiped[0] && !wiped[1]) w = 1
  else if (vp[0] - vp[1] >= 100) w = 0; else if (vp[1] - vp[0] >= 100) w = 1
  const crushing = w != null && vp[w] >= 2 * vp[1 - w]
  return { winner: w, crushing }
}

// WAP Rulebook p.86: a player who concedes gives the opponent a Massacre!
export function concede (game, side) {
  game.phase = 'over'
  say(game, 'h', `${game.sides[side].name} concedes. ${game.sides[1 - side].name} scores a Massacre! (WAP Rulebook p.86)`)
  const { vp, why, parts } = score(game, { final: true })
  game.result = { vp, why, parts, winner: 1 - side, chart: { label: 'Massacre!', pct: 100, diff: Math.abs(vp[0] - vp[1]), winner: 1 - side }, simple: { winner: 1 - side, crushing: true }, reason: 'conceded' }
  return game.result
}

// Ends the game if an army is gone (or the scenario ends it). `final`: the last round is over, announce the result.
export function checkVictory (game, final = false) {
  if (game.phase === 'over' && game.result) return game.result
  const left = [0, 1].map(s => unitsOf(game, s).filter(u => (u.placed || u.reserve) && !u.status.fanatic).length)
  // WAP Rulebook p.88 (Blood and Glory): an army breaks when its Fortitude is at or below its Breaking Point
  const broke = game.scenario?.id === 'blood-and-glory' ? [hasBroken(game, 0), hasBroken(game, 1)] : [false, false]
  if (!final && left[0] && left[1] && !broke[0] && !broke[1]) return null
  const { vp, why, parts } = score(game, { final: true })
  game.phase = 'over'
  const reason = !left[0] ? `${game.sides[0].name} has nothing left on the table` : !left[1] ? `${game.sides[1].name} has nothing left on the table` : (broke[0] || broke[1]) ? `${broke[0] && broke[1] ? 'both armies break' : game.sides[broke[0] ? 0 : 1].name + ' breaks'} (Fortitude ${fortitude(game, 0)} and ${fortitude(game, 1)} against Breaking Points ${game.scenario.breaking.join(' and ')})` : 'the last round is over'
  const chart = resultChart(game, vp)
  const simple = simpleResult(vp, [!left[0], !left[1]])
  let winner = chart.winner
  let how = `${chart.label} by the percentage chart`
  // WAP Rulebook p.88 (Blood and Glory): the first army to break the enemy wins; both or neither: victory points
  if (broke[0] !== broke[1]) { winner = broke[0] ? 1 : 0; how = 'broke the enemy army (Blood and Glory, p.88)' }
  // WAP Rulebook p.89 (The Watchtower): the side with most Unit Strength within 6" of the tower; no control: victory points
  let tower = null
  if (game.scenario?.id === 'watchtower') {
    tower = towerControl(game, { unitStrength, distanceTo: (u, t) => polyDist(corners(u), t.poly) })
    if (tower && tower[0] !== tower[1]) { winner = tower[0] > tower[1] ? 0 : 1; how = 'controls the watchtower (p.89)' }
  }
  say(game, 'h', `THE BATTLE IS OVER — ${reason}.`)
  for (const s of [0, 1]) say(game, '', `${game.sides[s].name}: ${vp[s]} Victory Points${why[s].length ? ' (' + why[s].join(', ') + ')' : ''}.`)
  say(game, 'roll', `Victory Points difference ${chart.diff} of a ${game.battleSize}-point battle = ${chart.pct.toFixed(1)}%: ${chart.label} (WAP Rulebook p.86). Simple rule: ${simple.winner == null ? 'a draw' : game.sides[simple.winner].name + (simple.crushing ? ', a crushing victory' : ' wins')}.${tower ? ` Watchtower Unit Strength ${tower[0]} to ${tower[1]}.` : ''}`)
  say(game, 'h', winner == null ? 'A DRAW.' : `${game.sides[winner].name.toUpperCase()} WINS${winner === chart.winner ? ' — ' + chart.label.toUpperCase() : ' — ' + how.toUpperCase()}.`)
  game.result = { vp, why, parts, winner, chart, simple, reason, how, tower }
  return game.result
}
