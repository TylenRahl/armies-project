// The army magic items their player uses once (data/wap/usedItemEffects.js): each is offered, used and then gone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, rulesOf } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { itemById } from '../data/wap/items.js'
import { USED_ITEM_EFFECTS } from '../data/wap/usedItemEffects.js'
import { activatedItems, useActivated } from './commandItems.js'
import { endEffects } from './spells.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
const SUB = { turn: 'start', 'any-turn': 'start', phase: 'start', combat: 'fight', magic: 'magic' }

for (const [army, items] of Object.entries(USED_ITEM_EFFECTS)) {
  for (const [key, e] of Object.entries(items)) {
    test(`${army}: ${key} can be used once and wears off`, () => {
      const id = `${army}:${key}`
      assert.ok(itemById(id), id)
      const u = field('high-elves', 'sun-prince', 1, 0)
      const foe = field('empire', 'halberdiers', 20, 1)
      u.items = [id]
      u.pos = { x: 30, y: 10 }; u.facing = Math.PI / 2
      foe.pos = { x: 30, y: 11.5 }; foe.facing = -Math.PI / 2
      if (e.when === 'combat') { u.engagedWith = { [foe.id]: 'front' }; foe.engagedWith = { [u.id]: 'front' }; u.status.engaged = foe.status.engaged = true }
      const sub = SUB[e.when]
      const g = { units: [u, foe], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub, phase: sub === 'fight' ? 'combat' : sub === 'magic' ? 'magic' : 'movement', rng: rngOf(5), log: [], listeners: new Set(), effects: [], terrain: [], magic: { power: 3, dispel: 3, round: 1, active: 0 } }
      setCurrentGame(g)
      const full = u.models[0].wounds
      if (e.heal) u.models[0].wounds = 1 // (a healing item is only offered to someone hurt)
      const before = { ...u.models[0].profile }
      const offered = activatedItems(g, u).find(x => x.id === id)
      assert.ok(offered && !offered.why, offered?.why || 'not offered')
      assert.equal(useActivated(g, u, id).ok, true)
      assert.ok(!activatedItems(g, u).some(x => x.id === id && !x.why), 'spent')
      if (e.heal) assert.ok(u.models[0].wounds > 1 && u.models[0].wounds <= full, 'healed, never past its start')
      // while it lasts, what it promises is there
      for (const [k, v] of Object.entries(e.stats || {})) if (typeof v === 'number') assert.equal(u.models[0].profile[k], Math.min(10, before[k] + v), `${k} while it lasts`)
      for (const r of e.rules || []) assert.ok(rulesOf(u).includes(r), `has ${r}`)
      if (e.power) assert.ok(g.magic.power > 3, 'more Power dice')
      endEffects(g, 'endOfTurn', 0); endEffects(g, 'startOfTurn', 0)
      for (const k of Object.keys(e.stats || {})) assert.equal(u.models[0].profile[k], before[k], `${k} afterwards`)
      for (const r of e.rules || []) assert.ok(!rulesOf(u).includes(r), `${r} is gone`)
    })
  }
}
