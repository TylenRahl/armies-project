// Ratmen Death Wheel (WAP Ratmen p.45) and Doom-flayer (p.36): their Zzzzap / Whirling Death attacks and misfire charts.
// Registered by ratmen.js. Dice through game.rng; every roll is said. Distances in inches.
import { say, onTable } from '../game.js'
import { d6, rollDice, artilleryDie } from '../dice.js'
import { dist } from '../geometry.js'
import { centre, isDead } from '../units.js'
import { destroy } from '../charge.js'
import { spellHits } from '../spells.js'
import { rangeTo, slotSquare } from '../warMachines.js'
import { modelSlots } from '../units.js'
import { pointInPoly } from '../geometry.js'

const LARGE = 5 // WAP Rulebook p.8: large round template 5" across
const is = (u, rule) => [...(u?.special || [])].includes(rule)
const liveUnit = u => u.placed && !u.status.removed && !isDead(u)
const wounds = u => u.models.reduce((a, m) => a + Math.max(0, m.wounds), 0)
const hit = (game, o, n, S, ap, o2 = {}) => spellHits(game, o, n, S, -ap, { multipleWounds: o2.mw || null, noArmour: !!o2.noArmour, template: !!o2.template, label: o2.label || '' })

// WAP Ratmen p.45 Death Wheel Misfire chart: 1-2 Disaster (D6 Strength 6 hits on itself, one fewer Random Movement dice from now on,
// removed at zero dice); 3-5 Out of Control (moves at random; the contact is played as Impact Hits - see note); 6 Burst of Speed
// (Random Movement 4D6).
const moveDice = u => Number((u.models[0]?.profile?.M || '3D6').match(/(\d+)D6/i)?.[1] || 3)
const setDice = (u, n) => { for (const m of u.models) m.profile = { ...m.profile, M: `${n}D6` } }
export function doomwheelChart (game, u) {
  const die = d6(game.rng)
  if (die <= 2) {
    const n = d6(game.rng); const dice = moveDice(u) - 1
    say(game, 'bad', `Death Wheel Misfire chart: rolled ${die} - Disaster. ${u.name} takes D6 = ${n} Strength 6 hits and rolls one less D6 for movement (${dice} left).`)
    hit(game, u, n, 6, 0, { label: 'Disaster: ' })
    if (dice <= 0) { say(game, 'bad', `${u.name} has no movement dice left and is removed as a casualty.`); destroy(game, u, 'misfire') } else setDice(u, dice)
    return 'disaster'
  }
  if (die <= 5) {
    // Not mechanical: the random move into other units (Impact Hits, back 1" from friends) needs the movement engine. Logged for the players.
    say(game, 'bad', `Death Wheel Misfire chart: rolled ${die} - Out of Control. If unengaged, move it in a random direction (scatter dice) by its Random Movement; units it hits take Impact Hits (a friend is then backed off 1") - resolve by hand.`)
    return 'out of control'
  }
  setDice(u, 4)
  say(game, 'bad', `Death Wheel Misfire chart: rolled ${die} - Burst of Speed. ${u.name} now has Random Movement (4D6).`)
  return 'burst'
}

// WAP Ratmen p.45 Zzzzap: in each friendly Shooting phase, even in combat or fleeing, an artillery dice gives the Strength (18",
// Lightning Attacks = no armour save, Magical, Multiple Shots (3), Multiple Wounds (D3)); each bolt automatically hits the nearest unit
// (friend or foe) in range, the next bolt the next nearest if it dies. A Misfire stops the shooting and rolls the chart. The Warlock
// Engineer's option to test Leadership to hold fire is not taken (the machine always fires).
export function zzzzap (game, u) {
  const a = artilleryDie(game.rng)
  if (a === 'misfire') { say(game, 'bad', `${u.name} Zzzzap: artillery dice MISFIRE - no bolts.`); doomwheelChart(game, u); return 'misfire' }
  let done = 0
  for (let i = 0; i < 3; i++) {
    const near = onTable(game).filter(o => o !== u && rangeTo(u, o) <= 18).sort((x, y) => rangeTo(u, x) - rangeTo(u, y))[0]
    if (!near) { say(game, 'roll', `${u.name} Zzzzap: no unit within 18".`); break }
    say(game, 'roll', `${u.name} Zzzzap bolt ${i + 1}: Strength ${a} (artillery dice) at ${near.name}.`)
    hit(game, near, 1, a, 0, { mw: 'D3', noArmour: true, label: 'Zzzzap: ' })
    done++
  }
  return done
}

