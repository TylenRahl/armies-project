// Tests for the spell effect interpreter (spellEffects.js) using the rulebook lores (WAP Rulebook p.90-94).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { executeSpell, rollExpr, expireMagicEffects, modifierFor } from './spellEffects.js'
import { spellById } from '../data/wap/lores.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 7, terrain: false })
  const me = g.units.find(u => u.side === 0 && u.models.length > 5)
  const foe = g.units.find(u => u.side === 1 && u.models.length > 5)
  me.pos = { x: 20, y: 40 }; foe.pos = { x: 20, y: 30 }
  return { g, me, foe }
}
const logs = g => g.log.map(l => l.text || l).join('\n')

test('rollExpr reads D6, 2D6, D3+1 from the seeded source', () => {
  const { g } = fresh()
  const r = rollExpr(g.rng, '2D6'); assert.equal(r.dice.length, 2); assert.ok(r.total >= 2 && r.total <= 12)
  assert.ok(rollExpr(g.rng, 'D3+1').total >= 2)
})
test('magic missile (Fireball, p.90): hits, S4 and the rolls are logged', async () => {
  const { g, me, foe } = fresh()
  const r = await executeSpell(g, me, spellById('fire-fireball'), foe)
  assert.equal(r.S, 4); assert.ok(r.hits >= 1 && r.hits <= 6)
  assert.match(logs(g), /Fireball: .*Strength 4 hit/); assert.match(logs(g), /To Wound/)
})
test('boosted Fireball (p.90): 3D6 hits', async () => {
  const { g, me, foe } = fresh()
  const r = await executeSpell(g, me, spellById('fire-fireball'), foe, { variantIndex: 1 })
  assert.ok(r.hits >= 3 && r.hits <= 18)
})
test('augment (Flesh to Stone, p.91): +2 Toughness, gone at the start of the caster\'s next Magic phase', async () => {
  const { g, me } = fresh()
  const before = me.models[0].profile.T
  await executeSpell(g, me, spellById('life-flesh-to-stone'), me)
  assert.equal(me.models[0].profile.T, Math.min(10, before + 2))
  expireMagicEffects(g, me.side)
  assert.equal(me.models[0].profile.T, before)
})
test('hex (Soulblight, p.94): -1 Strength and Toughness on the enemy', async () => {
  const { g, me, foe } = fresh()
  const s = foe.models[0].profile.S; const t = foe.models[0].profile.T
  await executeSpell(g, me, spellById('death-soulblight'), foe)
  assert.equal(foe.models[0].profile.S, Math.max(1, s - 1)); assert.equal(foe.models[0].profile.T, Math.max(1, t - 1))
})
test('hex on armour (Plague of Rust, p.91) is a recorded modifier', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('metal-plague-of-rust'), foe)
  assert.equal(modifierFor(g, foe, 'armourSave'), -1)
})
test('template (Flame Storm, p.90): scatter and each unit under it logged', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('fire-flame-storm'), null, { point: { x: foe.pos.x, y: foe.pos.y }, targetUnit: foe })
  assert.match(logs(g), /Flame Storm: D6 = \d/); assert.match(logs(g), /scatter dice/)
})
test('a manual effect logs the full spell text', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, { id: 'x', name: 'Odd Spell', text: 'Does something odd.', effect: { kind: 'manual', text: 'Does something odd.' }, variants: [] }, foe)
  assert.match(logs(g), /Odd Spell: apply by hand.*Does something odd/)
})
