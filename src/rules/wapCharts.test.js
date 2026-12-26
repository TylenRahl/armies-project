// WAP charts and saves, every cell checked against values read from the rulebook page text
// (sources/text/rulebook.txt). Each test states its page.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng, testLeadership, characteristicTest } from './dice.js'
import { toWoundNeed } from './damage.js'
import { COMBAT_TO_HIT, combatToHit } from './combat.js'
import { baseToHit } from './shooting.js'
import { armourSaveNeed, strengthSaveMod, wardSaveNeed, regenerationWards, armourPiercingOf, armourPlusOf, plusFromNeed } from './saves.js'

// WAP Rulebook p.27, To Wound chart, rows S1..S10, columns T1..T10
const WOUND = [
  '4 5 6 6 6 6 6 6 6 6', '3 4 5 6 6 6 6 6 6 6', '2 3 4 5 6 6 6 6 6 6', '2 2 3 4 5 6 6 6 6 6', '2 2 2 3 4 5 6 6 6 6',
  '2 2 2 2 3 4 5 6 6 6', '2 2 2 2 2 3 4 5 6 6', '2 2 2 2 2 2 3 4 5 6', '2 2 2 2 2 2 2 3 4 5', '2 2 2 2 2 2 2 2 3 4'
]
test('To Wound chart, all 100 cells (WAP Rulebook p.27)', () => {
  WOUND.forEach((row, i) => row.split(' ').forEach((v, j) => assert.equal(toWoundNeed(i + 1, j + 1), Number(v), `S${i + 1} vs T${j + 1}`)))
})

// WAP Rulebook p.31, close combat To Hit chart, row = attacker WS, column = defender WS
const HIT = [
  '4 4 5 5 6 6 6 6 6 6', '3 4 4 4 5 5 6 6 6 6', '2 3 4 4 4 4 5 5 6 6', '2 3 3 4 4 4 4 4 5 5', '2 2 3 3 4 4 4 4 4 4',
  '2 2 3 3 3 4 4 4 4 4', '2 2 2 3 3 3 4 4 4 4', '2 2 2 3 3 3 3 4 4 4', '2 2 2 2 3 3 3 3 4 4', '2 2 2 2 3 3 3 3 3 4'
]
test('close combat To Hit chart, all 100 cells (WAP Rulebook p.31)', () => {
  HIT.forEach((row, i) => row.split(' ').forEach((v, j) => assert.equal(COMBAT_TO_HIT[i + 1][j + 1], Number(v), `WS${i + 1} vs WS${j + 1}`)))
  assert.equal(combatToHit(4, 4), 4) // equal WS hits on 4+, p.31 text
  assert.equal(combatToHit(1, 5), 6) // twice WS plus 3 needs a 6, p.31 text
})

test('BS To Hit table (WAP Rulebook p.26): BS1..10 need 6,5,4,3,2,1,0,-1,-2,-3', () => {
  const want = [6, 5, 4, 3, 2, 1, 0, -1, -2, -3]
  want.forEach((v, i) => assert.equal(baseToHit(i + 1), v))
})

test('Strength save modifier (WAP Rulebook p.28): S1-3 none, S4 -1 ... S10 -7', () => {
  const want = [0, 0, 0, 1, 2, 3, 4, 5, 6, 7]
  want.forEach((v, i) => assert.equal(strengthSaveMod(i + 1), v))
})

test('armour save: the p.28 example, 3+ armour hit by S5 with -2 modifier has a 5+ save', () => {
  // 3+ is +4 (p.27 table); S5 is -2 (p.28)  => +2 => 5+
  assert.equal(armourSaveNeed({ plus: plusFromNeed(3), S: 5 }).need, 5)
})

