// Estalia army rules (WAP Estalia), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as e from './estalia.js'

const id = 'estalia'
const field = (eid, mod) => { const x = ARMIES[id].units.find(v => v.id === eid); assert.ok(x, eid); const s = newUnit(x); const u = fieldUnit(id, s, 0); u.side = 0; u.placed = true; u.status ||= {}; mod?.(u); return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const rules = (g, u) => [...rulesOf(u), ...armyHooks.rulesOf(g, u, {})]
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }

test('Tactical Supremacy p.3: Disciplined', () => {
  const p = field('pikemen'); assert.ok(rules(G([p]), p).includes('Disciplined'))
})
test('Impale p.3: Mighty Blow (1) only on the charge', () => {
  const k = field('knights-of-the-raging-bull'); assert.ok(!rules(G([k]), k).includes('Mighty Blow (1)'))
  k.status.charged = true; assert.ok(rules(G([k]), k).includes('Mighty Blow (1)'))
})
test('Blessing of Myrmidia p.9: Always Strikes First for the priest and the unit joined', () => {
  const p = field('priests-of-myrmidia-priest-of-myrmidia'); assert.ok(rules(G([p]), p).includes('Always Strikes First'))
  const k = field('knights'); k.joined = [p]; assert.ok(rules(G([k, p]), k).includes('Always Strikes First'))
  const plain = field('knights'); assert.ok(!rules(G([plain]), plain).includes('Always Strikes First'))
})
test('Battle Prayers p.9: Leadership test, Spear gives AP (1) and Magical Attacks, Skill of Combat +1 to hit', () => {
  const p = field('priests-of-myrmidia-priest-of-myrmidia')
  const ld = p.models[0].profile.Ld
  const g = G([p], { rng: seq(0.0, 0.0) }) // 1+1 passes
  const r = e.pray(g, p, 'Spear of Myrmidia'); assert.equal(r.passed, true); assert.equal(r.ld, ld)
  assert.ok(rules(g, p).includes('Armour Piercing (1)')); assert.ok(rules(g, p).includes('Magical Attacks'))
  e.pray(g, p, 'Skill of Combat'); assert.equal(armyHooks.toHit(g, p, { shooting: false }), 1); assert.equal(armyHooks.toHit(g, p, { shooting: true }), 0)
  e.pray(g, p, 'Shield of Myrmidia'); assert.equal(e.prayerArmourSave(p), 6)
  const bad = G([p], { rng: seq(0.99, 0.99) }); assert.equal(e.pray(bad, p, 'Skill of Combat').passed, false)
})
test('Duelling Techniques p.10: not twice running; Defence Parry (5+), Perforation Killing Blow, Quick Strikes +D3', () => {
  const m = field('maestro'); const g = G([m], { rng: seq(0.99) })
  assert.equal(e.duellingTechnique(g, m, 'Quick Strikes'), 'Quick Strikes'); assert.equal(armyHooks.extraAttacks(g, m, {}), 3)
  assert.equal(e.duellingTechnique(g, m, 'Quick Strikes'), null)
  e.duellingTechnique(g, m, 'Defence'); assert.ok(rules(g, m).includes('Parry (5+)'))
  e.duellingTechnique(g, m, 'Perforation'); assert.ok(rules(g, m).includes('Killing Blow'))
})
test('Face Me, You Coward! p.10: re-rolls in a challenge only', () => {
  const m = field('maestro'); m.special.add?.('Face Me, You Coward!'); if (!m.special.has?.('Face Me, You Coward!')) m.special = new Set([...m.special, 'Face Me, You Coward!'])
  assert.equal(armyHooks.rerollHit(G([m]), m, { shooting: false }), false)
  m.status.inChallenge = true; assert.equal(armyHooks.rerollHit(G([m]), m, { shooting: false }), true)
})
test('Knights of the Righteous Spear p.21: re-roll to wound only in the charge turn; Blazing Sun -1 WS/BS on the target', () => {
  const k = field('knights', u => { u.options = ['Knights of the Righteous Spear'] }); const g = G([k])
  assert.equal(armyHooks.rerollWound(g, k, { shooting: false }), false)
  k.status.charged = true; assert.equal(armyHooks.rerollWound(g, k, { shooting: false }), true)
  const b = field('knights', u => { u.options = ['Knights of the Blazing Sun']; u.status.charged = true }); const f = field('pikemen'); f.side = 1
  b.engagedWith = {}; f.engagedWith = { [b.id]: 'front' }
  const aura = armyHooks.enemyAura(G([b, f]), f, {}); assert.deepEqual(aura.map(a => a.what).sort(), ['BS', 'WS'])
})
test('Ogre Charge p.28: Impact Hits (1) on the charge; rank bonus Strength and Steadfast rank', () => {
  const o = field('mercenary-ogres'); assert.ok(!rules(G([o]), o).includes('Impact Hits (1)'))
  o.status.charged = true; assert.ok(rules(G([o]), o).includes('Impact Hits (1)'))
  assert.equal(e.ogreChargeStrength(o, 2, 4), 6); assert.equal(e.ogreChargeSteadfastRanks(o, 2), 3)
})
test('Juan Federico p.31: Immunity (Psychology) for him and the unit he joins; Inner Circle +1 S and I', () => {
  const j = field('juan-federico'); const k = field('knights'); k.joined = [j]
  assert.ok(rules(G([j, k]), j).includes('Immunity (Psychology)')); assert.ok(rules(G([j, k]), k).includes('Immunity (Psychology)'))
  const ic = field('knights', u => { u.options = ['Knights of the Righteous Spear (Inner Circle)'] })
  assert.equal(armyHooks.stat(G([ic]), ic, { stat: 'S' }), 1); assert.equal(armyHooks.stat(G([ic]), ic, { stat: 'WS' }), 0)
})
test('Living Saint p.30: units within 12" may re-roll Panic', () => {
  const i = field('isabella-giovanna-luccelli'); const k = field('knights'); k.x = i.x; k.y = i.y
  assert.equal(armyHooks.rerollPanic(G([i, k]), k, {}), true)
})
test('Don Lomente p.36: 3+ invulnerable; Avenger p.33: Hatred against the chosen character', () => {
  const l = field('don-lomente'); assert.deepEqual(armyHooks.wards(G([l]), l, {}).map(w => w.value), [3])
  const d = field('diego-montoya'); const foe = field('pikemen'); foe.side = 1
  assert.equal(armyHooks.hates(G([d, foe]), d, { foe }), false)
  e.chooseTarget(d, foe, 'Avenger'); assert.equal(armyHooks.hates(G([d, foe]), d, { foe }), true)
})
test('Pure rules: Tercio arcs, Support Fire, Santiago, Amulet of Dawn, Relic Sword', () => {
  const t = field('tercios'); assert.deepEqual(e.tercioArcs(t), ['front', 'left', 'right', 'rear'])
  assert.equal(e.tercioRankPenalty(t, ['front', 'left', 'rear']), 2); assert.equal(e.tercioNoFlanks(t, false), true)
  assert.equal(e.amuletOfDawnWard(1), 2); assert.equal(e.amuletOfDawnWard(6), null); assert.equal(e.relicSwordWound(4), 3); assert.equal(e.relicSwordWound(2), 2)
  const s = field('santiago-de-vivar'); assert.equal(e.championOfEstalia(G([s], { rng: seq(0.99) }), s, 2), 6)
  assert.equal(e.guerrillaFightersMove(field('mountain-bandits'), {}), field('mountain-bandits').models[0].profile.M)
})

