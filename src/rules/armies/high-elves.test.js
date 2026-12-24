import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import { elvenGraceWard, swordmasterWard } from './high-elves.js'
const fld = id => { const u = fieldUnit('high-elves', newUnit(ARMIES['high-elves'].units.find(x => x.id === id)), 0); u.placed = true; return u }
const g = (...units) => ({ round: 1, active: 0, units, log: [], effects: [] })

test('Martial Prowess (p.3): re-roll 1s to hit in close combat only', () => {
  const u = fld('sentinels')
  assert.equal(armyHooks.rerollHit1(g(u), u, { shooting: false }), true)
  assert.equal(armyHooks.rerollHit1(g(u), u, { shooting: true }), false)
})
test('Elven Grace (p.3): Dodge 6+ in combat, not against attackers striking first', () => {
  const u = fld('sentinels') // I 5
  assert.equal(elvenGraceWard(u, { phase: 'combat', attackInit: 3 }).value, 6)
  assert.equal(elvenGraceWard(u, { phase: 'combat', attackInit: 5 }).value, 6)
  assert.equal(elvenGraceWard(u, { phase: 'combat', attackInit: 6 }), null)
  assert.equal(elvenGraceWard(u, { phase: 'combat', attackInit: 104 }), null)
  assert.equal(elvenGraceWard(u, { phase: 'shooting' }), null)
})
test('Swordmaster (p.3): Dodge 6+ vs S3 missiles, cancels great weapon -2 Initiative', () => {
  const u = fld('swordmasters-of-hoeth')
  assert.ok(swordmasterWard(u, { phase: 'shooting', strength: 3 }))
  assert.equal(swordmasterWard(u, { phase: 'shooting', strength: 4 }), null)
  assert.equal(swordmasterWard(u, { phase: 'shooting', strength: 3, template: true }), null)
  assert.equal(armyHooks.initiative(g(u), u, { penalty: -2 }), 2)
  assert.equal(armyHooks.initiative(g(u), u, { penalty: 0 }), 0)
})
test("Lileath's Blessing (p.3): +1 dispel; Dragon Armour (p.3): ward 6+ and Immunity (Flaming Attacks); Lion Cloak", () => {
  const m = fld('mages-mage'), dp = fld('dragon-princes-of-caledor'), wl = fld('white-lions-of-chrace')
  assert.equal(armyHooks.dispelModifier(g(m), m, {}), 1)
  assert.ok(armyHooks.wards(g(dp), dp, { phase: 'shooting' }).some(w => w.value === 6 && /Dragon/.test(w.source)))
  assert.ok(armyHooks.rulesOf(g(dp), dp, {}).includes('Immunity (Flaming Attacks)'))
  assert.ok(armyHooks.rulesOf(g(wl), wl, {}).includes('Lion Cloak'))
})

test('Valour of Ages (p.3): re-roll failed Panic only when Dark Elves caused it', () => {
  const u = fld('sentinels'), de = { army: 'dark-elves' }, o = { army: 'empire' }
  assert.equal(armyHooks.rerollPanic(g(u), u, { from: de, why: 'x' }), true)
  assert.equal(armyHooks.rerollPanic(g(u), u, { from: o, why: 'x' }), false)
})
test('Fiery Breath (p.3): S4 Breath Weapon with Flaming Attacks on a Dragon Mage', async () => {
  const { equip } = await import('../damage.js')
  const d = fld('dragon-mages-of-caledor'); equip(d)
  assert.equal(d.kit.breath?.name, 'Fiery Breath'); assert.equal(d.kit.breath.S, '4')
  assert.ok(d.kit.breath.rules.includes('Flaming Attacks'))
})

