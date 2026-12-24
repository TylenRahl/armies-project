// The common magic items, WAP Rulebook p.95-98: every one has its points, category and page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS, commonItems, ARMY_ITEM_COUNT, CATEGORIES } from './items.js'

test('there are 107 common items, each with points, category, page and an effect', () => {
  const all = commonItems()
  assert.equal(all.length, 107)
  for (const i of all) {
    assert.ok(Number.isInteger(i.points) && i.points > 0, i.name)
    assert.ok(CATEGORIES.includes(i.category), i.name)
    assert.ok(i.page >= 95 && i.page <= 98, i.name)
    assert.ok(i.effect?.kind, i.name)
    assert.match(i.source, /^WAP Rulebook p\.9[5-8]$/)
  }
})

test('spot-checked numbers from the pages', () => {
  const want = { 'relic-sword': [20, 'weapon', 95], 'dragon-blade': [70, 'weapon', 95], 'armour-of-destiny': [50, 'armour', 95],
    'charmed-shield': [5, 'armour', 96], 'talisman-of-preservation': [45, 'talisman', 96], 'opal-amulet': [15, 'talisman', 96],
    'channeling-staff': [40, 'arcane', 96], 'wand-of-jet': [20, 'arcane', 97], 'fozzriks-folding-fortress': [100, 'enchanted', 97],
    'ruby-ring-of-ruin': [35, 'enchanted', 97], 'battle-banner': [70, 'standard', 98], 'banner-of-eternal-flame': [10, 'standard', 98] }
  for (const [id, [pts, cat, page]] of Object.entries(want)) assert.deepEqual([ITEMS[id].points, ITEMS[id].category, ITEMS[id].page], [pts, cat, page], id)
})

test('structured effects and one-use flags', () => {
  assert.deepEqual(ITEMS['talisman-of-endurance'].effect, { kind: 'ward', save: 5 })
  assert.equal(ITEMS['opal-amulet'].oneUse, true)
  assert.equal(ITEMS['ruby-ring-of-ruin'].effect.power, 4)
  assert.equal(ITEMS['rod-of-power'].effect.kind, 'manual')
})

test('army items are parsed into the same shape', () => {
  assert.ok(ARMY_ITEM_COUNT.parsed > 1000)
  const it = ITEMS['empire:daemonslayer-blade']
  assert.equal(it.army, 'empire'); assert.equal(it.category, 'weapon'); assert.equal(it.points, 35)
  assert.match(it.source, /^WAP .* p\.6$/)
})