test('hooks sweep: Scintillating Shield vs missiles p.5, Ogre Charge impactStrength and steadfastRank p.28', async () => {
  const { ARMIES } = await import('../../data/wap/adapter.js')
  const { newUnit } = await import('../roster.js')
  const { fieldUnit } = await import('../units.js')
  const mk = (eid, mod) => { const e = ARMIES.estalia.units.find(x => x.id === eid) || ARMIES.estalia.units[0]; const u = fieldUnit('estalia', newUnit(e), 0); u.side = 0; u.placed = true; u.status ||= {}; mod?.(u); return u }
  const G = u => ({ round: 2, active: 0, units: [u], rng: () => 0.5, log: [], listeners: [] })
  const s = mk('', u => { u.items = ['scintillating-shield'] })
  assert.equal(armyHooks.toHitShotAgainst(G(s), s, { foe: {} }), -1)
  const o = mk('', u => { u.special = new Set(['Ogre Charge']); u.status.charged = true })
  assert.equal(armyHooks.impactStrength(G(o), o, { rankBonus: 2 }), 2)
  assert.equal(armyHooks.steadfastRank(G(o), o, {}), true)
  o.status.charged = false
  assert.equal(armyHooks.impactStrength(G(o), o, { rankBonus: 2 }), 0)
  assert.equal(armyHooks.steadfastRank(G(o), o, {}), false)
})
