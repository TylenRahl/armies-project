// The Empire characters' own gear (WAP Empire; 2026-12-05), and the shared mechanics it needed: hits that wound
// automatically, magic missile weapons, healing at the start of a turn, the one-use Break test pass, fixed items found
// whatever the capitals of the character's name.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from '../units.js'
import { effectOf } from '../itemEffects.js'
import { rangedWeaponsOf } from '../damage.js'
import { healAtTurnStart } from '../heal.js'

const emp = (entryId, o = {}) => fieldUnit('empire', { entryId, count: 1, options: [], command: [], items: [], ...o }, 0)

test('Valmir von Raukov carries his items (names matched without capitals) and shoots the Dragon Bow', () => {
  const u = emp('valmir-von-raukov')
  assert.ok(u.items.includes('fixed:empire:valmir-von-raukov:the-dragon-bow'))
  const bow = rangedWeaponsOf(u).find(w => /Dragon Bow/i.test(w.name))
  assert.ok(bow, 'the Dragon Bow is a missile weapon'); assert.equal(bow.range, 24); assert.equal(bow.S, 5)
  assert.ok(bow.rules.includes('Multiple Shots (3)') && bow.rules.includes('Magical Attacks'))
})

test('a Runefang wounds automatically with Ignores Armour Saves; the Dawn Armour ignores Strength and AP', () => {
  const f = effectOf('fixed:empire:kurt-helborg:grudge-settler-the-solland-runefang')
  assert.equal(f.flags.autoWound, true); assert.ok(f.weapon.rules.includes('Ignores Armour Saves'))
  assert.equal(effectOf('fixed:empire:kurt-helborg:dawn-armour').flags.apImmune, true)
  assert.equal(effectOf('fixed:empire:kurt-helborg:rod-of-command').flags.firstBreakPass, true)
})

test('the Jade Griffon heals one Wound at the start of each turn, never past the start', () => {
  const u = emp('volkmar-the-grim'); u.placed = true
  const m = u.models.find(x => x.wounds > 0); const max = m.startW || m.profile.W
  m.wounds = max - 2
  const game = { units: [u], active: 1, rng: () => 0.5, log: [], listeners: new Set(), effects: [] }
  healAtTurnStart(game); assert.equal(m.wounds, max - 1)
  healAtTurnStart(game); healAtTurnStart(game); assert.equal(m.wounds, max)
})

// WAP Empire p.22: an Imperial Griffon's own options are offered, priced and applied to the mount (rules/roster.js
// mountOptions, rules/upgrades.js applyMountUpgrades)
test('a mount\'s upgrades: Razorbeak and Two Heads on a General\'s Imperial Griffon', async () => {
  const R = await import('../roster.js')
  const e = R.findEntry('empire', 'commanders-general')
  const sel = { entryId: e.id, count: 1, options: [], command: [], items: [], mount: e.mounts.findIndex(m => /imperial griffon/i.test(m.name)), mountOptions: ['Razorbeak', 'Two Heads'] }
  assert.ok(R.mountOptions('empire', e, sel).some(o => o.name === 'Bloodroar' && o.points === 10))
  assert.ok(R.unitCost(e, sel).lines.some(l => /Two Heads \(mount\)/.test(l.what) && l.points === 15))
  const base = fieldUnit('empire', { ...sel, mountOptions: [] }, 0).mount.profile.A
  const u = fieldUnit('empire', sel, 0)
  assert.equal(u.mount.profile.A, base + 1) // Two Heads: +1 Attack
  assert.ok(u.mount.rules.includes('Armour Piercing (1)') && !u.special.has('Armour Piercing (1)')) // Razorbeak: the mount's own attacks
})
