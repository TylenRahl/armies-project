import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deployZone, inZone } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { SCENARIOS, scenarioFirstTurn, endOfRoundEnds, fortitude, breakingPoint, hasBroken, pointInConvex } from './scenarios.js'
import { checkVictory } from './victory.js'

const mk = (scenario, seed = 5) => createGame({ lists: DEFAULT_LISTS, seed, terrain: false, scenario })

test('six scenarios, Battleline is the default and keeps the 12" strip (p.87)', () => {
  assert.equal(Object.keys(SCENARIOS).length, 6)
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  assert.equal(g.scenario.id, 'battleline'); assert.equal(g.rounds, 6)
  assert.deepEqual(deployZone(g, 0).map(p => p.y), [36, 36, 48, 48])
})
test('Blood and Glory zone: 9" from centre line and narrow edges (p.88)', () => {
  const g = mk('blood-and-glory'); const z = deployZone(g, 0)
  assert.ok(pointInConvex({ x: 9, y: 33 }, z)); assert.ok(!pointInConvex({ x: 8, y: 40 }, z)); assert.ok(!pointInConvex({ x: 30, y: 32 }, z))
})
test('Battle for the Pass: down the length, 12" from the centre line (p.88)', () => {
  const g = mk('battle-for-the-pass'); assert.ok(g.scenario.bottleneck)
  assert.ok(pointInConvex({ x: 24, y: 1 }, deployZone(g, 0))); assert.ok(!pointInConvex({ x: 25, y: 1 }, deployZone(g, 0)))
  assert.ok(pointInConvex({ x: 48, y: 1 }, deployZone(g, 1)))
})
test('Meeting Engagement: diagonal halves, 6" off the line, 1s are reserves (p.89)', () => {
  const g = mk('meeting-engagement')
  const z = deployZone(g, 0)
  assert.ok(pointInConvex({ x: 1, y: 47 }, z)); assert.ok(!pointInConvex({ x: 36, y: 24 }, z)); assert.ok(!pointInConvex({ x: 70, y: 5 }, z))
  assert.ok(g.log.some(l => /Meeting Engagement/.test(l.text) && /rolls D6/.test(l.text)))
  for (const u of g.units.filter(x => x.reserve)) assert.ok(u.status.scenarioReserve)
})
test('Dawn Attack: the winner deploys everything first; per-unit zone from a logged D6 (p.88)', () => {
  const g = mk('dawn-attack')
  const w = g.scenario.firstDeployer
  assert.equal(g.deploy.turn, w); assert.equal(g.deploy.armyFirst, w)
  const u = g.units.find(x => x.side === w)
  const z = deployZone(g, w, u)
  assert.ok(z.length >= 4); assert.ok(g.log.some(l => /Dawn Attack.*D6 = \d/.test(l.text)))
  assert.equal(g.deploy.rolls[u.id].kind === 'centre' ? z[0].x : 18, 18)
})
test('Dawn Attack first-turn choice (p.88) is rolled and logged', () => {
  const g = mk('dawn-attack'); const r = scenarioFirstTurn(g)
  assert.ok(r.chooser === 0 || r.chooser === 1); assert.equal(r.roll === 6, r.chooser === 1 - g.scenario.firstDeployer)
})
test('Watchtower: tower at the centre, the non-controller deploys and goes first (p.89)', () => {
  const g = mk('watchtower')
  const t = g.terrain.find(f => f.watchtower); assert.ok(t); assert.deepEqual(t.at, { x: 36, y: 24 })
  assert.equal(g.deploy.turn, 1 - g.scenario.controller)
  assert.equal(scenarioFirstTurn(g).side, 1 - g.scenario.controller)
  assert.equal(g.rounds, 9)
  const gu = g.units.find(u => u.id === g.scenario.garrison)
  if (gu) { assert.equal(gu.side, g.scenario.controller); assert.ok(gu.models.length <= 20) }
})
test('Watchtower length: from turn 4, D6 + turn of 10 or more ends it (p.89)', () => {
  const g = mk('watchtower'); g.round = 3; assert.equal(endOfRoundEnds(g), false)
  g.round = 9; assert.equal(endOfRoundEnds(g), true) // 9 + at least 1
  g.round = 4; const before = g.log.length; endOfRoundEnds(g); assert.ok(g.log.length > before)
})
test('Blood and Glory: breaking point and fortitude, army breaks end the game (p.88)', () => {
  const g = mk('blood-and-glory')
  for (const u of g.units) { u.placed = true; u.cost = 500 }
  assert.equal(breakingPoint(g, 0), Math.max(1, Math.ceil(g.units.filter(u => u.side === 0).length * 500 / 1000)))
  g.scenario.breaking = [fortitude(g, 0), 0]
  assert.ok(hasBroken(g, 0))
  const r = checkVictory(g)
  assert.ok(r); assert.equal(r.winner, 1)
})
test('inZone follows the scenario zone', () => {
  const g = mk('blood-and-glory'); const u = g.units.find(x => x.side === 0)
  u.pos = { x: 36, y: 44 }; u.facing = -Math.PI / 2; assert.equal(inZone(g, u), true)
  u.pos = { x: 2, y: 44 }; assert.equal(inZone(g, u), false)
})
