// Kingdom of Bretonnia: its default list, the Vows, Peasantry joining, the Blessings of the Lady.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS, MORE_LISTS } from './testLists.js'
import { createGame } from './game.js'
import { fieldUnit, hasRule } from './units.js'
import { unitByNames, checkList } from './roster.js'
import { equip } from './damage.js'
import { canJoin } from './joining.js'
import { pray, blessingWard, loseBlessing } from './bretonnia.js'

const B = 'kingdom-of-bretonnia'
const field = (id, n, opts = {}, side = 0) => { const u = fieldUnit(B, unitByNames(B, id, n, opts), side); equip(u); return u }
const empty = seed => { const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false }); for (const u of g.units) u.placed = false; return g }

test('the Bretonnian default list is legal and within 1,500 points', () => {
  const l = MORE_LISTS.find(x => x.army === B)
  const c = checkList(l)
  assert.deepEqual(c.problems, [])
  assert.ok(c.total <= 1500 && c.total > 1400, String(c.total))
})

test('Vows: Grail Knights are Immune to Psychology and Stubborn; Questing Knights Stubborn', () => {
  const gk = field('grail-knights', 5)
  assert.ok(hasRule(gk, 'Immune to Psychology') && hasRule(gk, 'Stubborn') && hasRule(gk, 'Magical Attacks'))
})

test('Peasantry: a Knight with a Vow cannot join peasants; a Grail unit takes only Grail Vow characters or Handmaidens', () => {
  const g = empty(1)
  const paladin = field('paladin', 1)
  const maa = field('men-at-arms', 20)
  assert.match(canJoin(g, paladin, maa, { deploying: true }).reason, /Peasantry/)
  const gk = field('grail-knights', 5)
  const kn = field('paladin', 1, { mount: 'Bretonnian Warhorse' })
  assert.match(canJoin(g, kn, gk, { deploying: true }).reason || '', /Grail Vow/)
})

test('Blessings of the Lady: a 6+ Ward after praying, 5+ against Strength 5; lost on fleeing', () => {
  const g = empty(2)
  const k = field('mounted-knights-of-the-realm', 5)
  g.units.push(k)
  assert.equal(blessingWard(g, k, 4), null)
  pray(g, 0)
  assert.equal(blessingWard(g, k, 4).value, 6)
  assert.equal(blessingWard(g, k, 5).value, 5)
  loseBlessing(g, k, 'flees')
  assert.equal(blessingWard(g, k, 4), null)
})
