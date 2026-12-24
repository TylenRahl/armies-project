// Araby army rules (WAP Araby), on real fielded units.
import { applyItemsToUnit } from '../items.js'
import { saveFor } from '../damage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as a from './araby.js'

const id = 'araby'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; u.status ||= {}; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const rules = (g, u) => [...rulesOf(u), ...armyHooks.rulesOf(g, u, {})]
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }

test('Zealotry p.3: Cold-blooded on Break tests in the first round of combat only', () => {
  const w = field('warriors'); const g = G([w])
  w.status.roundsInCombat = 0
  assert.equal(armyHooks.testDice(g, w, { kind: 'break' }), true)
  assert.equal(armyHooks.testDice(g, w, { kind: 'panic' }), false)
  w.status.roundsInCombat = 1
  assert.equal(armyHooks.testDice(g, w, { kind: 'break' }), false)
  assert.equal(a.zealotryRanks(w, 2), 3) // one rank more for Steadfast
})

test('Zealotry p.24: War Elephant crew only, so the beast itself is not Cold-blooded', () => {
  const e = field('war-elephant'); e.status.roundsInCombat = 0
  assert.equal(armyHooks.testDice(G([e]), e, { kind: 'break' }), false)
})

test('Tactical Withdrawal p.3: Swiftstride on the Flee charge reaction only', () => {
  const w = field('warriors')
  assert.equal(a.tacticalWithdrawalSwiftstride(w, 'flee'), true)
  assert.equal(a.tacticalWithdrawalSwiftstride(w, 'hold'), false)
})

test('Battle Prayers p.9: test on own Leadership, answered prayer grants Hatred / Stubborn / Ward 6+, one at a time', () => {
  const c = field('cleric-of-the-one'), g = G([c], { rng: seq(0.01) }) // 2D6 = 2, passes
  const r = a.battlePrayer(g, c, c, 'Invocation of the Blade')
  assert.ok(r.answered && r.roll <= r.ld)
  assert.ok(rules(g, c).includes('Hatred'))
  assert.equal(a.battlePrayer(g, c, c, 'Resolve of the Devout').answered, false)
  c.status.prayerOfTheOne = { name: 'Shield of the Crescent Moon' }
  assert.ok(armyHooks.wards(g, c, {}).some(w => w.value === 6))
  armyHooks.turnStart(g, null, {})
  assert.equal(c.status.prayerOfTheOne, null)
  const g2 = G([c], { rng: seq(0.99) }) // 12 > Ld
  assert.equal(a.battlePrayer(g2, c, c, 'Resolve of the Devout').answered, false)
})

test('Holy Fury p.9: the Cleric and his unit have Frenzy', () => {
  const c = field('cleric-of-the-one')
  assert.ok(rules(G([c]), c).includes('Frenzy'))
})

test('Bladedances p.20: one dance per round, never twice running; Serpent +1 hit, Veil -1 to be hit, Scorpion Killing Blow', () => {
  const b = field('bladedancers'), g = G([b])
  assert.equal(a.chooseDance(g, b, "Serpent's Embrace"), "Serpent's Embrace")
  assert.equal(armyHooks.toHit(g, b, { shooting: false }), 1)
  assert.notEqual(a.chooseDance(g, b, "Serpent's Embrace"), "Serpent's Embrace")
  b.status.dance = 'Veil of Seduction'
  assert.equal(armyHooks.toHitAgainst(g, b, {}), -1)
  b.status.dance = 'Kiss of the Scorpion'
  assert.ok(rules(g, b).includes('Killing Blow'))
  armyHooks.phaseEnd(g, null, { phase: 'combat' })
  assert.equal(b.status.dance, null)
})

test('Great Sultan p.27: +1 Combat Result within 12", Palace Guard Immunity (Psychology) while Khalil lives', () => {
  const k = at(field('khalil-al-zahir'), 0), p = at(field('palace-guard'), 8), far = at(field('warriors'), 30)
  const g = G([k, p, far])
  assert.equal(armyHooks.combatResult(g, p, {}), 1)
  assert.equal(armyHooks.combatResult(g, far, {}), 0)
  assert.ok(rules(g, p).includes('Immunity (Psychology)'))
  k.status.removed = true
  assert.ok(!rules(G([k, p]), p).includes('Immunity (Psychology)'))
})

