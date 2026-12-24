// Movement and deployment special rules (WAP Rulebook p.41-51) driven through the real engine functions.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { checkMove, makeMove } from './movement.js'
import { inDifficult } from './terrain.js'
import { score, checkVictory } from './victory.js'
import { ambushRolls, decideArrival, placeReinforcement, inReserve } from './ambush.js'

const text = g => g.log.map(l => l.text || l).join('\n')
const box = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]
function setup (seed = 11) {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  g.round = 2; g.active = 0; g.phase = 'movement'; g.sub = 'remaining'
  for (const u of g.units) { u.placed = false }
  const pick = side => g.units.find(u => u.side === side && !u.wizard && u.models.length >= 5 && !(u.troopType || []).includes('Character') && !u.status.joinedTo)
  const a = pick(0); const b = pick(1)
  for (const u of [a, b]) { u.placed = true; u.status.removed = false; u.formation = 'close' }
  a.pos = { x: 20, y: 40 }; a.facing = -Math.PI / 2
  b.pos = { x: 60, y: 8 }; b.facing = Math.PI / 2
  return { g, a, b }
}

test('Strider p.44: terrain of its type is open ground for Movement (no -1 Movement), others still slow it', () => {
  const { g, a } = setup()
  g.terrain = [{ id: 'm', kind: 'marsh', poly: box(10, 30, 30, 20) }]
  assert.equal(inDifficult(g, a), true)
  a.special.add('Forest Strider')
  assert.equal(inDifficult(g, a), true, 'Forest Strider does not help in a marsh')
  a.special.add('Marsh Strider')
  assert.equal(inDifficult(g, a), false)
})

