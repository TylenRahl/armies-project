// Special rules A-Z of the WAP core rulebook (p.41-50), as pure functions.
//
// Nothing here knows about a game, a unit object or the screen: a rule is asked about with lists of
// rule-name strings ('Natural Armour (6+)', 'Immunity (Fear)') and plain numbers, and answers with
// plain objects that say what was rolled and what was needed. Every die goes through the seedable
// random source in dice.js. Distances are in inches.
//
// Where the rulebook text only gives a rule for another chapter (p.51 troop types, the Magic chapter)
// the function says so and takes the number from the caller.
// The engine's older earlier-edition versions of these rules were wrong in the numbers; the functions
// here are the page versions, and engine code should call them (or agree with them).

import { d3, d6, rollDice } from './dice.js'

// ---------------------------------------------------------------------------------------------
// Names. The army-book data spells rules as the book prints them ('Immunity (Psychology)',
// 'Natural Armour (3+).', 'Killing Blow (Wrath Daemon only)'); older engine code checks the Old
// World spellings ('Immune to Psychology', 'Strike First'). Every alias lives in this one table.
// ---------------------------------------------------------------------------------------------

// Splits 'Impact Hits (D6+1) (Great Mount only)' into { name, arg, only }.
export function parseRule (raw) {
  let s = String(raw).replace(/\s+/g, ' ').trim().replace(/[.]+$/, '').replace(/\*+$/, '')
  let only = null
  const o = s.match(/\s*\(([^()]*?) only\)$/i)
  if (o) { only = o[1]; s = s.slice(0, o.index).trim() }
  const m = s.match(/^(.*?)\s*\(([^()]*)\)$/)
  return m ? { name: m[1].trim(), arg: m[2].trim(), only } : { name: s, arg: null, only }
}

// earlier-edition spellings still checked by hasRule() calls elsewhere in the engine.
export const LEGACY_ALIASES = {
  'Immunity (Psychology)': ['Immune to Psychology'],
  'Always Strikes First': ['Strike First'],
  'Always Strikes Last': ['Strike Last'],
  'Move or Fire': ['Move or Shoot'],
  'Quick to Fire': ['Quick Shot']
}

// The rule names to put in a unit's rule set for one printed rule: the cleaned printed name (no
// trailing full stop) and any legacy spelling.
export function ruleNamesFor (raw) {
  const p = parseRule(raw)
  const clean = p.arg != null ? `${p.name} (${p.arg})` : p.name
  const out = [clean]
  // a model-specific rule ('Killing Blow (Wrath Daemon only)') is kept as printed too
  if (p.only) out.push(`${clean} (${p.only} only)`)
  for (const a of LEGACY_ALIASES[clean] || []) out.push(a)
  return out
}

const argOf = (rules, name) => {
  for (const r of rules) { const p = parseRule(r); if (p.name === name) return p.arg === null ? '' : p.arg }
  return null
}
export const hasRuleIn = (rules, name) => argOf(rules, name) !== null

// ---------------------------------------------------------------------------------------------
// Dice expressions: 'D3', 'D6', 'D6+1', '2D6', '3D6'. Used by Impact Hits, Random Attacks,
// Random Movement and Multiple Wounds. Each call rolls fresh dice.
// ---------------------------------------------------------------------------------------------
export function parseDiceExpr (expr) {
  const m = String(expr).trim().match(/^(\d*)D(3|6)\s*([+-]\s*\d+)?$/i)
  if (m) return { n: m[1] ? Number(m[1]) : 1, sides: Number(m[2]), plus: m[3] ? Number(m[3].replace(/\s/g, '')) : 0 }
  if (/^\d+$/.test(String(expr).trim())) return { n: 0, sides: 6, plus: Number(expr) }
  return null
}
export function rollExpr (rng, expr) {
  const p = parseDiceExpr(expr)
  if (!p) return null
  const dice = []
  for (let i = 0; i < p.n; i++) dice.push(p.sides === 3 ? d3(rng) : d6(rng))
  return { expr, dice, plus: p.plus, total: dice.reduce((a, b) => a + b, 0) + p.plus }
}
// The "highest set" of several dice expressions: compared by average value.
const avgOf = expr => { const p = parseDiceExpr(expr); return p ? p.n * (p.sides === 3 ? 2 : 3.5) + p.plus : -1 }
export const highestSet = exprs => exprs.filter(e => parseDiceExpr(e)).sort((a, b) => avgOf(b) - avgOf(a))[0] || null

