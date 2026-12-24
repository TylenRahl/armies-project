// Equipment the army books describe in words (2026-12-06): the Old World blunderbuss fallback (Thomas: "use the old world
// blunderbuss"), weapons named as a rulebook weapon plus a change (Saearath, Urumi Sword, Heartshard Glaive, Skaven whip and
// plague censer), missile-only armour (cloaks, pavise), the War Wagon's WAP crew weapons and the Daemon cannons.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip, rangedWeaponsOf, saveFor } from './damage.js'
import { weaponEffects } from './weaponEffects.js'
import { machineWeapon } from './warMachines.js'
import { WAP_ASSORTED_COMBAT } from './vehicles.js'
import { lookupWapWeapon } from '../data/wap/weapons.js'
import { ownExtraAttacks } from './darkelves.js'

const unit = (army, entryId, o = {}) => { const u = fieldUnit(army, { entryId, count: 10, options: [], command: [], items: [], ...o }, 0); equip(u); return u }

test('Razers and Iron Hail Gunners shoot the Old World blunderbuss: 12", S3, AP 1, Multiple Shots (D3)', () => {
  for (const [a, id] of [['chaos-dwarfs', 'razers'], ['grand-cathay', 'iron-hail-gunners']]) {
    const w = rangedWeaponsOf(unit(a, id)).find(x => x.key === 'blunderbuss')
    assert.ok(w, `${a} ${id} has a blunderbuss`)
    assert.equal(w.range, 12); assert.equal(w.S, 3); assert.equal(w.AP, -1)
    assert.ok(w.rules.includes('Multiple Shots (D3)'))
  }
  assert.equal(lookupWapWeapon('blunderbusses', 'estalia').key, 'blunderbuss')
})

test('weapons described as a rulebook weapon keep its rules and add the book\'s change', () => {
  const sae = lookupWapWeapon('Saearath', 'wood-elves')
  assert.equal(sae.base, 'spear'); assert.equal(sae.attacks, 1)
  const fx = weaponEffects(sae, { enemyChargedMe: true, front: true })
  assert.equal(fx.attacks, 1); assert.equal(fx.extraRanks, 1); assert.equal(fx.initiative, 1) // the spear's own rules, p.56
  const urumi = lookupWapWeapon('Urumi sword', 'kingdoms-of-ind')
  assert.equal(urumi.attacks, 2); assert.equal(urumi.S, 'S-1')
  const glaive = lookupWapWeapon('Heartshard Glaive', 'dark-elves')
  assert.equal(glaive.S, 'S+1'); assert.ok(glaive.rules.includes('Killing Blow') && glaive.rules.includes('Magical Attacks'))
  const censer = lookupWapWeapon('Plague censer', 'skaven')
  assert.equal(weaponEffects(censer, { firstRound: true }).strength, 2) // Flail: Strength Bonus (2) in the first round
  const whip = lookupWapWeapon('whip', 'skaven')
  assert.equal(weaponEffects(whip, {}).extraRanks, 2)
})

test('Eternal Guard lose the Saearath\'s extra Attack when they take shields', () => {
  assert.equal(unit('wood-elves', 'eternal-guard').kit.melee.find(w => w.key === 'saearath').attacks, 1)
  assert.equal(unit('wood-elves', 'eternal-guard', { options: [0] } /* May take shields */).kit.melee.find(w => w.key === 'saearath').attacks, 0)
})

test('Giant Rats and Rat Ogres do not carry their Packmasters\' whips', () => {
  assert.ok(!unit('skaven', 'giant-rats').kit.melee.some(w => w.key === 'whip'))
  assert.ok(!unit('skaven', 'rat-ogres', { count: 3 }).kit.melee.some(w => w.key === 'whip'))
})

test('cloaks are Natural Armour against missiles only; the pavise is 4+ against missiles to the front', () => {
  const corsairs = unit('dark-elves', 'black-ark-corsairs')
  assert.equal(saveFor(corsairs, { missile: true }).armour, saveFor(corsairs, {}).armour - 2)
  // (Berserkers: shield 6+, +1 more against missiles for infantry with a shield, WAP Rulebook p.58, then the fur cloak +1)
  const zerk = unit('norsca', 'berserkers')
  assert.equal(saveFor(zerk, {}).armour, 6); assert.equal(saveFor(zerk, { missile: true, front: true }).armour, 4)
  const jez = unit('skaven', 'warplock-jezzails')
  assert.equal(saveFor(jez, { missile: true, front: true }).armour, 4)
  assert.equal(saveFor(jez, { missile: true, front: false }).armour, saveFor(jez, {}).armour)
  assert.equal(saveFor(jez, {}).armour, 7)
})

