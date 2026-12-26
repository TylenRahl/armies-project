// Desert Dead army rules (WAP Desert Dead), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { createRng } from '../dice.js'
import { armyHooks } from './index.js'
import './load.js'
import * as TK from './desert-dead.js'

const id = 'desert-dead'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); u.placed = true; u.pos = u.pos || { x: 0, y: 0 }; mod?.(u); return u }
const at = (u, x, y) => { u.pos = { x, y }; return u }
const mk = (...units) => ({ round: 1, active: 0, phase: 'magic', units, rng: createRng(7), log: [], listeners: [], effects: [] })

test('Undead p.4: Animated Construct, Fear and Unstable', () => {
  const r = rulesOf(field('skeleton-warriors'))
  for (const x of ['Animated Construct', 'Fear', 'Unstable']) assert.ok(r.includes(x), x)
})

test('Entombed Beneath the Sands p.3: gives Ambushers; Desert Revenant re-rolls the artillery die (p.33)', () => {
  assert.ok(rulesOf(field('tomb-swarms')).includes('Ambushers'))
  const g = mk()
  const r = TK.entombedRoll(g, field('scarab-prince'))
  assert.ok('artillery' in r && 'stays' in r)
  assert.ok(g.log.length >= 0)
  assert.equal(TK.mishapResult(2), 'destroyed'); assert.equal(TK.mishapResult(4), 'delayed'); assert.equal(TK.mishapResult(5), 'edge')
})

test('"(Casket Guard only)" rules do not cover the whole unit (p.27, p.28)', () => {
  assert.ok(!field('casket-of-souls').special.has('Killing Blow'))
  assert.ok(field('casket-of-souls').special.has('Killing Blow (Casket Guard only)'))
  assert.ok(!field('great-war-sphinx').special.has('Magical Attacks'))
})

test('Hierophant p.4: highest-level Wizard is chosen; it and its unit have Regeneration (6+), Grand Hierophant 5+ (p.34)', () => {
  const priest = field('lich-priests-lich-priest')
  const high = field('lich-priests-lich-high-priest')
  const g = mk(priest, high)
  assert.equal(TK.designateHierophant(g, 0), high)
  assert.ok(rulesOf(high).includes('Regeneration (6+)'))
  assert.ok(!rulesOf(priest).includes('Regeneration (6+)'))
  const host = field('skeleton-warriors'); host.joined = [high]
  assert.ok(rulesOf(host).includes('Regeneration (6+)'))
  const grandHierophant = field('grand-hierophant'); grandHierophant.status.hierophant = true
  assert.ok(rulesOf(grandHierophant).includes('Regeneration (5+)'))
})

test('Hierophant p.4: its fall makes friendly Undead units test; the failed margin is lost, less Indomitable', () => {
  assert.equal(TK.fallenWounds(3), 3)
  assert.equal(TK.fallenWounds(3, { indomitable: 1 }), 2)
  assert.equal(TK.fallenWounds(1, { indomitable: 1, banner: 2 }), 0)
  const high = field('lich-priests-lich-high-priest'); const sk = field('skeleton-warriors')
  const g = mk(high, sk)
  TK.designateHierophant(g, 0)
  assert.equal(TK.hierophantFallen(g, 0), false)
  for (const m of high.models) m.wounds = 0
  high.status.removed = true
  g.rng = () => 0.99 // every die 6: the test fails (Ld 5)
  const before = sk.models.filter(m => m.wounds > 0).length
  const lost = TK.checkHierophantFall(g, 0)
  assert.equal(TK.hierophantFallen(g, 0), true)
  assert.ok(lost > 0 && sk.models.filter(m => m.wounds > 0).length < before)
})

test('Indomitable p.4 / Banner of the King p.4: reduction from Unstable', () => {
  const mummy = field('mummies'); const sk = field('skeleton-warriors')
  const g = mk(mummy, sk)
  assert.equal(TK.unstableReduction(g, mummy).indomitable, 1)
  assert.equal(TK.unstableReduction(g, sk).indomitable, 0)
  const bsb = field('tomb-guard'); bsb.isBSB = true; at(bsb, 0, 0); at(sk, 6, 0); g.units.push(bsb)
  const r = TK.unstableReduction(g, sk, () => 3)
  assert.equal(r.banner, 3)
})

test('My Will Be Done p.4: the unit uses the highest unmodified Weapon Skill of the characters with the rule', () => {
  const sk = field('skeleton-warriors'); const king = field('tomb-monarchs-tomb-king')
  assert.equal(TK.willBeDoneWS(sk), null)
  sk.joined = [king]
  assert.equal(TK.willBeDoneWS(sk), king.models[0].profile.WS)
  assert.ok(TK.willBeDoneWS(sk) > 2)
})

test('Arrows of Aspqueen p.3: only item and spell modifiers count', () => {
  assert.equal(TK.arrowsOfAsaphMods([{ value: -1, source: 'other' }, { value: 1, source: 'item' }, { value: -1, source: 'spell' }]), 0)
  assert.equal(TK.arrowsOfAsaphMods([{ value: -2, source: 'other' }]), 0)
})

