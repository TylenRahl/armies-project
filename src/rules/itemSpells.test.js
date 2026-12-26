// The special characters' own item spells (data/wap/itemSpells.js), resolved through rules/spellEffects.js runEffect.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { runEffect } from './spellEffects.js'
import { ITEM_SPELLS } from '../data/wap/itemSpells.js'
import { effectOf } from './itemEffects.js'

const sp = id => ITEM_SPELLS.find(s => s.id === `item-${id}`)
const cast = async (id, seed = 3) => {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  for (const u of g.units) { u.placed = true; u.pos = { x: 20 + 3 * u.id, y: 20 } }
  const caster = g.units.find(u => u.side === 1); const target = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  const before = target.models.filter(m => m.wounds > 0).length
  await runEffect(g, caster, target, sp(id).effect, { spell: sp(id) })
  return { text: g.log.map(l => l.text).join('\n'), lost: before - target.models.filter(m => m.wounds > 0).length }
}

test('the four new item spells are bound to their items', () => {
  assert.equal(effectOf('fixed:chaos-daemons:voice-of-excess:staff-of-excess').bound.spell, 'item-staff-of-excess')
  assert.equal(effectOf('fixed:ratmen:plague-lord:bubonic-sceptre').bound.power, 8)
  assert.equal(effectOf('fixed:ratmen:plague-prophet:the-liber-bubonicus').bound.power, 9)
  assert.equal(effectOf('fixed:orcs-goblins:cave-king:cave-kings-prodder').bound.spell, 'item-cave-kings-prodder')
})

test('Staff of Excess: 2D6 Wounds with saves; Bubonic Sceptre: a D6 a model; Liber Bubonicus: its table; the Prodder: D3 Strength 6 hits', async () => {
  const a = await cast('staff-of-excess'); assert.match(a.text, /Staff of Excess: \d+D6|Staff of Excess: 2D6/); assert.ok(a.lost > 0)
  const b = await cast('bubonic-sceptre'); assert.match(b.text, /a D6 for each of 30 models in Halberdiers, each 6 a wound/)
  const c = await cast('liber-bubonicus'); assert.match(c.text, /Liber Bubonicus: D6 = \d — /)
  const d = await cast('cave-kings-prodder'); assert.match(d.text, /Strength 6 hit/)
})

test('the Storm Daemon: an artillery dice of Strength 5 Lightning hits, or its misfire chart; the Sunstaff: the caster\'s own augment', async () => {
  let fired = false; let misfire = false
  for (let seed = 1; seed < 30 && !(fired && misfire); seed++) {
    const r = await cast('storm-daemon', seed)
    if (/Lightning Attacks on Halberdiers/.test(r.text)) fired = true
    if (/MISFIRE — D6/.test(r.text)) misfire = true
  }
  assert.ok(fired && misfire)
  const g = createGame({ lists: DEFAULT_LISTS, seed: 2, terrain: false })
  const c = g.units.find(u => u.side === 0 && u.name === 'Halberdiers'); const S0 = c.models[0].profile.S
  await runEffect(g, c, c, sp('sunstaff').effect, { spell: sp('sunstaff') })
  assert.equal(c.models[0].profile.S, S0 + 3); assert.ok(c.special.has('Flaming Attacks')); assert.equal(c.status.tempAttackFlags.hitsOn, 2)
})

test('the Royal Sceptre of Elvenholm: a Strength 5 Flaming hit on every enemy model in base contact', async () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 4, terrain: false })
  const c = g.units.find(u => u.side === 1 && /Warboss/.test(u.name)); const h = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  c.engagedWith = { [h.id]: 'front' }; h.engagedWith = { [c.id]: 'front' }
  await runEffect(g, c, c, sp('royal-sceptre-of-elvenholm').effect, { spell: sp('royal-sceptre-of-elvenholm') })
  assert.match(g.log.map(l => l.text).join('\n'), /Royal Sceptre of Elvenholm: \d models? of Halberdiers in base contact — Strength 5 hit/)
})

test('the Armour of the Founder: a Wizard whose unit is engaged with its bearer casts nothing', async () => {
  const { castable } = await import('./magic.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  const wiz = g.units.find(u => u.side === 1 && u.wizard); const foe = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  for (const u of g.units) u.placed = true
  const before = castable(g, wiz).length
  foe.items = [...(foe.items || []), 'fixed:empire:blacksmith-champion:armour-of-the-founder']
  const h = g.units.find(u => u.id === wiz.status.joinedTo) || wiz
  h.engagedWith = { [foe.id]: 'front' }; foe.engagedWith = { [h.id]: 'front' }
  if (before) assert.equal(castable(g, wiz).length, 0)
})
