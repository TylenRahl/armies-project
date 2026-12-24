// Halfling army rules (WAP Halflings v3.1), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { warMachineType } from '../warMachines.js'
import { armyHooks } from './index.js'
import './load.js'
import * as hal from './halflings.js'

const id = 'halflings'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] } // rng returning given values; d6 = floor(r*6)+1

test('Duck & Weave p.3: -1 to be hit in close combat by Infantry only, not by shooting', () => {
  const m = field('militia')
  assert.equal(armyHooks.toHitAgainst(G(), m, { shooting: false }), -1)
  assert.equal(armyHooks.toHitAgainst(G(), m, { shooting: true }), 0)
  assert.equal(armyHooks.toHitAgainst(G(), field('hobilars'), { shooting: false }), 0)
})

test('Natural Resistance p.3: +1 to dispel for a Halfling army', () => {
  assert.equal(armyHooks.dispelModifier(G(), field('master-chef'), {}), 1)
})

test('Piggyback Riders p.3: Fight in Extra Ranks (1)', () => {
  const m = field('militia', u => { u.options = ['May take Piggyback Riders'] })
  assert.ok(rulesOf(m).includes('Fight in Extra Ranks (1)'))
  assert.ok(!rulesOf(field('militia')).includes('Fight in Extra Ranks (1)'))
})

test('Trinkets p.3: two Talismans and two Enchanted Items rather than one', () => {
  assert.ok(hal.trinketsAllow(field('master-chef'), { talismans: 2, enchanted: 2 }))
  assert.ok(!hal.trinketsAllow(field('master-chef'), { talismans: 3 }))
  assert.ok(!hal.trinketsAllow(field('militia'), { talismans: 2 }))
})

test('Homesteaders p.3: Stubborn only while partially in the deployment zone', () => {
  const g = G([], { deploy: { zoneDepth: 12 } }) // side 0 deploys in the strip y 36-48 (scenarios.js)
  const inside = at(field('militia'), 36, 42), outside = at(field('militia'), 36, 10)
  g.units = [inside, outside]
  assert.ok(rulesOf(inside).includes('Stubborn') || hal.homesteadersStubborn(g, inside))
  assert.equal(hal.homesteadersStubborn(g, inside), true)
  assert.equal(hal.homesteadersStubborn(g, outside), false)
  inside.placed = false
  assert.equal(hal.homesteadersStubborn(g, inside), false)
})

test('Master Chef Spices p.9: Rosemary gives Immunity (Psychology) until the start of their next turn; one Spice at a time', () => {
  const chef = field('master-chef'), host = at(field('militia'), 0)
  chef.status.joinedTo = host.id
  const g = G([chef, host])
  const r = hal.useSpice(g, chef, 'rosemary')
  assert.equal(r.unit, host)
  assert.ok(rulesOf(host).includes('Immunity (Psychology)'))
  assert.equal(hal.useSpice(g, chef, 'cumin').applied, false)
  assert.ok(!hal.spiceToughness(host))
  armyHooks.turnStart(g, null, {})
  assert.ok(!rulesOf(host).includes('Immunity (Psychology)'))
})

test('Master Chef Spices p.9: Cumin, Coriander and the Chili Pepper 2D6 move are reported', () => {
  const a = field('master-chef'); assert.equal(hal.useSpice(G([a]), a, 'cumin').applied, true); assert.equal(hal.spiceToughness(a), 1)
  const b = field('master-chef'); hal.useSpice(G([b]), b, 'coriander'); assert.ok(hal.spiceRerollsWounds(b))
  const c = field('master-chef'); const r = hal.useSpice(G([c], { rng: seq(0.99, 0.5) }), c, 'chili pepper'); assert.equal(r.moved, null); assert.equal(c.status.chiliMove, true)
  const f = field('master-chef', u => { u.status.fleeing = true }); assert.equal(hal.useSpice(G([f]), f, 'rosemary'), null)
})

test('Herbalist Herbs p.10: Heal-All Regeneration (6+), Graveroot Poisoned, Spellwort Magic Resistance (2), Vigvort Always Strikes First', () => {
  for (const [h, rule] of [['heal-all', 'Regeneration (6+)'], ['graveroot', 'Poisoned Attacks'], ['spellwort', 'Magic Resistance (2)'], ['vigvort', 'Always Strikes First']]) {
    const herb = field('herbalist'); assert.equal(hal.useHerb(G([herb]), herb, h).applied, true)
    assert.ok(rulesOf(herb).includes(rule), rule)
  }
  assert.ok(!hal.pacifistMayHide(4) && hal.pacifistMayHide(5)) // Pacifist p.10
})

test('Chuck Wagon Field Provisions p.21: each D6 result, one at a time, within 6"', () => {
  const wagon = at(field('chuck-wagon'), 0)
  const expect = [[0, 'Hatred'], [0.2, 'Stubborn'], [0.4, 'Frenzy'], [0.55, 'Strength Bonus (1)']]
  for (const [r, rule] of expect) {
    const u = at(field('militia'), 3)
    const res = hal.provideProvisions(G([wagon, u], { rng: () => r }), wagon, u)
    assert.equal(res.applied, true)
    assert.ok(rulesOf(u).includes(rule), rule)
  }
  const u = at(field('militia'), 3); const g = G([wagon, u], { rng: () => 0.7 })
  hal.provideProvisions(g, wagon, u) // 5 Oxtail Soup
  assert.equal(armyHooks.combatResult(g, u, {}), 1)
  assert.equal(hal.provideProvisions(g, wagon, u).applied, false)
  const s = at(field('militia'), 3); hal.provideProvisions(G([wagon, s], { rng: () => 0 }), wagon, s) // 1 Stale Rations
  assert.equal(armyHooks.leadership(G(), s, {}), -1)
  const stew = at(field('militia'), 3); hal.provideProvisions(G([wagon, stew], { rng: () => 0.2 }), wagon, stew)
  assert.equal(hal.provisionMovement(stew), -1)
  const choice = at(field('militia'), 3); hal.provideProvisions(G([wagon, choice], { rng: () => 0.99 }), wagon, choice, 'sweets') // 6 Chef's Special
  assert.ok(rulesOf(choice).includes('Frenzy'))
  assert.equal(hal.provideProvisions(G([wagon, at(field('militia'), 20)]), wagon, at(field('militia'), 20)), null) // beyond 6"
})

