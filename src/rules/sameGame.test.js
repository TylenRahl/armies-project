// Online play runs the same battle in two copies of the game and sends only the players' choices, so the same
// options must build the same battle in both: the same unit ids, terrain and dice. These tests build the battle
// twice in one page (as a second copy would) with something else made in between.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { fieldUnit } from './units.js'
import { newUnit, findEntry } from './roster.js'

const opts = { lists: DEFAULT_LISTS, seed: 4242, terrain: true }
const snapshot = g => JSON.stringify({
  ids: g.units.map(u => [u.id, u.name, u.side]),
  terrain: (g.terrain || []).map(t => [t.id, t.kind, Math.round(t.at.x * 100), Math.round(t.at.y * 100)]),
  dice: g.rng.state()
})

test('the same options build the same battle, whatever was made in the page before', () => {
  const first = createGame(opts)
  // the army builder's stat preview fields units outside any battle (ui/unitStats.js)
  const l = DEFAULT_LISTS[0]
  fieldUnit(l.army, newUnit(findEntry(l.army, l.units[0].entryId)), 0)
  createGame({ ...opts, seed: 7 }) // the setup screen's map preview builds games too
  const second = createGame(opts)
  assert.equal(snapshot(second), snapshot(first))
  assert.equal(first.units[0].id, 'u1')
})

test('a unit fielded during the battle takes the next id of that battle', () => {
  const a = createGame(opts)
  const b = createGame(opts)
  const l = DEFAULT_LISTS[0]
  const extraA = fieldUnit(l.army, newUnit(findEntry(l.army, l.units[0].entryId)), 0, null, a)
  const extraB = fieldUnit(l.army, newUnit(findEntry(l.army, l.units[0].entryId)), 0, null, b)
  assert.equal(extraA.id, extraB.id)
  assert.equal(extraA.id, `u${a.units.length + 1}`)
})
