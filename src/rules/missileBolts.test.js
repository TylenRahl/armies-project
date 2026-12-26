// A Magic Missile tells the table how many hits were rolled, so it can draw a bolt for each.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { spellHits } from './spells.js'

const field = side => { const u = fieldUnit('empire', unitByNames('empire', 'halberdiers', 20, {}), side); u.placed = true; u.side = side; equip(u); u.pos = { x: 30, y: 10 + side * 15 }; return u }
const setUp = category => {
  const a = field(0); const b = field(1); const told = []
  let s = 3
  const g = { units: [a, b], sides: [{ name: 'A' }, { name: 'B' }], active: 0, round: 1, phase: 'magic', rng: () => ((s = (s * 9301 + 49297) % 233280) / 233280), log: [], listeners: new Set(), effects: [], terrain: [], spellCategory: category, spellCaster: a, onMissiles: e => told.push(e) }
  setCurrentGame(g)
  return { g, b, told }
}
test('a Magic Missile with 7 hits asks for 7 bolts', () => {
  const { g, b, told } = setUp('Magic Missile')
  spellHits(g, b, 7, 4, 0, {})
  assert.deepEqual(told.map(e => e.hits), [7])
})
test('other spells ask for none', () => {
  const { g, b, told } = setUp('Hex')
  spellHits(g, b, 7, 4, 0, {})
  assert.equal(told.length, 0)
})
