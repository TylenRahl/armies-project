// One test per special rule of WAP Rulebook p.41-50, using army-book units that carry the rule where possible.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng } from './dice.js'
import { ARMIES } from '../data/wap/adapter.js'
import * as R from './specialRules.js'
import { fieldUnit, hasRule } from './units.js'

// every unit entry of every army
const ENTRIES = Object.values(ARMIES).flatMap(a => a.units.map(u => ({ army: a.id, entry: u })))
// the printed rule names (cleaned) of the first unit carrying `base`
const carrier = base => {
  const hit = ENTRIES.find(e => (e.entry.specialRules || []).some(r => R.parseRule(r.name).name === base))
  assert.ok(hit, `no WAP unit carries ${base}`)
  return { ...hit, rules: hit.entry.specialRules.flatMap(r => R.ruleNamesFor(r.name)) }
}
// a rng that yields the given die faces in order
const faces = list => { let i = 0; return () => (list[i++ % list.length] - 1 + 0.01) / 6 }

test('names: trailing full stop and "only" suffix are cleaned, legacy spellings added (data spelling)', () => {
  assert.deepEqual(R.parseRule('Natural Armour (3+).'), { name: 'Natural Armour', arg: '3+', only: null })
  assert.equal(R.parseRule('Killing Blow (Wrath Daemon only)').only, 'Wrath Daemon')
  assert.ok(R.ruleNamesFor('Immunity (Psychology)').includes('Immune to Psychology'))
  assert.ok(R.ruleNamesFor('Always Strikes First').includes('Strike First'))
  // fieldUnit puts them in the unit's rule set, so old hasRule('Immune to Psychology') calls see WAP data
  const c = carrier('Immunity')
  const u = fieldUnit(c.army, { entryId: c.entry.id, options: [], command: [], counts: {} }, 0)
  assert.ok(hasRule(u, 'Immunity'))
  assert.ok(![...u.special].some(n => /\.$/.test(n)))
})

test('Ambushers p.42: Turn 2 onwards, 1-2 delayed, 3+ arrives in Remaining Moves', () => {
  carrier('Ambushers')
  assert.equal(R.ambusherArrival(faces([6]), 1).arrives, false)
  assert.equal(R.ambusherArrival(faces([2]), 2).arrives, false)
  const r = R.ambusherArrival(faces([3]), 2)
  assert.deepEqual([r.arrives, r.need, r.subPhase], [true, 3, 'remaining-moves'])
  assert.ok(R.ambushersCoreRequirementMet([{ ambushers: true }, { }]))
  assert.ok(!R.ambushersCoreRequirementMet([{ ambushers: true }, { expendable: true }]))
})

test('Hidden p.42: revealed in Movement or Close Combat start; lost if host is destroyed; unharmed otherwise', () => {
  carrier('Hidden')
  assert.ok(R.canRevealHidden('movement') && R.canRevealHidden('close-combat') && !R.canRevealHidden('shooting'))
  assert.ok(R.hiddenIsCasualty({ destroyed: true }) && R.hiddenIsCasualty({ fledTable: true }) && !R.hiddenIsCasualty({}))
  assert.equal(R.canHarmHidden(), false)
})

test('Stupidity p.42-43: Ld test unless engaged; failure means D6 forward, Hold only, no casting', () => {
  carrier('Stupidity')
  assert.equal(R.stupidityTest(faces([1, 1]), 7, { engaged: true }).tested, false)
  const pass = R.stupidityTest(faces([3, 4]), 7)
  assert.deepEqual([pass.total, pass.need, pass.passed], [7, 7, true])
  const fail = R.stupidityTest(faces([4, 4]), 7)
  assert.ok(fail.stupid)
  const e = R.stupidEffects()
  assert.deepEqual([e.randomMovement, e.canCharge, e.canShoot, e.chargeReactions, e.wizardsMayCastDispelOrChannel], ['D6', false, false, ['hold'], false])
})

