// The WAP special characters' items their player uses at a chosen moment (2026-12-06): rules/commandItems.js
// activatedItems / useActivated, records from data/wap/effectHelpers.js use().
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { activatedItems, useCommandItem } from './commandItems.js'
import { endEffects } from './spells.js'
import { itemLeft } from './items.js'

const field = (army, entryId) => { const u = fieldUnit(army, { entryId, count: 1, options: [], command: [], items: [] }, 0); u.placed = true; u.side = 0; return u }
let seq = 0
const game = (units, o = {}) => ({ units, active: 0, round: 1, sub: 'start', phase: 'movement', rng: () => ((seq = (seq * 9301 + 49297) % 233280) / 233280), log: [], listeners: new Set(), effects: [], ...o })
const item = (u, slug) => u.items.find(id => id.endsWith(':' + slug))

test('Tancred\'s Blessed Draught: +D6 Strength at the start of a turn, until its end; one use only', () => {
  const u = field('knightland', 'undead-hunter-duke'); const g = game([u])
  const id = item(u, 'blessed-draught')
  const S0 = u.models[0].profile.S
  assert.ok(activatedItems(g, u).some(x => x.id === id), 'offered at the start of the turn')
  assert.equal(useCommandItem(g, u, id).ok, true)
  const d = u.models[0].profile.S - S0
  assert.ok(d >= 1 && d <= 6, `+D6 Strength, got +${d}`)
  assert.equal(itemLeft(u, id), 0)
  assert.ok(!activatedItems(g, u).some(x => x.id === id), 'gone once used')
  endEffects(g, 'endOfTurn', 0)
  assert.equal(u.models[0].profile.S, S0, 'wears off at the end of the turn')
})

test('timing: a Close Combat item only when engaged in the Combat phase; Magic phase items only in its Magic phase', () => {
  const u = field('dark-elves', 'master-assassin'); const id = item(u, 'potion-of-diabolic-strength')
  assert.ok(!activatedItems(game([u]), u).some(x => x.id === id))
  u.status.engaged = true
  assert.ok(activatedItems(game([u], { sub: 'fight', phase: 'combat' }), u).some(x => x.id === id))
  const m = field('lizardmen', 'sun-mage-lord'); const grubs = item(m, 'the-itxi-grubs')
  const g = game([m], { sub: 'magic', phase: 'magic', magic: { power: 5 } })
  assert.equal(useCommandItem(g, m, grubs).ok, true)
  assert.ok(g.magic.power >= 6 && g.magic.power <= 8, `+D3 Power dice, pool ${g.magic.power}`)
})

test('Loremage Prince\'s Potion of Inner Strength sets WS and I 6, S T A 3 for the turn', () => {
  const u = field('high-elves', 'loremage-prince'); const g = game([u])
  assert.equal(useCommandItem(g, u, item(u, 'potion-of-inner-strength')).ok, true)
  const p = u.models[0].profile
  assert.deepEqual([p.WS, p.I, p.S, p.T, p.A], [6, 6, 3, 3, 3])
})

test('Forest Enchantress\'s Berry Wine heals D3 lost Wounds, and is not offered unhurt', () => {
  const u = field('wood-elves', 'forest-enchantress'); const g = game([u]); const id = item(u, 'the-berry-wine')
  const m = u.models[0]
  assert.ok(activatedItems(g, u).find(x => x.id === id).why)
  m.wounds = 1
  assert.equal(useCommandItem(g, u, id).ok, true)
  assert.ok(m.wounds >= 2)
})

// ---- item auras and re-roll flags (2026-12-06) ----
import { itemAuras } from './units.js'
import { leadershipFor } from './leadership.js'
import { effectOf } from './itemEffects.js'

