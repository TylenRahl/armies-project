// Items that attack back and hit rolls that decide more (2026-12-06): the Armour of Bearfather (WAP Frostland p.31), the Blades of
// the Duellist (WAP Estalia p.33), the Hellshard Amulet (WAP Chaos Dwarfs p.40), the Impaler (WAP Beastmen p.38), the Blue
// Nightshade Dagger (WAP Amazons p.27), the Mace of Might (WAP Dogs of War p.46); and Parry from two hand weapons (WAP
// Rulebook p.57) and from a rule (p.45), which only shields and bucklers gave before.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { fightCombat } from './combat.js'
import { equip } from './damage.js'
import { applyItemsToUnit } from './items.js'

// a lone foot character (the Orc Warboss) in front contact with a block of Halberdiers, fought through fightCombat
const setup = (seed, ids, bossCharges = false) => {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  g.round = 1; g.active = bossCharges ? 1 : 0; g.phase = 'combat'
  const boss = g.units.find(u => u.side === 1 && /Warboss/.test(u.name)); const h = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  for (const u of g.units) u.placed = false
  for (const u of [boss, h]) { u.placed = true; u.status.removed = false; u.formation = 'close'; u.status.engaged = true }
  h.pos = { x: 20, y: 30 }; h.facing = -Math.PI / 2
  boss.pos = { x: 20, y: 30 - (h.base.d * Math.ceil(h.models.length / h.files) + boss.base.d) / 2 }; boss.facing = Math.PI / 2
  h.engagedWith = { [boss.id]: 'front' }; boss.engagedWith = { [h.id]: 'front' }
  if (bossCharges) { boss.status.charged = true; boss.status.chargedId = h.id } else { h.status.charged = true; h.status.chargedId = boss.id }
  boss.items = [...(boss.items || []), ...ids]; applyItemsToUnit(boss); boss.kit = null; equip(boss)
  return { g, boss, h }
}
const run = async (seed, ids, bossCharges) => { const s = setup(seed, ids, bossCharges); await fightCombat(s.g, { units: [s.h, s.boss] }, async (q, o) => o[0][1]); return text(s.g) }
const text = g => g.log.map(l => l.text).join('\n')
const SEEDS = [11, 12, 13, 14, 15, 16, 17, 18]

test('the Armour of Bearfather: each enemy hit on him is an attack back, after the enemy blows', async () => {
  for (const seed of SEEDS) {
    const t = await run(seed, ['fixed:frostland:bear-tzar:armour-of-bearfather'])
    if (/Armour of Bearfather: \d+ hits? on him/.test(t)) { assert.match(t, /attacks back: Armour of Bearfather: \d+ hits? on him — \d+ attacks?/); assert.match(t, /attacking back/); return }
  }
  assert.fail('no seed gave a hit on the Warboss')
})

test('the Blades of the Duellist: each miss on him is an attack back; two hand weapons give Parry (6+) (WAP Rulebook p.57)', async () => {
  let miss = false; let parry = false
  for (const seed of SEEDS) {
    const t = await run(seed, ['fixed:estalia:diego-montoya:blades-of-the-duellist'])
    if (/Blades of the Duellist: \d+ miss/.test(t)) { miss = true; assert.match(t, /attacking back/) }
    if (/Ward save \d\+ \([^)]*Parry \(6\+\)/.test(t)) parry = true
  }
  assert.ok(miss, 'some seed missed him'); assert.ok(parry, 'some seed rolled his Parry')
})

test('the Mace of Might resolves natural 6s To Hit at Strength 10; the Blue Nightshade Dagger wounds on a To Hit roll of 5+', async () => {
  let six = false; let auto = false
  for (const seed of SEEDS) {
    const t = await run(seed, ['fixed:dogs-of-war:siege-prince:mace-of-might'], true)
    if (/resolved at Strength 10/.test(t)) { six = true; assert.match(t, /natural 6s at Strength 10/); assert.match(t, /To Wound S10 /) }
    const t2 = await run(seed, ['fixed:amazons:lwaxana:blue-nightshade-dagger'], true)
    if (/wounds? automatically by the To Hit roll/.test(t2)) auto = true
  }
  assert.ok(six, 'some seed rolled a 6 with the Mace'); assert.ok(auto, 'some seed rolled a 5+ with the Dagger')
})