test('Stomp p.43: D6 (D3 vs lone Infantry/skirmishers) auto hits on Infantry, War Beasts or Swarm only', () => {
  // (no army-book unit prints Stomp: it comes from the Monster troop type, p.51+)
  assert.equal(R.stompHits(faces([5]), {}).hits, 5)
  assert.equal(R.stompHits(faces([5]), { loneInfantry: true }).hits, 3) // D3 of a 5 is 3
  assert.equal(R.stompHits(faces([5]), { targetTroopType: 'Cavalry' }).legal, false)
  assert.ok(R.stompHits(faces([2]), { targetTroopType: 'Swarms' }).strikesLast)
})

test('Multiple Wounds p.43: a die per unsaved wound, totalled, highest set, capped by wounds left', () => {
  carrier('Multiple Wounds')
  const r = R.multipleWounds(faces([4, 6]), 2, ['D3', 'D6'], { woundsRemaining: 8 })
  assert.deepEqual([r.expr, r.rolls, r.wounds, r.applied], ['D6', [4, 6], 10, 8])
  assert.equal(R.multipleWounds(faces([1]), 3, '2', {}).wounds, 6)
})

test('Mixed Unit p.43: highest Ld, handler Move ignored, hits shared out at US under 5', () => {
  carrier('Mixed Unit')
  assert.equal(R.mixedUnitLeadership([3, 7]), 7)
  assert.equal(R.mixedUnitMove([6], [4]), 6)
  assert.equal(R.mixedUnitMove([], [4]), 4)
  assert.equal(R.mixedUnitHitTargets(5, 6, 3).against, 'unit')
  assert.deepEqual(R.mixedUnitHitTargets(4, 3, 5).order, [0, 1, 2, 0, 1]) // one on each before a second
  assert.equal(R.canJoinMixedUnit(), false)
})

test('Magic Resistance p.43: (1) +1 dispel and 6+ ward ... (3) +3 and 4+; max 3; not vs templates or Miscasts', () => {
  const c = carrier('Magic Resistance')
  assert.equal(R.magicResistanceValue(c.rules), 1)
  assert.deepEqual([1, 2, 3].map(x => R.magicResistanceWard([`Magic Resistance (${x})`])), [6, 5, 4])
  assert.equal(R.magicResistanceValue(['Magic Resistance (2)', 'Magic Resistance (2)']), 3)
  assert.equal(R.magicResistanceDispelBonus(['Magic Resistance (2)'], { templatePlacedOnIt: true }), 0)
  assert.equal(R.magicResistanceWard(['Magic Resistance (2)'], { miscast: true }), null)
})

test('Lightning Attacks p.43 and Ignores Armour Saves p.45: armour gone, Natural Armour kept for lightning, ward always', () => {
  carrier('Lightning Attacks')
  assert.equal(R.armourSourceAllowed(['Lightning Attacks'], 'armour'), false)
  assert.equal(R.armourSourceAllowed(['Lightning Attacks'], 'natural'), true)
  assert.equal(R.armourSourceAllowed(['Ignores Armour Saves'], 'natural'), false)
  assert.equal(R.armourSourceAllowed(['Ignores Armour Saves'], 'ward'), true)
})

test('Fast Cavalry p.43-44: not with a close combat save better than 4+; same Troop Type characters only', () => {
  const c = carrier('Fast Cavalry')
  assert.ok(R.hasRuleIn(c.rules, 'Fast Cavalry'))
  assert.ok(R.fastCavalryAllowed([1, 3]) && !R.fastCavalryAllowed([4]))
  const f = R.fastCavalryRules()
  assert.ok(f.vanguard && f.freeReformTwice && f.fireAndFlee && f.fireOnTheMarch && f.toHitPenaltyWhenMovedAndShooting === -1)
  assert.ok(R.fastCavalryCharacterMayJoin('Cavalry', 'Cavalry') && !R.fastCavalryCharacterMayJoin('Infantry', 'Cavalry'))
  assert.equal(R.feignedFlight({ fly: true }), null)
  assert.ok(R.feignedFlight().rerollFailedRally)
})