// WAP Ratmen p.45 Loss of Control: at the end of a phase in which an unengaged, unfleeing Death Wheel suffered a Wound, roll a D6 per
// wound suffered; any 1 and it goes Out of Control (the Misfire chart's result, rolled here).
export function lossOfControl (game, u, lost) {
  const dice = rollDice(game.rng, lost)
  say(game, 'roll', `${u.name} Loss of Control: ${lost} wound${lost === 1 ? '' : 's'} suffered, D6 [${dice.join(' ')}]${dice.includes(1) ? ' - a 1: Out of Control!' : ' - no 1s.'}`)
  if (dice.includes(1)) { say(game, 'bad', `${u.name} goes Out of Control.`); return true }
  return false
}

// WAP Ratmen p.36 Doom-flayer Misfire chart (D6): 1-2 Ba-Blam (large template over it, Strength 4 AP1 hits, then removed);
// 3-5 ZZZZzap (it and models in base contact take a Strength 4 Lightning Attacks hit); 6 Power Failure.
export function flayerChart (game, u) {
  const die = d6(game.rng)
  if (die <= 2) {
    say(game, 'bad', `Doom-flayer Misfire chart: rolled ${die} - Ba-Blam. Every model touched by the large template takes a Strength 4, AP 1 hit; ${u.name} is then removed.`)
    const at = centre(u)
    for (const o of onTable(game).filter(x => x !== u)) {
      const n = modelSlots(o).filter(s => { const sq = slotSquare(s.at, o); return pointInPoly(at, sq) || sq.some(p => dist(p, at) <= LARGE / 2) }).length
      if (n) hit(game, o, n, 4, 1, { template: true, label: 'Ba-Blam: ' })
    }
    destroy(game, u, 'misfire'); return 'ba-blam'
  }
  if (die <= 5) {
    say(game, 'bad', `Doom-flayer Misfire chart: rolled ${die} - ZZZZzap. ${u.name} and all models in base contact take a Strength 4 Lightning Attacks hit.`)
    hit(game, u, 1, 4, 0, { noArmour: true, label: 'ZZZZzap (itself): ' })
    for (const o of onTable(game)) if (o !== u && u.engagedWith?.[o.id]) hit(game, o, modelSlots(o).length ? 1 : 0, 4, 0, { noArmour: true, label: 'ZZZZzap: ' })
    return 'zzzzap'
  }
  say(game, 'bad', `Doom-flayer Misfire chart: rolled ${die} - Power Failure. It may not attack or use The Best Defence this turn.`)
  u.status.skFlayerOff = true
  return 'power failure'
}

// WAP Ratmen p.36 Whirling Death: at the start of each close combat phase an engaged Doom-flayer causes one artillery dice worth of Impact
// Hits (Strength 4) on an enemy it is in contact with (the first engaged), a Misfire being the chart.
export function whirlingDeath (game, u) {
  const foe = onTable(game).find(o => o.side !== u.side && u.engagedWith?.[o.id])
  if (!foe) return null
  const a = artilleryDie(game.rng)
  if (a === 'misfire') { say(game, 'bad', `${u.name} Whirling Death: artillery dice MISFIRE.`); return flayerChart(game, u) }
  say(game, 'roll', `${u.name} Whirling Death: artillery dice ${a} = ${a} Strength 4 Impact Hits on ${foe.name}.`)
  hit(game, foe, a, 4, 0, { label: 'Whirling Death: ' })
  return a
}

export const monsterHooks = {
  // record wounds at the start of each phase, for Loss of Control
  phaseStart: game => { for (const u of game.units) if (liveUnit(u) && u.army === 'ratmen' && is(u, 'Loss of Control')) u.status.skWheelW = wounds(u) },
  phaseEnd: game => {
    for (const u of game.units) {
      if (!(liveUnit(u) && u.army === 'ratmen' && is(u, 'Loss of Control')) || u.status.skWheelW == null) continue
      const lost = u.status.skWheelW - wounds(u); u.status.skWheelW = null
      if (lost > 0 && !u.status.engaged && !u.status.fleeing && lossOfControl(game, u, lost)) doomwheelChart(game, u)
    }
  },
  subPhaseStart: (game, _u, ctx) => {
    if (ctx.phase === 'shooting' && ctx.sub === 'shoot') for (const u of game.units) if (liveUnit(u) && u.side === game.active && u.army === 'ratmen' && is(u, 'Zzzzap')) zzzzap(game, u)
    if (ctx.phase === 'combat' && ctx.sub === 'fight') for (const u of game.units) if (liveUnit(u) && u.army === 'ratmen' && is(u, 'Whirling Death')) { u.status.skFlayerOff = false; whirlingDeath(game, u) }
  }
}
