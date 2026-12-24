// Tests for the lore attributes and wide targets (WAP Rulebook p.90-93), using real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { fieldUnit } from './units.js'
import { unitByNames } from './roster.js'
import { equip } from './damage.js'
import { executeSpell, castingValueAdjust, majorityArmourValue, withVariant, regrow, healWounds, modifierFor } from './spellEffects.js'
import { spellById, LORES } from '../data/wap/lores.js'

const mk = (army, id, n, side, x, y) => { const u = fieldUnit(army, unitByNames(army, id, n), side); equip(u); u.pos = { x, y }; u.placed = true; return u }
const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 11, terrain: false })
  g.units = []
  const caster = mk('empire', 'halberdiers', 10, 0, 20, 40)
  const near = mk('empire', 'greatswords', 10, 0, 28, 40)
  const far = mk('empire', 'greatswords', 10, 0, 50, 40)
  const foe = mk('empire', 'greatswords', 10, 1, 20, 30)
  g.units.push(caster, near, far, foe)
  g.magic = { round: 1, active: 0, power: 5, dispel: 5 }
  return { g, caster, near, far, foe }
}

test('Metallic Attraction (p.90): a real 4+ unit lowers the casting value by 1, a 6+ unit by 1 too, none by 0', () => {
  const { foe } = fresh()
  const sv = majorityArmourValue(foe)
  assert.ok(sv >= 1 && sv <= 7)
  const base = 10
  const adj = castingValueAdjust(LORES.metal, foe, base)
  assert.equal(adj, sv <= 3 ? 8 : sv <= 6 ? 9 : 10)
})
test('Searing Doom (p.90): To Wound equals the target armour save, taken from the real unit', async () => {
  const { g, caster, foe } = fresh()
  const sv = majorityArmourValue(foe)
  const r = await executeSpell(g, caster, spellById('metal-searing-doom'), foe)
  assert.equal(r.need, sv)
  assert.ok(g.log.map(l => l.text || l).join('\n').includes(`To Wound need ${sv}+`))
})
test('boosted all-friendly-within-12 (Pha\'s Protection, p.93) reaches every friendly unit within 12", not the far one or the enemy', async () => {
  const { g, caster, near, far, foe } = fresh()
  await executeSpell(g, caster, spellById('light-phas-protection'), caster, { variantIndex: 0 })
  assert.equal(modifierFor(g, caster, 'toHitAgainst'), -1)
  assert.equal(modifierFor(g, near, 'toHitAgainst'), -1)
  assert.equal(modifierFor(g, far, 'toHitAgainst'), 0)
  assert.equal(modifierFor(g, foe, 'toHitAgainst'), 0)
})
test('withVariant patches every effect of a multi (p.93)', () => {
  const v = withVariant(spellById('light-phas-protection'), 0)
  assert.ok(v.effect.effects.every(e => e.target === 'all-friendly-within-12'))
})
test('Regrowth (p.91) restores slain models; Lifebloom (p.91) heals a wound', async () => {
  const { g, caster } = fresh()
  const dead = caster.models.filter(m => m.role === 'rank').slice(0, 3); dead.forEach(m => { m.wounds = 0 })
  assert.equal(regrow(g, caster, 2), 2)
  assert.equal(caster.models.filter(m => m.wounds > 0).length, caster.models.length - 1)
  const m = caster.models.find(x => x.wounds > 0); m.startW = 3; m.wounds = 1
  assert.equal(healWounds(caster, 1), 1); assert.equal(m.wounds, 2)
})
test('Throne of Vines (p.91): flag recorded, upgrades Awakening of the Wood to Strength 5', async () => {
  const { g, caster, foe } = fresh()
  await executeSpell(g, caster, spellById('life-throne-of-vines'), caster)
  assert.ok(g.effects.some(e => e.flag === 'throne-of-vines' && e.remains))
  const r = await executeSpell(g, caster, spellById('life-awakening-of-the-wood'), foe)
  assert.equal(r.S, 5)
})
test('Kindleflame (p.90): a second Fire missile on the same unit adds D6 hits', async () => {
  const { g, caster, foe } = fresh()
  await executeSpell(g, caster, spellById('fire-fireball'), foe)
  await executeSpell(g, caster, spellById('fire-fireball'), foe)
  assert.match(g.log.map(l => l.text || l).join('\n'), /Kindleflame/)
})