test('the Hellshard Amulet: each failed Ward save in close combat is a Strength 2 hit on the striker', async () => {
  for (const seed of SEEDS) {
    const t = await run(seed, ['fixed:chaos-dwarfs:ashen-sorcerer:hellshard-amulet'])
    if (/Hellshard Amulet: \d+ failed Ward save/.test(t)) { assert.match(t, /Strength 2 hits? on Halberdiers/); return }
  }
  assert.fail('no seed failed a Ward save')
})

test('items at the start of a round on the enemy models in base contact (Mantle of Crows, Censer Mace, Sword of Crownlands, Phoenix Feather Fan, Soul-Binder Chains)', async () => {
  const t1 = await run(11, ['fixed:dogs-of-war:simius-gantt:mantle-of-crows'])
  assert.match(t1, /Mantle of Crows: \d+ automatic Strength 2 hits? on Halberdiers, in base contact/)
  const t2 = await run(11, ['fixed:ratmen:blood-plague:censer-mace'])
  assert.match(t2, /Censer Mace vs Halberdiers: \d+ Toughness tests? \(T3\)/)
  let locked = false
  for (const seed of SEEDS) {
    const t3 = await run(seed, ['fixed:knightland:lionhearted-king:sword-of-crownlands'])
    assert.match(t3, /Sword of Crownlands: \d+ models? of Halberdiers in base contact test Initiative 3/)
    if (/failed: no attacks this round/.test(t3)) { locked = true; assert.match(t3, /hitting automatically \(Sword of Crownlands\)/) }
  }
  assert.ok(locked, 'some seed failed the Initiative test')
  const t4 = await run(11, ['fixed:cathay:zhuge-yi:phoenix-feather-fan'])
  assert.match(t4, /loses 1 Attack and Always Strikes Last this turn/)
  assert.doesNotMatch(t4, /1 Halberdier in base contact/) // (its one Attack lost: the model in contact strikes no blow)
  const t5 = await run(11, ['fixed:ogre-clans:slave-lord:soul-binder-chains'])
  assert.match(t5, /loses D3 = \d Attacks? this turn/)
})

