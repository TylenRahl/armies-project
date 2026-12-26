// Beastmen Brayherds: Primal Fury, Herdstone, Drunken, Lore of Beasts, items.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS, MORE_LISTS } from './testLists.js'
import { createGame } from './game.js'
import { fieldUnit, hasRule } from './units.js'
import { unitByNames, checkList, findEntry, itemChoices } from './roster.js'
import { equip, saveFor, meleeWeaponOf } from './damage.js'
import { primalFury, inPrimalFury, herdstoneController, dtp, drunken } from './beastmen.js'
import { swapChoices, generateSpells } from './magic.js'

const B = 'beastmen-brayherds'
const field = (id, n, opts = {}, side = 0) => { const u = fieldUnit(B, unitByNames(B, id, n, opts), side); equip(u); return u }
const empty = seed => { const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false }); for (const u of g.units) u.placed = false; return g }

test('Primal Fury: a Leadership test when its combat is chosen; Foe Render AP -2 while it lasts', () => {
  const g = empty(1)
  g.phase = 'combat'; g.round = 2; g.active = 0
  const lord = field('beastlord', 1)
  for (let i = 0; i < 20 && !inPrimalFury(g, lord); i++) { lord.status.furyTested = null; primalFury(g, lord) }
  assert.ok(inPrimalFury(g, lord))
  if (hasRule(lord, 'Foe Render')) assert.equal(meleeWeaponOf(lord).ap, -2)
})

test('the Herdstone: placed as terrain; held by the closest unit of Unit Strength 5+', () => {
  const list = MORE_LISTS.find(l => l.army === B)
  const g = createGame({ lists: [list, DEFAULT_LISTS[0]], seed: 3 })
  const f = g.terrain.find(t => t.kind === 'herdstone')
  assert.ok(f, 'a Herdstone on the table')
  assert.ok(!g.units.some(u => u.entryId === 'herdstone'))
  const gors = g.units.find(u => u.entryId === 'beast-herds')
  Object.assign(gors, { placed: true, pos: { x: f.at.x, y: f.at.y + 4 }, facing: -Math.PI / 2 })
  assert.equal(herdstoneController(g, f, dtp), gors)
})

test('Drunken: a D6 at the Start of Turn for Centaur Beasts not Frenzied', () => {
  const g = empty(4)
  const c = field('centaur-beast-herds', 5)
  Object.assign(c, { placed: true, pos: { x: 30, y: 30 } }); g.units.push(c)
  drunken(g, 0)
  assert.match(g.log.map(l => l.text).join('\n'), /Drunken: D6 = \d/)
})

test('Lore of Beasts swap; Chaos Mutations within their allowance', () => {
  const g = empty(5)
  const s = field('herd-shaman', 1, { lore: 'elementalism', options: ['Wizard'] })
  generateSpells(g, s)
  assert.ok(swapChoices(s).some(x => x.slug === 'mantle-of-the-brute'))
  const e = findEntry(B, 'beastlord')
  assert.ok(itemChoices(B, e, unitByNames(B, 'beastlord', 1, { command: ['General'] })).some(c => c.id === 'uncanny-senses' && !c.why))
  const l = { name: 't', army: B, points: 2000, units: [unitByNames(B, 'beastlord', 1, { command: ['General'], items: ['slug-skin', 'uncanny-senses'] })] }
  assert.ok(checkList(l).problems.some(p => /Chaos Mutations, over/.test(p)))
  const hc = field('wargor', 1, { items: ['heavy-chaos-armour'] })
  assert.equal(saveFor(hc, {}).ward, 5)
})
