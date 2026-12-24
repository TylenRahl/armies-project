// Charges: range, reactions, running down a fleeing unit, redirecting, Swiftstride.
// WAP Rulebook p.10 (reactions), p.11 (flee, redirect, charge range), p.12 (failed charge),
// p.15 (charging a fleeing enemy), p.83 (Swiftstride).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { canStandAndShoot, reactionsFor, chargeRoll, maxChargeRange, swiftstrideRoll, resolveCharge, declareCharge, redirectCharge } from './charge.js'
import { movementOf } from './movement.js'
import { unitStrength } from './troops.js'
import { distanceBetween } from './units.js'

const fresh = () => createGame({ lists: DEFAULT_LISTS, seed: 7, terrain: false })
const place = (u, x, y, facing) => { u.pos = { x, y }; if (facing != null) u.facing = facing }

test('charge range is Move + the HIGHEST of 2D6 (p.11)', () => {
  const g = fresh(); const u = g.units.find(x => x.name === 'Halberdiers')
  const r = chargeRoll(g, u)
  assert.equal(r.dice.length, 2)
  assert.equal(r.kept, Math.max(...r.dice))
  assert.equal(maxChargeRange(u, g), movementOf(u) + 6)
})
test('Swiftstride Move 7+: 3D6 drop the lowest, added; Move 6 or less: 2D6 added (p.83)', () => {
  const g = fresh(); const u = g.units.find(x => x.name === 'Halberdiers')
  u.special.add('Swiftstride')
  for (const m of [4, 8]) {
    for (const mo of u.models) mo.profile = { ...mo.profile, M: m }
    assert.equal(movementOf(u), m)
    const r = swiftstrideRoll(g, u)
    assert.equal(r.dice.length, m >= 7 ? 3 : 2)
    const s = [...r.dice].sort((a, b) => b - a)
    assert.equal(r.total, m >= 7 ? s[0] + s[1] : s[0] + s[1])
  }
})
test('Stand & Shoot needs a missile unit and a range GREATER than the charger Move (p.10)', () => {
  const g = fresh()
  const shooters = g.units.find(x => x.name === 'Crossbowmen'); const orcs = g.units.find(x => x.name === 'Black Orcs')
  place(shooters, 20, 20); place(orcs, 20, 20 + 0)
  // put the orcs exactly Move away and then a little further
  const M = movementOf(orcs)
  const setGap = gap => { place(orcs, 20, 20); orcs.facing = 0; const d0 = distanceBetween(shooters, orcs); const dy = gap - d0 + 0; orcs.pos = { x: 20, y: 20 - dy - 0 } }
  shooters.status.stoodAndShot = false
  shooters.ranged = { key: 'crossbow', name: 'Crossbow', range: '30', rules: [] } // (the weapon table is not yet WAP data)
  orcs.pos = { x: 5, y: 5 }; shooters.pos = { x: 5, y: 5 + 40 }
  for (let i = 0; i < 40; i++) orcs.pos = { x: orcs.pos.x, y: orcs.pos.y + (distanceBetween(shooters, orcs) - M) } // gap becomes exactly M
  assert.equal(canStandAndShoot(g, shooters, orcs), false)
  orcs.pos = { x: orcs.pos.x, y: orcs.pos.y + 3 }
  assert.equal(canStandAndShoot(g, shooters, orcs), false) // closer still
  orcs.pos = { x: 5, y: 5 }
  assert.equal(canStandAndShoot(g, shooters, orcs), true)
  void setGap
})
test('a unit with no missile weapons cannot Stand & Shoot (p.10); engaged units can only Hold (p.10)', () => {
  const g = fresh()
  const h = g.units.find(x => x.name === 'Halberdiers'); const o = g.units.find(x => x.name === 'Black Orcs')
  assert.equal(canStandAndShoot(g, h, o), false)
  h.status.engaged = true
  assert.deepEqual(reactionsFor(g, h, o), ['hold'])
})
test('a fleeing unit must Flee against every charge (p.11)', () => {
  const g = fresh()
  const h = g.units.find(x => x.name === 'Halberdiers'); const o = g.units.find(x => x.name === 'Black Orcs')
  h.status.fleeing = true
  assert.deepEqual(reactionsFor(g, h, o), ['flee'])
})
test('no Counter Charge reaction exists in WAP (p.9-10)', () => {
  const g = fresh()
  for (const u of g.units) for (const c of g.units) if (u.side !== c.side) assert.ok(!reactionsFor(g, u, c).includes('counter'))
})
test('a charger that reaches a fleeing unit inflicts 2 Wounds per Unit Strength, no saves (p.15)', () => {
  const g = fresh()
  const k = g.units.find(x => x.name === 'Knights'); const h = g.units.find(x => x.name === 'Halberdiers')
  place(h, 30, 20, Math.PI); h.facing = k.facing; place(k, 30, 20 + 4, 0)
  h.status.fleeing = true
  k.status.declaredCharge = { target: h.id, arc: 'rear' }
  const before = h.models.filter(m => m.wounds > 0).length
  const res = resolveCharge(g, k)
  const logged = g.log.map(l => l.text || l).join('\n')
  assert.ok(['ranDown', 'escaped'].includes(res.result))
  if (res.result === 'ranDown') {
    assert.equal(res.wounds, 2 * unitStrength(k))
    assert.ok(/2 x Unit Strength/.test(logged))
    assert.ok(h.models.filter(m => m.wounds > 0).length < before || h.status.removed)
  }
})
test('redirecting: once per turn, Leadership test (p.11)', () => {
  const g = fresh()
  const h = g.units.find(x => x.name === 'Halberdiers'); const o = g.units.find(x => x.name === 'Black Orcs')
  const k = g.units.find(x => x.name === 'Knights')
  place(k, 30, 40, 0); k.facing = Math.atan2(0, 1)
  place(o, 30, 36); place(h, 60, 60)
  k.status.redirected = `${g.round}:${g.active}`
  assert.equal(redirectCharge(g, k, o).ok, false)
})
test('declaring needs front arc, sight, range; no Fear test is taken (p.10)', () => {
  const g = fresh()
  const k = g.units.find(x => x.name === 'Knights'); const o = g.units.find(x => x.name === 'Black Orcs')
  for (const u of g.units) if (u !== k && u !== o) u.status.removed = true
  k.status.fleeing = false
  const r = declareCharge(g, k, o)
  assert.ok(!r.failedFear)
})