test('armour save plus-values and caps (WAP Rulebook p.27, p.58)', () => {
  assert.equal(armourSaveNeed({ plus: 3, S: 3 }).need, 4) // heavy armour (+3) = 4+ against S3
  assert.equal(armourSaveNeed({ plus: 3, S: 4 }).need, 5) // S4 is -1
  assert.equal(armourSaveNeed({ plus: 3, S: 4, ap: 1 }).need, 6) // Armour Piercing (1) a further -1, p.46
  assert.equal(armourSaveNeed({ plus: 1, S: 5 }).impossible, true) // 6+ at -2: no save, p.28
  assert.equal(armourSaveNeed({ plus: 1, S: 5 }).need, null)
  assert.equal(armourSaveNeed({ plus: 8, S: 3 }).need, 1) // never better than 1+, p.27
  assert.equal(armourSaveNeed({ plus: 8, S: 5 }).need, 1) // +8 -2 = +6 = 1+: the excess still counts against modifiers
  assert.equal(plusFromNeed(6), 1); assert.equal(plusFromNeed(1), 6)
  // WAP Rulebook p.58: light +1, medium +2, heavy +3, shield +1; p.59 buckler +1 (no missile), barding +1
  assert.equal(armourPlusOf(['heavy', 'shield']), 4)
  assert.equal(armourPlusOf(['light', 'buckler'], 'missile'), 1)
  assert.equal(armourPlusOf(['medium', 'shield', 'barding']), 4)
})

test('Armour Piercing (X) is read from the rule text and adds up (WAP Rulebook p.46)', () => {
  assert.equal(armourPiercingOf(['Quick to Fire', 'Armour Piercing (1)']), 1)
  assert.equal(armourPiercingOf(['Armour Piercing (1)', 'Armour Piercing (2)']), 3)
  assert.equal(armourPiercingOf([]), 0)
})

test('ward saves combine but never past 4+, single wards stand (WAP Rulebook p.28)', () => {
  assert.equal(wardSaveNeed([6, 6, 5]).need, 4) // the page's own example
  assert.equal(wardSaveNeed([6, 6, 5]).combined, true)
  assert.equal(wardSaveNeed([6, 6]).need, 5) // +1 +1 = +2 = 5+
  assert.equal(wardSaveNeed([2]).need, 2) // a single listed 2+ is fine
  assert.equal(wardSaveNeed([3, 6]).need, 3) // best single beats the capped stack
  assert.equal(wardSaveNeed([]).need, null)
})

test('Regeneration is a ward save with exceptions (WAP Rulebook p.45)', () => {
  assert.deepEqual(regenerationWards([5]), [5])
  assert.deepEqual(regenerationWards([5], { flaming: true }), [])
  assert.deepEqual(regenerationWards([5], { killingBlow: true }), [])
  assert.deepEqual(regenerationWards([5], { unstable: true }), [])
  assert.equal(wardSaveNeed([6, 6]).need, 5) // cumulative with other Regeneration, p.45
})

test('Leadership test: 2D6 at or under Ld, Ld 0 auto-fails, no auto pass/fail on 2 or 12 (WAP Rulebook p.3)', () => {
  const rng = createRng(7)
  let seen2or12 = false
  for (let i = 0; i < 400; i++) {
    const t = testLeadership(rng, 1)
    assert.equal(t.passed, t.total <= 1) // a 2 does not pass against Ld1
    if (t.total === 2) seen2or12 = true
    const u = testLeadership(rng, 12)
    assert.equal(u.passed, true)
    const z = testLeadership(rng, 0)
    assert.equal(z.passed, false)
  }
  assert.ok(seen2or12)
  const r = testLeadership(createRng(3), 8)
  assert.equal(r.passed, r.total <= 8)
  assert.equal(r.need, 8)
})

test('characteristic test: D6 at or under value, 1 passes, 6 fails, 0 fails untouched (WAP Rulebook p.3)', () => {
  const rng = createRng(11)
  for (let i = 0; i < 300; i++) {
    const t = characteristicTest(rng, 3)
    assert.equal(t.passed, t.die === 1 || (t.die <= 3 && t.die !== 6))
    const hi = characteristicTest(rng, 10) // even a 10 cannot save a natural 6
    assert.equal(hi.passed, hi.die !== 6)
  }
  const before = rng.state()
  assert.equal(characteristicTest(rng, 0).passed, false)
  assert.equal(rng.state(), before) // no die drawn
})