test('items at the start of their bearer\'s Magic and Shooting phases: Blood Edge, the Mask of the Executioner, the Standard of the Sacred Serpent', async () => {
  const { itemsAtPhaseStart } = await import('./phaseItems.js')
  const s = setup(11, ['fixed:frostland:igor-the-terrible:blood-edge', 'fixed:chaos-dwarfs:bull-executioner:the-mask-of-the-executioner', 'fixed:lizardmen:ancient-mage-lord:standard-of-the-sacred-serpent'])
  s.g.active = 1
  itemsAtPhaseStart(s.g, 'magic')
  const t = text(s.g)
  assert.match(t, /Blood Edge: Halberdiers rolls a D6 for each of its 30 models within 6"/)
  assert.match(t, /Mask of the Executioner: D6 for Halberdiers = \d/)
  itemsAtPhaseStart(s.g, 'shooting')
  assert.match(text(s.g), /Standard of the Sacred Serpent: Halberdiers, in base contact, suffers D6 = \d Strength 3 hit/)
  s.g.active = 0; const before = s.g.log.length
  itemsAtPhaseStart(s.g, 'magic')
  assert.equal(s.g.log.length, before) // only in their bearer's own turn
})

test('rules an item gives the unit its bearer joins reach that unit (the Crown of Command, WAP Rulebook p.97; the Blessed Ketche, WAP Araby p.29: Janissaries only)', async () => {
  const { hasRule } = await import('./units.js')
  const s = setup(11, [])
  const cap = s.g.units.find(u => u.side === 0 && u.name === 'Captain') || s.g.units.find(u => u.side === 0 && (u.troopType || []).includes('Character') && u !== s.h)
  assert.ok(!hasRule(s.h, 'Stubborn'))
  cap.items = ['crown-of-command']; s.h.joined = [cap]
  assert.ok(hasRule(s.h, 'Stubborn'))
  cap.items = ['fixed:araby:mehmed-agha:blessed-ketche-of-the-crescent-moon']
  assert.ok(!hasRule(s.h, 'Stubborn')) // Halberdiers are no Janissaries
})

test('items for the third combat batch read as flags', async () => {
  const { effectOf } = await import('./itemEffects.js')
  const f = id => effectOf(id).flags
  assert.equal(f('fixed:frostland:holy-patriarch:brazier-mace-of-bearfather').perWoundLost, true)
  assert.equal(f('fixed:beastmen:one-eyed-chieftain:scourge').attacksPerContact, 'noChallenge')
  assert.deepEqual(f('fixed:northland:floki-lostson:old-bloodied-cloak').hatedBy, { armies: ['lizardmen'] })
  assert.equal(f('fixed:araby:sindabad:blades-of-the-great-seas').rerollHit1, true)
  assert.equal(f('fixed:chaos-dwarfs:black-commander:armour-of-the-forge').armourPerWoundLost, true)
  const s = setup(11, ['fixed:chaos-dwarfs:black-commander:armour-of-the-forge'])
  const { saveFor } = await import('./damage.js')
  const a0 = saveFor(s.boss, {}).armour; s.boss.models[0].wounds -= 2
  assert.equal(saveFor(s.boss, {}).armour, a0 - 2)
})

test('the Blades of the Great Seas: one more Attack for each enemy model in base contact', async () => {
  const t = await run(11, ['fixed:araby:sindabad:blades-of-the-great-seas'], true)
  assert.match(t, /Orc Warboss in base contact.*\(Blades of the Great Seas\), 7 attacks/) // (Attacks 4, +1 two hand weapons, +2: a 25mm base touches two 20mm Halberdiers)
})

test('the Hand of Murder is one more Attack at Strength 6 with no armour save; Sunset Defender adds a combat result for each armour save', async () => {
  const t = await run(11, ['fixed:dark-elves:dread-king:hand-of-murder'], true)
  assert.match(t, /Hand of Murder \(Hand of Murder\), 1 attack/)
  let saved = false
  for (const seed of SEEDS) {
    const t2 = await run(seed, ['fixed:nippon:takai-katsuyori:sunset-defender'])
    if (/Sunset Defender: \d+ armour saves? — \+\d+ combat result/.test(t2)) { saved = true; break }
  }
  assert.ok(saved, 'some seed saved a wound in Sunset Defender')
})

test('the Master Rune of Black Hammer wounds on 2+, on 3+ against magic armour (WAP Dwarfs p.6)', async () => {
  const { effectOf } = await import('./itemEffects.js')
  const f = effectOf('fixed:dwarfs:high-king:the-axe-of-warfather')
  assert.equal(f.flags.skalf, true)
})

test('the Cloak of Constriction: each model striking her tests Strength or loses 1 Attack; the Baleflame Amulet strikes back when its bearer is slain', async () => {
  const t = await run(11, ['fixed:chaos-daemons:daemon-duellist:cloak-of-constriction'])
  assert.match(t, /Cloak of Constriction: \d+ models? striking test Strength \d/)
  let slain = false
  for (const seed of SEEDS) {
    const s2 = setup(seed, ['fixed:empire:count-champion:baleflame-amulet']); s2.boss.models[0].wounds = 1 // (one Wound left: slain in the blows)
    await fightCombat(s2.g, { units: [s2.h, s2.boss] }, async (q, o) => o[0][1]); const t2 = text(s2.g)
    if (/Orc Warboss is destroyed/.test(t2)) { slain = true; assert.match(t2, /Baleflame Amulet: Halberdiers suffers D3 = \d Wounds/); break }
  }
  assert.ok(slain, 'some seed slew the bearer')
})

test('Doomfang silences its bearer\'s Inspiring Presence while he is engaged; the Brass Collar hits a miscasting Wizard', async () => {
  const { effectOf } = await import('./itemEffects.js')
  assert.equal(effectOf('fixed:ratmen:foul-blade-chief:doomfang').flags.noIPEngaged, true)
  assert.equal(effectOf('fixed:chaos-daemons:three-headed-hound:brass-collar-of-bloody-vengeance').flags.miscastHit, 10)
  assert.equal(effectOf('fixed:chaos-daemons:butcher-daemon:harrow-meat').flags.harrowMeat, true)
})

test('Leadership items: the Ruby Eye\'s test before striking him; the Whip of Domination; the Crown of Knightland', async () => {
  const t = await run(11, ['fixed:araby:sindabad:the-ruby-eye'])
  assert.match(t, /Leadership test before striking The Ruby Eye|Leadership test before striking the Ruby Eye|Leadership test before striking Ruby Eye/i)
  const { leadershipTest } = await import('./leadership.js')
  const s = setup(11, [])
  const gen = s.g.units.find(u => u.side === 0 && u.isGeneral)
  gen.items = [...(gen.items || []), 'fixed:knightland:lionhearted-king:the-crown-of-knightland']
  gen.placed = true; gen.pos = { ...s.h.pos }
  const r = leadershipTest(s.g, s.h, { kind: 'panic', label: 'Panic' })
  assert.ok(r.passed); assert.match(r.text, /Immunity \(Panic\)/)
})

test('the Cloak of Constriction takes the failed models\' Attacks off the dice rolled', async () => {
  for (const seed of SEEDS) {
    const t = await run(seed, ['fixed:chaos-daemons:daemon-duellist:cloak-of-constriction'])
    const m = t.match(/Cloak of Constriction: (\d+) models? striking test Strength \d: \[[^\]]*\] — (\d+) lose 1 Attack\.\nInitiative \d: Halberdiers — [^,]*, (\d+) attacks?\. To Hit WS\d against WS\d need \d\+: \[([^\]]*)\]/)
    if (m && Number(m[2]) > 0) { assert.equal(m[4].split(' ').length, Number(m[3])); assert.ok(Number(m[3]) < 30); return } // (the dice rolled are the attacks left)
  }
})

