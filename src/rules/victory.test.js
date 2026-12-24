import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { score, resultChart, simpleResult, unitBracket, concede } from './victory.js'

const mk = () => createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
const placeAll = g => { for (const u of g.units) { u.placed = true; u.cost = 100 } }

test('percentage chart, p.86 (2500 points, 500 difference = 20% = Marginal)', () => {
  const g = mk(); g.battleSize = 2500
  const r = resultChart(g, [1000, 1500])
  assert.equal(r.label, 'Marginal Victory'); assert.equal(r.winner, 1); assert.equal(r.pct, 20)
  assert.equal(resultChart(g, [1000, 1200]).label, 'Draw')
  assert.equal(resultChart(g, [0, 625]).label, 'Solid Victory')
  assert.equal(resultChart(g, [0, 1250]).label, 'Massacre!')
})
test('simple rule, p.86: 100 more wins, twice as many is crushing', () => {
  assert.deepEqual(simpleResult([300, 150], [false, false]), { winner: 0, crushing: true })
  assert.deepEqual(simpleResult([300, 250], [false, false]), { winner: null, crushing: false })
  assert.equal(simpleResult([10, 0], [false, true]).winner, 0)
})
test('brackets: dead 100%, shattered 75%, decimated and broken 50%', () => {
  const g = mk(); placeAll(g)
  const u = g.units.find(x => !(x.troopType || []).includes('Character') && x.models.length >= 4)
  assert.equal(unitBracket(u), null)
  u.status.fleeing = true
  assert.equal(unitBracket(u).pct, 0.5) // broken: fleeing, over half left
  u.models.slice(Math.floor(u.models.length / 2)).forEach(m => { m.wounds = 0 })
  assert.equal(unitBracket(u).pct, 0.75) // shattered
  u.status.fleeing = false
  assert.equal(unitBracket(u).pct, 0.5) // decimated
  u.status.removed = true
  assert.equal(unitBracket(u).pct, 1)
})
test('the King is Dead +100, seized standards 25 and BSB 100', () => {
  const g = mk(); placeAll(g)
  const gen = g.units.find(u => u.side === 0 && u.isGeneral)
  gen.status.removed = true
  g.trophies = [[], [{ name: 'x', value: 25 }]]
  g.trophies[1].push({ name: 'bsb', value: 100, bsb: true })
  const { vp, parts } = score(g)
  assert.equal(parts[1].general, 100)
  assert.equal(vp[1] >= 100, true)
  const s = score(g); assert.equal(s.parts[1].standards, 125)
})
test('concession is a Massacre', () => {
  const g = mk(); placeAll(g)
  const r = concede(g, 0)
  assert.equal(r.winner, 1); assert.equal(r.chart.label, 'Massacre!')
})
test('p.86: a wounded fleeing character with full Unit Strength scores a flat 50%, not Shattered', () => {
  const g = mk(); placeAll(g)
  const u = g.units.find(x => (x.troopType || []).includes('Character') && x.models.length === 1)
  u.models[0].startW = 4; u.models[0].wounds = 2
  u.status.fleeing = true
  const b = unitBracket(u)
  assert.equal(b.pct, 0.5); assert.equal(b.label, 'wounded')
})
