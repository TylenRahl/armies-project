// A bolt thrower's bolt (rules/warMachines.js boltThrower) tells the table which models it slew: the casualties, taken from the back
// ranks (view/shotFx.js carries them on the bolt), with the places they stood.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { boltThrower } from './warMachines.js'
import { alive, modelSlots } from './units.js'

test('a bolt that slays models reports them, one rank each, from where they stood, back rank first', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  g.round = 1; g.active = 0; g.phase = 'shooting'; g.sub = 'shoot'
  for (const u of g.units) u.placed = false
  const gun = g.units.find(x => x.name === 'Great Cannon' && x.side === 0)
  const foe = g.units.find(x => x.name === 'Orc Warriors' && x.side === 1)
  gun.placed = true; gun.pos = { x: 30, y: 40 }; gun.facing = -Math.PI / 2
  foe.placed = true; foe.pos = { x: 30, y: 20 }; foe.facing = Math.PI / 2
  g.rng = () => 0.999 // every die a 6: it hits, wounds and kills
  const events = []
  g.onShot = e => events.push(e)
  const before = alive(foe).length
  const rankOf = new Map(modelSlots(foe).map(q => [q.model, q.rank]))
  const lastRank = Math.max(...rankOf.values())
  boltThrower(g, gun, foe, { name: 'Reaper bolt', kind: 'bolt', key: 'bolt thrower', S: 6, bs: 4, mw: null }, { sees: true, visibleFraction: 1 })
  const ev = events.find(e => e.kind === 'pierce')
  assert.ok(ev, 'a pierce event')
  assert.ok(!ev.missed)
  assert.ok(ev.slain.length >= 1 && ev.slain.length === before - alive(foe).length, `${ev.slain.length} slain, ${before - alive(foe).length} lost`)
  for (const s of ev.slain) { assert.ok(s.model && s.from && s.unitId === foe.id); assert.ok(Number.isFinite(s.from.x)) }
  // each rank hit lost its model in order, and the first to fall was taken from the BACK rank (casualties come from the back)
  assert.equal(rankOf.get(ev.slain[0].model), lastRank)
  assert.deepEqual(ev.slain.map(s => s.rank), [...Array(ev.slain.length).keys()])
})

test('a miss is told to the table as a missed bolt, not a volley', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  g.round = 1; g.active = 0; g.phase = 'shooting'; g.sub = 'shoot'
  for (const u of g.units) u.placed = false
  const gun = g.units.find(x => x.name === 'Great Cannon' && x.side === 0)
  const foe = g.units.find(x => x.name === 'Orc Warriors' && x.side === 1)
  gun.placed = true; gun.pos = { x: 30, y: 40 }; gun.facing = -Math.PI / 2
  foe.placed = true; foe.pos = { x: 30, y: 20 }; foe.facing = Math.PI / 2
  g.rng = () => 0 // every die a 1
  const events = []
  g.onShot = e => events.push(e)
  boltThrower(g, gun, foe, { name: 'Reaper bolt', kind: 'bolt', key: 'bolt thrower', S: 6, bs: 4, mw: null }, { sees: true, visibleFraction: 1 })
  assert.equal(events.length, 1)
  assert.equal(events[0].kind, 'pierce'); assert.equal(events[0].missed, true)
})