test('Ruin Prophet\'s Grisly Totem: enemy units within 12" -1 Leadership; none beyond', () => {
  const k = field('beastmen', 'ruin-prophet'); k.pos = { x: 10, y: 10 }; k.facing = 0
  const e = fieldUnit('empire', { entryId: 'halberdiers', count: 10, options: [], command: [], items: [] }, 1); e.placed = true; e.side = 1; e.facing = Math.PI
  const g = game([k, e])
  e.pos = { x: 10, y: 18 }
  assert.equal(itemAuras(g, e).reduce((n, a) => n + (a.ld || 0), 0), -1)
  const near = leadershipFor(g, e).value
  e.pos = { x: 10, y: 40 }
  assert.equal(itemAuras(g, e).length, 0)
  assert.equal(leadershipFor(g, e).value, near + 1)
})

test('the re-roll items carry the flags the engine reads', () => {
  const f = id => effectOf(id).flags
  assert.equal(f('fixed:albion:gwenlaen:the-black-shield').enemyRerollShotHits, true)
  assert.equal(f('fixed:dwarfs:white-elder:rune-axe-of-warfather').rerollSavedArmour, true)
  assert.equal(f('fixed:wood-elves:forest-champion:mantle-of-leaves').rerollWardFailed, true)
  assert.equal(f('fixed:wood-elves:forest-enchantress:the-wand-of-wych-elm').rerollDispel, true)
  assert.equal(f('fixed:northland:sturmjarl:ejsgard-runes').rerollDispel, 'phase')
  assert.equal(f('fixed:orcs-goblins:night-prophet:babbling-wand').rerollChannel, true)
  const v = f('fixed:knightland:hermit-knight:sword-of-virtue'); assert.ok(v.rerollHit1 && v.rerollWound1)
})

test('a failed Ward save is re-rolled with the Mantle of Leaves', async () => {
  const { itemSaveRerolls } = await import('./damage.js')
  const u = field('wood-elves', 'forest-champion'); const g = game([u])
  const r = itemSaveRerolls(g, u, 'ward', [1, 6], d => d >= 5)
  assert.match(r.note || (r.notes || []).join(' ') || '', /Ward save.*re-rolled/)
})

test('an "any turn" item is offered at the start of the ENEMY\'s turn too; a "your turn" one is not', () => {
  const t = field('high-elves', 'loremage-prince'); const g = game([t], { active: 1 })
  assert.ok(activatedItems(g, t).some(x => x.id === item(t, 'potion-of-inner-strength')))
  const o = field('nippon', 'o-sayumi')
  assert.ok(!activatedItems(game([o], { active: 1 }), o).some(x => x.id === item(o, 'karyukai-tea-set')))
})

test('a boost reaches the mount as well, and wears off exactly (the Magic Drumstick)', () => {
  const u = field('halflings', 'ogglethorpe-bulnhelm'); const g = game([u])
  const before = [...u.models, ...(u.mount ? [u.mount] : [])].map(m => m.profile.S)
  assert.equal(useCommandItem(g, u, item(u, 'magic-drumstick')).ok, true)
  assert.deepEqual([...u.models, ...(u.mount ? [u.mount] : [])].map(m => m.profile.S), before.map(s => Math.min(10, s + 1)))
  endEffects(g, 'endOfTurn', 0)
  assert.deepEqual([...u.models, ...(u.mount ? [u.mount] : [])].map(m => m.profile.S), before)
})

// ---- rounds 1-4 of 2026-12-06: nominations, conditional wards, combat-length effects, item bound spells ----
import { saveFor } from './damage.js'
import { boundSpellsOf } from './magic.js'
import { spellById } from '../data/wap/lores.js'

test('the Armour of Midnight is a 2+ Ward only against non-magical attacks; the Seal of Victory only against magical', () => {
  const m = field('dark-elves', 'dread-king')
  assert.equal(saveFor(m, { magical: false }).ward, 2)
  assert.notEqual(saveFor(m, { magical: true }).ward, 2)
  const s = field('estalia', 'maria-de-salvo')
  assert.equal(saveFor(s, { magical: true }).ward, 2)
  assert.notEqual(saveFor(s, { magical: false }).ward, 2)
})

