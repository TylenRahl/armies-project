// Lizardmen army rules (WAP Lizardmen), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import { predatoryExtraAttacks, predatoryRestraintMod, triggerBloodFrenzy, bloodFrenzied, missileHitPenaltyAgainst, primevalRoar, canRoar, predatoryThreshold, sacredSpawningHit, hiddenFrom, tideOfSerpents, coldBlooded, isSlann } from './lizardmen.js'

const id = 'lizardmen'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); mod?.(u); return u }
const G = { round: 1, active: 0, units: [] }

test('Arcane Might p.11: +1 to casting and dispelling for a Toad only', () => {
  const s = field('toad-mage-priest'); const p = field('gecko-priests-priest')
  assert.equal(armyHooks.castModifier(G, s, {}), 1)
  assert.equal(armyHooks.dispelModifier(G, s, {}), 1)
  assert.equal(armyHooks.castModifier(G, p, {}), 0)
})

test('Mage-Priest Palanquin p.11: Inspiring Presence (6) and Strider', () => {
  const r = rulesOf(field('toad-mage-priest'))
  assert.ok(r.includes('Inspiring Presence (6)') && r.includes('Strider'))
})

test('Palanquin of Constellations p.41: Strider', () => assert.ok(rulesOf(field('star-seer')).includes('Strider')))

test('Predatory Fighter p.3: each 6 to hit gives one more Attack; 5+ under a Primeval Roar; restraint penalty = margin', () => {
  assert.equal(predatoryExtraAttacks([6, 5, 6, 1]), 2)
  assert.equal(predatoryExtraAttacks([6, 5, 6, 1], 5), 3)
  const lizard = field('lizard-warriors')
  assert.equal(predatoryRestraintMod(lizard, 3), -3)
  assert.equal(predatoryRestraintMod(field('gecko-cohort'), 3), 0)
})

test('Primeval Roar p.32: once per battle, friends within 12" get the 5+ threshold', () => {
  const t = field('cave-drake'); const s = field('lizard-warriors')
  t.side = s.side = 0; t.placed = s.placed = true
  const g = { round: 1, active: 0, units: [t, s] }
  assert.equal(canRoar(g, t), true)
  assert.equal(predatoryThreshold(g, s), 6)
  primevalRoar(g, t, () => 8)
  assert.equal(predatoryThreshold(g, s), 5)
  assert.equal(canRoar(g, t), false)
})

test('Blood Frenzy p.3: unsaved wounds give Frenzy until the end of the next turn', () => {
  const r = field('raptor-riders')
  const a = field('cold-one-riders'); a.special.add('Blood Frenzy')
  assert.equal(triggerBloodFrenzy(G, a, 0), false)
  assert.equal(triggerBloodFrenzy(G, a, 2), true)
  assert.equal(bloodFrenzied({ round: 1, active: 1 }, a), true)
  assert.equal(bloodFrenzied({ round: 2, active: 0 }, a), false)
  assert.ok(r)
})

test('Chameleon p.3 and Magical Storm p.33: -1 to hit for missiles', () => {
  assert.equal(missileHitPenaltyAgainst(field('chameleon-geckos')), -1)
  assert.equal(missileHitPenaltyAgainst(field('feathered-serpent')), -1)
  assert.equal(missileHitPenaltyAgainst(field('lizard-warriors')), 0)
})

test('Sacred Duty p.23: Temple Guard joined by a Toad have Immunity (Psychology)', () => {
  const tg = field('temple-guard'); const s = field('toad-mage-priest')
  assert.ok(isSlann(s))
  assert.ok(!rulesOf(tg).includes('Immunity (Psychology)') || tg.special.has('Immunity (Psychology)'))
  tg.joined = [s]
  assert.ok(rulesOf(tg).includes('Immunity (Psychology)'))
})

test('Eternity Guardians p.35: Ancient Mage-Lord joining Temple Guard makes the unit Unbreakable', () => {
  const tg = field('temple-guard'); tg.joined = [field('ancient-mage-lord')]
  assert.ok(rulesOf(tg).includes('Unbreakable'))
})

test('Ultimate Bodyguard p.37: Eternity Warden with a Toad and Temple Guard', () => {
  const tg = field('temple-guard'); tg.joined = [field('eternity-warden'), field('toad-mage-priest')]
  assert.ok(rulesOf(tg).includes('Unbreakable'))
  const lone = field('temple-guard'); lone.joined = [field('eternity-warden')]
  assert.ok(!rulesOf(lone).includes('Unbreakable') || lone.special.has('Unbreakable'))
})

test('Resilient p.38: Albino Champion has Immunity (Killing Blow)', () => assert.ok(rulesOf(field('albino-champion')).includes('Immunity (Killing Blow)')))

test('Thunderous Charge p.31: Hornback gains Mighty Blow (1) only when it charged', () => {
  const s = field('hornback')
  assert.ok(!rulesOf(s).includes('Mighty Blow (1)'))
  s.status.charged = true
  assert.ok(rulesOf(s).includes('Mighty Blow (1)'))
})

test('Sacred Spawning of Vine City p.36: Carnivore Rider Magical Ward (5+); failed ward = S5 hit on the striker', () => {
  const k = field('carnivore-rider')
  const w = armyHooks.wards(G, k, { phase: 'combat' })
  assert.equal(w[0].value, 5)
  assert.deepEqual(sacredSpawningHit(k, false), { s: 5, ap: 0, auto: true })
  assert.equal(sacredSpawningHit(k, true), null)
})

test('Master Predator p.42 / Tide of Serpents p.39', () => {
  const o = field('lone-stalker'); o.status.stationary = true
  assert.equal(hiddenFrom(o, 7), true); assert.equal(hiddenFrom(o, 6), false)
  const t = tideOfSerpents(4)
  assert.equal(t.attacks, 4); assert.equal(t.init, 1); assert.equal(t.ws, 2); assert.equal(t.s, 2)
})

test('Cold-blooded: the whole unit including characters needs it (testDice hook)', () => {
  const sw = field('lizard-warriors')
  assert.equal(coldBlooded(sw), true)
  assert.equal(armyHooks.testDice(G, sw, { kind: 'fear' }), true)
  const humanoid = field('gecko-cohort'); humanoid.special.delete('Cold-blooded')
  assert.equal(coldBlooded(humanoid), false)
})

test('Predatory Fighter p.3 via the restrain hook: Leadership modifier = margin of victory when restraining', () => {
  const s = field('gecko-skirmishers'), k = field('crocodilians')
  const r = armyHooks.restrain(G, k, { stage: 'restrain', diff: 3 }); assert.deepEqual(r, [{ ld: -3 }])
  assert.deepEqual(armyHooks.restrain(G, k, { stage: 'overrun', diff: 3 }), [])
  assert.deepEqual(armyHooks.restrain(G, s, { stage: 'restrain', diff: 3 }), [{ ld: 0 }]) // no Predatory Fighter: no penalty
})
test('Predatory Fighter restraint is not doubled for a Blood Frenzied (Frenzy) unit', () => {
  const k = field('crocodilians'); k.status = k.status || {}; k.status.bloodFrenzyUntil = 9
  assert.deepEqual(armyHooks.restrain(G, k, { stage: 'restrain', diff: 2 }), [])
})
test('Cold-blooded via testDice hook: whole unit must have it', () => {
  const k = field('crocodilians')
  assert.equal(armyHooks.testDice(G, k, { kind: 'fear' }), coldBlooded(k))
})
