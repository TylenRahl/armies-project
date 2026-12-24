// Buildings: WAP Rulebook p.78-81.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as B from './buildings.js'
import { createRng } from './dice.js'
import { terrainBlocks, terrainCover } from './terrain.js'

const box = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]
const bld = (id = 'b1', x = 10, y = 10) => ({ id, kind: 'building', at: { x: x + 2, y: y + 2 }, size: 4, poly: box(x, y, 4, 4) })
const mdl = (extra = {}) => ({ wounds: 1, role: 'rank', profile: { WS: 4, S: 4, T: 3, W: 1, I: 3, A: 1, Ld: 8, M: 4 }, ...extra })
let n = 0
const unit = (x, y, side = 0, extra = {}) => ({ id: 'u' + (++n), name: 'U' + n, side, troopType: ['Infantry'], pos: { x, y }, facing: 0, placed: true, formation: 'close', files: 5, base: { w: 1, d: 1 }, special: new Set(), models: Array.from({ length: 10 }, () => mdl()), status: {}, options: [], equipment: '', armour: '', ...extra })
const game = (terrain, units, seed = 1) => ({ terrain, units, effects: [], rng: createRng(seed), log: [], listeners: new Set(), round: 1, active: 0, phase: 'movement', sub: 'remaining' })

test('p.79 only infantry, war beasts and swarms garrison; one unit a building; not after marching', () => {
  const f = bld(); const u = unit(8, 11); const g = game([f], [u])
  assert.ok(B.canGarrison(g, u, f).ok)
  assert.ok(!B.canGarrison(g, unit(8, 11, 0, { troopType: ['Cavalry'] }), f).ok)
  assert.ok(!B.canGarrison(g, unit(8, 11, 0, { status: { marched: true } }), f).ok)
  B.garrison(g, u, f)
  assert.equal(f.garrison, u.id)
  assert.ok(!B.canGarrison(g, unit(8, 11), f).ok)
})
test('p.79 a garrison leaves only in Remaining Moves and not the turn it entered', () => {
  const f = bld(); const u = unit(8, 11); const g = game([f], [u]); B.garrison(g, u, f)
  assert.ok(!B.leaveBuilding(g, u).ok)
  g.round = 2
  g.sub = 'compulsory'; assert.ok(!B.leaveBuilding(g, u).ok)
  g.sub = 'remaining'; assert.ok(B.leaveBuilding(g, u).ok)
  assert.equal(f.garrison, null); assert.ok(u.status.noFurtherMove)
})
test('p.78 line of sight: 5 per floor, +5 per floor above the first', () => {
  assert.equal(B.buildingLos({ floors: 3 }), 15); assert.equal(B.modelLosOnFloor(1, 3), 11)
})
test('p.79 garrison sees through its own building; a target garrison is in hard cover', () => {
  const f = bld(); const u = unit(8, 11); const e = unit(30, 12, 1); const g = game([f], [u, e]); B.garrison(g, u, f)
  assert.ok(terrainBlocks(g, { x: 12, y: 12 }, { x: 30, y: 12 }, u, e) === null)
  assert.equal(terrainCover(g, e, u), -2)
})
test('p.79 five models per floor shoot; range from the building edge', () => {
  const f = bld(); f.floors = 2; const u = unit(8, 11); const g = game([f], [u]); B.garrison(g, u, f)
  assert.equal(B.garrisonShooters(g, u), 10)
  const e = unit(24, 12, 1); assert.equal(B.garrisonDistance(g, u, e), 8)
})
test('p.80 a garrison only Holds or Stands and Shoots', () => assert.deepEqual(B.garrisonReactions(['hold', 'stand', 'flee']), ['hold', 'stand']))
test('p.80 assault party is Unit Strength 10 of models, characters first', () => {
  const u = unit(0, 0, 0, { models: [...Array.from({ length: 14 }, () => mdl()), mdl({ role: 'character' })] })
  const p = B.assaultParty(u); assert.equal(p.length, 10); assert.equal(p[0].role, 'character')
})
test('p.79 one assault per building per phase; the second automatically fails; chariots cannot assault', () => {
  const f = bld(); const d = unit(10, 10, 1); const g = game([f], [d]); f.garrison = d.id; d.status.garrison = f.id
  const a1 = unit(5, 12); const a2 = unit(5, 14); g.units.push(a1, a2)
  const roll = { result: 12 }
  assert.equal(B.assaultCharge(g, a1, d, { M: 4, roll, failMove: 6, rollText: 'r' }).result, 'contact')
  assert.equal(B.assaultCharge(g, a2, d, { M: 4, roll, failMove: 6, rollText: 'r' }).result, 'failed')
  const ch = unit(5, 12, 0, { troopType: ['Chariots'] }); g.units.push(ch)
  assert.equal(B.assaultCharge(g, ch, d, { M: 4, roll, failMove: 6, rollText: 'r' }).result, 'failed')
})
test('p.80 an assault is fought with logged rolls; the attacker never rests inside, and it ends the assault', () => {
  const f = bld(); const d = unit(10, 10, 1); const g = game([f], [d]); f.garrison = d.id; d.status.garrison = f.id
  const a = unit(6, 12); g.units.push(a); g.phase = 'combat'; a.status.assaulting = f.id
  assert.equal(B.assaultsToFight(g).length, 1)
  const r = B.fightAssault(g, a, d)
  assert.ok(r.winner); assert.ok(g.log.some(l => /Assault, Initiative/.test(l.text || l.msg || JSON.stringify(l))))
  assert.ok(!a.status.assaulting || r.destroyed)
})
test('p.79 an assaulting unit that is charged abandons the assault, moved back 1"', () => {
  const f = bld(); const g = game([f], []); const a = unit(7, 12); a.status.assaulting = f.id; g.units.push(a)
  const x0 = a.pos.x; B.abandonAssault(g, a); assert.ok(a.pos.x < x0); assert.ok(!a.status.assaulting)
})