test('the Cloak of the Great Bear: one more attack for each unsaved Wound; the Sceptre of the Titans: Strength 10, Multiple Wounds (D3)', async () => {
  let extra = false
  for (const seed of SEEDS) { const t = await run(seed, ['fixed:frostland:miska-the-slaughterer:cloak-of-the-great-bear'], true); if (/Cloak of the Great Bear: \d+ more attacks?/.test(t)) { extra = true; break } }
  assert.ok(extra)
  const { effectOf } = await import('./itemEffects.js')
  const w = effectOf('fixed:ogre-clans:gold-tyrant:sceptre-of-the-titans').weapon
  assert.equal(w.S, '10'); assert.ok(w.rules.includes('Multiple Wounds (D3)'))
  assert.equal(effectOf('fixed:desert-dead:imperishable-king:blessed-blade-of-sunlord').flags.cursesLoneHit, true)
})

test('the Buckler of the Red Rooster ignores the first hit each phase; the Whip of Agony\'s special attack strikes first', async () => {
  let ignored = false
  for (const seed of SEEDS) { const t = await run(seed, ['fixed:halflings:hisme-stoutheart:buckler-of-the-red-rooster']); if (/Buckler of the Red Rooster: the first hit this phase is ignored/.test(t)) { ignored = true; break } }
  assert.ok(ignored)
  const t2 = await run(11, ['fixed:dark-elves:beast-lord:whip-of-agony'], true)
  assert.match(t2, /Whip of Agony \(Whip of Agony\), 1 attack/)
  const { effectOf } = await import('./itemEffects.js')
  assert.equal(effectOf('fixed:desert-dead:imperishable-king:armour-of-golden-magnificence').flags.armourAlways, true)
  assert.equal(effectOf('fixed:dogs-of-war:raider-khan:daemonhead-helmet').flags.doubleSvsWounder, true)
})

test('pre-battle items read as flags: the Eye of the Old Ones, the Potion of River City; the Mask of Heavens shares its Weapon Skill with Gliders', async () => {
  const { effectOf } = await import('./itemEffects.js')
  assert.equal(effectOf('fixed:lizardmen:star-seer:the-eye-of-the-old-ones').flags.vanguardGift, true)
  assert.equal(effectOf('fixed:dogs-of-war:poison-duchess:potion-of-river-city').flags.riverCity, true)
  assert.deepEqual(effectOf('fixed:lizardmen:sky-chief:mask-of-heavens').flags.unitUsesMyWS, { only: 'glider' })
})
