// The badge a unit shows when the table is zoomed out (view/unitIcons.js unitBadge).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from '../rules/defaultLists.js'
import { createGame } from '../rules/game.js'
import { equip } from '../rules/damage.js'
import { unitBadge } from './unitIcons.js'

test('each unit\'s badge: its army-list slot, its kind of troops, and whether it shoots', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const of = name => { const u = g.units.find(x => x.name === name); equip(u); return unitBadge(u) }
  assert.deepEqual(of('Halberdiers'), { slot: 'CORE', kind: 'infantry', ranged: false })
  assert.deepEqual(of('Handgunners'), { slot: 'CORE', kind: 'infantry', ranged: true })
  assert.deepEqual(of('Knights'), { slot: 'SPECIAL', kind: 'cavalry', ranged: false })
  assert.deepEqual(of('Great Cannon'), { slot: 'SPECIAL', kind: 'machine', ranged: false })
  assert.deepEqual(of('Steam Tank'), { slot: 'RARE', kind: 'chariot', ranged: true })
  assert.deepEqual(of('Giant'), { slot: 'RARE', kind: 'monster', ranged: false })
  assert.equal(of('Orc Warboss').slot, 'HQ')
  assert.equal(of('Weirdboy').slot, 'HERO')
})