test('Irresistible Aroma p.21: fleeing Halflings within 12" of a Chuck Wagon are Cold-blooded when rallying', () => {
  const wagon = at(field('chuck-wagon'), 0), u = at(field('militia'), 8, 10); u.status.fleeing = true
  assert.equal(armyHooks.testDice(G([wagon, u]), u, { kind: 'rally' }), true)
  assert.equal(armyHooks.testDice(G([wagon, u]), u, { kind: 'panic' }), false)
  u.status.fleeing = false
  assert.equal(armyHooks.testDice(G([wagon, u]), u, { kind: 'rally' }), false)
})

test('Ogre Charge p.22: Impact Hits (1) on the charge, Strength + Rank Bonus, one more rank for Steadfast', () => {
  const o = field('moot-ogres')
  assert.ok(!rulesOf(o).includes('Impact Hits (1)'))
  o.status.charged = true
  assert.ok(rulesOf(o).includes('Impact Hits (1)'))
  assert.equal(hal.ogreChargeStrength(4, 2), 6)
  assert.equal(hal.ogreChargeRanks(o, 2, true), 3)
  assert.equal(hal.ogreChargeRanks(o, 2, false), 2)
})

test('Light-fingered p.11: the Light-fingered chart with Deft Hands +1', () => {
  const t = field('master-thief')
  const by = r => hal.lightFingered(G([t], { rng: () => r }), t)
  assert.equal(by(0).outcome, 'chased') // 1 + 1 Deft Hands = 2
  assert.equal(by(0.6).outcome, 'random') // 4 + 1 = 5
  assert.equal(by(0.9).outcome, 'chosen') // 6 stays 6
  assert.equal(hal.lightFingered(G([t], { rng: seq(0.2, 0.9) }), t, { lockpick: true }).result, 6) // Dimminu's Lockpick p.6: highest of 2D6
  const th = field('thieves'); assert.equal(hal.lightFingered(G([th], { rng: () => 0 }), th).outcome, 'killed')
})

test('Tree Whack p.24 and Mesh Net p.27: Initiative test; Animal Traps p.27; Fireroot Pepper p.28', () => {
  const tree = field('treeman'), foe = { name: 'Foe', profile: { I: 3 } }
  assert.deepEqual(hal.treeWhack(G([tree], { rng: seq(0.9, 0.5) }), tree, foe), { roll: 6, passed: false, wounds: 4 })
  assert.equal(hal.treeWhack(G([tree], { rng: () => 0.2 }), tree, foe).wounds, 0) // rolled 2 <= 3
  const gabbo = field('gabbo-flugbend')
  assert.equal(hal.meshNet(G([gabbo], { rng: () => 0.9 }), gabbo, foe).ws, 1)
  assert.equal(hal.meshNet(G([gabbo], { rng: () => 0 }), gabbo, foe).ws, null) // a 1 always passes
  assert.ok(hal.animalTraps({ troopType: ['Monstrous Infantry'] }) && !hal.animalTraps({ troopType: ['Infantry'] }))
  const og = field('ogglethorpe-bulnhelm')
  assert.equal(hal.firerootPepper(G([og], { rng: () => 0.9 }), og, { name: 'X', troopType: ['Infantry'] }, true).wounds, 3)
  assert.equal(hal.firerootPepper(G([og]), og, { name: 'V', troopType: ['Infantry (Vampire)'] }, true).immune, true)
  assert.equal(hal.firerootPepper(G([og]), og, { name: 'X', troopType: ['Infantry'] }, false).wounds, 0)
})

test('Hot Pot p.23 and Fireworks Cart p.23 map onto stone-thrower weapons', () => {
  const hp = warMachineType(field('hot-pot')); assert.ok(hp.type, JSON.stringify(hp))
  const fw = warMachineType(field('fireworks-cart')); assert.equal(fw.type, 'fireworks')
})

test('engine: Cumin spice gives +1 Toughness through the stat hook (p.9)', () => {
  const a = field('master-chef'); hal.useSpice(G([a]), a, 'cumin')
  assert.equal(armyHooks.stat(G([a]), a, { stat: 'T' }), 1)
  assert.equal(armyHooks.stat(G([a]), a, { stat: 'S' }), 0)
})
test('engine: Animal Traps (p.27) grants Always Strikes First only against monstrous foes', () => {
  const gab = field('gabbo-flugbend'), beast = field('militia')
  beast.side = 1; beast.troopType = ['Monstrous Beast']
  armyHooks.combatStart(G([gab, beast]), gab, { units: [gab, beast] })
  assert.ok(armyHooks.rulesOf(G([gab, beast]), gab, {}).includes('Always Strikes First'))
  beast.troopType = ['Infantry']
  armyHooks.combatStart(G([gab, beast]), gab, { units: [gab, beast] })
  assert.ok(!armyHooks.rulesOf(G([gab, beast]), gab, {}).includes('Always Strikes First'))
})
