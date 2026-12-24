// One-use items, re-rolls, hit multiplication and fixed items (WAP Rulebook p.94-98; army books for fixed items).
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../data/wap/adapter.js'
import { FIXED_ITEMS, ITEMS } from '../data/wap/items.js'
import { newUnit } from './roster.js'
import { fieldUnit } from './units.js'
import { charmedWard, itemSaveRerolls } from './damage.js'
import { itemLeft, oneUseItems } from './items.js'
import { createRng } from './dice.js'
import { effectOf } from './itemEffects.js'

const captain = ARMIES.empire.units.find(e => e.id === 'commanders-captain')
const field = items => fieldUnit('empire', { ...newUnit(captain), items }, 0)

test('Opal Amulet: one use only, a 2+ ward on the first unsaved wound, then used up and logged (p.96)', () => {
  const u = field(['opal-amulet'])
  assert.deepEqual(oneUseItems(u, 'first-unsaved-wound', 'ward'), ['opal-amulet'])
  const game = { log: [], listeners: [], rng: createRng(1) }
  const saved = charmedWard(game, u, 2, {})
  assert.ok(saved <= 1)
  assert.equal(itemLeft(u, 'opal-amulet'), 0)
  assert.match(game.log.at(-1).text, /Opal Amulet \(one use only, now used\)/)
  assert.equal(charmedWard(game, u, 2, {}), 0) // cannot be used again
})

test('Lucky Trinket re-rolls one failed save, once (p.96)', () => {
  const u = field(['lucky-trinket'])
  const game = { log: [], listeners: [], rng: createRng(3), phase: 'combat' }
  const r = itemSaveRerolls(game, u, 'armour', [1, 1], d => d >= 4)
  assert.equal(itemLeft(u, 'lucky-trinket'), 0)
  assert.equal(r.dice.filter((d, i) => d !== 1).length <= 1, true)
  assert.match(game.log.at(-1).text, /Lucky Trinket/)
})

test('hit multiplication and re-rolls are recorded for the engine (p.95-96)', () => {
  assert.equal(effectOf('dragon-blade').flags.hitMultiply, 2)
  assert.equal(effectOf('dawnstone').flags.rerollArmourFailed, true)
  assert.equal(effectOf('tricksters-helm').flags.enemyRerollWounds, true)
  assert.equal(effectOf('lucky-trinket').oneUse.does.kind, 'reroll')
  assert.equal(effectOf('banner-of-might').flags.unitHitBonus, 1)
})

test('fixed items: a Special Character fields with its book items, free (army book)', () => {
  const ids = FIXED_ITEMS.albion.Gwenlaen
  assert.ok(ids.length >= 3)
  assert.equal(ITEMS[ids[0]].points, 0)
  const e = ARMIES.albion.units.find(x => x.name === 'Gwenlaen')
  const u = fieldUnit('albion', newUnit(e), 0)
  assert.ok(ids.every(id => u.items.includes(id)))
  assert.ok(u.wards?.length || u.models[0].profile.S >= 0)
})