test('a WAP War Wagon\'s crew weapons are the WAP Empire p.44 ones', () => {
  const names = WAP_ASSORTED_COMBAT.map(w => w.name)
  assert.deepEqual(names, ['ball & chain', 'hook halberd', 'man catcher'])
  assert.equal(WAP_ASSORTED_COMBAT[0].flags.hitMultiplyD, 3)
  assert.ok(WAP_ASSORTED_COMBAT[2].rules.includes('Killing Blow'))
})

test('the Skull Cannon fires as a cannon (D6 then D3, Flaming); the Soul Grinder\'s harvester cannon grapeshot only', () => {
  const sc = machineWeapon(unit('daemons-of-chaos', 'skull-cannon', { count: 1 }))
  assert.equal(sc.kind, 'cannon'); assert.equal(sc.range, 48); assert.equal(sc.min, 12); assert.equal(sc.S, 10)
  assert.equal(sc.mw, 'D6'); assert.equal(sc.bounceMw, 'D3'); assert.ok(sc.flaming); assert.ok(sc.mobile)
  const sg = machineWeapon(unit('daemons-of-chaos', 'soul-grinder', { count: 1 }))
  assert.ok(sg.grapeOnly && sg.misfireWound)
})

test('Tretch Craventail\'s tail weapon is one more Attack', () => {
  const u = unit('skaven', 'tretch-craventail', { count: 1 })
  assert.ok(u.special.has('Extra Attacks (+1)')) // a unit rule: combat.js reads it through ownExtraAttacks
  assert.equal(ownExtraAttacks({ round: 1, active: 0, log: [], listeners: new Set() }, u, () => 1), 1)
})

test('a fur cloak bought in the list counts, as one in the equipment line does', () => {
  const plain = unit('norsca', 'warleaders-jarl', { count: 1 })
  const cloaked = unit('norsca', 'warleaders-jarl', { count: 1, options: [2] }) // May take a fur cloak
  assert.equal(saveFor(cloaked, { missile: true }).armour, saveFor(plain, { missile: true }).armour - 1)
  assert.equal(saveFor(cloaked, {}).armour, saveFor(plain, {}).armour)
})

test('Grenadiers throw grenades, marked as a HOUSE RULE (no book prints them): 6", S4, Armour Piercing (1)', () => {
  for (const a of ['grand-cathay', 'estalia']) {
    const w = rangedWeaponsOf(unit(a, 'grenadiers')).find(x => x.key === 'grenades')
    assert.ok(w, `${a} Grenadiers have grenades`)
    assert.equal(w.name, 'Grenades (house rule)'); assert.match(w.notes, /HOUSE RULE/)
    assert.equal(w.range, 6); assert.equal(w.S, 4); assert.equal(w.AP, -1)
    assert.ok(!w.rules.includes('Flaming Attacks'))
  }
  assert.match(lookupWapWeapon('blunderbuss', 'chaos-dwarfs').name, /Old World profile/)
})

test('a magic buckler is a buckler (the Takai War Fan); missile weapons that re-roll misses carry the flag (the Antique Handgun, Kurnotheal\'s Wrath)', () => {
  const t = unit('nippon', 'takai-katsuyori', { count: 1 })
  assert.ok(t.kit.buckler)
  const j = unit('halflings', 'jolly-bolbottom', { count: 1 })
  assert.ok(rangedWeaponsOf(j).some(w => w.flags?.rerollHit))
  const l = unit('wood-elves', 'the-lady-of-vines', { count: 1 })
  const jav = rangedWeaponsOf(l).find(w => w.range === 12)
  assert.ok(jav && jav.flags?.rerollHit && jav.rules.includes('Multiple Wounds (D3)'))
})

test('a Soul Grinder\'s replacement weapons: Warp Gaze a bolt thrower, Baleful Torrent a fire thrower, Phlegm Bombardment a 12-36" Strength 3 stone thrower', () => {
  const opt = name => { const u0 = unit('daemons-of-chaos', 'soul-grinder', { count: 1 }); u0.options = [`May take ${name}`]; return machineWeapon(u0) }
  assert.equal(opt('Warp Gaze').kind, 'bolt')
  const bt = opt('Baleful Torrent'); assert.equal(bt.kind, 'flame'); assert.ok(bt.misfireWound)
  const pb = opt('Phlegm Bombardment'); assert.equal(pb.kind, 'stone'); assert.equal(pb.range, 36); assert.equal(pb.S, 3); assert.ok(pb.misfireWound && pb.mobile)
})