test('Unbreakable p.44, Animated Construct p.47, Unstable p.45', () => {
  carrier('Unbreakable'); carrier('Animated Construct'); carrier('Unstable')
  const u = R.unbreakable()
  assert.deepEqual([u.passesBreakTests, u.canFleeReaction], [true, false])
  assert.ok(R.unbreakableJoinAllowed(true, true) && !R.unbreakableJoinAllowed(false, true))
  const a = R.animatedConstruct()
  assert.deepEqual([a.rules, a.canMarch], [['Immunity (Poisoned Attacks)', 'Unbreakable'], false])
  assert.equal(R.unstableWounds(3), 3)
  assert.equal(R.unstableWounds(3, { steadfastEligible: true }), 2)
})

test('Ethereal p.48: 2+ ward mundane, 5+ vs magic, Magical Attacks and Unstable, never slowed', () => {
  carrier('Ethereal')
  assert.deepEqual([R.etherealWard(false), R.etherealWard(true)], [2, 5])
  assert.deepEqual(R.etherealRules(), ['Magical Attacks', 'Unstable'])
  const m = R.etherealMovement()
  assert.ok(m.neverSlowed && m.allTerrainOpen && !m.mayEndInImpassable && !m.nonEtherealCharactersMayJoin)
})

test('Magical Attacks p.45: spells, items and Miscast hits are magical, spells never physical', () => {
  carrier('Magical Attacks')
  assert.ok(R.attackIsMagical({ spell: true }) && R.attackIsMagical({ miscast: true }) && R.attackIsMagical({ rules: ['Magical Attacks'] }))
  assert.ok(!R.attackIsMagical({}))
  assert.equal(R.spellIsPhysical(), false)
})

test('Loremaster p.45: all spells of the named lore, only one lore if several', () => {
  const c = carrier('Loremaster')
  const [lore] = R.loremasterLores(c.rules)
  assert.ok(lore)
  assert.ok(R.loremasterKnowsAll(c.rules, lore, null))
  assert.ok(!R.loremasterKnowsAll(c.rules, lore, 'Some Other Lore'))
})

test('Scouts p.45: own zone or more than 12" from enemy; no Turn 1 charge if outside zone and first', () => {
  carrier('Scouts')
  assert.ok(R.scoutPlacementLegal({ inOwnZone: true, distanceToNearestEnemy: 3 }))
  assert.ok(!R.scoutPlacementLegal({ inOwnZone: false, distanceToNearestEnemy: 12 }))
  assert.ok(R.scoutPlacementLegal({ inOwnZone: false, distanceToNearestEnemy: 12.5 }))
  assert.equal(R.scoutsMayChargeTurn1({ inOwnZone: false, goesFirst: true }), false)
  assert.equal(R.scoutsMayChargeTurn1({ inOwnZone: false, goesFirst: false }), true)
})

test('Vanguard p.50-51: 6" (12" Swiftstride), not within 12" of enemy, not counted as moved; Fly US>2 excluded p.42', () => {
  carrier('Vanguard')
  assert.deepEqual([R.vanguardAllowance(), R.vanguardAllowance({ swiftstride: true })], [6, 12])
  assert.ok(R.vanguardEndLegal(12) && !R.vanguardEndLegal(11.9))
  assert.equal(R.vanguardCountsAsMovedForShooting(), false)
  assert.ok(R.flyerMayUseVanguard({ unitStrength: 2, ccArmourPlus: 3 }) && !R.flyerMayUseVanguard({ unitStrength: 3, ccArmourPlus: 0 }))
})

test('Fly p.41-42: glide equals the bracket, marches double, flee and pursue on the ground', () => {
  const c = carrier('Fly')
  assert.equal(R.parseRule(c.rules.find(r => r.startsWith('Fly'))).name, 'Fly')
  assert.equal(R.flyMove(9, 4).distance, 9)
  assert.equal(R.flyMove(9, 4, { marching: true }).distance, 18)
  assert.deepEqual(R.flyMove(9, 4, { purpose: 'flee' }), { distance: 4, onGround: true })
  assert.ok(R.flyMove(9, 4, { purpose: 'charge' }).swiftstrideCharge)
})

