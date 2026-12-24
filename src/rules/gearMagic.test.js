// Special characters' arcane items (rules/gearMagic.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, alive } from './units.js'
import { equip } from './damage.js'
import { setupGearWizard, gearSpells, gearPreBattle, runGearUse, runGearSpell, castExtra, castAdjust, afterCast, endOfMagicGear, scrollDispel, mirageWalk } from './gearMagic.js'
import { generateSpells, wizardLevel, castSpell, startMagicPhase, boundSpellsOf } from './magic.js'
import { dispelRoll } from './winds.js'
import { activatedItems, useCommandItem } from './commandItems.js'
import { spellById } from '../data/wap/lores.js'
import { itemLeft } from './items.js'
import { setCurrentGame } from './bretonnia.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, entryId, side = 0, count = 1) => { const u = fieldUnit(army, { entryId, count, options: [], command: [], items: [] }, side); u.placed = true; u.side = side; equip(u); return u }
function world (units, seed = 5) {
  const g = { units, sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'magic', phase: 'magic', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [], points: 2000 }
  setCurrentGame(g)
  units.forEach((u, i) => { u.pos = { x: 30 + i * 3, y: 20 + (u.side ? 8 : 0) }; u.facing = u.side ? -Math.PI / 2 : Math.PI / 2 })
  for (const u of units) setupGearWizard(g, u)
  for (const u of units) if (wizardLevel(u)) { generateSpells(g, u); gearSpells(g, u) }
  return g
}
const text = g => g.log.map(l => l.text).join('\n')
const first = async (q, c) => c[0][1]
const second = async (q, c) => c[c.length > 1 ? 1 : 0][1]

test('the Talisman of Hoeth and the Crown of Sorcery make their bearers Level 2 Wizards', () => {
  const e = field('high-elves', 'eltharion-the-grim'); const a = field('orcs-goblins', 'azhag-the-slaughterer')
  world([e, a])
  assert.equal(e.wizard.level, 2); assert.ok(e.wizard.spells.length)
  assert.equal(a.wizard.level, 2); assert.equal(a.wizard.lore, 'death')
})

test('start-of-battle choices: the Staff of the Elements and the Book of the Phoenix', async () => {
  const l = field('bretonnia', 'lady-elise-duchard'); const b = field('high-elves', 'belannaer-the-wise')
  const g = world([l, b]); const n = l.wizard.spells.length; const S = b.models[0].profile.S
  await gearPreBattle(g, { ask: first })
  assert.ok(l.wizard.spells.length >= n, text(g))
  assert.equal(b.models[0].profile.S, Math.min(10, S * 2))
})

for (const [army, hero] of [['norsca', 'sturmjarl'], ['araby', 'sultan-jaffar'], ['araby', 'abdul-alhazred'], ['grand-cathay', 'tian-shi'], ['high-elves', 'teclis'], ['nippon', 'empress-himiko']]) {
  test(`${hero} casts a round of spells with his or her items`, async () => {
    for (const seed of [1, 2, 3, 4]) {
      const w = field(army, hero); const foe = field('empire', 'halberdiers', 1, 20)
      const g = world([w, foe], seed); startMagicPhase(g); g.magic.power = 12
      for (const id of w.wizard.spells.slice(0, 3)) if (!w.status.removed) await castSpell(g, w, id, spellById(id).spellType === 'augment' ? w : foe, first, { resolve: async () => {} })
      endOfMagicGear(g)
    }
  })
}

test('the "Use" buttons: Moon Staff, Stave of Avelorn, Celestial Robe, Staff of Wind Daemons', () => {
  for (const [army, hero, word] of [['high-elves', 'teclis', /Moon Staff/], ['high-elves', 'alarielle-the-radiant', /Stave/], ['grand-cathay', 'tian-shi', /Robe/], ['hobgoblins', 'nergui', /Wind Daemons/]]) {
    const w = field(army, hero); const foe = field('empire', 'halberdiers', 1, 20)
    const g = world([w, foe])
    const offered = activatedItems(g, w).find(x => word.test(x.name))
    assert.ok(offered, `${hero}: ${activatedItems(g, w).map(x => x.name)}`)
    assert.equal(useCommandItem(g, w, offered.id).ok, true)
  }
})

test('the item bound spells run', async () => {
  const w = field('daemons-of-chaos', 'rotigus'); const foe = field('empire', 'halberdiers', 1, 20); const enemyWizard = field('high-elves', 'teclis', 1)
  const g = world([w, foe, enemyWizard])
  g.spellAsk = first
  for (const gear of ['rally', 'gnarlrod', 'wurrzag', 'fly', 'sandstorm', 'shiftingSands', 'mirage', 'scrolls']) await runGearSpell(g, w, foe, gear, { name: gear })
  mirageWalk(g, foe)
  assert.match(text(g), /Scrolls of Sorcery: D6/)
  for (const [army, hero] of [['dogs-of-war', 'lorenzo-lupo'], ['daemons-of-chaos', 'rotigus'], ['orcs-goblins', 'wurrzag-ud-ura-zahubu'], ['nippon', 'sarutori-hanzo'], ['daemons-of-chaos', 'the-blue-scribes']]) {
    const u = field(army, hero)
    for (const b of boundSpellsOf(u)) assert.ok(spellById(b.slug), `${hero}: ${b.slug}`)
    assert.ok(boundSpellsOf(u).length, hero)
  }
})

test('scrolls: the Scroll of Hoeth and the Scroll of the Cursing Word are used once', async () => {
  for (const [army, hero] of [['high-elves', 'teclis'], ['tomb-kings', 'grand-hierophant-khatep']]) {
    const holder = field(army, hero, 1); const caster = field('empire', 'halberdiers', 0, 5)
    const g = world([caster, holder])
    caster.wizard = { level: 2, spells: ['fire-fireball'] }
    const id = holder.items.find(x => /scroll/.test(x))
    const r = await scrollDispel(g, caster, spellById('fire-fireball'), 7, second, 1, dispelRoll)
    assert.notEqual(r, null, hero)
    assert.equal(itemLeft(holder, id), 0)
  }
})
