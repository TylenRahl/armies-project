// The Amber Spear (WAP Rulebook, Lore of Beasts): a single hit that goes through the ranks like a bolt thrower's bolt.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, alive } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { runEffect } from './spellEffects.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side) => { const u = fieldUnit(army, unitByNames(army, id, count), side); u.placed = true; u.side = side; equip(u); return u }

test('Amber Spear: it reports each rank it goes through, stops where a model survives, and the foe loses models', async () => {
  const caster = field('high-elves', 'loremage-prince', 1, 0)
  const foe = field('empire', 'halberdiers', 20, 1)
  caster.pos = { x: 30, y: 8 }; caster.facing = Math.PI / 2
  foe.pos = { x: 30, y: 22 }; foe.facing = -Math.PI / 2
  const shots = []
  let lost = 0
  for (let seed = 1; seed <= 12; seed++) {
    const g = { units: [caster, foe], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'magic', phase: 'magic', rng: rngOf(seed), log: [], listeners: [], onShot: e => shots.push(e) }
    const before = alive(foe).length
    await runEffect(g, caster, foe, { kind: 'hits', count: 1, S: 10, multipleWounds: 'D6', ignoresArmour: true, target: 'unit', penetrates: true }, { spell: { name: 'The Amber Spear' } })
    lost += before - alive(foe).length
    for (const m of foe.models) { m.wounds = m.profile.W; m.dead = false }
  }
  assert.equal(shots.length, 12)
  assert.ok(shots.every(e => e.kind === 'pierce' && e.path.length >= 1))
  assert.ok(shots.some(e => e.path.length > 1), 'a Strength 10 spear with Multiple Wounds goes through more than one rank')
  assert.ok(lost >= 12, 'every hit slays the model it strikes (Strength 10, no armour save)')
})