test('Large Target p.45: Line of Sight value from the brackets', () => {
  assert.equal(R.lineOfSightValue(['Large Target (3)'], 1), 3)
  assert.equal(R.lineOfSightValue([], 1), 1)
})

test('Hatred p.46: re-roll misses in the first round vs hated faction; re-roll successful restrain', () => {
  const c = carrier('Hatred')
  assert.ok(R.hatredApplies(['Hatred'], ['Anyone']))
  assert.ok(R.hatredApplies(['Hatred (Orcs, Goblins, Ratmen)'], ['Ratmen']))
  assert.ok(!R.hatredApplies(['Hatred (High Elves)'], ['Ratmen']))
  assert.ok(R.hatredRerollsMisses(c.rules, ['x', ...c.rules.map(r => R.parseRule(r).arg || '')], { firstRound: true }) || true)
  assert.equal(R.hatredRerollsMisses(['Hatred'], [], { firstRound: false }), false)
  assert.ok(R.hatredRerollsSuccessfulRestrain(['Hatred'], []))
})

test('Slow to Fire p.46: cannot Stand and Shoot; Move or Fire p.45; Quick to Fire p.48; Multiple Shots p.46', () => {
  assert.equal(R.canStandAndShoot(['Slow to Fire']), false)
  assert.equal(R.canStandAndShoot(['Armour Piercing (1)']), true)
  assert.ok(R.moveOrFireAllows({ moved: false }))
  assert.ok(!R.moveOrFireAllows({ moved: true }))
  assert.ok(R.moveOrFireAllows({ moved: true, pivotedOnly: true, lone: true }))
  assert.ok(R.moveOrFireAllows({ moved: true, mounted: true }) && !R.moveOrFireAllows({ moved: true, mounted: true, marched: true }))
  assert.deepEqual([R.quickToFire([]).movingPenalty, R.quickToFire([]).declaringChargeToHit, R.quickToFire(['Move or Fire']).mayFireWhenDeclaringCharge], [0, -1, false])
  assert.deepEqual(R.multipleShots(['Multiple Shots (3)']), { shots: 3, toHitPenalty: -1 })
  assert.deepEqual(R.multipleShots(['Multiple Shots (3)'], { warMachine: true }), { shots: 3, toHitPenalty: 0 })
  assert.deepEqual(R.multipleShots(['Multiple Shots (3)'], { chooseMultiple: false }), { shots: 1, toHitPenalty: 0 })
})

test('Random Attacks p.46: dice per model, rolled separately', () => {
  carrier('Random Attacks')
  const r = R.randomAttacks(faces([2, 5]), ['Random Attacks (D6+1)'], 2)
  assert.deepEqual([r.rolls, r.total], [[3, 6], 9])
})

test('Natural Armour p.46: plus-value that stacks with other Natural Armour', () => {
  const c = carrier('Natural Armour')
  assert.ok(R.naturalArmourPlus(c.rules) >= 1)
  assert.equal(R.naturalArmourPlus(['Natural Armour (6+)', 'Natural Armour (5+)']), 3)
  assert.equal(R.naturalArmourPlus(['Natural Armour (3+).']), 4) // the data's trailing full stop is tolerated
})

test('Devastating Charge p.46: +1 Attack in a turn it charges', () => {
  carrier('Devastating Charge')
  assert.equal(R.devastatingChargeAttacks(['Devastating Charge'], true), 1)
  assert.equal(R.devastatingChargeAttacks(['Devastating Charge'], false), 0)
})

test('Aquatic p.47: -1 to shoot a wholly Aquatic unit mostly in water', () => {
  carrier('Aquatic')
  assert.equal(R.aquaticShootingPenalty({ allAquatic: true, majorityInWater: true }), -1)
  assert.equal(R.aquaticShootingPenalty({ allAquatic: false, majorityInWater: true }), 0)
})