// ---------------------------------------------------------------------------------------------
// Ambushers (WAP Rulebook p.42)
// ---------------------------------------------------------------------------------------------
// From Turn 2, each unit still off the table rolls a D6 at the start of its owner's turn: 1 or 2 is
// delayed, 3 or more arrives (in the Remaining Moves sub-phase). There is no automatic arrival by
// a late turn; a unit that never arrives counts as having fled for the victory count.
export function ambusherArrival (rng, round) {
  if (round < 2) return { rolled: false, need: 3, arrives: false, reason: 'Ambushers may not arrive before Turn 2' }
  const die = d6(rng)
  return { rolled: true, die, need: 3, arrives: die >= 3, subPhase: 'remaining-moves' }
}
// "for every Core unit that deploys as Ambushers you must include at least one other Core unit that
// is not Expendable and does not deploy as Ambushers"
export function ambushersCoreRequirementMet (coreUnits) {
  const amb = coreUnits.filter(u => u.ambushers).length
  const other = coreUnits.filter(u => !u.ambushers && !u.expendable).length
  return other >= amb
}

// ---------------------------------------------------------------------------------------------
// Hidden (WAP Rulebook p.42)
// ---------------------------------------------------------------------------------------------
// A Hidden model sits inside a friendly ranked unit and may be revealed at the start of any of its
// owner's Movement phases or at the start of any Close Combat phase, placed in the front rank.
export const canRevealHidden = phaseName => phaseName === 'movement' || phaseName === 'close-combat'
// If the concealing unit is wiped out or flees off the table before the reveal, the hidden model is
// a casualty; nothing else can harm it while hidden.
export const hiddenIsCasualty = host => !!(host.destroyed || host.fledTable)
export const canHarmHidden = () => false

// ---------------------------------------------------------------------------------------------
// Stupidity (WAP Rulebook p.42-43)
// ---------------------------------------------------------------------------------------------
// A unit with a Stupidity model that is not engaged takes a Leadership test at the start of its
// Movement phase. Failed, it moves straight ahead by Random Movement (D6) in Compulsory Movement.
export function stupidityTest (rng, ld, { engaged = false } = {}) {
  if (engaged) return { tested: false, stupid: false }
  const dice = rollDice(rng, 2)
  const total = dice[0] + dice[1]
  const passed = ld > 0 && total <= ld
  return { tested: true, dice, total, need: ld, passed, stupid: !passed }
}
// What a unit that has failed (and not yet passed again) can and cannot do.
export const stupidEffects = () => ({
  randomMovement: 'D6', forwardOnly: true, immunityPsychology: true, canCharge: false, canShoot: false,
  chargeReactions: ['hold'], canCombatReform: false, wizardsMayCastDispelOrChannel: false
})

// ---------------------------------------------------------------------------------------------
// Stomp (WAP Rulebook p.43)
// ---------------------------------------------------------------------------------------------
// D6 automatic hits (D3 against lone Infantry models and skirmishers) at the model's Strength, on one
// enemy Infantry, War Beasts or Swarm unit in base contact. The Stomp always strikes last.
export const STOMP_TARGETS = ['Infantry', 'War Beasts', 'Swarms']
export function stompHits (rng, { loneInfantry = false, skirmishers = false, targetTroopType = 'Infantry' } = {}) {
  if (!STOMP_TARGETS.includes(targetTroopType)) return { hits: 0, legal: false }
  const small = loneInfantry || skirmishers
  const die = small ? d3(rng) : d6(rng)
  return { legal: true, dice: [die], die: small ? 'D3' : 'D6', hits: die, strikesLast: true, automaticHits: true }
}

// ---------------------------------------------------------------------------------------------
// Multiple Wounds (WAP Rulebook p.43)
// ---------------------------------------------------------------------------------------------
// Each unsaved wound becomes N wounds (a model cannot lose more than it has). Dice-based: roll a
// die for each unsaved wound and add them all. Two sets: only the highest is used. Close combat only
// unless the rule says otherwise.
export function multipleWounds (rng, unsaved, exprs, { woundsRemaining = Infinity } = {}) {
  const use = highestSet(Array.isArray(exprs) ? exprs : [exprs]) || (Number.isFinite(Number(exprs)) ? String(exprs) : null)
  if (!use) return { wounds: unsaved, rolls: [] }
  const rolls = []
  let total = 0
  for (let i = 0; i < unsaved; i++) { const r = rollExpr(rng, use); rolls.push(r.total); total += r.total }
  return { expr: use, rolls, wounds: total, applied: Math.min(total, woundsRemaining) }
}