test('Witness to Destiny (p.30), Lion Coat (p.29), Quicksilver Shot (p.18), Attuned to Magic (p.33)', () => {
  const pg = fld('phoenix-guard'), wl = fld('war-lions-of-chrace'), hm = fld('handmaidens-of-the-everqueen'), fp = fld('flamespyre-phoenix')
  assert.ok(armyHooks.wards(g(pg), pg, { phase: 'shooting' }).some(w => w.value === 4))
  assert.ok(armyHooks.rulesOf(g(wl), wl, {}).includes('Lion Cloak'))
  assert.ok(armyHooks.rulesOf(g(hm), hm, {}).includes('Quick Shot'))
  assert.ok(armyHooks.wards(g(fp), fp, { phase: 'shooting' }).some(w => w.value === 5))
  assert.ok(armyHooks.rulesOf(g(fp), fp, {}).includes('Magical Attacks'))
})
test('Curse of Aenarion (p.14): 3+ ward only at 1 Wound', () => {
  const l = fld('lords-of-aenarion')
  assert.ok(!armyHooks.wards(g(l), l, { phase: 'shooting' }).some(w => w.value === 3))
  l.models.find(m => m.wounds > 0).wounds = 1
  assert.ok(armyHooks.wards(g(l), l, { phase: 'shooting' }).some(w => w.value === 3))
})

// ---- pass C: High Magic spells, attribute, items ----
import { LORES, spellById } from '../../data/wap/lores.js'
import { ITEMS } from '../../data/wap/items.js'
import { effectOf } from '../itemEffects.js'
import { executeSpell, onCastAttribute } from '../spellEffects.js'
import { rollToHit } from '../shooting.js'
const wiz = () => { const m = fld('mages-mage'); m.side = 0; m.placed = true; return m }
const gm = (...u) => ({ round: 1, active: 0, units: u, log: [], effects: [], rng: () => 0.5, magic: {}, listeners: new Set() })

test('Lore of High Magic spells are structured (p.4)', () => {
  for (const k of ['drain-magic', 'apotheosis', 'fortune-is-fickle', 'curse-of-arrow-attraction']) assert.notEqual(spellById('high-elves-high-magic-' + k).effect.kind, 'manual', k)
  assert.equal(LORES['high-elves-high-magic'].attribute.effect.kind, 'cumulative-ward')
})
test('Shield of Saphery (p.4): each cast adds a step to the Magical Ward, 6+ then 5+', () => {
  const m = wiz(); const game = gm(m)
  const lore = LORES['high-elves-high-magic']
  onCastAttribute(game, m, lore, {}, {})
  assert.ok(armyHooks.wards(game, m, { phase: 'shooting' }).some(w => w.value === 6 && /Saphery/.test(w.source)))
  onCastAttribute(game, m, lore, {}, {})
  assert.ok(armyHooks.wards(game, m, { phase: 'shooting' }).some(w => w.value === 5 && /Saphery/.test(w.source)))
})
test('Drain Magic (p.4) ends spells lasting to the next Magic phase on the target', async () => {
  const m = wiz(); const t = fld('sentinels'); const game = gm(m, t)
  let reverted = false
  game.effects.push({ kind: 'mod', unitId: t.id, until: 'nextMagicPhase', spellName: 'X', revert: () => { reverted = true } }, { kind: 'mod', unitId: 'other', until: 'nextMagicPhase' })
  const s = spellById('high-elves-high-magic-drain-magic')
  await executeSpell(game, m, s, t, {})
  assert.equal(reverted, true); assert.equal(game.effects.length, 1)
})
test('Curse of Arrow Attraction (p.4): shooters at the target get a re-roll of failed To Hit', async () => {
  const m = wiz(); const t = fld('sentinels'); const game = gm(m, t)
  await executeSpell(game, m, spellById('high-elves-high-magic-curse-of-arrow-attraction'), t, {})
  const { spellRerolls } = await import('../damage.js')
  const rr = spellRerolls(game, t, 'toHitAgainst')
  assert.equal(rr.length, 1); assert.equal(rr[0].test(2, false), true); assert.equal(rr[0].test(5, true), false)
})
test('Apotheosis (p.4) heals one Wound and grants Fear', async () => {
  const m = wiz(); const game = gm(m)
  const r = await executeSpell(game, m, spellById('high-elves-high-magic-apotheosis'), m, {})
  assert.ok(JSON.stringify(r).includes('Fear'))
})
test('High Elf items are structured (helm of fortune, guardian phoenix, jewel of the dusk, tyrion armour)', () => {
  assert.notEqual(ITEMS['high-elves:guardian-phoenix'].effect.kind, 'manual')
  assert.equal(effectOf('high-elves:jewel-of-the-dusk').flags.extraPowerDice, 1)
  assert.equal(effectOf('high-elves:loremasters-cloak').ward.value, 3)
  assert.equal(effectOf('fixed:high-elves:tyrion:dragon-armour-of-aenarion').armour.fixed, 2)
  assert.ok(effectOf('high-elves:seerstaff-of-saphery').rules.includes('Loremaster'))
})