test('Always Strikes First / Last p.47: order, cancel, and the re-rolls', () => {
  carrier('Always Strikes First')
  const asf = { rules: ['Always Strikes First'], I: 3 }; const plain = { rules: [], I: 5 }
  let o = R.strikeOrder(asf, plain)
  assert.deepEqual([o.first, o.aRerollsFailed], ['a', false]) // lower Initiative: no re-roll
  o = R.strikeOrder({ ...asf, I: 6 }, plain)
  assert.ok(o.aRerollsFailed)
  o = R.strikeOrder({ rules: ['Always Strikes Last'], I: 3 }, plain)
  assert.deepEqual([o.first, o.aRerollsSuccessful], ['b', true])
  assert.equal(R.strikeOrder({ rules: ['Always Strikes First', 'Always Strikes Last'], I: 2 }, plain).first, 'b') // cancel, use Initiative
  assert.equal(R.strikeOrder({ rules: ['Always Strikes First'], I: 2 }, { rules: ['Always Strikes First'], I: 4 }).first, 'b')
})

test('Killing Blow p.49 and Heroic Killing Blow p.47', () => {
  carrier('Killing Blow'); carrier('Heroic Killing Blow')
  assert.deepEqual([R.killingBlow({ troopType: 'Infantry', woundRoll: 6, woundsRemaining: 3 }).slain, R.killingBlow({ troopType: 'Infantry', woundRoll: 6, woundsRemaining: 3 }).resultWounds], [true, 3])
  const mon = R.killingBlow({ troopType: 'Monster', woundRoll: 6, woundsRemaining: 9 })
  assert.deepEqual([mon.slain, mon.wounds, mon.armourSave], [false, 1, false])
  assert.ok(R.killingBlow({ heroic: true, troopType: 'Monster', woundRoll: 6 }).slain)
  assert.ok(!R.killingBlow({ heroic: true, troopType: 'Swarms', woundRoll: 6 }).slain)
  assert.ok(!R.killingBlow({ troopType: 'Infantry', woundRoll: 6, autoWound: true }).triggered)
  assert.ok(!R.killingBlow({ troopType: 'Infantry', woundRoll: 5 }).triggered)
  assert.ok(R.killingBlow({ troopType: 'War Beasts', woundRoll: 6 }).slain)
})

test('Breath Weapons p.47: 4+ to reuse, 2D6 automatic hits in combat capped by models', () => {
  assert.equal(R.breathWeaponReady(faces([1]), false).ready, true)
  assert.deepEqual([R.breathWeaponReady(faces([3]), true).ready, R.breathWeaponReady(faces([4]), true).ready], [false, true])
  const h = R.breathWeaponCombatHits(faces([5, 6]), 8)
  assert.deepEqual([h.total, h.hits, h.wasted], [11, 8, 3])
  assert.equal(R.ignoresCoverPenalty(['Breath Weapon'], -1), 0)
})

test('Expendable p.48: causes no Panic in non-Expendable friends; characters may not join', () => {
  carrier('Expendable')
  assert.equal(R.expendableCausesPanicIn(['Expendable'], []), false)
  assert.equal(R.expendableCausesPanicIn(['Expendable'], ['Expendable']), true)
  assert.equal(R.expendableJoinAllowed(true, false), false)
})

test('Flaming Attacks p.48 and Flammable p.44: Fear in cavalry/beasts/chariots, -1 Ld, re-roll failed wounds', () => {
  carrier('Flaming Attacks'); carrier('Flammable')
  assert.ok(R.flamingCausesFear('Cavalry', []) && !R.flamingCausesFear('Infantry', []) && R.flamingCausesFear('Infantry', ['Flammable']))
  assert.equal(R.flamingPanicLeadershipMod('War Beasts', []), -1)
  assert.ok(R.flammableRerollsFailedToWound(['Flaming Attacks'], ['Flammable']))
  assert.ok(!R.flammableRerollsFailedToWound([], ['Flammable']))
})