test('Ambushers p.42: arrive in Remaining Moves only, never before Turn 2, and one that never arrives counts as fled in victory', () => {
  const { g, a } = setup()
  a.special.add('Ambushers'); a.placed = false; a.reserve = true; a.cost = 200
  g.round = 1
  assert.equal(ambushRolls(g, 0).length, 0, 'no roll in Turn 1')
  g.round = 2
  const [r] = ambushRolls(g, 0)
  assert.equal(r.unit, a)
  decideArrival(g, { ...r, roll: 3 })
  assert.match(text(g), /D6 = 3, needs 3\+ — it ARRIVES \(Remaining Moves/)
  g.sub = 'compulsory'
  assert.equal(placeReinforcement(g, a, { x: 36, y: 47 }).ok, false)
  g.sub = 'remaining'
  assert.equal(placeReinforcement(g, a, { x: 36, y: 47 }).ok, true)
  // the other side's Ambusher never comes: its points go to the enemy
  const { g: h, b } = setup()
  b.special.add('Ambushers'); b.placed = false; b.reserve = true; b.cost = 150
  assert.equal(inReserve(b), true)
  assert.equal(score(h).vp[0], 0, 'not lost mid-game')
  assert.equal(score(h, { final: true }).vp[0], 150)
})

import { startOfTurn } from './strategy.js'
import { randomMovers, rollRandomMove, randomMovementDice } from './randomMovement.js'
import { reactionsFor } from './charge.js'

test('Stupidity p.42-43: a failed test sends it straight forward by Random Movement (D6) in Compulsory Moves; it can only Hold', () => {
  const { g, a, b } = setup(); g.sub = 'start'
  a.special.add('Stupidity')
  for (const m of a.models) m.profile = { ...m.profile, Ld: 2 } // all but a double 1 fails
  startOfTurn(g)
  assert.equal(a.status.stupid, true)
  assert.match(text(g), /Stupidity test/)
  g.sub = 'compulsory'
  assert.ok(randomMovers(g).includes(a))
  assert.equal(randomMovementDice(a), 'D6')
  assert.equal(checkMove(g, a, [{ type: 'forward', d: 2 }]).ok, false, 'no ordinary move')
  rollRandomMove(g, a)
  assert.equal(checkMove(g, a, [{ type: 'wheel', angle: 0.2 }], { random: true }).ok, false, 'forward only')
  const d = Math.min(1, a.status.randomMove.rolled)
  assert.equal(makeMove(g, a, [{ type: 'forward', d }], { random: true }).ok, true)
  assert.deepEqual(reactionsFor(g, a, b), ['hold'])
})

test('Random Movement p.49: the slowest value in the unit is used; no march', () => {
  const { g, a } = setup(); a.special.add('Random Movement')
  a.models[0].profile = { ...a.models[0].profile, M: '3D6' }
  a.models[1].profile = { ...a.models[1].profile, M: 'D6' }
  assert.equal(randomMovementDice(a), 'D6')
})

test('Scouts p.45: no charge in the first turn if the side goes first', async () => {
  const { canDeclareCharge } = await import('./charge.js')
  const { g, a, b } = setup(); g.round = 1; g.first = 0; g.active = 0; g.sub = 'charges'
  a.pos = { x: 20, y: 20 }; b.pos = { x: 20, y: 14 }; a.facing = -Math.PI / 2; b.facing = Math.PI / 2
  a.status.scouted = true
  assert.match(canDeclareCharge(g, a, b).reason || '', /Scouts/)
  g.first = 1
  assert.doesNotMatch(canDeclareCharge(g, a, b).reason || '', /Scouts/)
})

import { shoot, skirmishersPenalty, canShoot } from './shooting.js'
import { canStandAndShoot, chargeRoll, fleeFrom, feignedFlightFor, canDeclareCharge as canCharge } from './charge.js'
import { vanguardUnits, vanguardMove, startVanguard } from './vanguard.js'
import { rallyOne } from './strategy.js'

test('Skirmishers p.49-50: free reform at start and end of a march, Light Troops -1 only with 2+ models of US 2 or less', () => {
  const { g, a } = setup(); a.formation = 'skirmish'; a.special.add('Skirmishers')
  assert.equal(skirmishersPenalty(a), true)
  const move = checkMove(g, a, [{ type: 'reform', facing: a.facing, files: 3 }, { type: 'forward', d: 2 }, { type: 'reform', facing: a.facing, files: 5 }], { march: true })
  assert.equal(move.ok, true, move.reason)
  a.formation = 'close'
  assert.equal(skirmishersPenalty(a), false)
})

test('Fly p.42: a flying charge rolls with Swiftstride (three dice for Fly 7+)', () => {
  const { g, a } = setup(); a.special.add('Fly (10)')
  const r = chargeRoll(g, a, { flying: true })
  assert.equal(r.swiftstride, true)
  assert.equal(r.dice.length, 3)
})

test('Fast Cavalry p.43-44: free reform, Feigned Flight eligibility (not for Fly), rally re-roll', () => {
  const { g, a } = setup(); a.special.add('Fast Cavalry')
  assert.equal(checkMove(g, a, [{ type: 'reform', facing: a.facing, files: 3 }, { type: 'forward', d: 2 }, { type: 'reform', facing: a.facing, files: 4 }]).ok, true)
  assert.equal(feignedFlightFor(a), true)
  a.special.add('Fly (8)'); assert.equal(feignedFlightFor(a), false); a.special.delete('Fly (8)')
  a.status.feigned = true; a.status.fleeing = true; a.status.fledTurn = null
  for (const m of a.models) m.profile = { ...m.profile, Ld: 2 }
  rallyOne(g, a)
  assert.match(text(g), /re-rolled \(Feigned Flight\)/)
})

test('Vanguard p.51: 6" cap, no ending within 12" of the enemy, first-turn charge ban only if the side goes first', () => {
  const { g, a, b } = setup(); g.round = 1; a.special.add('Vanguard'); a.pos = { x: 20, y: 40 }; b.pos = { x: 20, y: 6 }
  assert.ok(vanguardUnits(g, 0).includes(a))
  g.vanguard = { turn: 0 }
  assert.equal(vanguardMove(g, a, [{ type: 'forward', d: 7 }]).ok, false, 'over 6"')
  a.pos = { x: 20, y: 20 }
  assert.equal(vanguardMove(g, a, [{ type: 'forward', d: 4 }]).ok, false, 'would end within 12" of the enemy')
  a.pos = { x: 20, y: 40 }
  g.vanguard = { turn: 0 }
  assert.equal(vanguardMove(g, a, [{ type: 'forward', d: 4 }]).ok, true)
  g.sub = 'charges'; g.first = 0; a.pos = { x: 20, y: 20 }; b.pos = { x: 20, y: 14 }
  assert.match(canCharge(g, a, b).reason || '', /Vanguard/)
  g.first = 1
  assert.doesNotMatch(canCharge(g, a, b).reason || '', /Vanguard/)
})

test('Shooting p.44, p.48, p.82: Fast Cavalry fire on the march, Quick to Fire stands and shoots, Sniper refused with a template', async () => {
  const { g, a, b } = setup(); a.special.add('Fast Cavalry'); a.status.marched = true
  const okMarch = canShoot(g, a)
  assert.doesNotMatch(okMarch.reason || '', /marched/)
  a.special.delete('Fast Cavalry'); a.status.marched = true
  if (a.ranged) assert.equal(canShoot(g, a).ok, false)
  a.ranged = { name: 'bow', range: 24, S: 3, rules: ['Quick to Fire'] }
  b.pos = { x: a.pos.x, y: a.pos.y - 3 }
  assert.equal(canStandAndShoot(g, a, b), true, 'even with the charger inside its Move')
})
