import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import { vowOf, joinProblem, ignoresPanicFrom, lanceRankAdjust, canPray, crusaderChargeBonus } from './knightland.js'
import { troopType } from '../troops.js'

const entry = id => ARMIES.knightland.units.find(x => x.id === id)
const fld = (id, tweak) => { const s = newUnit(entry(id)); if (tweak) tweak(s, entry(id)); const u = fieldUnit('knightland', s, 0); u.placed = true; return u }
const g = (...units) => ({ round: 1, active: 0, units, log: [], effects: [] })
const wardOf = (u, ctx = {}) => armyHooks.wards(g(u), u, { phase: 'combat', ...ctx }).filter(w => /Blessing/.test(w.source))

test('Vows (WAP Knightland p.3): each unit has the Vow the book prints; Crusader option replaces Knight\'s', () => {
  assert.equal(vowOf(fld('knights-of-the-realm')), "The Knight's Vow")
  assert.equal(vowOf(fld('questing-knights')), 'The Questing Vow')
  assert.equal(vowOf(fld('grail-knights')), 'The Grail Vow')
  assert.equal(vowOf(fld('knights-of-the-realm', (s) => { s.options = [0] })), "The Crusader's Vow")
  assert.equal(vowOf(fld('men-at-arms')), null)
})
test('Knight\'s Vow (p.3): no Panic from friends without a Vow, but from a Vow-less... only Vow-less sources are ignored', () => {
  const k = fld('knights-of-the-realm'), peasants = fld('men-at-arms'), other = fld('questing-knights')
  assert.equal(ignoresPanicFrom(k, peasants), true)
  assert.equal(ignoresPanicFrom(k, other), false)
  assert.equal(armyHooks.ignoresPanicFrom(g(k), k, { source: peasants }), true)
})
test('Crusader\'s and Questing Vow (p.3): re-roll failed Panic tests', () => {
  const c = fld('knights-of-the-realm', s => { s.options = [0] }), q = fld('questing-knights'), k = fld('knights-of-the-realm')
  assert.equal(armyHooks.rerollPanic(g(c), c, {}), true)
  assert.equal(armyHooks.rerollPanic(g(q), q, {}), true)
  assert.equal(armyHooks.rerollPanic(g(k), k, {}), false)
})
test('Grail Vow (p.3): Immunity (Psychology) and Magical Attacks; Knight\'s Vow has neither', () => {
  const gk = fld('grail-knights'), k = fld('knights-of-the-realm')
  assert.ok(armyHooks.rulesOf(g(gk), gk, {}).includes('Immunity (Psychology)'))
  assert.ok(armyHooks.rulesOf(g(gk), gk, {}).includes('Magical Attacks'))
  assert.equal(armyHooks.rulesOf(g(k), k, {}).includes('Magical Attacks'), false)
})
test('Blessing of the Lady (p.3): Magical Ward 6+, 5+ vs missiles; Grail always 5+; lost on fleeing', () => {
  const k = fld('knights-of-the-realm'), gk = fld('grail-knights'), peasants = fld('men-at-arms')
  assert.equal(wardOf(k, { phase: 'combat' })[0].value, 6)
  assert.equal(wardOf(k, { phase: 'shooting' })[0].value, 5)
  assert.equal(wardOf(gk, { phase: 'combat' })[0].value, 5)
  assert.equal(wardOf(peasants).length, 0)
  k.status.blessingLost = true
  assert.equal(wardOf(k).length, 0)
  gk.status.blessingLost = true
  assert.equal(wardOf(gk, { phase: 'combat' })[0].value, 5)
})
test("The Lady's Champion (p.32): Lionhearted King has a 4+ Blessing ward", () => {
  const l = fld('lionhearted-king')
  assert.equal(wardOf(l)[0].value, 4)
})
test('Companions of Greenvale (p.34): Magical Ward (6+) against Flaming Attacks', () => {
  const k = fld('undead-hunter-duke'); k.special.add('Companions of Greenvale')
  assert.ok(armyHooks.wards(g(k), k, { phase: 'shooting', flaming: true }).some(w => /Greenvale/.test(w.source)))
  assert.ok(!armyHooks.wards(g(k), k, { phase: 'shooting', flaming: false }).some(w => /Greenvale/.test(w.source)))
})
test('Healing Hands (p.13): a unit with a Priestess of Mercy has Regeneration (6+), unless fleeing', () => {
  const m = fld('men-at-arms'), p = fld('priestesses-of-mercy')
  assert.ok(armyHooks.rulesOf(null, m, { joined: [p] }).includes('Regeneration (6+)'))
  assert.equal(armyHooks.rulesOf(null, p, { joined: [] }).includes('Regeneration (6+)'), false)
  m.status.fleeing = true
  assert.equal(armyHooks.rulesOf(null, m, { joined: [p] }).includes('Regeneration (6+)'), false)
})
test('Impetuous (p.17): Knights Errant have Swiftstride only when charging', () => {
  const k = fld('knights-errant')
  assert.equal(armyHooks.rulesOf(null, k, {}).includes('Swiftstride'), false)
  k.status.declaredCharge = { target: 'x' }
  assert.ok(armyHooks.rulesOf(null, k, {}).includes('Swiftstride'))
})
test('Jules the Jester (p.34): -1 to hit for enemies within 6", none beyond', () => {
  const j = fld('troubadour-knight-jules-the-jester'), k = fld('knights-of-the-realm'), foe = fld('men-at-arms')
  foe.side = 1; j.pos = { x: 0, y: 0 }; foe.pos = { x: 3, y: 0 }
  assert.equal(armyHooks.toHitAgainst(g(j, k, foe), k, { foe }), -1)
  foe.pos = { x: 60, y: 0 }
  assert.equal(armyHooks.toHitAgainst(g(j, k, foe), k, { foe }), 0)
})
test('Vow joining limits (p.3) and Peasant\'s Duty characters (p.3) and Healing Hands (p.13)', () => {
  const baron = fld('lords-baron'), kr = fld('knights-of-the-realm'), qk = fld('questing-knights'), gk = fld('grail-knights'), ma = fld('men-at-arms'), sgt = fld('sergeants-at-arms'), pr = fld('priestesses-of-mercy')
  assert.equal(joinProblem(baron, kr), null)
  assert.ok(joinProblem(baron, qk)) // Knight's Vow: Knight's Vow units only
  assert.ok(joinProblem(baron, ma)) // not Peasant units
  assert.equal(joinProblem(sgt, ma), null)
  assert.ok(joinProblem(sgt, kr)) // Peasant's Duty character may not join a Vow unit
  assert.equal(joinProblem(pr, ma), null)
  assert.ok(joinProblem(pr, kr))
  assert.equal(joinProblem(fld('lionhearted-king'), kr), null) // Grail character may join Knight's Vow unit
  assert.ok(gk)
})
test('Lance Formation (p.3): three models wide uses the Monstrous Cavalry rank width (adjustment -2), otherwise none', () => {
  const k = fld('knights-of-the-realm'); k.files = 3
  assert.equal(lanceRankAdjust(k), -2)
  k.files = 5
  assert.equal(lanceRankAdjust(k), 0)
})
test('No pre-battle prayer in the WAP book (Blessing is permanent, p.3)', () => { assert.equal(canPray(), false) })