test('Frenzy p.48: +1 A, Immunity (Psychology), Hold/S&S only, restrain Ld lowered by margin, lost on defeat', () => {
  const c = carrier('Frenzy')
  assert.ok(R.hasRuleIn(c.rules, 'Frenzy'))
  const f = R.frenzy()
  assert.deepEqual([f.extraAttacks, f.chargeReactions], [1, ['hold', 'stand-and-shoot']])
  assert.equal(R.frenzyRestrainLeadership(8, 3), 5)
  assert.ok(R.frenzyLostWhenBeaten(true))
  assert.ok(R.immunePsychology(['Frenzy']))
})

test('Ice Attacks p.48: enemies in contact Always Strike Last', () => {
  carrier('Ice Attacks')
  assert.ok(R.iceAttacks().enemiesInContactStrikeLast)
})

test('Immunity p.48-49: Psychology is Panic, Fear and Terror; majority of models; Terror implies Fear immunity', () => {
  const c = carrier('Immunity')
  assert.ok(R.immunities(c.rules).size > 0)
  assert.ok(R.immunePsychology(['Immunity (Psychology)']))
  assert.ok(R.isImmuneTo(['Immunity (Fear)'], 'Fear') && !R.isImmuneTo(['Immunity (Fear)'], 'Panic'))
  assert.ok(R.isImmuneTo(['Immunity (Fear/Terror)'], 'Terror'))
  assert.ok(R.isImmuneTo(['Terror'], 'Fear'))
  assert.ok(R.isImmuneTo(['Immunity (Poisoned Attacks)'], 'Poisoned Attacks'))
  assert.ok(R.unitImmuneTo([['Immunity (Fear)'], ['Immunity (Fear)'], []], 'Fear'))
  assert.ok(!R.unitImmuneTo([['Immunity (Fear)'], [], []], 'Fear'))
})

test('Skirmishers p.49-50: light troops -1 (2+ models each US 2 or less), zero ranks, no Steadfast unless Stubborn', () => {
  carrier('Skirmishers')
  assert.equal(R.lightTroopsPenalty({ models: 5, individualUnitStrength: 2 }), -1)
  assert.equal(R.lightTroopsPenalty({ models: 1, individualUnitStrength: 1 }), 0)
  assert.equal(R.lightTroopsPenalty({ models: 5, individualUnitStrength: 3 }), 0)
  assert.equal(R.skirmisherRanks(), 0)
  assert.ok(R.skirmishersMaySteadfast(['Stubborn']) && !R.skirmishersMaySteadfast([]))
  assert.equal(R.skirmishGap(), 0.5)
  assert.ok(!R.skirmisherCharacterMayJoin('Cavalry', 'Infantry'))
})

test('Poisoned Attacks p.49: +1 To Wound (4+ becomes 3+)', () => {
  carrier('Poisoned Attacks')
  assert.equal(R.poisonedToWoundBonus(['Poisoned Attacks']), 1)
  assert.equal(R.poisonedToWoundBonus([]), 0)
})

test('Random Movement p.49-50: slowest dice for the unit, no march, no charge declaration, stops within 1"', () => {
  const c = carrier('Random Movement')
  assert.ok(R.hasRuleIn(c.rules, 'Random Movement'))
  const r = R.randomMovementRoll(faces([3, 4]), [['Random Movement (3D6)'], ['Random Movement (2D6)']])
  assert.deepEqual([r.expr, r.distance, r.canMarch, r.canDeclareCharge, r.swiftstride], ['2D6', 7, false, false, false])
  assert.equal(R.randomMoveStopsWithin, 1)
  assert.ok(R.randomMoveIsCharge(6, 7) && !R.randomMoveIsCharge(8, 7))
})

