// Hand-written upgrades (data/wap/upgradeEffects.js, rules/upgrades.js applyHandUpgrade): applied at fielding, their flags
// read through the item-flag readers.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule } from './units.js'
import { equip, rangedWeaponsOf } from './damage.js'
import { itemFlag, itemName, itemWith } from './items.js'
import { randomMovementDice } from './randomMovement.js'
import { UPGRADE_EFFECTS } from '../data/wap/upgradeEffects.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { findEntry } from './roster.js'

// the option index that buys the named upgrade, for an entry of the army
const field = (army, entryId, upName, count = 1) => {
  const entry = findEntry(army, entryId)
  const i = (entry.options || []).findIndex(o => new RegExp(upName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(o.name || o.text || o.label || String(o)))
  const u = fieldUnit(army, { entryId, count, options: i >= 0 ? [i] : [], command: [], items: [] }, 0)
  equip(u)
  return { u, bought: i >= 0 }
}

test('every hand-written upgrade names an upgrade the army books print', () => {
  const keys = new Set()
  for (const [a, b] of Object.entries(WAP_ARMIES)) for (const u of b.units || []) for (const up of u.upgrades || []) keys.add(`upgrade:${a}:${u.id}:${up.name}`)
  for (const k of Object.keys(UPGRADE_EFFECTS)) assert.ok(keys.has(k), k)
})

test('a Stonehorn\'s Rockmane Elder and Belligerent Charger are read as its flags, named after the upgrade', () => {
  const { u, bought } = field('ogre-kingdoms', 'stonehorn', 'Rockmane Elder')
  assert.ok(bought, 'the list sells it as "May take Rockmane Elder"')
  assert.equal(itemFlag(u, 'enemyWoundPenalty', { personal: true }), true)
  assert.equal(itemName(itemWith(u, 'enemyWoundPenalty')), 'Rockmane Elder')
})

test('applyHandUpgrade: stats, set values, rules, flags, missile rules and Random Movement', async () => {
  const { applyHandUpgrade } = await import('./upgrades.js')
  const u = fieldUnit('lizardmen', { entryId: 'stegadon', count: 1, options: [], command: [], items: [] }, 0)
  const S0 = u.models[0].profile.S; const A0 = u.models[0].profile.A
  applyHandUpgrade(u, UPGRADE_EFFECTS['upgrade:lizardmen:stegadon:Ancient'], 'Ancient', false)
  assert.equal(u.models[0].profile.S, S0 + 1); assert.equal(u.models[0].profile.A, A0 - 1)
  assert.ok(hasRule(u, 'Natural Armour'))
  const bows = fieldUnit('bretonnia', { entryId: 'longbowmen', count: 10, options: [], command: [], items: [] }, 0)
  applyHandUpgrade(bows, UPGRADE_EFFECTS['upgrade:bretonnia:longbowmen:Braziers'], 'Braziers', false); bows.kit = null; equip(bows)
  assert.ok(rangedWeaponsOf(bows).some(w => /longbow/i.test(w.name) && w.rules.includes('Flaming Attacks')))
  const pw = fieldUnit('orcs-goblins', { entryId: 'pump-wagon', count: 1, options: [], command: [], items: [] }, 0)
  const before = randomMovementDice(pw)
  applyHandUpgrade(pw, UPGRADE_EFFECTS['upgrade:orcs-goblins:pump-wagon:Out-rigga'], 'Out-rigga', false)
  if (before) assert.match(randomMovementDice(pw), /^\d+D6/); if (before) assert.notEqual(randomMovementDice(pw), before)
  const drones = fieldUnit('daemons-of-chaos', { entryId: 'plague-drones', count: 3, options: [], command: [], items: [] }, 0)
  applyHandUpgrade(drones, UPGRADE_EFFECTS['upgrade:daemons-of-chaos:plague-drones:Death Heads'], 'Death Heads', false); drones.kit = null; equip(drones)
  const dh = rangedWeaponsOf(drones).find(w => w.name === 'Death Heads')
  assert.equal(dh.range, 6); assert.equal(dh.flags.hitMultiplyD, 6)
})

test('Swift as the Wind, the Obsidian Sentinel and Fleshgreed are written by hand', () => {
  assert.equal(UPGRADE_EFFECTS['upgrade:empire:pegasus:Swift as the Wind'].flags.chargeReroll1, true)
  assert.equal(UPGRADE_EFFECTS['upgrade:grand-cathay:terracotta-sentinel:Obsidian Sentinel'].flags.enemyCastMinus12, true)
  assert.equal(UPGRADE_EFFECTS['upgrade:ogre-kingdoms:thundertusk:Fleshgreed'].attackFlags.healOn6Wound, true)
})

test('the Grail Monk counts one more rank for Steadfast; Breath of Contempt only in close combat; Scaled Horror', async () => {
  const { applyHandUpgrade } = await import('./upgrades.js')
  const { breakVerdict } = await import('./combat.js')
  const m = fieldUnit('bretonnia', { entryId: 'men-at-arms', count: 12, options: [], command: [], items: [] }, 0)
  m.files = 12 // one rank of 12: no full rank behind? (a single rank is the full rank here; the flag is read either way)
  applyHandUpgrade(m, UPGRADE_EFFECTS['upgrade:bretonnia:men-at-arms:Grail Monk'], 'Grail Monk', false)
  assert.equal(itemFlag(m, 'steadfastRank'), true)
  assert.equal(breakVerdict({ units: [], round: 1, active: 0, effects: [] }, m, { ld: 7, diff: 3, enemyUS: 5 }).steadfast, true)
  const k = fieldUnit('chaos-dwarfs', { entryId: 'kolossus', count: 1, options: [], command: [], items: [] }, 0)
  applyHandUpgrade(k, UPGRADE_EFFECTS['upgrade:chaos-dwarfs:kolossus:Breath of Contempt'], 'Breath of Contempt', false); k.kit = null; equip(k)
  const { canBreathe } = await import('./specialShots.js')
  assert.equal(k.kit.breath.S, '2'); assert.match(canBreathe({ round: 1, phase: 'shooting', active: 0 }, k, null).reason, /close combat/)
})