test('joinCheck hook (p.3 Vows) stops a Questing character joining Knight\'s... and allows the legal join', () => {
  const k = fld('knights-of-the-realm'), q = fld('questing-knights'), gk = fld('grail-knights'), m = fld('men-at-arms')
  assert.equal(armyHooks.joinCheck(g(k, q), k, { character: k, host: q }).length, 1) // Knight's Vow may only join Knight's Vow
  assert.equal(armyHooks.joinCheck(g(q, k), q, { character: q, host: k }).length, 0) // Questing may join Knight's
  assert.equal(armyHooks.joinCheck(g(gk, m), gk, { character: gk, host: m }).length, 1) // Grail may not join Vow-less
})
test('Grail Vow (p.3): ordinary character gets +1 WS, A, Ld once; Knight\'s Vow character does not', () => {
  const base = fld('lords-baron')
  const p = u => u.models[0].profile
  const b = { ...p(base) }
  const u = fld('lords-baron'); u.special = new Set([...u.special, 'The Grail Vow']); u.status = u.status || {}; u.status.grailBoosted = false
  const before = { ...p(u) }
  armyHooks.fieldUnit(g(u), u, {}); armyHooks.fieldUnit(g(u), u, {})
  assert.equal(p(u).WS, before.WS + 1); assert.equal(p(u).A, before.A + 1); assert.equal(p(u).Ld, Math.min(10, before.Ld + 1))
  assert.equal(p(base).WS, b.WS)
})

test('Lance Formation (p.3): the rankWidth hook makes troopType rank width 3 only when exactly three wide', () => {
  const k = fld('knights-of-the-realm'); k.models = k.models.length >= 6 ? k.models : [...k.models, ...k.models, ...k.models]
  k.files = 3
  assert.equal(troopType(k).rankWidth, 3)
  k.files = 5
  assert.equal(troopType(k).rankWidth, 5)
  assert.equal(troopType(fld('men-at-arms')).rankWidth, 5) // no Lance Formation
})
test("Crusader's Vow (p.3): an extra D6 with the lowest discarded adds only if it beats the kept die", () => {
  const c = fld('knights-of-the-realm', s => { s.options = [0] }), k = fld('knights-of-the-realm')
  const ctx = (dice, extra, swift = false) => ({ dice, kept: swift ? dice.reduce((a, b) => a + b) : Math.max(...dice), swift, rollDie: () => extra })
  assert.equal(crusaderChargeBonus(c, ctx([3, 4], 6)), 2) // 6 replaces 4
  assert.equal(crusaderChargeBonus(c, ctx([3, 4], 2)), 0) // extra is the lowest: discarded
  assert.equal(crusaderChargeBonus(c, ctx([3, 4], 5, true)), 2) // Swiftstride: 5+4 over 3+4
  assert.equal(crusaderChargeBonus(k, ctx([3, 4], 6)), 0) // Knight's Vow: nothing
  assert.equal(armyHooks.chargeRange(g(c), c, ctx([3, 4], 6)), 2) // through the registry
})
