// Armour in play for the default lists: the saves a unit really gets from its WAP equipment.
// WAP Rulebook p.58 (light +1, medium +2, heavy +3, shield +1; infantry +1 more vs missiles from the front, none from the
// rear), p.59 (buckler: no missile save; barding +1), p.27 (saves never better than 1+).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { equip, saveFor } from './damage.js'

const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
const by = n => g.units.find(u => u.name === n)
const av = (n, o = {}) => { const u = by(n); equip(u); return saveFor(u, o).armour }

test('light, medium, heavy armour from the equipment line (WAP p.58)', () => {
  assert.equal(av('Greatswords'), 6) // light armour: +1 = 6+
  assert.equal(av('Black Orcs'), 5) // medium armour: +2 = 5+
  assert.equal(av('Halberdiers'), 7) // none
})
test('shield, barding and armour chosen in the list stack (WAP p.58-59)', () => {
  assert.equal(av('General'), 3) // heavy +3 and the shield chosen +1 = 3+
})
test('shield missile rule: infantry +1 more from the front, none from the rear (WAP p.58)', () => {
  const u = by('Captain'); equip(u)
  assert.equal(saveFor(u, { missile: false }).armour, 4) // medium + shield in combat: +3 = 4+
  assert.equal(saveFor(u, { missile: true, front: true }).armour, 3) // +4 = 3+
  assert.equal(saveFor(u, { missile: true, front: false }).armour, 5) // body armour only
})
