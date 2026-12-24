// Amazons army rules (WAP Amazons), on real fielded units.
import { saveFor } from '../damage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as a from './amazons.js'

const id = 'amazons'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const s = newUnit(e); const u = fieldUnit(id, s, 0); u.side = 0; u.placed = true; u.status ||= {}; mod?.(u); return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const rules = (g, u) => [...rulesOf(u), ...armyHooks.rulesOf(g, u, {})]
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }

test('Guerrilla Warfare p.3: Serpent\'s Strike gives Devastating Charge', () => {
  const w = field('warriors'); assert.ok(rules(G([w]), w).includes('Devastating Charge'))
  const s = field('snake-swarms'); assert.ok(!rules(G([s]), s).includes('Devastating Charge'))
})
test('Serpent\'s Strike p.3: re-roll 1s only after charging a flank or rear', () => {
  const w = field('warriors', u => { u.status.charged = true }); const f = field('archers'); f.side = 1
  w.engagedWith = {}; f.engagedWith = {}; f.engagedWith[w.id] = 'left'
  assert.equal(armyHooks.rerollHit1(G([w, f]), w, { foe: f, shooting: false }), true)
  assert.equal(armyHooks.rerollWound(G([w, f]), w, { foe: f, shooting: false }), true)
  f.engagedWith[w.id] = 'front'
  assert.equal(armyHooks.rerollHit1(G([w, f]), w, { foe: f, shooting: false }), false)
})
test('Predator\'s Feint p.3: disengage only in the first round not won, never when Frenzied; Swiftstride on flee', () => {
  const w = field('warriors')
  assert.equal(a.canDisengage(w, { roundsInCombat: 0, wonCombat: false }), true)
  assert.equal(a.canDisengage(w, { roundsInCombat: 1 }), false)
  assert.equal(a.canDisengage(w, { wonCombat: true }), false)
  assert.equal(a.canDisengage(w, { wonCombat: true, enemyPassedBreak: true }), true)
  assert.equal(a.canDisengage(w, { frenzied: true }), false)
  assert.equal(a.feintSwiftstride(w, 'flee'), true); assert.equal(a.feintSwiftstride(w, 'hold'), false)
})
test('Hunter\'s Step p.3: skirmishers with missiles that did not march', () => {
  const s = field('skirmishers')
  assert.equal(a.hunterStepAllowed(s, { missile: true }), true)
  assert.equal(a.hunterStepAllowed(s, { missile: true, marched: true }), false)
  assert.equal(a.hunterStepAllowed(field('warriors'), { missile: true }), false)
})
test('Sacrificial Hunt p.3: re-roll the pursuit distance', () => {
  const w = field('warriors'); assert.equal(a.sacrificialHuntPursuit(w, 3, () => 8), 8)
  assert.equal(a.sacrificialHuntPursuit(field('snake-swarms'), 3, () => 8), 3)
})
test('Koka, Enchanted Charms, Amulet of the Moon p.3 on a fielded unit', () => {
  const w = field('jaguar-warriors', u => { u.options = ['May take Enchanted Charms', 'May take Amulets of the Moon', 'May take Koka'] })
  const g = G([w]); const r = rules(g, w)
  assert.ok(r.includes('Frenzy')); assert.ok(r.includes('Magic Resistance (1)'))
  assert.deepEqual(armyHooks.wards(g, w, {}).map(x => x.value), [6])
  assert.equal(armyHooks.toHitAgainst(g, w, { foe: null }), -1)
  const plain = field('jaguar-warriors'); assert.equal(armyHooks.toHitAgainst(G([plain]), plain, {}), 0)
})
test('Paired Claws p.3: +1 Attack and Magical Attacks', () => {
  const w = field('jaguar-warriors', u => { u.options = ['Replace shields with paired Claws of the Old Ones'] })
  assert.equal(armyHooks.extraAttacks(G([w]), w, {}), 1); assert.ok(rules(G([w]), w).includes('Magical Attacks'))
})
test('Thunderous Charge p.22 only in a turn it charges; Sharpened Horns', () => {
  const s = field('stegadon'); assert.ok(!rules(G([s]), s).includes('Mighty Blow (1)'))
  s.status.charged = true; assert.ok(rules(G([s]), s).includes('Mighty Blow (1)'))
  s.options = ['May take Sharpened Horns']; assert.ok(rules(G([s]), s).includes('Multiple Wounds (D3)'))
})
test('Blessings of Rigg p.23: Blood gives Hatred to friendly Humans within 12"', () => {
  const av = field('avatar-of-rigg', u => { u.pos = { x: 5, y: 5 } }); const w = field('warriors', u => { u.pos = { x: 8, y: 5 } })
  const g = G([av, w]); av.status.nextBlessing = 'Blood'; armyHooks.turnStart(g, null, { army: id })
  assert.ok(rules(g, w).includes('Hatred'))
  assert.deepEqual(armyHooks.wards(g, av, {}).map(x => x.value), [4])
})
test('Queen of the Amazons p.24: Immunity (Psychology) near Thalestris; -1 Break once she is slain', () => {
  const t = field('thalestris', u => { u.pos = { x: 5, y: 5 } }); const w = field('warriors', u => { u.pos = { x: 8, y: 5 } })
  const g = G([t, w]); assert.ok(rules(g, w).includes('Immunity (Psychology)'))
  assert.equal(armyHooks.leadership(g, w, { kind: 'break' }), 0)
  t.status.removed = true; t.models.forEach(m => { m.wounds = 0 })
  assert.equal(armyHooks.leadership(g, w, { kind: 'break' }), -1)
  assert.equal(armyHooks.leadership(g, w, { kind: 'panic' }), 0)
})
test('Mark of the Serpent p.25: Always Strikes First; Melandra Dodge (5+) is a data rule', () => {
  const p = field('penthesilea'); assert.ok(rules(G([p]), p).includes('Always Strikes First'))
  const m = field('melandra-hawkeye'); assert.equal(armyHooks.extraAttacks(G([m]), m, {}), 1); assert.equal(armyHooks.toHit(G([m]), m, {}), 1) // Blade of the Hawk p.25
})
test('Lysippe\'s War Cry p.26: -1 WS for the unit she charged', () => {
  const l = field('lysippe', u => { u.status.charged = true }); const e = field('archers'); e.side = 1
  l.engagedWith = { [e.id]: 'front' }; e.engagedWith = {}
  const g = G([l, e]); assert.deepEqual(armyHooks.enemyAura(g, e, {}).map(x => x.what), ['WS'])
})
test('Magic items p.4-5: standards and weapons', () => {
  const w = field('warriors', u => { u.banner = 'jaguar-standard'; u.items = ['star-sword'] }); const g = G([w])
  assert.equal(armyHooks.testDice(g, w, { kind: 'break' }), true)
  const r = rules(g, w); for (const x of ['Mighty Blow (1)', 'Always Strikes First', 'Ignores Armour Saves']) assert.ok(r.includes(x), x)
  const m = field('matriarchs-matriarch', u => { u.items = ['amazons:mirage-of-amaxonia', 'jaguar-mace']; u.special.add('Dodge (5+)') /* what the item gives when fielded */ })
  // the Mirage gives the rule Dodge (5+): one Dodge, from the front only (WAP Rulebook p.45)
  assert.equal(saveFor(m, { phase: 'combat' }).ward, 5); assert.ok(!saveFor(m, { phase: 'combat', arc: 'rear' }).ward); assert.equal(armyHooks.toHitAgainst(G([m]), m, {}), -1)
})
test('Pure rules: Constrict p.23, Drop Rocks p.19, Mesmerising Dance p.24, Shield Amulet p.4', () => {
  const g = G([], { rng: seq(0.99, 0.5) })
  assert.deepEqual(a.constrict(g, 6).failed, false) // D6 = 6 against T6 passes
  const g2 = G([], { rng: seq(0.99, 0.5) }); const r = a.constrict(g2, 3); assert.equal(r.failed, true); assert.equal(r.wounds, 4)
  const t = field('terradon-riders'); const dr = a.dropRocks(G([], { rng: () => 0.5 }), t, 3); assert.equal(dr.hits, 6); assert.equal(a.dropRocks(G([]), t, 3).hits, 0)
  assert.equal(a.shieldAmuletSave(G([], { rng: () => 0.5 }), 5).saved, false)
  const v = field('warriors'); assert.equal(a.mesmerisingDance(G([], { rng: () => 0.99 }), v).failed, true)
})
test('hook turnStart Elixir of Life p.5: the bearer heals one Wound at the start of each turn', () => {
  const m = field('matriarchs-matriarch', u => { u.items = ['elixir-of-life'] })
  const hurt = m.models.find(x => x.profile?.W > 1) || m.models[0]
  const W = hurt.profile?.W ?? 1
  if (W < 2) { hurt.profile = { ...hurt.profile, W: 3 } }
  hurt.wounds = 1
  const g = G([m])
  armyHooks.turnStart(g, null, { army: 'amazons' })
  assert.equal(hurt.wounds, 2)
  hurt.wounds = hurt.profile.W
  armyHooks.turnStart(g, null, { army: 'amazons' })
  assert.equal(hurt.wounds, hurt.profile.W) // never past full
  const plain = field('matriarchs-matriarch'); plain.models[0].profile = { ...plain.models[0].profile, W: 3 }; plain.models[0].wounds = 1
  armyHooks.turnStart(G([plain]), null, { army: 'amazons' })
  assert.equal(plain.models[0].wounds, 1)
})
test('hook toHitShotAgainst p.3/p.4 and enemyAura strikesLast p.4 (Shield of Feather Iron)', () => {
  const m = field('matriarchs-matriarch', u => { u.items = ['shield-of-feather-iron'] }); m.id = 'm'
  const am = field('matriarchs-matriarch', u => { u.options = ['Amulet of the Moon'] })
  assert.equal(armyHooks.toHitShotAgainst(G([am]), am, { foe: {} }), -1)
  const e = field('archers'); e.id = 'e'; e.side = 1
  assert.deepEqual(armyHooks.enemyAura(G([m, e]), e, {}).filter(i => i.what === 'strikesLast').length, 0)
  m.engagedWith = { e: 'front' }
  assert.equal(armyHooks.enemyAura(G([m, e]), e, {}).filter(i => i.what === 'strikesLast').length, 1)
})
