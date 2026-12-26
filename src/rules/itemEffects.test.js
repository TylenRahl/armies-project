// Magic items: effects and the buying rules (WAP Rulebook p.94-98).
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../data/wap/adapter.js'
import { newUnit, checkList, itemChoices, unitCost, findEntry } from './roster.js'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { bannersOf } from './items.js'
import { effectOf, categoryProblems } from './itemEffects.js'
import { boundSpellsOf } from './magic.js'

const captain = ARMIES.empire.units.find(e => e.id === 'commanders-captain')
const general = ARMIES.empire.units.find(e => e.id === 'commanders-general')
const wizard = ARMIES.empire.units.find(e => e.id === 'battle-wizards-battle-wizard')
const halb = ARMIES.empire.units.find(e => e.id === 'halberdiers')
const withItems = (e, items, extra = {}) => ({ ...newUnit(e), items, ...extra })
const field = sel => fieldUnit('empire', sel, 0)
const choice = (e, sel, id) => itemChoices('empire', e, sel).find(c => c.id === id)

test('a ward item: Talisman of Preservation gives a 4+ ward (p.96)', () => {
  const u = field(withItems(captain, ['talisman-of-preservation']))
  assert.ok(u.wards.some(w => w.value === 4))
})

test('a weapon Strength bonus: Giant Blade is a hand weapon at S+3 (p.95)', () => {
  const u = field(withItems(captain, ['giant-blade']))
  equip(u)
  assert.equal(u.kit.melee[0].S, 'S+3')
  assert.ok(u.kit.melee[0].rules.includes('Magical Attacks'))
})

test('a stat item: Sword of Battle adds an Attack (p.95)', () => {
  const base = field(newUnit(captain)).models[0].profile.A
  assert.equal(field(withItems(captain, ['sword-of-battle'])).models[0].profile.A, base + 1)
})

test('a magic standard: Razor Standard gives its unit Armour Piercing (1) (p.98)', () => {
  const sel = { ...newUnit(halb), items: ['razor-standard'] }
  sel.command = halb.command.map((c, i) => i).filter(i => /standard/i.test(halb.command[i].name))
  const u = field(sel)
  assert.deepEqual(bannersOf(u), ['razor-standard'])
  assert.deepEqual(effectOf('razor-standard').bannerRules, ['Armour Piercing (1)'])
  assert.equal(effectOf('war-banner').flags.combatResult, 1)
})

test('a bound-spell item: Ruby Ring of Ruin casts Fireball at power level 4 (p.97)', () => {
  const u = field(withItems(captain, ['ruby-ring-of-ruin']))
  const b = boundSpellsOf(u).find(x => x.item === 'ruby-ring-of-ruin')
  assert.equal(b.slug, 'fire-fireball') // (the lore's own id: a bare 'fireball' is no spell, so the ring could not cast)
  assert.equal(b.power, 4)
})

test('allowance: a Captain has 50 points, a General 100 (army list)', () => {
  const sel = withItems(captain, ['sword-of-might', 'talisman-of-preservation'])
  assert.match(checkList({ army: 'empire', points: 2000, units: [sel] }).problems.join('|'), /over its 50-point allowance/)
  const g = withItems(general, ['sword-of-might', 'talisman-of-preservation'])
  assert.doesNotMatch(checkList({ army: 'empire', points: 2000, units: [g] }).problems.join('|'), /allowance/)
  assert.match(choice(captain, withItems(captain, ['sword-of-might']), 'giant-blade').why, /category|already|allowance/)
  assert.equal(unitCost(captain, g).lines.length, 3)
})

test('uniqueness: one of each item in the army (p.94)', () => {
  const l = { army: 'empire', points: 2000, units: [withItems(general, ['relic-sword']), withItems(general, ['relic-sword'])] }
  assert.match(checkList(l).problems.join('|'), /Relic Sword: only one in the army/)
})

test('category limit: one of each category, two Arcane Items with one use-only (p.94, p.96)', () => {
  assert.deepEqual(categoryProblems(['sword-of-might', 'blade-of-slicing']).length, 1)
  assert.equal(categoryProblems(['channeling-staff', 'dispel-scroll']).length, 0)
  assert.equal(categoryProblems(['dispel-scroll', 'power-scroll']).length, 1)
  assert.equal(categoryProblems(['channeling-staff', 'wand-of-jet']).length, 1)
  assert.equal(categoryProblems(['healing-potion', 'warrior-familiar']).length, 0) // p.98
})

test('who may take what: arcane items need a Wizard; standards need a bearer (p.94, p.96, p.98)', () => {
  assert.match(choice(captain, newUnit(captain), 'dispel-scroll').why, /Wizards/)
  assert.equal(choice(wizard, newUnit(wizard), 'dispel-scroll').why, null)
  assert.equal(choice(captain, newUnit(captain), 'war-banner'), undefined) // only a Battle Standard Bearer
  assert.match(choice(halb, newUnit(halb), 'war-banner').why, /standard bearer/)
  assert.equal(choice(captain, newUnit(captain), 'sword-of-might').why, null)
  assert.equal(choice(halb, newUnit(halb), 'sword-of-might'), undefined)
  assert.equal(choice(captain, newUnit(captain), 'empire:daemonslayer-blade')?.why ?? null, null)
  assert.equal(itemChoices('high-elves', captain, newUnit(captain)).some(c => c.id.startsWith('empire:')), false)
})

// ---- per-army effect files, applied by the registry (data/wap/itemEffectsRegistry.js) ----
import { ITEM_EFFECT_FILES } from '../data/wap/itemEffectsRegistry.js'
import { ITEMS } from '../data/wap/items.js'

test('every item effect file in the registry resolves to real items and none is left manual', () => {
  assert.ok(ITEM_EFFECT_FILES.length >= 6)
  for (const { armyId, effects } of ITEM_EFFECT_FILES) {
    for (const k of Object.keys(effects)) {
      const it = ITEMS[k.startsWith('fixed:') ? k : `${armyId}:${k}`]
      assert.ok(it, `${armyId}:${k}`)
      // (items.js keeps a conditional bonus the parser read beside an override that has none of its own)
      const mine = effects[k].kind === 'combo' ? effects[k].parts : [effects[k]]
      const got = it.effect.kind === 'combo' ? it.effect.parts : [it.effect]
      assert.ok(it.effect === effects[k] || mine.every(p => got.includes(p)), `${k}: the hand-written effect is applied`)
    }
  }
})

test('Dwarf Golden Bands of Warfather: +1 Wound and Magic Resistance (3) (Dwarfs p.4)', () => {
  const e = effectOf('dwarfs:golden-bands-of-warfather')
  assert.equal(e.stats.W, 1)
  assert.ok(e.rules.includes('Magic Resistance (3)'))
})

test('Empire Shroud of Pious Emperor: ward 5+ and rules for the unit joined (Empire p.7)', () => {
  const e = effectOf('empire:shroud-of-pious-emperor')
  assert.equal(e.ward.value, 5)
  assert.ok(e.joinRules.includes('Immunity (Fear, Terror)'))
})

test('Empire Doomfire Ring is a bound spell (Empire p.9)', () => {
  assert.equal(effectOf('empire:doomfire-ring').bound.spell, 'fire-the-burning-head')
})

test('Daemons: Awesome Strength +1 S, Ward of Chaos 3+ vs missiles (Chaos Daemons p.9)', () => {
  assert.equal(effectOf('chaos-daemons:awesome-strength').stats.S, 1)
  const w = effectOf('chaos-daemons:ward-of-chaos').ward
  assert.equal(w.value, 3)
  assert.ok(w.shootingOnly)
})