// ---------------------------------------------------------------------------------------------
// Mixed Unit (WAP Rulebook p.43)
// ---------------------------------------------------------------------------------------------
// Characteristic tests use the unit's characteristics; Leadership uses the unit's highest value.
export const mixedUnitLeadership = lds => Math.max(...lds)
// The handlers' own Movement is ignored unless they are all that is left.
export const mixedUnitMove = (unitMoves, handlerMoves) => (unitMoves.length ? Math.min(...unitMoves) : Math.min(...handlerMoves))
// Missile hits at unit strength 5 or more (not counting handlers) are resolved against the unit.
// Below that, the owner chooses who is hit but must put one hit on each model before any gets a
// second, two before a third, and so on. Returns the model indices in the order the hits go.
export function mixedUnitHitTargets (unitStrengthWithoutHandlers, modelCount, hits, choose = i => i) {
  if (unitStrengthWithoutHandlers >= 5) return { against: 'unit', handlerHits: 0 }
  const order = []
  for (let h = 0; h < hits; h++) order.push(choose(h % modelCount))
  return { against: 'models', order }
}
// Templates hit handlers as normal; in close combat handlers can only be attacked by models in base
// contact with them.
export const handlerCanBeAttackedInCombat = inBaseContactWithHandler => !!inBaseContactWithHandler
// Characters cannot join a Mixed Unit unless specified.
export const canJoinMixedUnit = () => false

// ---------------------------------------------------------------------------------------------
// Magic Resistance (WAP Rulebook p.43)
// ---------------------------------------------------------------------------------------------
// +X to dispel rolls against spells that directly target the model (not templates placed on it) and
// a (7-X)+ Ward save against damage from spells: (1) 6+, (2) 5+, (3) 4+. Two sets combine to a maximum
// of (3). No protection against Miscasts. A joined character gives it to the whole unit.
export function magicResistanceValue (rules) {
  let x = 0
  for (const r of rules) { const p = parseRule(r); if (p.name === 'Magic Resistance') x += Math.abs(Number(p.arg) || 0) }
  return Math.min(x, 3)
}
export const magicResistanceDispelBonus = (rules, { templatePlacedOnIt = false } = {}) => (templatePlacedOnIt ? 0 : magicResistanceValue(rules))
export function magicResistanceWard (rules, { miscast = false } = {}) {
  const x = magicResistanceValue(rules)
  return x > 0 && !miscast ? 7 - x : null
}

// ---------------------------------------------------------------------------------------------
// Ignores Armour Saves (p.45) and Lightning Attacks (p.43)
// ---------------------------------------------------------------------------------------------
// No armour save at all, but Ward saves as normal. Lightning Attacks ignore every armour source except
// Natural Armour. `source` is 'armour' (worn), 'natural' or 'ward'.
export function armourSourceAllowed (attackRules, source) {
  if (source === 'ward') return true
  if (hasRuleIn(attackRules, 'Ignores Armour Saves')) return false
  if (hasRuleIn(attackRules, 'Lightning Attacks')) return source === 'natural'
  return true
}

// ---------------------------------------------------------------------------------------------
// Fast Cavalry (WAP Rulebook p.43-44)
// ---------------------------------------------------------------------------------------------
// A unit with any model whose unmodified close combat armour save is better than 4+ (plus-value 4 or
// more: 3+ is +4) cannot use the rule. 4+ is +3 and is allowed.
export const fastCavalryAllowed = ccArmourPlusValues => ccArmourPlusValues.every(p => p <= 3)
export const fastCavalryRules = () => ({
  vanguard: true, freeReformTwice: true, freeReformUnlessCharges: true, maxMoveMultiple: 2, fireAndFlee: true, feigned: true, fireOnTheMarch: true,
  toHitPenaltyWhenMovedAndShooting: -1
})
// A character joining Fast Cavalry gains the rule while with it, and only joins the same Troop Type.
export const fastCavalryCharacterMayJoin = (charTroopType, unitTroopType) => charTroopType === unitTroopType
// Feigned Flight (also Skirmishers): a Flee reaction causes no Panic for friends it flees through,
// failed rally tests re-roll next Compulsory Movement, it moves in Remaining Moves and shoots (counting
// as moved). Flyers cannot use it.
export const feignedFlight = ({ fly = false } = {}) => (fly ? null : { noPanicFleeingThrough: true, rerollFailedRally: true, movesInRemainingMoves: true, mayShootCountsAsMoved: true })

