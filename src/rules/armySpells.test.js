// The army spells with their own mechanics (rules/armySpells.js): each is cast, then turns pass.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { executeSpell } from './spellEffects.js'
import { spellById } from '../data/wap/lores.js'
import { SPECIAL_SPELLS, SPELL_ADDITIONS } from '../data/wap/specialSpells.js'
import { specialIds, spellsMagicEnd, spellsTurnStart, spellShield, spellVolley } from './armySpells.js'
import { endEffects } from './spells.js'
import { combatsToFight, fightCombat } from './combat.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side, o = {}) => { const u = fieldUnit(army, unitByNames(army, id, count, o), side); u.placed = true; u.side = side; equip(u); return u }
function world (seed) {
  const caster = field('high-elves', 'loremage-prince', 1, 0)
  const friend = field('empire', 'halberdiers', 20, 0)
  const foe = field('empire', 'knights', 8, 1)
  const lord = field('high-elves', 'sun-prince', 1, 1)
  caster.pos = { x: 30, y: 10 }; caster.facing = Math.PI / 2
  friend.pos = { x: 22, y: 12 }; friend.facing = Math.PI / 2
  foe.pos = { x: 30, y: 22 }; foe.facing = -Math.PI / 2
  lord.pos = { x: 38, y: 22 }; lord.facing = -Math.PI / 2
  caster.wizard = { level: 4, spells: [], rangeBonus: 0, castThisTurn: [], attempts: 0 }
  const g = { units: [caster, friend, foe, lord], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'magic', phase: 'magic', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  g.spellAsk = async (q, c) => c[c.length > 1 ? 1 : 0][1]
  setCurrentGame(g)
  return { g, caster, friend, foe, lord }
}

test('every spell listed has its mechanic, and every spell with a mechanic is listed', () => {
  assert.deepEqual([...Object.keys(SPECIAL_SPELLS), ...SPELL_ADDITIONS.map(id => '+' + id)].sort(), specialIds().sort())
  for (const id of Object.keys(SPECIAL_SPELLS)) assert.equal(spellById(id)?.effect?.kind, 'special', id)
  for (const id of SPELL_ADDITIONS) assert.equal(spellById(id)?.effect?.effects?.at(-1)?.id, '+' + id, id)
})

for (const id of [...Object.keys(SPECIAL_SPELLS), ...SPELL_ADDITIONS]) {
  test(`${id} is cast and runs on for two turns`, async () => {
    const spell = spellById(id)
    for (const seed of [1, 2, 3, 4]) {
      const { g, caster, friend, foe, lord } = world(seed)
      const augment = ['augment', 'conveyance'].includes(spell.spellType)
      const target = /curse-of-the-lady|forgefathers-unmaking|doom-of-dol/.test(id) ? lord : augment ? friend : foe
      await executeSpell(g, caster, spell, target, { targetUnit: target, point: SPECIAL_SPELLS[id]?.target ? { x: 30, y: 20 } : null, result: 12 })
      assert.ok(g.log.length > 0)
      for (const side of [1, 0]) { spellsMagicEnd(g); g.active = side; endEffects(g, 'startOfTurn', side); spellsTurnStart(g) }
      // a fight afterwards: nothing the spell left behind breaks it
      if (!friend.status.removed && !foe.status.removed && foe.placed) {
        foe.pos = { x: friend.pos.x, y: friend.pos.y + friend.base.d + 0.2 }
        friend.engagedWith = { [foe.id]: 'front' }; foe.engagedWith = { [friend.id]: 'front' }; friend.status.engaged = foe.status.engaged = true
        g.sub = 'fight'; g.phase = 'combat'; g.active = 0
        const c = combatsToFight(g)[0]
        if (c) await fightCombat(g, c, async (q, ch) => ch[0][1])
      }
    }
  })
}

test('Entomb and the Pelt of the Assassin stop a unit being targeted; a Warp Shield soaks hits', async () => {
  const { g, caster, friend, foe } = world(2)
  await executeSpell(g, caster, spellById('lizardmen-geomancy-entomb'), foe, { targetUnit: foe })
  assert.match(spellShield(g, friend, foe), /entombed/)
  await executeSpell(g, caster, spellById('ratmen-ruin-warp-shield'), friend, { targetUnit: friend, result: 10 })
  assert.equal(spellVolley(g, foe, friend, 4, 3), 0)
  const w = world(3)
  await executeSpell(w.g, w.caster, spellById('orcs-goblins-bad-moon-mesmerise'), w.foe, { targetUnit: w.foe })
  assert.match(spellShield(w.g, w.foe, w.caster), /mesmerised/)
  assert.equal(spellShield(w.g, w.friend, w.foe), null)
})

import { frogsRecover } from './arcane.js'
import { flagFor } from './spells.js'

test('two spells holding one flag both have to end; a Lady-cursed frog does not crash the known world frog recovery', async () => {
  const { g, caster, foe, lord } = world(5)
  const a = flagFor(foe, 'sandsDanger'); const b = flagFor(foe, 'sandsDanger')
  a(); assert.equal(foe.status.sandsDanger, true)
  b(); assert.ok(!foe.status.sandsDanger)
  await executeSpell(g, caster, spellById('knightland-lady-the-curse-of-the-lady'), lord, { targetUnit: lord })
  for (let i = 0; i < 8; i++) frogsRecover(g, 1)
})
