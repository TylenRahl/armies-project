// Special characters' items, second batch (2026-12-06): weapon kinds on magic weapons, hits multiplied, fixed To Hit
// scores, To Wound penalties, hit-back items, weapon-breaking, mundane weapons, challenge-only rules, one-shot missiles,
// once-a-game breath, free casting dice, dispel-pool items, missile-only armour, character Battle Standards.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip, rangedWeaponsOf, saveFor } from './damage.js'
import { effectOf, weaponProfile } from './itemEffects.js'
import { weaponEffects } from './weaponEffects.js'

const field = (army, entryId) => { const u = fieldUnit(army, { entryId, count: 1, options: [], command: [], items: [] }, 0); u.placed = true; equip(u); return u }
const flags = id => effectOf(id).flags

test('a magic lance keeps the lance\'s charge bonuses (the Star Lance: +2 Initiative, +2 Strength on the charge)', () => {
  const w = weaponProfile('fixed:high-elves:dragon-lord:star-lance')
  assert.equal(w.base, 'lance')
  const fx = weaponEffects(w, { charged: true, chargedTarget: true, firstRound: true })
  assert.equal(fx.initiative, 2); assert.equal(fx.strength, 2)
  assert.equal(weaponEffects(w, { charged: false }).strength, 0)
})

test('item flags for the second batch', () => {
  assert.equal(flags('fixed:albion:cormac-chath:caladbolg-claymore').hitMultiplyD, 3)
  assert.equal(flags('fixed:frostland:stepan-rasin:the-silver-shard').hitMultiplyD, 6)
  assert.equal(flags('fixed:amazons:lysippe:lizard-bane').hitsOn, 2)
  assert.equal(flags('fixed:kingdoms-of-ind:urjana:kaustubha').enemyHitsOn6, true)
  assert.equal(flags('fixed:albion:cormac-chath:seal-of-chath').enemyWoundPenalty, true)
  assert.equal(flags('fixed:frostland:ice-queen:the-crystal-cloak').enemyWoundPenalty, 'combat')
  assert.equal(flags('fixed:nippon:odari-nobuhide:guard-breaker').noParry, true)
  assert.equal(flags('fixed:dark-elves:guard-captain:the-armour-of-grief').hitBackOnHit, 5)
  assert.equal(flags('fixed:ratmen:head-hunter:hexstone-armour').hitBackOnSave, 5)
  assert.equal(flags('fixed:knightland:crusader-knight:morning-star-of-fracasse').breakWeaponOnHit, 4)
  assert.equal(flags('fixed:frostland:naryska-leysa:totem-of-ursus').mundaneWeapons, true)
  assert.deepEqual(flags('fixed:chaos-daemons:skulltaker:the-slayer-sword').challengeRules, ['Heroic Killing Blow'])
  assert.equal(flags('fixed:empire:fire-wizard:the-fire-stone-of-agni').freeCastDice, 2)
  assert.equal(flags('fixed:lizardmen:ancient-mage-lord:amulet-of-first-city').dispelPoolDice, 1)
  assert.equal(flags('fixed:wood-elves:ancient-treelord:sword-of-daith').rage, true)
})

test('the Black Arrow is a one-shot 24" Strength 10 missile; Sun Prince\'s Sun Sword a once-a-game Strength 3 breath', () => {
  const b = field('knightland', 'outlaw-archer')
  const arrow = rangedWeaponsOf(b).find(w => /Black Arrow/.test(w.name))
  assert.equal(arrow.range, 24); assert.equal(arrow.S, 10); assert.ok(arrow.flags.oneShot); assert.ok(arrow.itemId)
  const t = field('high-elves', 'sun-prince')
  assert.equal(t.kit.breath.S, '3'); assert.ok(t.kit.breath.rules.includes('Flaming Attacks'))
})

test('missile-only armour: the Cape of Feathers is Natural Armour (4+) against shots only', () => {
  const s = field('wood-elves', 'wild-hunter-champion')
  assert.equal(saveFor(s, { missile: true }).armour, saveFor(s, {}).armour - 3)
})

test('Maiden Knight carries the army\'s Battle Standard', () => {
  assert.equal(field('knightland', 'maiden-knight').isBSB, true)
})

test('wound tests, anti-spell items, item auras that rally, upgrades re-rolling wounds and penalising hits', async () => {
  const { readUpgrade } = await import('./upgrades.js')
  assert.deepEqual(flags('fixed:ratmen:spiked-tail-chief:blade-of-corruption').woundTest, { stat: 'T', per: 'wound', extra: 1 })
  assert.equal(flags('fixed:amazons:lwaxana:amulet-of-the-great-toad').autoDispel, 4)
  assert.equal(flags('fixed:dark-elves:blood-crone:amulet-of-dark-fire').dispelBonusVsTarget, 5)
  assert.equal(effectOf('fixed:dwarfs:white-elder:rune-helm-of-water-hold').auras[0].autoRally, true)
  assert.equal(readUpgrade('A Pegasus with this upgrade re-roils failed To Wound rolls.').rerollWound, true)
  assert.deepEqual(readUpgrade('All enemy missile attacks targeting the model suffer -1 To Hit.').hitPenalty, { missile: true, combat: false })
  // not read: a condition
  assert.ok(readUpgrade('The model may re-roll failed rolls To Wound against enemies with Toughness 5 or higher.').unread.length)
})

test('double Unit Strength (the Amulet of the Emperor\'s Favour) and the -1 Strength / Predatory Fighter flags', async () => {
  const { unitStrength } = await import('./troops.js')
  const h = field('cathay', 'hua-gongzhu')
  const plain = { ...h, items: [] }
  assert.equal(unitStrength(h), unitStrength(plain) * 2)
  assert.equal(flags('fixed:cathay:storm-dragon:vambraces-of-yin').enemyStrengthMinus, 'all')
  assert.equal(flags('fixed:lizardmen:albino-champion:the-mace-of-ulumak').predatory5, true)
  const { predatoryExtraAttacks } = await import('./armies/lizardmen.js')
  assert.equal(predatoryExtraAttacks([6, 5, 1, 6], 6), 2); assert.equal(predatoryExtraAttacks([6, 5, 1, 6], 5), 3)
})