// ---------------------------------------------------------------------------------------------
// Unbreakable (p.44), Animated Construct (p.47), Unstable (p.45), Ethereal (p.48)
// ---------------------------------------------------------------------------------------------
export const unbreakable = () => ({ immunityPsychology: true, passesBreakTests: true, canFleeReaction: false })
// Unbreakable characters join only Unbreakable units, and vice versa. Unstable characters may join Unstable units.
export const unbreakableJoinAllowed = (charUnbreakable, unitUnbreakable) => charUnbreakable === unitUnbreakable
// Animated Construct: Immunity (Poisoned Attacks) and Unbreakable, but may not march.
export const animatedConstruct = () => ({ rules: ['Immunity (Poisoned Attacks)', 'Unbreakable'], canMarch: false })
// Unstable: Unbreakable; one extra wound for every point lost by, no saves; a unit that would be
// Steadfast takes one less.
export const unstableWounds = (lostBy, { steadfastEligible = false } = {}) => Math.max(0, lostBy - (steadfastEligible ? 1 : 0))
// Ethereal: Magical Attacks and Unstable; 2+ Ward against mundane, 5+ against Magical Attacks.
export const etherealWard = attackIsMagical => (attackIsMagical ? 5 : 2)
export const etherealRules = () => ['Magical Attacks', 'Unstable']
// Not slowed by anything, terrain is open ground, but may not end inside impassable terrain.
export const etherealMovement = () => ({ allTerrainOpen: true, neverSlowed: true, mayEndInImpassable: false, blocksLineOfSight: true, nonEtherealCharactersMayJoin: false })

// ---------------------------------------------------------------------------------------------
// Magical Attacks (p.45) and Loremaster (p.45)
// ---------------------------------------------------------------------------------------------
// Spells, magic item attacks and Miscast table hits are magical; spells are never physical.
export const attackIsMagical = ({ rules = [], spell = false, magicItem = false, miscast = false } = {}) => spell || magicItem || miscast || hasRuleIn(rules, 'Magical Attacks')
export const spellIsPhysical = () => false
// A Loremaster knows every available spell of the chosen lore, limited by Wizard level as normal.
// A wizard of several lores gets Loremaster for only one of them.
export function loremasterLores (rules) {
  const out = []
  for (const r of rules) { const p = parseRule(r); if (p.name === 'Loremaster' && p.arg) out.push(p.arg.replace(/^Lore of (the )?/i, '').trim()) }
  return out
}
export const loremasterKnowsAll = (rules, loreName, chosenLore) => loremasterLores(rules).some(l => l.toLowerCase() === String(loreName).toLowerCase()) && (chosenLore == null || String(chosenLore).toLowerCase() === String(loreName).toLowerCase())

// ---------------------------------------------------------------------------------------------
// Scouts (p.45), Vanguard (p.50-51)
// ---------------------------------------------------------------------------------------------
// Scouts are set up after all non-Scout units of both armies, either in their own deployment zone or
// anywhere more than 12" from the enemy; if the latter they cannot declare a charge in Turn 1 when their
// side goes first. Players with Scouts roll off and alternate.
export function scoutPlacementLegal ({ inOwnZone, distanceToNearestEnemy }) {
  return inOwnZone || distanceToNearestEnemy > 12
}
export const scoutsMayChargeTurn1 = ({ inOwnZone, goesFirst }) => inOwnZone || !goesFirst
// Vanguard: after deployment (and Scouts), before the first-turn roll, a unit of only Vanguard
// models moves up to 6" (12" with Swiftstride), no march, not within 12" of the enemy; it does not
// count as moving for shooting in the first turn.
export const vanguardAllowance = ({ swiftstride = false } = {}) => (swiftstride ? 12 : 6)
export const vanguardEndLegal = distanceToNearestEnemy => distanceToNearestEnemy >= 12 // p.50-51 says "cannot ... within 12"": exactly 12" is not within it
export const vanguardCountsAsMovedForShooting = () => false
// Fly (p.42): over US 2 or a close combat armour save better than 4+ cannot use Vanguard.
export const flyerMayUseVanguard = ({ unitStrength, ccArmourPlus }) => unitStrength <= 2 && ccArmourPlus <= 3

// ---------------------------------------------------------------------------------------------
// Fly (p.41-42)
// ---------------------------------------------------------------------------------------------
// Fly (N): the model glides N" instead of its Movement; marches double; flee and pursue are on the
// ground (the Movement value); a flying charge uses Fly as Movement with Swiftstride.
export function flyMove (flyValue, moveValue, { marching = false, purpose = 'move' } = {}) {
  if (purpose === 'flee' || purpose === 'pursue') return { distance: moveValue, onGround: true }
  return { distance: marching ? flyValue * 2 : flyValue, onGround: false, swiftstrideCharge: purpose === 'charge' }
}

// ---------------------------------------------------------------------------------------------
// Large Target (p.45): the Line of Sight value is the number in brackets, replacing the troop type's.
// ---------------------------------------------------------------------------------------------
export function lineOfSightValue (rules, troopTypeValue) {
  const a = argOf(rules, 'Large Target')
  return a !== null && Number(a) > 0 ? Number(a) : troopTypeValue
}

