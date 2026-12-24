// Panic: WAP Rulebook p.40 (Heavy Casualties, one test a phase), p.41 (Nearby Friend Annihilated / Breaks, Fled Through,
// all at Unit Strength 10+, within 6"), p.39 (Direction of Flight).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { heavyCasualties, afterShooting, friendDestroyed, panicFleeFoe, PANIC_US, PANIC_RANGE } from './shooting.js'
import { unitStrength } from './troops.js'

const fresh = () => createGame({ lists: DEFAULT_LISTS, seed: 11, terrain: false })
const place = (u, x, y) => { u.pos = { x, y }; u.placed = true }

test('Heavy Casualties: 25% or more of starting Unit Strength (p.40)', () => {
  assert.equal(heavyCasualties(20, 16), false)
  assert.equal(heavyCasualties(20, 15), true) // exactly 25%
  assert.equal(heavyCasualties(10, 7), true)
  assert.equal(heavyCasualties(10, 8), false)
})

test('thresholds: Unit Strength 10 within 6" (p.41)', () => {
  assert.equal(PANIC_US, 10); assert.equal(PANIC_RANGE, 6)
})

test('friend destroyed: only a unit that started with Unit Strength 10+ panics friends within 6" (p.41)', () => {
  for (const [us, expect] of [[9, false], [10, true]]) {
    const g = fresh()
    const [dead, near, far] = g.units.filter(x => x.side === 0)
    place(dead, 30, 24); place(near, 34, 24); place(far, 50, 24)
    for (const u of g.units) { u.status.panicTested = false; u.status.engaged = false; u.status.fleeing = false; u.status.phaseStartUS = undefined }
    for (const u of g.units.filter(x => x.side === 1)) place(u, 36, 5)
    const sink = []; const orig = g.log
    friendDestroyed(g, dead, us)
    assert.equal(near.status.panicTested, expect, `US ${us}: near friend`)
    assert.equal(far.status.panicTested, false, 'friend beyond 6" is not tested')
    void sink; void orig
  }
})

test('one Panic test a phase: a unit already tested is not tested again (p.40)', () => {
  const g = fresh(); const [dead, near] = g.units.filter(x => x.side === 0)
  place(dead, 30, 24); place(near, 33, 24); near.status.panicTested = true; near.status.engaged = false
  const before = g.log?.length
  friendDestroyed(g, dead, 12)
  assert.equal(near.status.panicTested, true)
  if (before != null) assert.ok(!g.log.slice(before).some(l => /Panic test/.test(l.text || l)), 'no second test')
})

test('Heavy Casualties after shooting is judged on Unit Strength lost this phase', () => {
  const g = fresh(); const t = g.units.find(x => x.side === 0 && unitStrength(x) >= 8)
  place(t, 30, 24); for (const u of g.units.filter(x => x.side === 1)) place(u, 30, 10)
  t.status.panicTested = false; t.status.fleeing = false; t.status.engaged = false
  t.status.phaseStartUS = unitStrength(t)
  afterShooting(g, t, g.units.find(x => x.side === 1))
  assert.equal(t.status.panicTested, false, 'no losses, no test')
  t.status.phaseStartUS = Math.ceil(unitStrength(t) * 4 / 3) + 1 // as if it had lost over a quarter
  afterShooting(g, t, g.units.find(x => x.side === 1))
  assert.equal(t.status.panicTested, true)
})

test('direction of flight: away from the enemy with the highest Unit Strength, nearest on a tie (p.39)', () => {
  const g = fresh(); const f = g.units.find(x => x.side === 0)
  const foes = g.units.filter(x => x.side === 1)
  foes.forEach((u, i) => place(u, 10 + i * 5, 40)); place(f, 30, 24)
  const pick = panicFleeFoe(g, f, null)
  const top = Math.max(...foes.map(unitStrength))
  assert.equal(unitStrength(pick), top)
  assert.equal(panicFleeFoe(g, f, 'x') === 'x', false)
})
