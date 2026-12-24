// Duplicate and limited choices, WAP Rulebook p.83-84.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../data/wap/adapter.js'
import { newUnit, checkList, duplicateLimit } from './roster.js'

test('the duplicate table, p.84', () => {
  const sp = [500, 1000, 1999, 2000, 2500, 3000, 4000, 5000].map(p => duplicateLimit('special', p))
  assert.deepEqual(sp, [1, 2, 2, 3, 3, 4, 5, 6])
  const ra = [500, 1000, 2500, 3000, 4000, 5000].map(p => duplicateLimit('rare', p))
  assert.deepEqual(ra, [1, 1, 1, 2, 3, 4])
  assert.equal(duplicateLimit('core', 1000), Infinity)
})

test('too many of the same special choice is a problem; the limit grows with points', () => {
  const army = 'empire'
  const e = ARMIES[army].units.find(x => x.category === 'special')
  const mk = (n, points) => ({ army, points, units: Array.from({ length: n }, () => newUnit(e)) })
  const dup = l => checkList(l).problems.filter(p => /of the same special choice/.test(p))
  assert.equal(dup(mk(1, 1000)).length, 0)
  assert.equal(dup(mk(2, 1000)).length, 0)
  assert.equal(dup(mk(3, 1000)).length, 1)
  assert.equal(dup(mk(3, 2000)).length, 0)
})

test('a rare choice: one at 2500 points, two at 3000', () => {
  const army = 'empire'
  const e = ARMIES[army].units.find(x => x.category === 'rare')
  const mk = (n, points) => ({ army, points, units: Array.from({ length: n }, () => newUnit(e)) })
  const dup = l => checkList(l).problems.filter(p => /of the same rare choice/.test(p))
  assert.equal(dup(mk(2, 2500)).length, 1)
  assert.equal(dup(mk(2, 3000)).length, 0)
})

test('a 0-N limit written on an entry is enforced', () => {
  const army = 'empire'
  const e = { ...ARMIES[army].units.find(x => x.category === 'core'), limit: 1 }
  const real = ARMIES[army].units.findIndex(x => x.id === e.id)
  const old = ARMIES[army].units[real]
  ARMIES[army].units[real] = e
  try {
    const l = { army, points: 1000, units: [newUnit(e), newUnit(e)] }
    assert.ok(checkList(l).problems.some(p => /limited to 0-1/.test(p)))
  } finally { ARMIES[army].units[real] = old }
})