// ---------------------------------------------------------------------------------------------
// Hatred (p.46)
// ---------------------------------------------------------------------------------------------
// Re-roll failed To Hit in the first round of a combat against a hated foe; 'Hatred' alone hates
// everything, 'Hatred (X)' a faction (everything from that army book). Successful rolls to restrain
// pursuit against a hated enemy must be re-rolled. A round in which Hatred is gained counts as the first.
export function hatredApplies (rules, enemyFactions = []) {
  const a = argOf(rules, 'Hatred')
  if (a === null) return false
  if (a === '') return true
  const wanted = a.split(/,|\band\b/).map(s => s.trim().toLowerCase()).filter(Boolean)
  return enemyFactions.some(f => wanted.includes(String(f).toLowerCase()))
}
export const hatredRerollsMisses = (rules, enemyFactions, { firstRound }) => firstRound && hatredApplies(rules, enemyFactions)
export const hatredRerollsSuccessfulRestrain = (rules, enemyFactions) => hatredApplies(rules, enemyFactions)

// ---------------------------------------------------------------------------------------------
// Shooting rules: Slow to Fire (p.46), Move or Fire (p.45), Quick to Fire (p.48), Multiple Shots (p.46),
// Sniper (p.50), Ignores Cover (p.46), Aquatic (p.47), Skirmishers light troops (p.50)
// ---------------------------------------------------------------------------------------------
export const canStandAndShoot = weaponRules => !hasRuleIn(weaponRules, 'Slow to Fire')
// Move or Fire: no fire after any move, including rallying, reforming and pivoting. A lone model may
// pivot and fire. Mounted models may move and fire, but not march.
export function moveOrFireAllows ({ moved, pivotedOnly = false, lone = false, mounted = false, marched = false }) {
  if (!moved) return true
  if (pivotedOnly && lone) return true
  return mounted && !marched
}
// Quick to Fire: no moving penalty; may always Stand & Shoot (even if the charger is too close); one
// shot per turn when declaring a charge (unless also Move or Fire), at -1 To Hit.
export const quickToFire = weaponRules => ({
  movingPenalty: 0, alwaysStandAndShoot: true,
  mayFireWhenDeclaringCharge: !hasRuleIn(weaponRules, 'Move or Fire'), declaringChargeToHit: -1
})
// Multiple Shots (X): fire once without penalty or X times at -1 To Hit; War Machines take no penalty.
// The whole unit picks the same, except characters.
export function multipleShots (rules, { warMachine = false, chooseMultiple = true } = {}) {
  const a = argOf(rules, 'Multiple Shots')
  const x = a ? Number(a) : 1
  if (!chooseMultiple) return { shots: 1, toHitPenalty: 0 }
  return { shots: x, toHitPenalty: warMachine || x === 1 ? 0 : -1 }
}
export const multipleShotsUnitChoiceBindsCharacters = () => false
// Sniper: an extra -1 To Hit, may pick another target (including characters in a unit), "Look Out,
// Sir!" cannot be used; not with templates.
export const sniperShot = ({ template = false, standAndShoot = false } = {}) => (template
  ? { allowed: false }
  : { allowed: true, toHitPenalty: -1, ownTarget: !standAndShoot, anyVisibleModel: true, lookOutSir: false })
// Ignores Cover: ignores soft and hard cover and obstacle To Hit penalties; other penalties apply.
export const ignoresCoverPenalty = (rules, penalty) => (hasRuleIn(rules, 'Ignores Cover') || hasRuleIn(rules, 'Breath Weapon') ? 0 : penalty)
// Aquatic: shooting at a unit all of whose models are Aquatic and the majority in water gets -1 more.
export const aquaticShootingPenalty = ({ allAquatic, majorityInWater }) => (allAquatic && majorityInWater ? -1 : 0)
// Skirmishers, Light Troops: shots at a unit of two or more models each with Unit Strength 2 or less
// take an extra -1 To Hit.
export const lightTroopsPenalty = ({ models, individualUnitStrength }) => (models >= 2 && individualUnitStrength <= 2 ? -1 : 0)
// Skirmishers always count as zero ranks and cannot be Steadfast unless also Stubborn.
export const skirmisherRanks = () => 0
export const skirmishersMaySteadfast = rules => hasRuleIn(rules, 'Stubborn')
export const skirmishGap = () => 0.5 // inches apart, p.49
// A character joining Skirmishers gains the rule, and only joins the same Troop Type.
export const skirmisherCharacterMayJoin = (charTroopType, unitTroopType) => charTroopType === unitTroopType