test("Khar-mel's Curse p.35: -1 To Hit for enemies within 6\"", () => {
  const k = at(field('khar-mel'), 0), foe = at(field('warriors'), 5); foe.side = 1
  const aura = armyHooks.enemyAura(G([k, foe]), foe, { enemyArmy: id })
  assert.ok(aura.some(x => x.what === 'toHit' && x.mod === -1))
  at(foe, 9)
  assert.equal(armyHooks.enemyAura(G([k, foe]), foe, { enemyArmy: id }).length, 0)
})

test('Despot of Araby p.31: -1 Leadership outside 12" of Jaffar', () => {
  const j = at(field('sultan-jaffar'), 0), near = at(field('warriors'), 8), far = at(field('bowmen'), 30)
  const g = G([j, near, far])
  assert.equal(armyHooks.leadership(g, near, {}), 0)
  assert.equal(armyHooks.leadership(g, far, {}), -1)
})

test('Slavemaster p.14: failed Leadership test gives D6 Strength 3 Hits per Slavemaster', () => {
  const s = field('slave-levies')
  const r = a.slavemasterTest(G([s], { rng: seq(0.99, 0.99, 0.5, 0.5) }), s, 2)
  assert.ok(r.failed && r.s === 3 && r.hits === 8) // 6+6 > Ld, then two D6 of 4
})

test('Genie Binding p.11: cumulative -1 per earlier slaying; Book of Idols p.5 re-rolls', () => {
  const m = field('sorcerers-magus'), genie = { slainCount: 2 }
  const r = a.genieBinding(G([m], { rng: seq(0.01) }), m, genie)
  assert.equal(r.ld, 6) // Magus Ld 8, -2
  assert.ok(r.summoned && r.range === 6)
  const bad = a.genieBinding(G([m], { rng: seq(0.99, 0.99, 0.01, 0.01) }), m, genie, { bookOfIdols: true })
  assert.ok(bad.summoned)
})

test('Scare Horses p.10: Camel Riders cause Fear in Equines', () => {
  const camel = field('camel-riders'), horse = field('sipahis')
  assert.equal(a.scareHorsesFear(camel, horse), true)
  assert.equal(a.scareHorsesFear(horse, camel), false)
})

test('Magic items p.4-6: Bedayah, Haboob Cloak, Shield of Faith, Standard of Al-Haikk', () => {
  const e = field('commanders-emir', u => { u.items = ['bedayah', 'haboob-cloak', 'shield-of-faith'] }), g = G([e])
  assert.equal(armyHooks.stat(g, e, { stat: 'WS' }), 3)
  assert.ok(rules(g, e).includes('Always Strikes First'))
  assert.equal(armyHooks.toHitAgainst(g, e, {}), -1)
  // (the Shield of Faith's Magical Ward (5+) is read from the item text since 2026-12-05: the unit's own ward, damage.js)
  applyItemsToUnit(e); assert.ok(saveFor(e, {}).ward <= 5)
  const p = at(field('janissaries', u => { u.banner = 'standard-of-al-haikk' }), 0)
  assert.ok(rules(G([p]), p).includes('Fear'))
  assert.equal(armyHooks.combatResult(G([p]), p, {}), 1)
})

test('engine: Radiant Aura (p.11/p.23) adds D6 Strength 2 Magical hits only in contact', () => {
  const u = (ARMIES.araby.units.find(x => x.id === 'pegasus-guard'))
  const pg = fieldUnit('araby', newUnit(u), 0); pg.placed = true
  const g = { round: 1, active: 0, units: [pg], rng: () => 0.99, log: [], effects: [], listeners: [] }
  const r = armyHooks.autoHits(g, pg, { inContact: 3, foe: null })
  assert.equal(r.length, 1); assert.equal(r[0].models, 6); assert.equal(r[0].s, 2); assert.deepEqual(r[0].rules, ['Magical Attacks'])
  assert.equal(armyHooks.autoHits(g, pg, { inContact: 0 }).length, 0)
})
test('engine: Scare Horses (p.10) gives Camel Riders Fear against Equines at combat start', () => {
  const c = fieldUnit('araby', newUnit(ARMIES.araby.units.find(x => x.id === 'camel-riders')), 0); c.placed = true
  const foe = { side: 1, troopType: ['Cavalry', 'Equine'], status: {} }
  const g = { round: 1, active: 0, units: [c, foe], rng: () => 0.5, log: [], effects: [], listeners: [] }
  armyHooks.combatStart(g, c, { units: [c, foe] })
  assert.ok(armyHooks.rulesOf(g, c, {}).includes('Fear'))
  foe.troopType = ['Infantry']; armyHooks.combatStart(g, c, { units: [c, foe] })
  assert.ok(!armyHooks.rulesOf(g, c, {}).includes('Fear'))
})