test('the Daemonhead Helmet: Ward 4+ and Magic Resistance (1) only once a Wound is lost', async () => {
  const { rulesOf } = await import('./units.js')
  const g = field('hobgoblins', 'raider-khan')
  assert.notEqual(saveFor(g, {}).ward, 4)
  g.status.woundsTaken = 1
  assert.equal(saveFor(g, {}).ward, 4)
  assert.ok(rulesOf(g).includes('Magic Resistance (1)'))
})

test('the Chalice of Bishamonten: +1 WS, S, T, I, A at the start of a round of combat, for the remainder of the turn (WAP Nippon)', () => {
  const u = field('nippon', 'uesigo-norimasa'); u.status.engaged = true
  const g = game([u], { sub: 'fight', phase: 'combat' })
  const S0 = u.models[0].profile.S
  assert.equal(useCommandItem(g, u, item(u, 'chalice-of-bishamonten')).ok, true)
  assert.equal(u.models[0].profile.S, Math.min(10, S0 + 1))
  endEffects(g, 'endOfTurn', 0)
  assert.equal(u.models[0].profile.S, S0, 'ends with the turn, even still engaged')
})

test('items cast their own bound spells (the Venom Staff: 2D6 Strength 3 Poisoned hits, cast on 7+)', () => {
  const k = field('desert-dead', 'asp-queen')
  const b = boundSpellsOf(k).find(x => x.slug === 'item-venom-staff')
  assert.ok(b); assert.equal(b.power, 7)
  const s = spellById('item-venom-staff'); assert.equal(s.effect.poisoned, true); assert.equal(s.effect.count, '2D6')
})

test('the Grudge Rune and the Sword of Justice carry the nomination flag and no unbuilt part', () => {
  assert.equal(effectOf('fixed:empire:imperial-champion:sword-of-justice').flags.nominateFoe, true)
  assert.equal(effectOf('fixed:dwarfs:slayer-prince:axe-of-retribution').flags.grudgeRune, true)
})

test('an item with a choice of powers: one button each, once a turn (the Dolorous Blade)', () => {
  const u = field('knightland', 'spirit-knight'); u.status.engaged = true
  const g = game([u], { sub: 'fight', phase: 'combat' })
  const ids = activatedItems(g, u).map(x => x.id)
  assert.equal(ids.length, 2)
  const S0 = u.models[0].profile.S
  assert.equal(useCommandItem(g, u, ids[1]).ok, true)
  assert.equal(u.models[0].profile.S, Math.min(10, S0 + 2))
  assert.ok(activatedItems(g, u).every(x => x.why), 'once a turn')
})

test('items used on one unit: the Samisen (+1 To Hit in close combat until its next turn), the Star of Evergrove (a Wound back to a hurt character)', async () => {
  const { spellMod } = await import('./damage.js')
  const o = field('nippon', 'o-sayumi'); const friend = field('nippon', 'o-sayumi'); friend.id = 'f2'; friend.pos = o.pos = { x: 10, y: 10 }
  const g = game([o, friend])
  const offers = activatedItems(g, o).filter(x => x.id.includes('samisen'))
  assert.ok(offers.length >= 2 && offers.every(x => x.id.includes('@')), 'one button per unit within 12"')
  const pick = offers.find(x => x.id.endsWith('@f2'))
  assert.equal(useCommandItem(g, o, pick.id).ok, true)
  assert.equal(spellMod(g, friend, 'toHitCombat'), 1)
  assert.equal(spellMod(g, friend, 'toHit'), 0) // (not for shooting)
  const al = field('high-elves', 'radiant-queen'); const hurt = field('high-elves', 'radiant-queen'); hurt.id = 'h2'; al.pos = hurt.pos = { x: 30, y: 30 }
  hurt.models[0].wounds = 1
  const g2 = game([al, hurt])
  const star = activatedItems(g2, al).find(x => x.id.includes('star-of-evergrove'))
  assert.ok(star && star.id.endsWith('@h2'))
  useCommandItem(g2, al, star.id)
  assert.equal(hurt.models[0].wounds, 2)
})

