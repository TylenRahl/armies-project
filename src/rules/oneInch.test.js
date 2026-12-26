// WAP Rulebook p.17 (1" Apart): while moving, a unit may not approach closer than 1" to another unit, friend or foe, or to impassable
// terrain; and a single model (p.18) pivots on the spot to face any way, as often as it likes, for nothing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { checkMove } from './movement.js'
import { distanceBetween, centre, depth } from './units.js'

const world = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  g.round = 1; g.active = 0; g.phase = 'move'; g.sub = 'remaining'
  const by = n => g.units.find(u => u.name === n && u.side === 0)
  for (const u of g.units) { u.placed = false }
  return { g, by }
}
const place = (u, x, y, facing = 0) => { u.placed = true; u.pos = { x, y }; u.facing = facing }

test('p.17: it may not come within 1" of a friendly unit (or a foe), but may stop 1" away', () => {
  const { g, by } = world()
  const a = by('Knights'); const f = by('Halberdiers')
  place(a, 10, 24); place(f, 40, 24)
  const gap = distanceBetween(a, f)
  assert.ok(gap > 10)
  const stop1 = checkMove(g, a, [{ type: 'forward', d: gap - 1 }])
  assert.ok(stop1.ok || /needs/.test(stop1.reason), stop1.reason) // (1" away is allowed: only its Movement may refuse it)
  const near = checkMove(g, a, [{ type: 'forward', d: gap - 0.5 }])
  assert.ok(!near.ok); assert.match(near.reason, /within 1"|needs/)
  if (/within 1"/.test(near.reason)) { assert.equal(near.near.kind, 'unit'); assert.equal(near.near.id, f.id) }
  const small = checkMove(g, a, [{ type: 'forward', d: 3 }])
  assert.ok(small.ok, small.reason)
})

test('p.17: nor within 1" of impassable terrain', () => {
  const { g, by } = world()
  const a = by('Knights')
  place(a, 10, 24)
  g.terrain = [{ id: 'r1', kind: 'rocks', poly: [{ x: 14, y: 20 }, { x: 18, y: 20 }, { x: 18, y: 28 }, { x: 14, y: 28 }] }]
  const front = 10 // (a unit's position is the middle of its front edge)
  const ok = checkMove(g, a, [{ type: 'forward', d: 14 - front - 1.2 }])
  assert.ok(ok.ok, ok.reason)
  const bad = checkMove(g, a, [{ type: 'forward', d: 14 - front - 0.5 }])
  assert.ok(!bad.ok); assert.match(bad.reason, /within 1"/)
  assert.equal(bad.near?.kind, 'terrain'); assert.equal(bad.near.id, 'r1'); assert.ok(bad.near.poly.length >= 3) // (named, so the screen can outline it)
})

test('p.17: a unit that begins within 1" may move away, but not closer', () => {
  const { g, by } = world()
  const a = by('Knights'); const f = by('Halberdiers')
  place(a, 10, 24); place(f, 10 + depth(f) + 0.5, 24)
  assert.ok(distanceBetween(a, f) < 1)
  const back = checkMove(g, a, [{ type: 'back', d: 1 }])
  assert.ok(back.ok, back.reason)
  const on = checkMove(g, a, [{ type: 'forward', d: 0.2 }])
  assert.ok(!on.ok)
})

test('p.18: a single model pivots to any facing, any number of times, for nothing; a unit may not', () => {
  const { g, by } = world()
  const boss = by('General'); const knights = by('Knights')
  place(boss, 30, 24); place(knights, 10, 10)
  const plan = [{ type: 'forward', d: 1 }, { type: 'pivot', facing: 2.1 }, { type: 'forward', d: 1 }, { type: 'pivot', facing: -0.7 }, { type: 'forward', d: 1 }]
  const r = checkMove(g, boss, plan)
  assert.ok(r.ok, r.reason); assert.equal(r.used, 3)
  assert.ok(checkMove(g, boss, plan, { march: true }).ok)
  const no = checkMove(g, knights, [{ type: 'pivot', facing: 1 }])
  assert.ok(!no.ok); assert.match(no.reason, /single model/)
})