// ---- leftovers pass: rules that need the game state (heRules.js) ----
import { createGame } from '../game.js'
import { DEFAULT_LISTS } from '../defaultLists.js'
import { removeUnit } from '../damage.js'
import { enemyAuraSum, statMod } from './index.js'
import { attunedScore, attunedEffect, phoenixCounters } from './heRules.js'
const game = () => { const x = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false }); x.units.length = 0; return x }
const put = (gm, u, x, y, side = 0) => { u.side = side; u.placed = true; u.pos = { x, y }; gm.units.push(u); return u }
const fldOpt = (id, optName) => {
  const e = ARMIES['high-elves'].units.find(x => x.id === id); const sel = newUnit(e)
  sel.options = [...sel.options, e.options.findIndex(o => o.name === optName)]
  const u = fieldUnit('high-elves', sel, 0); return u
}

test('Frostheart Phoenix (p.33): swaps Flaming for Ice Attacks and Natural Armour (5+); enemy in contact -1 Strength', () => {
  const gm = game()
  const f = put(gm, fldOpt('flamespyre-phoenix', 'May be upgraded to a Frostheart Phoenix'), 20, 20)
  assert.ok(f.special.has('Ice Attacks') && f.special.has('Natural Armour (5+)'))
  assert.ok(!f.special.has('Flaming Attacks') && !f.special.has('Phoenix Reborn') && !f.special.has('Wake of Fire'))
  const foe = put(gm, fld('sentinels'), 20, 22, 1); foe.army = 'empire'
  assert.equal(enemyAuraSum(gm, foe, 'S'), 0)
  f.engagedWith = { [foe.id]: 'front' }; foe.engagedWith = { [f.id]: 'front' }
  assert.equal(enemyAuraSum(gm, foe, 'S'), -1)
  foe.special.add('Immunity (Ice Attacks)')
  assert.equal(enemyAuraSum(gm, foe, 'S'), 0)
  const fs = fld('flamespyre-phoenix'); assert.ok(fs.special.has('Phoenix Reborn') && !fs.special.has('Ice Attacks'))
})

test('Attuned to Magic (p.33): Winds roll / (1000s of points, rounded up) picks the effect', () => {
  const gm = game(); gm.points = 2000
  const fp = put(gm, fld('flamespyre-phoenix'), 10, 10)
  const base = statMod(gm, fp, 'S'), baseA = statMod(gm, fp, 'A')
  const wardOf = () => armyHooks.wards(gm, fp, { phase: 'shooting' }).find(w => /Attuned/.test(w.source)).value
  const set = dice => { gm.magic = { windsDice: dice } }
  set([4, 3]); assert.equal(attunedScore(gm), 4); assert.equal(attunedEffect(gm), 'breeze'); assert.equal(statMod(gm, fp, 'A'), baseA + 1)
  set([4, 6]); assert.equal(attunedEffect(gm), 'winds'); assert.equal(statMod(gm, fp, 'S'), base + 1)
  set([5, 6]); assert.equal(attunedEffect(gm), 'gale'); assert.equal(wardOf(), 4)
  set([3, 3]); assert.equal(attunedEffect(gm), 'zephyr'); assert.equal(statMod(gm, fp, 'S'), base - 1)
  set([6, 6]); assert.equal(attunedScore(gm), 6)
  set([1, 3]); assert.equal(attunedScore(gm), 2); assert.equal(attunedEffect(gm), 'dearth'); assert.equal(wardOf(), 6)
  gm.points = 1000; set([3, 3]); assert.equal(attunedScore(gm), 6); set([1, 3]); gm.points = 3000; assert.equal(attunedScore(gm), 2) // 1000 points: divide by 1
  gm.magic = null; assert.equal(wardOf(), 5)
})

