// The army magic items that hold a Bound spell (data/wap/boundItemEffects.js): each is carried, offered and cast.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { executeSpell } from './spellEffects.js'
import { spellById } from '../data/wap/lores.js'
import { itemById } from '../data/wap/items.js'
import { BOUND_ITEM_EFFECTS } from '../data/wap/boundItemEffects.js'
import { EFFECTS as ITEM_EFFECTS } from './items.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }

for (const [army, items] of Object.entries(BOUND_ITEM_EFFECTS)) {
  for (const key of Object.keys(items)) {
    test(`${army}: ${key} holds a spell that can be cast`, async () => {
      const id = `${army}:${key}`
      assert.ok(itemById(id), id)
      const b = ITEM_EFFECTS[id]?.bound
      assert.ok(b?.power > 0, 'a bound record')
      const spell = spellById(b.spell)
      assert.ok(spell, b.spell)
      const caster = field('high-elves', 'loremage-prince', 1, 0)
      const friend = field('empire', 'halberdiers', 20, 0)
      const foe = field('empire', 'halberdiers', 20, 1)
      caster.pos = { x: 30, y: 10 }; caster.facing = Math.PI / 2
      friend.pos = { x: 22, y: 10 }; friend.facing = Math.PI / 2
      foe.pos = { x: 30, y: 16 }; foe.facing = -Math.PI / 2
      const g = { units: [caster, friend, foe], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'magic', phase: 'magic', rng: rngOf(7), log: [], listeners: new Set(), effects: [], terrain: [], magic: { power: 5, dispel: 3 } }
      g.spellAsk = async (q, c) => c[0][1]
      setCurrentGame(g)
      const target = ['augment', 'conveyance'].includes(spell.spellType) ? friend : foe
      await executeSpell(g, caster, spell, target, { targetUnit: target, point: { x: 30, y: 16 }, result: b.power })
      assert.ok(!g.log.some(l => /apply by hand/.test(l.text || l.msg || '')))
    })
  }
}