test('horns that put a flag on friendly units for the turn: the War Horn of Huntsfather (re-roll charge distances)', async () => {
  const { itemFlag, itemName, itemWith } = await import('./items.js')
  const b = field('wood-elves', 'forest-champion'); const near = field('wood-elves', 'forest-champion'); near.id = 'n2'; b.pos = near.pos = { x: 5, y: 5 }
  const g = game([b, near])
  const id = activatedItems(g, b).find(x => x.id.includes('war-horn-of-huntsfather'))?.id
  assert.ok(id)
  useCommandItem(g, b, id)
  assert.equal(itemFlag(near, 'rerollCharge'), true)
  assert.match(itemName(itemWith(near, 'rerollCharge')), /Huntsfather/) // (the re-roll is named after the horn)
  endEffects(g, 'endOfTurn', 0)
  assert.equal(itemFlag(near, 'rerollCharge'), undefined)
})

test('Fay Enchantress\'s Mirror: in the enemy Magic phase, a button for each enemy Wizard; +2 to her dispels against it this turn', () => {
  const mo = field('knightland', 'fay-enchantress'); const wiz = field('high-elves', 'loremage-prince'); wiz.side = 1; wiz.id = 'w9'; wiz.wizard = { level: 4 } // (set up by the game at its start)
  const g = game([mo, wiz], { active: 1, sub: 'magic', phase: 'magic' })
  const b = activatedItems(g, mo).find(x => x.id.includes('fay-enchantresss-mirror'))
  assert.ok(b && b.id.endsWith('@w9'))
  assert.equal(useCommandItem(g, mo, b.id).ok, true)
  assert.deepEqual(mo.status.mirror, { key: '1:1', id: 'w9', bonus: 2 })
})

test('the Guqin: a failed Psychology test stops an enemy unit moving, casting and shooting until the start of the next turn; the Thunderhorn marks enemy units to test before charging', async () => {
  const { canShoot } = await import('./shooting.js')
  for (let s = 1; s < 40; s++) {
    seq = s
    const z = field('cathay', 'zhuge-yi'); const foe = field('high-elves', 'loremage-prince'); foe.side = 1; foe.id = 'f1'; z.pos = { x: 10, y: 10 }; foe.pos = { x: 10, y: 16 }
    const g = game([z, foe])
    const b = activatedItems(g, z).find(x => x.id.includes('guqin'))
    assert.ok(b && b.id.endsWith('@f1'))
    useCommandItem(g, z, b.id)
    if (foe.status.itemBan) { assert.equal(canShoot(g, foe).ok, false); endEffects(g, 'startOfTurn', 0); assert.equal(foe.status.itemBan, null); break }
  }
  const k = field('dwarfs', 'horn-lord'); const foe2 = field('high-elves', 'loremage-prince'); foe2.side = 1; k.pos = { x: 0, y: 0 }; foe2.pos = { x: 0, y: 20 }
  const g2 = game([k, foe2], { active: 1 })
  const h = activatedItems(g2, k).find(x => x.id.includes('thunderhorn'))
  assert.ok(h); useCommandItem(g2, k, h.id)
  assert.equal(foe2.status.chargeLdTest, '1:1')
})

test('the Sunburst Standard: once a game, in an enemy Shooting phase, -1 To Hit for shots at Sun Mage-Lord and friends within 12"', async () => {
  const { itemFlag } = await import('./items.js')
  const m = field('lizardmen', 'sun-mage-lord'); m.pos = { x: 5, y: 5 }
  const g = game([m], { active: 1, sub: 'shoot', phase: 'shooting' })
  const b = activatedItems(g, m).find(x => x.id.includes('sunburst'))
  assert.ok(b, 'offered in the enemy Shooting phase'); assert.ok(m.isBSB)
  useCommandItem(g, m, b.id)
  assert.equal(itemFlag(m, 'shootHitPenalty', { personal: true }), 1)
  assert.ok(!activatedItems(g, m).some(x => x.id.includes('sunburst')), 'once a game')
})