test('Prayers of Mathlann (p.16): at the start of your turn a passed Leadership test gives Armour of Mathlann or Writhing Mists until your next turn', () => {
  const gm = game(); gm.active = 0
  const w = put(gm, fld('priests-of-mathlann-mist-weaver'), 10, 10)
  const other = put(gm, fld('sentinels'), 40, 40, 1)
  w.models[0].profile.Ld = 12 // cannot fail
  armyHooks.turnStart(gm, null, {})
  assert.ok(armyHooks.wards(gm, w, { phase: 'combat' }).some(x => /Armour of Mathlann/.test(x.source) && x.value === 6))
  assert.equal(armyHooks.toHitShotAgainst(gm, w, { foe: other }), 0)
  w.prayer = 'The Writhing Mists'
  armyHooks.turnStart(gm, null, {}) // the old prayer ends at the start of your next turn; a new one replaces it
  assert.ok(!armyHooks.wards(gm, w, { phase: 'combat' }).some(x => /Armour of Mathlann/.test(x.source)))
  assert.equal(armyHooks.toHitShotAgainst(gm, w, { foe: other }), -1)
  // fleeing: no prayer
  gm.effects = []; w.status.fleeing = true; armyHooks.turnStart(gm, null, {})
  assert.equal(gm.effects.length, 0)
})

test('Phoenix Reborn (p.33): a counter is placed; D6 1-2 dead, 3-5 Flame Kindled, 6 reborn with D3+2 Wounds', () => {
  const gm = game()
  const fp = put(gm, fld('flamespyre-phoenix'), 20, 20)
  const bystander = put(gm, fld('sentinels'), 20, 22, 1); bystander.army = 'high-elves'
  removeUnit(gm, fp, 'wiped out')
  assert.ok(fp.status.removed); assert.equal(gm.phoenixCounters.length, 1)
  const fixed = n => { gm.rng = () => (n - 0.5) / 6 } // makes every D6 come out as n
  const before = bystander.models.filter(m => m.wounds > 0).length
  fixed(4); phoenixCounters(gm)
  assert.equal(gm.phoenixCounters.length, 1, 'Flame Kindled: the counter stays')
  assert.ok(gm.log.some(l => /Flame Kindled/.test(l.text)))
  assert.ok(bystander.models.filter(m => m.wounds > 0).length <= before)
  bystander.pos = { x: 40, y: 40 }; fixed(6); phoenixCounters(gm)
  assert.equal(gm.phoenixCounters.length, 0); assert.ok(!fp.status.removed)
  assert.ok(fp.models[0].wounds >= 3 && fp.models[0].wounds <= 5)
  removeUnit(gm, fp, 'wiped out'); fixed(2); phoenixCounters(gm)
  assert.equal(gm.phoenixCounters.length, 0); assert.ok(fp.status.removed, 'Dead Embers')
})

test('Omens (p.33): Hope gives friends within 12" a Panic re-roll; Sacrifice gives Elves within 6" Hatred', () => {
  const gm = game()
  const a = put(gm, fldOpt('flamespyre-phoenix', 'May take Omen of Hope'), 10, 10)
  const b = put(gm, fld('sentinels'), 18, 10), far = put(gm, fld('sentinels'), 40, 10)
  assert.equal(armyHooks.rerollPanic(gm, b, { from: null }), true)
  assert.equal(armyHooks.rerollPanic(gm, far, { from: null }), false)
  const c = put(gm, fldOpt('flamespyre-phoenix', 'May take Omen of Sacrifice'), 30, 30)
  const near = put(gm, fld('sentinels'), 33, 30)
  assert.equal(armyHooks.hates(gm, near, { foe: far }), true)
  assert.equal(armyHooks.hates(gm, far, { foe: near }), false)
  void a; void c
})