// ---------------------------------------------------------------------------------------------
// Close combat rules
// ---------------------------------------------------------------------------------------------
// Random Attacks (p.46): roll the dice for each model separately each time it fights.
export function randomAttacks (rng, rules, models = 1) {
  const expr = argOf(rules, 'Random Attacks')
  if (!expr) return null
  const rolls = []
  for (let i = 0; i < models; i++) rolls.push(rollExpr(rng, expr).total)
  return { expr, rolls, total: rolls.reduce((a, b) => a + b, 0) }
}
// Devastating Charge (p.46): +1 Attack in a turn in which the model charges.
export const devastatingChargeAttacks = (rules, charged) => (hasRuleIn(rules, 'Devastating Charge') && charged ? 1 : 0)
// Strength Bonus (X) (p.46): added to every close combat attack (including Impact Hits and Stomps) in the
// first round of each new combat; cumulative. A weapon's own bonus applies to that weapon only.
export function strengthBonus (rules, firstRound) {
  if (!firstRound) return 0
  let x = 0
  for (const r of rules) { const p = parseRule(r); if (p.name === 'Strength Bonus') x += Number(p.arg) || 0 }
  return x
}
// Armour Piercing (X) is in saves.js (armourPiercingOf). Poisoned Attacks (p.49): +1 modifier to the To Wound roll.
export const poisonedToWoundBonus = rules => (hasRuleIn(rules, 'Poisoned Attacks') ? 1 : 0)
// Natural Armour (X+) (p.46): an armour save that combines with other armour (and other Natural Armour).
// Returns its plus-value (6+ is +1 ... 2+ is +5).
export function naturalArmourPlus (rules) {
  let plus = 0
  for (const r of rules) { const p = parseRule(r); if (p.name === 'Natural Armour') { const n = Number(String(p.arg).replace('+', '')); if (n >= 1 && n <= 6) plus += 7 - n } }
  return plus
}
// Impact Hits (p.42): highest set (not a total); roll separately for each model with a random number;
// only on the turn of a successful charge, against the charged unit; resolved first; automatic hits;
// the model's Strength; armour saves use the close combat value; no Parry; the wounds count for combat result.
export function impactHits (rng, ruleLists, { charged = true, models = 1 } = {}) {
  if (!charged) return { hits: 0, reason: 'Impact Hits are only made on a turn the model charges into combat' }
  const exprs = ruleLists.flat().map(parseRule).filter(p => p.name === 'Impact Hits' && p.arg).map(p => p.arg)
  const use = highestSet(exprs)
  if (!use) return { hits: 0 }
  const rolls = []
  for (let i = 0; i < models; i++) rolls.push(rollExpr(rng, use).total)
  return { expr: use, rolls, hits: rolls.reduce((a, b) => a + b, 0), automaticHits: true, usesCloseCombatArmour: true, parry: false, countsForCombatResult: true }
}
// Always Strikes First / Last (p.47): which of two models strikes first, and who re-rolls To Hit.
// Both rules on one model cancel. First-vs-first and last-vs-last: the higher Initiative goes first.
// A first-striker with higher Initiative re-rolls failed hits; a last-striker with lower Initiative re-rolls successful hits.
export function strikeOrder (a, b) {
  const flag = m => {
    const f = hasRuleIn(m.rules, 'Always Strikes First'); const l = hasRuleIn(m.rules, 'Always Strikes Last')
    return f && l ? null : f ? 'first' : l ? 'last' : null
  }
  const fa = flag(a); const fb = flag(b)
  const rank = (f, i) => (f === 'first' ? 3000 + i : f === 'last' ? 1000 + i : 2000 + i)
  // the same ability on both sides: compare Initiative only inside that band
  const ra = fa && fa === fb ? (fa === 'first' ? 3000 : 1000) + a.I : rank(fa, fa ? 0 : a.I)
  const rb = fa && fa === fb ? (fb === 'first' ? 3000 : 1000) + b.I : rank(fb, fb ? 0 : b.I)
  const who = ra > rb ? 'a' : rb > ra ? 'b' : 'same-time'
  return {
    first: who,
    aRerollsFailed: fa === 'first' && a.I > b.I, bRerollsFailed: fb === 'first' && b.I > a.I,
    aRerollsSuccessful: fa === 'last' && a.I < b.I, bRerollsSuccessful: fb === 'last' && b.I < a.I
  }
}
// Killing Blow (p.49): a natural 6 to wound slays regardless of wounds, no armour or Regeneration save
// (Ward ok), only against Infantry, Cavalry and War Beasts; others take one wound ignoring armour and
// Regeneration. An automatically wounding attack does not trigger it; close combat only unless stated.
// The combat result scores the wounds the victim had remaining. Heroic Killing Blow (p.47) works against
// every Troop Type except Swarms.
export function killingBlow ({ heroic = false, troopType, woundRoll, autoWound = false, woundsRemaining = 1 }) {
  if (autoWound || woundRoll !== 6) return { triggered: false }
  const full = heroic ? troopType !== 'Swarms' : ['Infantry', 'Cavalry', 'War Beasts'].includes(troopType)
  return full
    ? { triggered: true, slain: true, wounds: woundsRemaining, armourSave: false, regeneration: false, ward: true, resultWounds: woundsRemaining }
    : { triggered: true, slain: false, wounds: 1, armourSave: false, regeneration: false, ward: true, resultWounds: 1 }
}
// Breath Weapons (p.47): usable once per Shooting or Combat phase; after the first use roll a D6 before
// using it again: 4+ usable, 1-3 out of breath. Close combat: 2D6 automatic hits on one enemy unit in
// contact, no model hit more than once. Shooting uses the flame template; it has Ignores Cover.
export function breathWeaponReady (rng, usedBefore) {
  if (!usedBefore) return { ready: true, rolled: false }
  const die = d6(rng)
  return { ready: die >= 4, rolled: true, die, need: 4 }
}
export function breathWeaponCombatHits (rng, modelsInTarget) {
  const dice = rollDice(rng, 2)
  const total = dice[0] + dice[1]
  return { dice, total, hits: Math.min(total, modelsInTarget), wasted: Math.max(0, total - modelsInTarget), countsForCombatResult: true }
}
// Expendable (p.48): its casualties do not cause Panic in friends that are not Expendable; characters may
// not join (unless specified), and an Expendable character may not join a non-Expendable unit.
export const expendableCausesPanicIn = (casualtyRules, friendRules) => !(hasRuleIn(casualtyRules, 'Expendable') && !hasRuleIn(friendRules, 'Expendable'))
export const expendableJoinAllowed = (charExpendable, unitExpendable) => charExpendable === unitExpendable
// Flaming Attacks (p.48): cause Fear in War Beasts, Cavalry, Chariots and Flammable creatures, whose Panic
// tests from a Flaming Attack suffer -1 Leadership. Flammable (p.44): failed To Wound rolls may be re-rolled.
export const FLAMING_FEAR_TYPES = ['War Beasts', 'Cavalry', 'Chariots']
export const flamingCausesFear = (troopType, targetRules) => FLAMING_FEAR_TYPES.includes(troopType) || hasRuleIn(targetRules, 'Flammable')
export const flamingPanicLeadershipMod = (troopType, targetRules) => (flamingCausesFear(troopType, targetRules) ? -1 : 0)
export const flammableRerollsFailedToWound = (attackRules, targetRules) => hasRuleIn(attackRules, 'Flaming Attacks') && hasRuleIn(targetRules, 'Flammable')
// Frenzy (p.48): +1 Attack and Immunity (Psychology); only Hold or Stand & Shoot as a charge reaction;
// must declare a charge unless a Leadership test is passed (nearest viable enemy); restraining pursuit
// suffers a Leadership modifier equal to the margin of victory; lost when beaten in combat.
export const frenzy = () => ({ extraAttacks: 1, immunityPsychology: true, chargeReactions: ['hold', 'stand-and-shoot'] })
export const frenzyRestrainLeadership = (ld, wonBy) => ld - wonBy
export const frenzyLostWhenBeaten = beaten => !!beaten
// Ice Attacks (p.48): every enemy in base contact is subject to Always Strikes Last; Ice spells and missiles
// do so until the start of the owner's next turn; Ice Attacks models are Immune (Ice Attacks).
export const iceAttacks = () => ({ enemiesInContactStrikeLast: true, missileAndSpellDuration: 'until-start-of-own-next-turn', immunity: 'Ice Attacks' })
// Parry (p.45) and Dodge (p.45): Ward saves with these limits.
export function parryUsable ({ arc, autoHit = false, attackStrength, ownStrength, mounted = false, mountedAllowed = false }) {
  if (arc !== 'front') return false
  if (autoHit) return false
  if (attackStrength >= ownStrength + 3) return false
  return !mounted || mountedAllowed
}
export function dodgeUsable ({ arc, magicalAutoHit = false, attackerAlwaysStrikesFirst = false, selfAlwaysStrikesLast = false, mounted = false, mountedAllowed = false }) {
  if (arc !== 'front' || magicalAutoHit || attackerAlwaysStrikesFirst || selfAlwaysStrikesLast) return false
  return !mounted || mountedAllowed
}
// Requires Two Hands (p.46): no shield or buckler in close combat (shield still works against shooting and magic).
export const shieldUsable = ({ weaponRules, inCloseCombat }) => !(inCloseCombat && hasRuleIn(weaponRules, 'Requires Two Hands'))