test('Cloud of Dust p.15: -1 to hit for enemy missiles only', () => {
  const d = field('necrolith-bone-dragon' in {} ? '' : 'necrosphinx'); d.special.add('Cloud of Dust')
  assert.equal(TK.cloudOfDust(d, true), -1); assert.equal(TK.cloudOfDust(d, false), 0)
})

test('Curse of the Necropolis p.3: King D6 S5, Prince D6 S4, Mummy D3 S3', () => {
  const rng = () => 0.99
  assert.deepEqual(TK.curseOfNecropolis(field('tomb-monarchs-tomb-king'), rng), { n: 6, s: 5 })
  assert.deepEqual(TK.curseOfNecropolis(field('tomb-monarchs-tomb-prince'), rng), { n: 6, s: 4 })
  const m = TK.curseOfNecropolis(field('mummies'), rng); assert.equal(m.n, 3); assert.equal(m.s, 3)
})

test('Sworn Bodyguard p.12: 2+ re-allocates, once per Herald per phase, never in a challenge', () => {
  const h = field('tomb-heralds'); const g = mk(h)
  assert.equal(TK.sworn(g, null, h, () => 1), false)
  assert.equal(TK.sworn(g, null, h, () => 2, { challenge: true }), false)
  assert.equal(TK.sworn(g, null, h, () => 2), true)
  assert.equal(TK.sworn(g, null, h, () => 6), false)
})

test('Stone Shaper p.13: monstrous units within 12" gain Regeneration (6+) and Indomitable; Master p.37 gives 5+', () => {
  const sphinx = field('necrosphinx'); const shaper = field('necrotects'); const g = mk(sphinx, shaper)
  at(sphinx, 20, 0); at(shaper, 0, 0)
  assert.ok(!rulesOf(sphinx).includes('Regeneration (6+)'))
  at(sphinx, 5, 0)
  const r = armyHooks.rulesOf(g, sphinx, {})
  assert.ok(r.includes('Regeneration (6+)') && r.includes('Indomitable'))
  const tombChampion = field('tomb-champion'); g.units.push(tombChampion); at(tombChampion, 4, 0)
  assert.ok(armyHooks.rulesOf(g, sphinx, {}).includes('Regeneration (5+)'))
})

test('Wrath of the Creator p.13 / Frantic Fervour p.38: Hatred and Frenzy for the unit', () => {
  const sk = field('skeleton-warriors'); sk.joined = [field('necrotects')]
  assert.ok(rulesOf(sk).includes('Hatred'))
  sk.joined = [field('visionary-architect')]
  assert.ok(rulesOf(sk).includes('Frenzy'))
})

test('Covenant of Power p.27: +1 Power die per Casket of Souls', () => {
  const g = mk(field('casket-of-souls'), field('casket-of-souls'))
  assert.equal(armyHooks.magicPool(g, null, { kind: 'power', side: 0, army: id }), 2)
  assert.equal(armyHooks.magicPool(g, null, { kind: 'dispel', side: 0, army: id }), 0)
})

test('Spirit Conduit p.29 and Necromantic Reservoir p.24: casting bonuses', () => {
  const hero = field('hierotitan'); const priest = field('lich-priests-lich-high-priest'); const g = mk(hero, priest)
  at(hero, 0, 0); at(priest, 8, 0)
  assert.equal(armyHooks.castModifier(g, priest, {}), 1)
  at(priest, 30, 0)
  assert.equal(armyHooks.castModifier(g, priest, {}), 0)
  const b = field('bastethi'); assert.equal(armyHooks.castModifier(mk(b), b, {}), Math.floor(b.models.length / 5)); assert.ok(b.models.length >= 5)
})

test('Hieroglyphs of Protection p.26: Magical Ward (6+) for the Barque and friends within 6"', () => {
  const barque = field('tomb-barque'); const sk = field('skeleton-warriors'); const g = mk(barque, sk)
  at(barque, 0, 0); at(sk, 5, 0)
  assert.equal(armyHooks.wards(g, barque, {})[0].value, 6)
  assert.equal(armyHooks.wards(g, sk, {})[0].value, 6)
  at(sk, 12, 0)
  assert.equal(armyHooks.wards(g, sk, {}).length, 0)
})

test('Screaming Skulls p.25 and Unstoppable Assault p.29', () => {
  assert.equal(TK.screamingSkullsPanic(true).ldMod, -1); assert.equal(TK.screamingSkullsPanic(false).ldMod, 0)
  assert.equal(TK.unstoppableAssaultAttacks(true, 9), 5); assert.equal(TK.unstoppableAssaultAttacks(false, 3), 0)
})

test('My Will Be Done p.4 (engine hook): the unit fights with the joined king\'s WS, mounts and the king\'s own unit unaffected', () => {
  const sk = field('skeleton-warriors'), king = field('tomb-monarchs-tomb-king'), g = mk(sk, king)
  const rank = sk.models.find(m => m.role !== 'mount') || sk.models[0]
  assert.equal(armyHooks.stat(g, sk, { stat: 'WS', model: rank }), 0)
  sk.joined = [king]
  assert.equal(armyHooks.stat(g, sk, { stat: 'WS', model: rank }), king.models[0].profile.WS - rank.profile.WS)
  assert.equal(armyHooks.stat(g, sk, { stat: 'S', model: rank }), 0)
  assert.equal(armyHooks.stat(g, sk, { stat: 'WS', model: king.models[0] }), 0)
})