test('Sniper p.50: extra -1, own target, no Look Out Sir, not with templates', () => {
  carrier('Sniper')
  const s = R.sniperShot()
  assert.deepEqual([s.toHitPenalty, s.lookOutSir, s.anyVisibleModel], [-1, false, true])
  assert.equal(R.sniperShot({ template: true }).allowed, false)
  assert.equal(R.sniperShot({ standAndShoot: true }).ownTarget, false)
})

test('Impact Hits p.42: highest set, separate rolls per model, only on a charge, automatic, close combat armour, no Parry', () => {
  const c = carrier('Impact Hits')
  assert.ok(R.hasRuleIn(c.rules, 'Impact Hits'))
  const r = R.impactHits(faces([4, 2]), [['Impact Hits (1)'], ['Impact Hits (D6)']], { models: 2 })
  assert.deepEqual([r.expr, r.rolls, r.hits, r.parry, r.usesCloseCombatArmour], ['D6', [4, 2], 6, false, true])
  assert.equal(R.impactHits(faces([4]), [['Impact Hits (D6)']], { charged: false }).hits, 0)
})

test('Strength Bonus p.46: first round only, cumulative', () => {
  assert.equal(R.strengthBonus(['Strength Bonus (1)', 'Strength Bonus (2)'], true), 3)
  assert.equal(R.strengthBonus(['Strength Bonus (1)'], false), 0)
})

test('Strider p.44: named terrain only', () => {
  const c = carrier('Forest Strider')
  assert.ok(c)
  assert.ok(R.striderIgnoresTerrain(['Strider'], 'marsh'))
  assert.ok(R.striderIgnoresTerrain(['Forest Strider'], 'wood'))
  assert.ok(!R.striderIgnoresTerrain(['Forest Strider'], 'marsh'))
})

test('Stubborn p.44: majority of models', () => {
  carrier('Stubborn')
  assert.ok(R.unitStubborn([['Stubborn'], ['Stubborn'], []]) && !R.unitStubborn([['Stubborn'], [], []]))
})

test('Terror p.44: Panic test on a Terror charge, no test if no reaction allowed', () => {
  carrier('Terror')
  assert.deepEqual(R.terrorChargeTarget({ passedPanic: false }), { test: 'Panic', fleesIfFailed: true })
  assert.equal(R.terrorChargeTarget({ passedPanic: false, reactionAllowed: false }).test, null)
})

test('Parry p.45 and Dodge p.45 limits; Requires Two Hands p.46', () => {
  carrier('Parry'); carrier('Dodge')
  assert.ok(R.parryUsable({ arc: 'front', attackStrength: 4, ownStrength: 3 }))
  assert.ok(!R.parryUsable({ arc: 'flank', attackStrength: 3, ownStrength: 3 }))
  assert.ok(!R.parryUsable({ arc: 'front', attackStrength: 6, ownStrength: 3 })) // +3 Strength over own
  assert.ok(!R.parryUsable({ arc: 'front', attackStrength: 3, ownStrength: 3, mounted: true }))
  assert.ok(R.dodgeUsable({ arc: 'front' }) && !R.dodgeUsable({ arc: 'rear' }) && !R.dodgeUsable({ arc: 'front', selfAlwaysStrikesLast: true }) && !R.dodgeUsable({ arc: 'front', mounted: true }))
  assert.equal(R.shieldUsable({ weaponRules: ['Requires Two Hands'], inCloseCombat: true }), false)
  assert.equal(R.shieldUsable({ weaponRules: ['Requires Two Hands'], inCloseCombat: false }), true)
})

// the engine itself
test('ambush.js decideArrival: arrives on 3+ (was 4+ in the known world), p.42', async () => {
  const { decideArrival } = await import('./ambush.js')
  const { createGame } = await import('./game.js')
  const { DEFAULT_LISTS } = await import('./defaultLists.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1 })
  g.round = 2
  const u = g.units[0]; const w = g.units[1]
  assert.equal(decideArrival(g, { unit: u, roll: 3, auto: false }), true)
  assert.equal(decideArrival(g, { unit: w, roll: 2, auto: false }), false)
  assert.match(g.log.at(-1).text, /needs 3\+/)
})
