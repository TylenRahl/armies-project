// Items rolling a table of their own (rules/itemTables.js): Hisme's Book of Sage Advice (WAP Halflings p.25), the
// Malfunctioning Leystone (WAP O&G p.78), the Trickster's Quiver (WAP Hobgoblins p.28), Mydas' Treasure Map (WAP Dogs of War p.52).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { rollItemTable } from './itemTables.js'
import { itemFlag } from './items.js'
import { endEffects } from './spells.js'
import { equip, rangedWeaponsOf } from './damage.js'

const field = (army, entryId) => { const u = fieldUnit(army, { entryId, count: 1, options: [], command: [], items: [] }, 0); u.placed = true; u.pos = { x: 10, y: 10 }; return u }
const game = (units, seed = 1) => { let s = seed; return { units, active: 0, round: 1, sub: 'start', phase: 'movement', rng: () => ((s = (s * 9301 + 49297) % 233280) / 233280), log: [], listeners: new Set(), effects: [] } }

test('every result of the four tables is applied and undone', () => {
  for (const [army, entry, table] of [['halflings', 'hisme-stoutheart', 'hismeBook'], ['orcs-goblins', 'trugg-the-troll-king', 'leystone'], ['hobgoblins', 'maglah-khan', 'quiver'], ['dogs-of-war', 'mydas-the-mean', 'treasureMap']]) {
    const seen = new Set()
    for (let seed = 1; seed < 80 && seen.size < 6; seed++) {
      const u = field(army, entry); const g = game([u], seed)
      const r = rollItemTable(g, u, table); seen.add(r)
      assert.match(g.log.map(l => l.text).join('\n'), /D6 = \d — /)
      endEffects(g, 'startOfTurn', 0); endEffects(g, 'endOfTurn', 0)
      assert.ok(!u.status.tempFlags || !Object.keys(u.status.tempFlags).length, `${table} ${r}: flags undone`)
      assert.ok(!u.status.tempAttackFlags || !Object.keys(u.status.tempAttackFlags).length)
    }
    assert.equal(seen.size, 6, `${table}: every result rolled`)
  }
})

test('the Trickster\'s Quiver puts its arrow\'s rule on his shots this turn', () => {
  for (let seed = 1; seed < 40; seed++) {
    const u = field('hobgoblins', 'maglah-khan'); const g = game([u], seed)
    if (rollItemTable(g, u, 'quiver') !== 1) continue
    equip(u)
    assert.ok(rangedWeaponsOf(u).every(w => w.rules.includes('Flaming Attacks')))
    return
  }
})

test('the Leystone\'s Glyph of Ulgu: -1 To Hit him, shooting and close combat', () => {
  for (let seed = 1; seed < 60; seed++) {
    const u = field('orcs-goblins', 'trugg-the-troll-king'); const g = game([u], seed)
    if (rollItemTable(g, u, 'leystone') !== 5) continue
    assert.equal(itemFlag(u, 'hitPenalty', { personal: true }), 1); assert.equal(itemFlag(u, 'shootHitPenalty', { personal: true }), 1)
    return
  }
  assert.fail('no seed rolled a 5')
})

test('stored dice: Wizzbang keeps one unused dice for the next Magic phase; the Staff of Nagash up to three dispel dice', async () => {
  const { storeMagicDice } = await import('./magic.js')
  const w = field('orcs-goblins', 'wurrzag-ud-ura-zahubu'); const a = field('tomb-kings', 'arkhan-the-black'); a.side = 1
  const g = game([w, a]); g.magic = { power: 3, dispel: 5 }
  storeMagicDice(g)
  assert.equal(w.status.storedDice, 1); assert.equal(g.magic.power, 2)
  assert.equal(a.status.storedDice, 3); assert.equal(g.magic.dispel, 2)
})

test('the Chalice of Potions: D3 Power dice (a D6 halved); a natural 6 and it is used up', () => {
  for (let seed = 1; seed < 60; seed++) {
    const u = field('bretonnia', 'morgiana-the-fay'); const g = game([u], seed); g.magic = { power: 0, dispel: 0 }
    const r = rollItemTable(g, u, 'chalice')
    assert.equal(g.magic.power, Math.ceil(r / 2))
    if (r === 6) { assert.ok((u.status.spentItems || []).length === 1); return }
  }
})

test('the Heart of Avelorn: a killing Wound negated on a 2+, the item destroyed; Tyrion left on his last Wound', async () => {
  const { applyWounds } = await import('./damage.js')
  for (let seed = 1; seed < 20; seed++) {
    const t = field('high-elves', 'tyrion'); const g = game([t], seed)
    const id = t.items.find(i => i.endsWith(':heart-of-avelorn'))
    applyWounds(g, t, t.models[0].wounds, 'test') // (exactly enough to slay him: one negated, he keeps his last Wound)
    const txt = g.log.map(l => l.text).join('\n')
    if (/the Wound is negated/.test(txt)) { assert.equal(t.models[0].wounds, 1); assert.ok((t.status.spentItems || []).includes(id)); return }
  }
  assert.fail('no seed rolled 2+')
})
