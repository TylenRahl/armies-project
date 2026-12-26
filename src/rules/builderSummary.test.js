// The army builder reads saves with no game in progress: every unit of every army must survive that.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLAYABLE, armyEntries, newUnit } from './roster.js'
import { fieldUnit } from './units.js'
import { equip, saveFor } from './damage.js'

test('every army list entry gives a save outside a battle', () => {
  const broken = []
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army)) {
      let u
      try { u = fieldUnit(army, newUnit(e), 0); equip(u) } catch { continue } // the builder shows "no stat line" for these
      try { saveFor(u) } catch (err) { broken.push(`${army}: ${e.name}: ${err.message}`) }
    }
  }
  assert.deepEqual(broken, [])
})
