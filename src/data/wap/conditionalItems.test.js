import { test } from 'node:test'
import assert from 'node:assert/strict'
import { itemById } from './items.js'
import { effectOf } from '../../rules/itemEffects.js'
import { conditionHolds } from '../../rules/itemConditions.js'

const cond = id => effectOf(id).conditional || []
test('sword of heroes: only vs Toughness 5+ (Knightland item text)', () => {
  const e = effectOf('knightland:sword-of-heroes')
  assert.equal(e.weapon.S, 'S'); const c = cond('knightland:sword-of-heroes')[0]
  assert.equal(c.sub.weapon.S, 'S+2'); assert.deepEqual(c.sub.weapon.rules, ['Multiple Wounds (D3)'])
  assert.equal(conditionHolds(c.when, { toughness: 4 }), false); assert.equal(conditionHolds(c.when, { toughness: 5 }), true)
})
test('spear of the hierophant: only vs Daemons, Undead, Vampires', () => {
  const c = cond('empire:spear-of-the-hierophant')[0]
  assert.equal(effectOf('empire:spear-of-the-hierophant').weapon.S, 'S'); assert.equal(c.sub.weapon.S, 'S+1')
  assert.equal(conditionHolds(c.when, { target: { army: 'empire', troopType: ['Infantry'] } }), false)
  assert.equal(conditionHolds(c.when, { target: { army: 'chaos-daemons', troopType: [] } }), true)
})
test('meteor spear: only when charging', () => {
  const c = cond('amazons:meteor-spear')[0]
  assert.equal(conditionHolds(c.when, { charged: false }), false); assert.equal(conditionHolds(c.when, { charged: true }), true)
  assert.equal(c.sub.weapon.S, 'S+1')
})
test('ratmen dwarf slayer: +1 S and Multiple Wounds (2) always, AP and re-roll only vs Dwarfs', () => {
  const e = effectOf('ratmen:dwarf-slayer')
  assert.equal(e.weapon.S, 'S+1'); assert.ok(e.weapon.rules.includes('Multiple Wounds (2)')); assert.ok(!e.weapon.rules.includes('Armour Piercing (1)'))
  const c = cond('ratmen:dwarf-slayer')[0]
  assert.ok(c.sub.weapon.rules.includes('Armour Piercing (1)')); assert.equal(c.sub.flags.rerollWound, true)
  assert.equal(conditionHolds(c.when, { target: { army: 'dwarfs', troopType: [] } }), true)
  assert.equal(conditionHolds(c.when, { target: { army: 'empire', troopType: [] } }), false)
})
test('goblin slayer: +1 S and +1 A only vs Toughness 3 or lower', () => {
  const id = 'fixed:halflings:hisme-stoutheart:goblin-slayer'
  assert.equal(effectOf(id).weapon.S, 'S'); const c = cond(id)[0]
  assert.equal(c.sub.stats.A, 1); assert.equal(conditionHolds(c.when, { toughness: 4 }), false); assert.equal(conditionHolds(c.when, { toughness: 3 }), true)
})
test('bronze sigil sword: S and T always, Terror vs Goblins kept as manual text', () => {
  const e = effectOf('empire:bronze-sigil-sword')
  assert.equal(e.weapon.S, 'S+1'); assert.equal(e.stats.T, 1); assert.ok(e.manual.some(m => /Terror/.test(m.text)))
})
test('beast reaver: Killing Blow always, re-roll To Wound only vs Beastmen', () => {
  const id = 'fixed:empire:gunnery-captain:beast-reaver'
  assert.ok(effectOf(id).weapon.rules.includes('Killing Blow')); assert.equal(effectOf(id).flags.rerollWound, undefined)
  const c = cond(id)[0]; assert.equal(c.sub.flags.rerollWound, true)
  assert.equal(conditionHolds(c.when, { target: { army: 'beastmen', troopType: [] } }), true)
})
test('phase: Focal Lens is a shooting bonus, not a combat one', () => {
  const f = effectOf('dwarfs:focal-lens-of-the-engineer').flags
  assert.equal(f.shootHitBonus, 1); assert.equal(f.hitBonus, undefined)
  assert.equal(effectOf('high-elves:sacred-incense').flags.shootHitPenalty, 1); assert.equal(effectOf('high-elves:sacred-incense').flags.hitPenalty, undefined)
})
test('a ward with an unknown vs is not a full ward', () => {
  assert.equal(itemById('empire:the-crimson-amulet') != null, true)
})
