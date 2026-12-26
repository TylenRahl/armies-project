// The Ratmen characters' own gear and the Warlock Engineer's devices (WAP Ratmen; 2026-12-05).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from '../units.js'
import { effectOf } from '../itemEffects.js'
import { armyHooks } from './index.js'
import { wizardLevel } from '../magic.js'
import './ratmen.js'

const sk = (entryId, o = {}) => fieldUnit('ratmen', { entryId, count: 1, options: [], command: [], items: [], ...o }, 0)

test('Chief Warlock: Storm Daemon, Iron Frame and his Warlock devices', () => {
  const u = sk('chief-warlock')
  const sd = effectOf('fixed:ratmen:chief-warlock:storm-daemon').weapon
  assert.equal(sd.S, 'S+1'); assert.ok(sd.rules.includes('Lightning Attacks')) // p.56 polearm with Lightning Attacks
  const fr = effectOf('fixed:ratmen:chief-warlock:iron-frame')
  assert.equal(fr.ward.value, 5); assert.ok(fr.armour.base) // medium armour, Magical Ward (5+)
  for (const d of ['Warp-Blades', 'Supercharged Warp-Power Accumulator', 'Upgraded Warp-Energy Condenser']) assert.ok(u.special.has(d), d)
  assert.equal(armyHooks.castModifier(null, u, { spell: { name: 'Warp Lightning' } }), 1)
  assert.equal(armyHooks.castModifier(null, u, { spell: { name: 'Death Frenzy' } }), 0)
  assert.equal(armyHooks.castDiceMax(null, u, {}), 1)
  assert.equal(armyHooks.channelRoll(null, u, {}), 1)
  assert.equal(wizardLevel(u), 4)
})

test('Rat Ogre upgrades are applied when fielded (p.28)', () => {
  const u = fieldUnit('ratmen', { entryId: 'rat-ogres', count: 3, options: [0, 3, 4, 5], command: [], items: [] }, 0)
  assert.equal(u.models[0].profile.T, 5) // Resilient +1
  assert.match(u.armour, /Medium armour/) // Armoured
  assert.ok(u.special.has('Regeneration (5+)')) // Troll-blooded
  assert.ok(!u.special.has('Stupidity') && !u.special.has('Frenzy')) // Brain Transplant
})
