// Characters: joining, shooting at them, leaving, Make Way. WAP Rulebook p.61-64 (page numbers as printed in the extract).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { canJoin, join, canLeave, joinedOf, troopJoinProblem } from './joining.js'
import { rankAndFile, allocateMissileHits, allocateTemplateHits, separateTargetHits, loneLookOut, routeHits } from './characterHits.js'
import { makeWay } from './combat.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 7, terrain: false })
  const by = n => g.units.find(u => u.name === n && u.side === 0)
  for (const u of g.units) { u.placed = true; u.pos = { x: 20, y: 20 }; u.facing = 0 }
  return { g, by }
}

test('p.61: a character cannot join a unit of higher Unit Strength than his own; Infantry, Cavalry and monstrous types only', () => {
  const { g, by } = fresh()
  const cap = by('Captain')
  assert.equal(canJoin(g, cap, by('Halberdiers'), { deploying: true }).ok, true)
  const r = canJoin(g, cap, by('Knights'), { deploying: true })
  assert.equal(r.ok, false)
  assert.match(r.reason, /higher Unit Strength/)
  assert.equal(canJoin(g, cap, by('Great Cannon'), { deploying: true }).ok, false) // war machine
  assert.ok(troopJoinProblem(cap, by('Great Cannon')))
  // the mounted General counts as Cavalry (Unit Strength 2): he may join Knights and infantry
  assert.equal(canJoin(g, by('General'), by('Knights'), { deploying: true }).ok, true)
  assert.equal(canJoin(g, by('General'), by('Halberdiers'), { deploying: true }).ok, true)
})

test('p.61: not a unit that is in combat or fleeing', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); h.status.fleeing = true
  assert.equal(canJoin(g, by('Captain'), h, { deploying: true }).ok, false)
  h.status.fleeing = false; h.status.engaged = true
  assert.equal(canJoin(g, by('Captain'), h, { deploying: true }).ok, false)
})

test('p.64: a character cannot leave on the turn he joined, nor from a unit that made a failed charge', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  g.round = 1; g.active = 0
  assert.equal(join(g, cap, h, { deploying: true }).ok, true)
  assert.equal(canLeave(g, cap).ok, true)
  cap.status.joinedOn = '1:0'
  assert.equal(canLeave(g, cap).ok, false)
  cap.status.joinedOn = '0:0'
  h.status.chargeFailed = true
  assert.match(canLeave(g, cap).reason, /failed charge/)
})

test('p.63: five or more rank and file: every missile hit goes on the unit', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  join(g, cap, h, { deploying: true })
  assert.ok(rankAndFile(h) >= 5)
  assert.deepEqual(allocateMissileHits(g, h, 6).map(p => [p.unit.name, p.hits]), [['Halberdiers', 6]])
})

test('p.63: fewer than five rank and file: hits spread evenly, one on each model before a second', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  join(g, cap, h, { deploying: true })
  let k = 0
  for (const m of h.models) if (m.role === 'rank' && ++k > 4) m.wounds = 0
  assert.equal(rankAndFile(h), 4)
  const models = h.models.filter(m => m.wounds > 0).length
  const per = models + 1
  const out = allocateMissileHits(g, h, per) // exactly one on each model
  assert.equal(out.find(p => p.unit === cap).hits, 1)
  assert.equal(out.find(p => p.unit === h).hits, models)
  const few = allocateMissileHits(g, h, 2) // fewer hits than models: the rank and file take them first
  assert.equal(few.find(p => p.unit === cap).hits, 0)
  assert.equal(allocateMissileHits(g, h, 2 * per).find(p => p.unit === cap).hits, 2)
})

test('p.63: a character of higher Unit Strength shot separately: D6 per hit, 4+ goes to the unit (rolls are logged)', () => {
  const { g, by } = fresh()
  const r = separateTargetHits(g, by('Captain'), by('Halberdiers'), 12)
  assert.equal(r.rolls.length, 12)
  assert.equal(r.toUnit, r.rolls.filter(x => x >= 4).length)
  assert.equal(r.toChar + r.toUnit, 12)
  assert.ok(g.log.some(l => /Look Out, Sir/.test(l.text || l.msg || JSON.stringify(l))))
})

test('p.63 Look Out, Sir!: template hits on a same-type character pass to a comrade automatically (5+ rank and file left)', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  join(g, cap, h, { deploying: true })
  const out = allocateTemplateHits(g, h, 40)
  assert.equal(out.find(p => p.unit === cap).hits, 0)
  assert.equal(out.reduce((a, p) => a + p.hits, 0), 40)
  // fewer than five rank and file (command included): the character can be hit
  let kept = 0
  for (const m of h.models) if (++kept > 3) m.wounds = 0
  const small = allocateTemplateHits(g, h, 200)
  assert.ok(small.find(p => p.unit === cap).hits > 0)
})

test('p.64: a lone character hit by a missile: D6 4+ passes the hit to a unit of 5+ rank and file of his type within 3"', () => {
  const { g, by } = fresh()
  const cap = by('Captain'); const h = by('Halberdiers')
  h.pos = { x: 20, y: 20 }; cap.pos = { x: 20, y: 20 } // touching
  const out = loneLookOut(g, cap, 20)
  assert.equal(out[0].unit, cap)
  assert.equal(out[0].hits + out[1].hits, 20)
  assert.ok(out[1].hits > 0 && out[1].unit.name === 'Halberdiers')
  // no friendly unit near: no roll, every hit on him
  for (const u of g.units) if (u !== cap) u.pos = { x: 60, y: 60 }
  assert.deepEqual(loneLookOut(g, cap, 5).map(p => p.hits), [5])
  assert.equal(routeHits(g, cap, 3, { template: true }), null) // templates: no roll for a lone character
})

test('p.63: Make Way! does nothing when no unit is in combat', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); join(g, by('Captain'), h, { deploying: true })
  assert.deepEqual(makeWay(g, [h]), [])
  assert.equal(joinedOf(h).length, 1)
})