// ---------------------------------------------------------------------------------------------
// Immunity (X) (p.48-49)
// ---------------------------------------------------------------------------------------------
// The model ignores the named rule(s). Panic, Fear and Terror count for a unit only if the majority of
// its models have it. Psychology = all three and automatically passes psychology tests. Terror models
// have Immunity (Fear/Terror).
export function immunities (rules) {
  const out = new Set()
  for (const r of rules) {
    const p = parseRule(r)
    if (p.name === 'Immunity' && p.arg) {
      for (const part of p.arg.split(/[,/]/).map(s => s.trim()).filter(Boolean)) {
        if (/^psychology$/i.test(part)) ['Panic', 'Fear', 'Terror'].forEach(x => out.add(x))
        else out.add(part)
      }
    }
    if (p.name === 'Terror') { out.add('Fear'); out.add('Terror') }
    // Unbreakable (p.44) and Frenzy (p.48) carry Immunity (Psychology) in their own text
    // (Stupidity only gives it while the unit has failed its test: see stupidEffects)
    if (p.name === 'Unbreakable' || p.name === 'Frenzy') ['Panic', 'Fear', 'Terror'].forEach(x => out.add(x))
  }
  return out
}
export const isImmuneTo = (rules, what) => immunities(rules).has(what)
// Majority test for a unit's psychology immunity: modelRuleLists is one rules array per model.
export const unitImmuneTo = (modelRuleLists, what) => modelRuleLists.filter(r => isImmuneTo(r, what)).length * 2 > modelRuleLists.length
export const immunePsychology = rules => ['Panic', 'Fear', 'Terror'].every(x => isImmuneTo(rules, x))

