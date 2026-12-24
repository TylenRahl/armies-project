// Tests for winds.js: the numbers come from WAP Rulebook p.19-24.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRng } from './dice.js'
import { windsDiceCount, rollWinds, channelPower, channelDispel, maxCastDice, levelBonus, cappedBonus, maxSpellLevel, castRoll, dispelRoll, boundRoll, boundMiscast, miscastResult, typeRules } from './winds.js'

// a rng that returns scripted faces (face f is the number (f-1)/6 + a bit)
const scripted = faces => { let i = 0; const f = () => ((faces[i++] ?? 1) - 0.5) / 6; f.state = () => i; f.restore = () => {}; return f }

test('winds dice: 2D6 at 2000, +2D6 per extra 2000 (p.20)', () => {
  assert.equal(windsDiceCount(2000), 2); assert.equal(windsDiceCount(1500), 2)
  assert.equal(windsDiceCount(4000), 4); assert.equal(windsDiceCount(6000), 6)
})
test('power pool is the total, dispel pool the top half (p.20 examples)', () => {
  const a = rollWinds(scripted([2, 6]), 2000); assert.equal(a.power, 8); assert.equal(a.dispel, 6)
  const b = rollWinds(scripted([2, 3, 5, 6]), 4000); assert.equal(b.power, 16); assert.equal(b.dispel, 11)
})
test('channelling: power on 5+, dispel on 6 only (p.20)', () => {
  assert.equal(channelPower(scripted([4, 5, 6, 1]), 4).extra, 2)
  assert.equal(channelDispel(scripted([4, 5, 6, 6]), 4).extra, 2)
})
test('dice limit, bonuses and the +5 cap (p.21, p.22)', () => {
  assert.equal(maxCastDice(3), 5)
  assert.deepEqual([1, 2, 3, 4].map(levelBonus), [1, 1, 2, 2])
  assert.equal(cappedBonus(4, 9), 5)
  assert.deepEqual([1, 2, 3, 4].map(maxSpellLevel), [3, 4, 5, 6])
})
test('casting: total plus bonus must equal or beat the value (p.22)', () => {
  const r = castRoll(scripted([3, 4]), { n: 2, bonus: 1, need: 8 })
  assert.equal(r.total, 8); assert.ok(r.success)
  assert.ok(!castRoll(scripted([3, 4]), { n: 2, bonus: 1, need: 9 }).success)
})
test('natural total of 1 or 2 always fails and breaks concentration (p.22)', () => {
  const r = castRoll(scripted([2]), { n: 1, bonus: 5, need: 3 })
  assert.ok(r.notEnough && r.brokenConcentration && !r.success)
  assert.ok(castRoll(scripted([3]), { n: 1, bonus: 0, need: 3 }).success)
})
test('ultimate power: each natural 6 adds a free die; free 6s add no more (p.22)', () => {
  const r = castRoll(scripted([6, 6, 6, 6]), { n: 2, need: 10 })
  assert.deepEqual(r.free, [6, 6]); assert.equal(r.total, 24); assert.equal(r.diceUsed, 4)
})
test('miscast on two or more 1s, free dice included; bonuses do not count (p.22)', () => {
  assert.ok(castRoll(scripted([1, 1, 5]), { n: 3, bonus: 5, need: 3 }).miscast)
  assert.ok(!castRoll(scripted([1, 2]), { n: 2, bonus: 5, need: 3 }).miscast)
  assert.ok(castRoll(scripted([6, 1, 1]), { n: 2, need: 3 }).miscast) // the 6 gives a free die that is a 1
})
test('dispel: equal or beat the casting result, no dice limit, same 1-2 rule (p.23)', () => {
  assert.ok(dispelRoll(scripted([5, 5]), { n: 2, bonus: 2, need: 12 }).success)
  assert.ok(!dispelRoll(scripted([5, 5]), { n: 2, bonus: 1, need: 12 }).success)
  assert.ok(dispelRoll(scripted([1]), { n: 1, bonus: 5, need: 3 }).brokenConcentration)
})
test('bound spell: power level is the value, no bonuses, free die from items, max 3 dice (p.24)', () => {
  const r = boundRoll(scripted([2, 2, 2, 2]), { n: 9, fromItem: true, powerLevel: 6 })
  assert.equal(r.poolDice, 2); assert.equal(r.dice.length, 3); assert.equal(r.bonus, 0); assert.ok(r.success)
  assert.equal(boundRoll(scripted([1, 1, 1, 1]), { n: 9, fromItem: false, powerLevel: 6 }).dice.length, 3)
  assert.equal(boundRoll(scripted([1, 1]), { n: 1, powerLevel: 5 }).brokenConcentration, false)
  assert.deepEqual(boundMiscast(true), { item: 'destroyed' }); assert.deepEqual(boundMiscast(false), { noMoreBound: true })
})
test('miscast table: D6 + dice used (p.22-23)', () => {
  assert.equal(miscastResult(3, 4).kind, 'detonation') // the page's own example: 4 dice and a 3 is 7
  const k = (d, n) => miscastResult(d, n).kind
  assert.equal(k(1, 1), 'loss-of-power'); assert.equal(k(2, 1), 'loss-of-power')
  assert.deepEqual([4, 5, 6, 8, 9, 10, 11, 12, 20].map(t => k(t - 2, 2)), ['power-drain', 'magical-feedback', 'lost-concentration', 'amnesia', 'calamitous-detonation', 'daemonic-possession', 'dimensional-cascade', 'damned-by-chaos', 'damned-by-chaos'])
})
test('spell types (p.21)', () => {
  assert.equal(typeRules('magic missile').los, true)
  assert.equal(typeRules('direct damage').los, false)
  assert.equal(typeRules('augment').target, 'friend')
  assert.equal(typeRules('hex').arc, false)
})