// ---------------------------------------------------------------------------------------------
// Random Movement (p.49-50)
// ---------------------------------------------------------------------------------------------
// The dice replace Movement for move, charge, pursue, overrun and flee; cannot march or declare charges;
// always moves in Compulsory Movement; pivot first then straight ahead; several models roll once, using
// the slowest dice; stops at once within 1" of a friendly unit or impassable terrain; Swiftstride is not used.
export function randomMovementRoll (rng, ruleLists) {
  const exprs = ruleLists.flat().map(parseRule).filter(p => p.name === 'Random Movement' && p.arg).map(p => p.arg)
  if (!exprs.length) return null
  const slowest = exprs.sort((a, b) => avgOf(a) - avgOf(b))[0]
  const r = rollExpr(rng, slowest)
  return { expr: slowest, dice: r.dice, distance: r.total, canMarch: false, canDeclareCharge: false, swiftstride: false }
}
export const randomMoveStopsWithin = 1 // inches from a friendly unit or impassable terrain
// If the straight-line distance to an enemy is within the roll the move is a charge using the rolled distance.
export const randomMoveIsCharge = (distanceToEnemyFront, rolled) => distanceToEnemyFront !== null && distanceToEnemyFront <= rolled

// ---------------------------------------------------------------------------------------------
// Strider (p.44): terrain of the named type is open ground for movement; no Dangerous Terrain tests;
// combat rules of the terrain still apply. 'Forest Strider' applies to woods only.
// ---------------------------------------------------------------------------------------------
export function striderIgnoresTerrain (rules, terrainKind) {
  for (const r of rules) {
    const p = parseRule(r)
    if (p.name === 'Strider') return true
    if (p.name === 'Aquatic' && ['river', 'water'].includes(terrainKind)) return true // WAP Rulebook p.46
    const m = p.name.match(/^(.+) Strider$/)
    if (m && m[1].toLowerCase() === { wood: 'forest', forest: 'forest', marsh: 'marsh', hill: 'hill' }[terrainKind]) return true
  }
  return false
}

// ---------------------------------------------------------------------------------------------
// Stubborn (p.44): always Steadfast if the majority of models have it. Swiftstride is in the Movement
// chapter (p.44 table).
// ---------------------------------------------------------------------------------------------
export const unitStubborn = modelRuleLists => modelRuleLists.filter(r => hasRuleIn(r, 'Stubborn')).length * 2 > modelRuleLists.length

// Terror (p.44): a unit that wants to charge a Terror causer first takes a Psychology test; failed, it may
// not charge that unit (it may redirect). A target of a Terror-causing charge takes a Panic test and
// Flees if it fails (not if no reaction is allowed). Fear causers treat Terror as Fear.
export const terrorChargeTarget = ({ passedPanic, reactionAllowed = true }) => (reactionAllowed ? { test: 'Panic', fleesIfFailed: !passedPanic } : { test: null })
