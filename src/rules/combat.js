import { feast, idolBlesses, sunBlesses } from './armySpells.js'
import { TABLE } from './table.js'
import { memberGroups, aimAtSkulkers, strikeSkulkers } from './gearUnits.js'
import { overdriveBurn } from './gearUpgrades.js'
import { targetMatchesTag } from './itemConditions.js'
import { gearRoundStart, takeSerpent, onPoisonWound, reflectFlames, mawKills } from './gearMore.js'
import { loneVictim } from './gearCombat.js'
// The Combat phase: every combat fought, a round at a time.
//
// tow: the-combat-phase__the-combat-phase-sequence.md (Rulebook p.144): for each combat in turn,
//   1 Choose & Fight, 2 Calculate Combat Result, 3 Break Test, 4 Follow Up & Pursuit.
// tow: the-combat-phase__choose-combat-and-determine-who-can-fight.md: units in base contact are
//   engaged; each engagement is a combat; the active player picks the order; all are fought.
// tow: the-combat-phase__the-fighting-rank.md: a rank or file with a model in base contact is a
//   fighting rank; models in it within their Movement of the enemy fight.
// tow: the-combat-phase__how-many-attacks.md: in base contact, the Attacks characteristic;
//   fighting but not in base contact, one attack.
// tow: troop-types-in-detail__press-of-battle.md: regular and heavy infantry in combat order,
//   except in a turn they charged, have a fighting rank two ranks deep.
// tow: the-combat-phase__supporting-attacks.md / special-rules__fight-in-extra-rank.md: models
//   with Fight in Extra Rank in the rank directly behind the fighting rank make a supporting
//   attack; not to the flank or rear. Spears: not in a turn they charged (weapons pages).
// tow: troop-types-in-detail__cavalry-support.md: a supporting cavalry model attacks with its rider only.
// tow: the-combat-phase__who-strikes-first.md: highest Initiative first.
// tow: the-combat-phase__charging-units.md: chargers +1 Initiative per full inch moved, at most
//   +3 into the front, +4 into a flank or rear (maximum 10).
// tow: the-combat-phase__disordered-charges.md: no Initiative bonus.
// tow: the-combat-phase__simultaneous-combat.md: equal Initiative strikes together.
// tow: the-combat-phase__we-cant-all-fight.md: a model slain before its Initiative step does not
//   fight; models that stepped forward this phase cannot fight.
// tow: the-combat-phase__roll-to-hit-combat.md: the To Hit chart (WS against WS; COMBAT_TO_HIT
//   below is the page's table cell for cell); a natural 1 misses, a natural 6 hits.
// tow: the-combat-phase__roll-to-wound-combat.md: the To Wound chart (damage.js toWoundNeed).
// tow: troop-types-in-detail__split-profile-cavalry.md: rider and mount fight with their own
//   WS, S, I and A; enemies roll To Hit against the rider's WS; saves use the rider's armour.
// tow: troop-types-in-detail__split-profile-war-machine.md: in combat, the crew's T and W.
// WAP Rulebook p.45: Parry (6+) is a Ward save in close combat (see the parry code in the attack resolution).
// WAP Rulebook p.32-33: the combat result score is built in combatResultScores below (wounds, charge, ranks, Fear, ...).
// tow: the-combat-phase__unsaved-wounds-inflicted.md: includes Stand & Shoot wounds this turn.
// WAP Rulebook p.34 (Break test): the loser takes a Leadership test with the combat-result difference taken off
//   its Leadership; 2D6 at or under it stands, over it flees; no dice if the penalty is the Leadership or more;
//   Steadfast units use their unmodified Leadership. No doubles, no Fall Back in Good Order, no Give Ground.
// tow: the-combat-phase__loser-falls-back-in-good-order.md: winner's Unit Strength more than
//   twice the loser's turns a fall back into a break.
// tow: the-combat-phase__loser-gives-ground.md: 2" directly away, no change of facing.
// tow: the-combat-phase__follow-up-and-pursuit.md / pursuit.md / the-pursuit-move.md /
//   catching-the-curs.md / follow-up.md / restrain-and-reform.md / overrun.md / still-engaged.md.
// tow: the-combat-phase__drawn-combat.md: a draw stays locked.
// tow: the-psychology-of-war__nearby-friend-flees-combat.md: a Unit Strength 5+ unit breaking or
//   falling back makes friends within 6" test for Panic.
// tow: special-rules__stubborn.md, unbreakable.md, frenzy.md, furious-charge.md, choppas.md,
//   fear.md, terror.md, first-charge.md, regeneration.md, armour-bane.md.

import { stopsAtLongEdge } from './scenarios.js'
import { askCombatWeapons } from './weaponChoice.js'
import { onwardsToVictory } from './musicians.js'
import { musky, nurgleSixes, daemonicCharge, slimeTrail, khorneCharge, slaaneshSpeed } from './daemons.js'
import { cataphracts } from './cathay.js'
import { inStormOfAsh } from './chaosdwarfs.js'
import { impervious, obsidian } from './lizardmen.js'
import { verminousValour, hexstone, cloudOfFlies } from './ratmen.js'
import { soulMarked, dryAsDust, khopesh, lightProtected } from './tombkings.js'
import { unstableReduction, hungry, slavering, accursed } from './vampires.js'
import { murderous, ownExtraAttacks, goaded, dancedOn } from './darkelves.js'
import { nearWood, chooseDance, danceOf, wovenMist, guardians, treeWhack, murderOfSpites, befuddled, chooseBefuddled, netlings } from './woodelves.js'
import { elvenReflexes, martialProwess, ithilmarWeapons, blizzard, enfeebling, mightyConstitution, precisionStrikes, kingsGuard } from './highelves.js'
import { insignificant } from './ogres.js'
import { primalFury, stonyStare, inPrimalFury, bestialCharge, bloodGreed, goringImpact, ghostsight, dtp, cornucopia } from './beastmen.js'
import { rampantMutation, mutationAP, nurgleFlies, slaaneshCalm, chaosOnWound, auraOfPain } from './chaos.js'
import { artilleryDie } from './dice.js'
import { resolute, stoicDefender, woundsOnFour, slayerMultiple, deathblows, fightsLikeCharacter } from './dwarfs.js'
import { addEffect, statModFor } from './spells.js'
import { toughnessOrSlain, onGearHits, takeDrained, onGearWounds, onChallengeSlain, challengeBlows, oneAttackerOnly, frightensDragon } from './gearCombat.js'
import { spellFlagOn } from './spellFlags.js'
import { blessingWard } from './knightland.js'
import { feintAndDodge, isPhalanx } from './renegade.js'
import { peasantsDuty, beguiled, wyrmSlain, loseBlessing, vowOf } from './knightland.js'
import { randomMovementDice } from './randomMovement.js'
import { sweptThroughVortices } from './spells.js'
import { isLoneCharacter } from './shooting.js'
import { polysOverlap as polysOverlapC } from './geometry.js'
import { commandRange } from './leadership.js'
import { hasAssortedWeapons, ASSORTED, WAP_ASSORTED_COMBAT } from './vehicles.js'
import { WEAPONS } from '../data/weapons.js'
import { motherlyLove } from './trolls.js'
import { say, onTable, sideName, solid } from './game.js'
import { rollDice, sumDice, d6, d3, dN } from './dice.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { predatoryExtraAttacks, predatoryThreshold } from './armies/lizardmen.js'
import { censerTests } from './armies/skavenRules.js'
import { alignmentOf } from './alliances.js'
import { RUNE } from './runicItems.js'
import { RULEBOOK_WEAPONS } from '../data/wap/weapons.js'
import { add, sub, mul, dot, dirOf, rightOf, angleOf, len, dist } from './geometry.js'
import { alive, corners, centre, filesOf, ranksOf, modelCount, isDead, hasRule, ruleValue, rulesOf, distanceBetween, width, depth, lanceRows, modelSlots, gapOf, fearsFire } from './units.js'
import { isImmuneTo, attackIsMagical, etherealRules, strikeOrder, stompHits, breathWeaponReady, breathWeaponCombatHits, impactHits as impactHitsRoll, killingBlow as killingBlowRule, devastatingChargeAttacks } from './specialRules.js'
import { armourPiercingOf, strengthSaveMod, wardSaveNeed } from './saves.js'
import { weaponEffects } from './weaponEffects.js'
import { assaultsToFight, fightAssault } from './buildings.js'
import { woundBonus, acropolisGarrison } from './terrainFeatures.js'
import { isWapWeapon, armourNeed, meleeWeaponOf, meleeWeaponOfKit, meleeStrength, toWoundNeed, saveFor, spellMod, spellRerolls, applyWounds, applyMultipleWounds, removeUnit, itemSaveRerolls, hasCrewPlatform, champView, charmedWard, armourWorn, equip } from './damage.js'
import { itemFlag, itemWith, itemName, itemSum, extraAttacks, multipleWounds, bannersOf as bannersOfCR, EFFECTS as ITEM_EFFECTS, itemLeft, spendItem } from './items.js'
import { ITEMS } from '../data/wap/items.js'
import { applyItemConditions } from './itemConditions.js'
import { troopType, unitStrength, maxRankBonus } from './troops.js'
import { leadershipFor, leadershipTest, bsbNear, holyFervour } from './leadership.js'
import { fleeFrom, disengageAll, engage, destroy, greatestDanger, contactPlacement, reformToFace, swiftstrideRoll } from './charge.js'
import { panicTest } from './shooting.js'
import { isWarMachine, assaultParty } from './warMachines.js'
import { movementOf } from './movement.js'
import { joinedOf, syncJoined, hostOf, joinedPlaces, isCharacter } from './joining.js'
import { inAura, templateHits, spellHits } from './spells.js'
import { sweptThroughFanatics } from './fanatics.js'
import { hates } from './hatred.js'
import { armyHooks, statMod, enemyAuraSum } from './armies/index.js'
import { frontRankOnHill, onImpassable, noRankBonus } from './terrain.js'

// the To Hit chart, row = attacker's WS, column = target's WS (1..10). A natural 6 always hits and a
// natural 1 always misses. WAP Rulebook p.31 (Roll To Hit, A\D chart)
export const COMBAT_TO_HIT = [
  null,
  [null, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6],
  [null, 3, 4, 4, 4, 5, 5, 6, 6, 6, 6],
  [null, 2, 3, 4, 4, 4, 4, 5, 5, 6, 6],
  [null, 2, 3, 3, 4, 4, 4, 4, 4, 5, 5],
  [null, 2, 2, 3, 3, 4, 4, 4, 4, 4, 4],
  [null, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4],
  [null, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4],
  [null, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4],
  [null, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4],
  [null, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4]
]
export function combatToHit (ws, targetWs) {
  if (!ws) return 7 // WS 0 always misses (the-combat-phase__characteristics-of-zero-combat.md)
  if (!targetWs) return 1
  return COMBAT_TO_HIT[Math.min(10, Math.max(1, ws))][Math.min(10, Math.max(1, targetWs))]
}

// ---- which combats there are ----
export function combatsToFight (game) {
  const seen = new Set()
  const list = []
  for (const u of onTable(game)) {
    if (seen.has(u.id) || !u.status.engaged || !Object.keys(u.engagedWith || {}).length) continue
    const comp = []
    const stack = [u]
    while (stack.length) {
      const x = stack.pop()
      if (seen.has(x.id)) continue
      seen.add(x.id)
      comp.push(x)
      for (const id of Object.keys(x.engagedWith || {})) {
        const o = game.units.find(y => y.id === id)
        if (o && !o.status.removed && !isDead(o) && !seen.has(o.id)) stack.push(o)
      }
    }
    if (comp.some(x => x.status.foughtThisPhase)) continue
    const a = comp.filter(x => x.side === game.active); const b = comp.filter(x => x.side !== game.active)
    if (!a.length || !b.length) continue
    list.push({ units: comp, label: `${a.map(x => x.name).join(' + ')} against ${b.map(x => x.name).join(' + ')}` })
  }
  list.push(...assaultsToFight(game)) // WAP Rulebook p.79-80: building assaults
  return list
}

// ---- formation ----
// (Combat Order and Phalanx are earlier-edition formations; WAP has no such rule.)
export const inCombatOrder = u => u.formation === 'close' && filesOf(u) >= ranksOf(u)

// WAP Rulebook p.33 (Disruption): a unit is disrupted while an enemy of Unit Strength 10 or more attacks it in the flank
// or rear. A smaller enemy (one that has dropped under 10 through casualties) cannot disrupt it.
export function isDisrupted (game, u) {
  // (p.38: "disrupted from any source": a flag other rules can set for the rest of the combat)
  if (armyHooks.disruptImmune(game, u, {})) return false // registry 'disruptImmune' hook (Oath Stone)
  if (u.status.disruptedUntilEndOfCombat) return true
  if (u.status.disruptedTurn === `${game.round}:${game.active}`) return true // (the Great Gutgouger, gearCombat.js)
  for (const [id, arc] of Object.entries(u.engagedWith || {})) {
    if (arc !== 'left' && arc !== 'right' && arc !== 'rear') continue
    const o = game.units.find(x => x.id === id)
    if (!o || o.status.removed) continue
    if (unitStrength(o) >= 10) return true
  }
  return false
}

// WAP Rulebook p.34 (Steadfast): a rank of 5 or more models (including the front rank) means a rank as wide as the
// rank-bonus width for its troop type (p.52: 3 for monstrous infantry etc.). Skirmishers never have one.
export function hasFullRank (u) {
  const w = troopType(u).rankWidth
  if (!w || u.formation === 'skirmish') return false
  if (u.formation === 'lance') return lanceRows(modelCount(u)).some(k => k >= w)
  return Math.min(filesOf(u), modelCount(u)) >= w
}

// WAP Rulebook p.34 (Taking a Break Test) and p.45 (Stubborn): the loser's Leadership is cut by the combat-result
// difference; a cut equal to or over the Leadership breaks with no dice. A Steadfast unit tests on its own Leadership:
// Unit Strength 10+, higher than its enemy's, a full rank, not Disrupted. A Stubborn unit is always Steadfast
// (p.45), whether or not it has the higher Unit Strength or is Disrupted.
// WAP Rulebook p.66 (Inspiring Presence): `ownLd` is the unit's own Leadership when `ld` is the General's. A Steadfast
// unit tests on the General's Leadership less the penalty only if that beats its own unreduced Leadership
// (p.66 example: own 7, General 9: lost by 1 tests on 8; lost by 3 tests on 7).
export function breakVerdict (game, u, { ld, diff, enemyUS, ownLd = ld }) {
  // WAP Rulebook p.50 (Skirmishers, Light Troops): Skirmishers cannot be Steadfast whatever their Unit Strength
  // (unless Stubborn, p.45)
  // registry 'steadfastRank' hook: the army says the unit counts as having its full rank (Ogre Charge: one more rank, WAP Ogre Clans p.3)
  const steadfast = hasRule(u, 'Stubborn') ||
    (u.formation !== 'skirmish' && unitStrength(u) > enemyUS && unitStrength(u) >= 10 && (hasFullRank(u) || armyHooks.steadfastRank(game, u, {}) || itemFlag(u, 'steadfastRank')) /* (flag steadfastRank: one more rank for Steadfast — the Grail Monk, WAP Knightland p.19) */ && !isDisrupted(game, u))
  return { steadfast, modLd: steadfast ? Math.max(ownLd, ld - diff) : ld - diff, auto: !steadfast && diff >= ld }
}

// WAP Rulebook p.33 (Extra Ranks): +1 for each rank behind the fighting rank that has at least five models (three for
// monstrous troops, p.52-54), at most +3. The formation must itself be at least that many models wide, an incomplete
// rear rank counts if it has enough models, and a disrupted unit gets none (p.33 Disruption). Skirmishers and troop
// types without ranks (swarms, monsters, war machines) get none.
export function rankBonus (game, u) {
  const tt = troopType(u)
  if (!tt.rankWidth || u.formation === 'skirmish' || isDisrupted(game, u)) return 0
  // WAP Rulebook p.74 (Forests and Close Combat), p.75 (Rivers and Close Combat): no rank bonus there
  if (noRankBonus(game, u)) return 0
  const n = modelCount(u); const f = filesOf(u)
  if (f < tt.rankWidth) return 0
  let ranks = 0
  for (let r = 1; r < ranksOf(u); r++) if (Math.min(f, n - r * f) >= tt.rankWidth) ranks++
  return Math.min(ranks, maxRankBonus(u))
}

// The rank bonus a side claims (WAP Rulebook p.33): ranks are worked out for each unit, and units engaged in DIFFERENT
// arcs of the same enemy add together (up to +3 per arc); two units in the same arc count only the higher.
// A side fighting several enemy units takes the best total against any one of them (the page does not say more).
export function sideRankBonus (game, side, enemies) {
  let best = 0
  for (const e of enemies) {
    const perArc = {}
    for (const u of side) {
      const arc = e.engagedWith?.[u.id]
      if (!arc) continue
      perArc[arc] = Math.max(perArc[arc] || 0, rankBonus(game, u))
    }
    best = Math.max(best, Object.values(perArc).reduce((a, b) => a + b, 0))
  }
  return best || Math.max(0, ...side.map(u => rankBonus(game, u)))
}

// WAP Rulebook p.41 (Fear): +1 combat result for a unit with Fear-causing models, +2 if their Unit Strength is double or
// more the total Unit Strength of the enemy units in base contact. Not cumulative between units on a side. Ignored by an
// enemy with Immunity (Fear) or Immunity (Psychology) or that is itself Fear-causing (a majority-Fear unit gains
// Immunity (Fear)), except that Terror-causing models still count as Fear against Fear-causing units (p.43).
// Terror causes Fear as well. The whole unit is taken as the Fear-causing models.
const causesFear = u => hasRule(u, 'Fear') || hasRule(u, 'Terror')
// WAP Dogs of War p.5 (Dread of Aramar, Lore of Battle Magic): units it targets treat every enemy in base contact as causing Fear
// (a 'treats-foes-as-fear' effect record on the target unit or a character with it).
const fearAura = (game, e) => (game?.effects || []).some(x => x.kind === 'flag' && x.flag === 'treats-foes-as-fear' && (x.unitId === e.id || (e.joined || []).some(c => c.id === x.unitId)))
function fearBonus (side, foes, game = null) {
  let best = 0
  const touch = (u, e) => !!(u.engagedWith?.[e.id] || e.engagedWith?.[u.id])
  const isFear0 = u => causesFear(u) || foes.some(e => fearAura(game, e) && touch(u, e))
  // (flag fearVsLowerLd: Fear against enemy units of lower Leadership — Tizona and Colada, WAP Estalia p.32)
  const ldOf = x => Math.max(0, ...[x, ...joinedOf(x)].flatMap(c => c.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0)))
  const tizona = (u, e) => [u, ...joinedOf(u)].some(c => itemFlag(c, 'fearVsLowerLd', { personal: true })) && ldOf(e) < ldOf(u)
  const webbed = (u, e) => !!e.status.webFear && /spider|arachn/i.test(`${u.name} ${u.entryId} ${(u.troopType || []).join(' ')}`) // (Web of Fear)
  // WAP Rulebook p.74 (Flaming Attacks): they cause Fear in War Beasts, Cavalry, Chariots and Flammable creatures
  const burns = (u, e) => [u, ...joinedOf(u)].some(c => hasRule(c, 'Flaming Attacks')) && fearsFire(e)
  const isFear = u => isFear0(u) || foes.some(e => touch(u, e) && (tizona(u, e) || frightensDragon(u, e) || webbed(u, e) || burns(u, e)))
  // (flag undeadTerrorImmune: the bearer and his unit are immune to Terror (here: the Fear it gives) caused by Undead — the
  // Blade of Banishment, WAP Knightland p.34)
  const banished = (u, e) => /Undead/.test(rulesOf(u).join(' ')) && [e, ...joinedOf(e)].some(c => itemFlag(c, 'undeadTerrorImmune', { personal: true }))
  for (const u of side) {
    if (!isFear(u)) continue
    const contact = foes.filter(e => touch(u, e))
    const hit = contact.filter(e => frightensDragon(u, e) || webbed(u, e) || (!hasRule(e, 'Immunity (Fear)') && !hasRule(e, 'Immunity (Psychology)') && !banished(u, e) && (isFear0(u) || tizona(u, e) || burns(u, e)) && (!isFear0(e) || (hasRule(u, 'Terror') && !hasRule(e, 'Terror')))))
    if (!hit.length) continue
    const fearUS = side.filter(isFear).reduce((a, x) => a + unitStrength(x), 0)
    best = Math.max(best, fearUS >= 2 * contact.reduce((a, e) => a + unitStrength(e), 0) ? 2 : 1)
  }
  return best
}

// The combat result score of each side (WAP Rulebook p.32-33): wounds inflicted, Charge +1 per unit that charged, extra
// ranks, Fear, Outnumber, Standard +1 per unit, Battle Standard +1, flank +1 (+2 if both flanks), rear +2, high ground
// +1, overkill (max +3). `wounds` and `overkill` are the per-side tallies. Returns { score, parts, usSide }, `parts` being
// the plain-English breakdown that goes in the log.
export function combatResultScores (game, sides, wounds, overkill = [0, 0]) {
  const score = [0, 0]
  const parts = [[], []]
  const liveOf = s => sides[s].filter(u => !isDead(u) && !u.status.removed)
  const add = (s, n, why) => { if (n) { score[s] += n; parts[s].push(`${why} +${n}`) } }
  for (const s of [0, 1]) {
    const live = liveOf(s)
    const foes = liveOf(1 - s)
    // p.32 Wounds Inflicted: +1 per unsaved wound, none for wounds caused by friends
    score[s] += wounds[s]; parts[s].push(`${wounds[s]} wound${wounds[s] === 1 ? '' : 's'} caused`)
    // p.33 Overkill: +1 per excess wound in a challenge, at most +3
    add(s, Math.min(3, overkill[s] || 0), 'overkill')
    for (const u of live) add(s, armyHooks.combatResult(game, u, { foe: foes[0], sides }), 'army rule') // per-army Combat Result points (registry)
    // p.33 Charge!: +1 for each unit that charged this turn
    add(s, live.filter(u => u.status.charged && !u.status.obstacleCharge).length, 'charge') // (p.76: no charge bonus over an obstacle)
    // p.33 Extra Ranks
    add(s, sideRankBonus(game, live, foes), 'Rank Bonus')
    add(s, fearBonus(live, foes, game), 'Fear')
    // p.33 Standard: +1 for each unit's standard bearer (the Reliquae counts as one)
    add(s, live.filter(u => u.models.some(m => (m.role === 'standard' || m.role === 'reliquae') && m.wounds > 0)).length, 'standard')
    // p.33 Battle Standard: +1 for the army battle standard bearer, on top of a normal standard
    add(s, live.some(u => u.isBSB || joinedOf(u).some(c => c.isBSB)) ? 1 : 0, 'Battle Standard')
    // WAP Rulebook p.98: War Banner +1 to combat resolution; Battle Banner adds +D6, rolled each time it is used
    for (const u of live) for (const id of bannersOfCR(u)) {
      const fl = ITEM_EFFECTS[id]?.flags || {}
      if (fl.combatResult) add(s, fl.combatResult, itemName(id))
      if (fl.combatResultDice) { const d = dN(game.rng, 6); add(s, d, `${itemName(id)} (D6 rolled ${d})`) }
    }
    // (flag chargeCombatResult: +N combat result in a turn its bearer charged — Da Boss Trophy Rack, WAP O&G p.72, +1)
    { const c = live.flatMap(u => [u, ...joinedOf(u)]).find(c => itemFlag(c, 'chargeCombatResult', { personal: true }) && (hostOf(game, c) || c).status.charged); if (c) add(s, Number(itemFlag(c, 'chargeCombatResult', { personal: true })), `${itemName(itemWith(c, 'chargeCombatResult'))}, charged`) }
    // (an item's combat result bonus put on a unit this turn: the Horn of the Steppe, WAP Hobgoblins p.26 — once a side)
    { const t = live.map(u => u.status?.tempFlags?.combatResult).find(Boolean); if (t) add(s, Number(t.value) || 0, t.from) }
    // p.33 Flank Attack and Rear Attack, for each enemy unit: +1 for one flank engaged, +2 for both, +2 for the rear
    for (const e of foes) {
      if (impervious(e) || slimeTrail(e) || armyHooks.flankDenied(game, e, {})) continue
      const arcs = new Set(live.map(u => e.engagedWith?.[u.id]).filter(Boolean))
      add(s, (arcs.has('left') ? 1 : 0) + (arcs.has('right') ? 1 : 0), `flank of ${e.name}`)
      add(s, arcs.has('rear') ? 2 : 0, `rear of ${e.name}`)
    }
  }
  // p.33 High Ground: +1 for the side whose fighting rank is on the highest ground (only one side can have it)
  const high = [0, 1].map(s => liveOf(s).some(u => frontRankOnHill(game, u)))
  if (high[0] !== high[1]) add(high[0] ? 0 : 1, 1, 'high ground')
  // p.33 Outnumber: +1 for the side with the higher combined Unit Strength
  const usSide = [0, 1].map(s => liveOf(s).reduce((a, u) => a + unitStrength(u), 0))
  // registry 'outnumberDenied' hook: a unit on the losing-count side may deny the other side the point (Black Bear)
  for (const s of [0, 1]) if (usSide[s] > usSide[1 - s] && !liveOf(1 - s).some(u => armyHooks.outnumberDenied(game, u, {}))) add(s, 1, `Outnumber (Unit Strength ${usSide[s]} against ${usSide[1 - s]})`)
  return { score, parts, usSide }
}

// ---- who fights whom ----
// The overlap, in inches, between the edge of `a` facing `b` and the edge of `b` facing `a`.
// The stretch of `a`'s front edge that `b` lies along, in inches from its front-left corner: { lo, hi }.
function frontSpan (a, b) {
  const cs = corners(a)
  const ax = sub(cs[1], cs[0]); const L = len(ax) || 1; const u = mul(ax, 1 / L)
  const pb = corners(b).map(p => dot(sub(p, cs[0]), u))
  return { lo: Math.max(0, Math.min(...pb)), hi: Math.min(L, Math.max(...pb)) }
}
// Whether the front-rank place `file` of `a` (modelSlots numbering, 0 at the front-left) lies along that stretch.
const placeTouches = (a, file, span) => {
  const step = a.base.w + gapOf(a)
  return Math.min(span.hi, file * step + a.base.w) - Math.max(span.lo, file * step) > 0.05
}
// tow: characters__characters-in-combat.md: a character with a unit is hit only by enemy models in base contact with it.
// One in a front-rank place (joining.js joinedPlaces) of a unit fought through its front can be aimed at only by an
// enemy along that place; one on the flank, or further back (it may move up through the ranks into the fighting rank,
// same page), is left to the player as before.
function characterReachable (game, b, c, attacker) {
  if (b.engagedWith?.[attacker.id] !== 'front') return true
  // (a wide character holds several places: touching any of them will do)
  const held = joinedPlaces(b).front.filter(h => h.c === c)
  return !held.length || held.some(h => placeTouches(b, h.file, frontSpan(b, attacker)))
}

// WAP Rulebook p.63 (Make Way!): at the start of the combat, before Impact Hits, a character whose unit is fighting but who
// is not in base contact with the enemy may swap places with rank-and-file model(s) (the command group too) that are, in
// the front rank only (never to a flank or the rear). Only a character whose base fits the unit's (same footprint, so it
// is in joinedPlaces' front rank). If stranded characters are on both sides, the players roll off and the winner moves
// first, then they alternate. Returns the swaps made: [{ c, host, to }] (to: the place in the front rank taken).
export function makeWay (game, units) {
  const stranded = [[], []]
  for (const host of units) {
    const places = joinedPlaces(host)
    const foes = units.filter(f => host.engagedWith?.[f.id] === 'front')
    if (!foes.length || !places.front.length) continue
    const touching = file => foes.some(f => placeTouches(host, file, frontSpan(host, f)))
    // (only a character that takes a single place can swap with a model)
    for (const p of places.front) if (p.wide === 1 && !touching(p.file)) stranded[host.side].push({ c: p.c, host, touching })
  }
  const order = []
  if (stranded[0].length && stranded[1].length) {
    let a = 0; let b = 0
    while (a === b) { a = dN(game.rng, 6); b = dN(game.rng, 6) }
    const first = a > b ? 0 : 1
    say(game, 'roll', `Make Way!: characters are stranded on both sides. Roll-off: ${game.sides[0].name} ${a}, ${game.sides[1].name} ${b}; ${game.sides[first].name} goes first, then they alternate.`)
    const q = [stranded[first].slice(), stranded[1 - first].slice()]
    for (let i = 0; q[0].length || q[1].length; i++) { const s = q[i % 2].shift(); if (s) order.push(s) }
  } else order.push(...stranded[0], ...stranded[1])
  const swaps = []
  for (const s of order) {
    const { row } = joinedPlaces(s.host)
    const files = filesOf(s.host)
    const offset = (files - Math.min(files, row.length)) / 2
    const here = row.findIndex(e => e.c === s.c)
    const options = row.map((e, i) => e.model && s.touching(offset + i) ? i : -1).filter(i => i >= 0)
    if (!options.length || here < 0) continue
    const to = options.reduce((x, y) => Math.abs(y - here) < Math.abs(x - here) ? y : x)
    s.c.status.frontIndex = to
    swaps.push({ c: s.c, host: s.host, to })
    say(game, '', `Make Way!: ${s.c.name} swaps places with a model of ${s.host.name} to reach the enemy.`)
  }
  return swaps
}

function frontOverlap (a, b, arcOnA) {
  const cs = corners(a)
  const edge = { front: [cs[0], cs[1]], right: [cs[1], cs[2]], rear: [cs[2], cs[3]], left: [cs[3], cs[0]] }[arcOnA]
  const ax = sub(edge[1], edge[0]); const L = len(ax); const u = mul(ax, 1 / L)
  const pb = corners(b).map(p => dot(sub(p, edge[0]), u))
  const lo = Math.max(0, Math.min(...pb)); const hi = Math.min(L, Math.max(...pb))
  return Math.max(0, hi - lo)
}

// The attack groups of unit `a` against enemy `b`. Each group: { label, n (models), attacks each,
// ws, s, ap, init, weapon rules, contact }
// tow: special-rules__tree-whack.md: once per turn in the Combat phase, one of each model's Attacks is a Tree Whack
// (woodelves.js) — made at the model's Initiative, in place of one attack of its main group
// Initiative bands for Always Strikes First / Last (WAP Rulebook p.47), recovered in strike() to re-roll To Hit as the page says
const STRIKE_FIRST_BAND = 100
const initKind = init => init >= STRIKE_FIRST_BAND ? { kind: 'first', I: init - STRIKE_FIRST_BAND } : init > 0 && init < 1 ? { kind: 'last', I: Math.round((init - 0.5) * 100) } : { kind: 'normal', I: init }
export function attackGroups (game, a, b) {
  if (armyHooks.specialAttackTable(game, a, { foe: b })) return [] // registry 'specialAttackTable' hook: the army resolved this unit's attacks itself
  const groups = applyDebuffs(game, a, memberGroups(game, a, b, withExtraAttack(a, attackGroupsInner(game, a, b))))
  // (once per turn: marked when it is planned, so a model fighting two enemy units whacks only one of them)
  if (!hasRule(a, 'Tree Whack') || (a.status.treeWhack || '').startsWith(`${game.round}:${game.active}:`)) return groups
  const i = groups.findIndex(g => !g.isMount && !g.stomp && !g.vomit && !g.giant && !g.motherly && !g.isChamp && g.attacks >= 1 && !/supporting|second rank|more in the fighting rank/.test(g.label))
  if (i < 0) return groups
  const g = groups[i]
  const out = [...groups]
  a.status.treeWhack = `${game.round}:${game.active}:${b.id}`
  out.splice(i, 1, ...(g.attacks > 1 ? [{ ...g, attacks: g.attacks - 1 }] : []), { treeWhack: true, label: 'Tree Whack', n: 1, attacks: 1, models: g.n, ws: g.ws, init: g.init, s: g.s, ap: 0, rules: [], weapon: 'Tree Whack' })
  return out
}
// the losses items put on a unit's attacks this turn (itemsAtRoundStart; addDebuff): models making no attacks come off the
// main group in base contact; one model losing Attacks (and striking last) is split from it. A model wounded by Biting Wind
// (flag woundedNoAttacks, WAP Nippon p.44) or a lone model marked noAttacks makes none at all.
// one more Attack of its own profile (flag extraAttack { name, s, rules, flags }: a Manticore's Venom Tail, WAP Beastmen p.31 and
// Dark Elves p.20, Poisoned) — made by each model of the main group, at its Weapon Skill and Initiative
function withExtraAttack (a, groups) {
  const x = itemFlag(a, 'extraAttack', { personal: true })
  const i = x ? groups.findIndex(g => !g.isMount && !g.stomp && !g.vomit && !g.giant && !g.breath && !g.treeWhack && !g.isChamp && !/supporting|second rank/.test(g.label || '')) : -1
  if (i < 0) return groups
  const g = groups[i]
  // (x.asf: the attack has Always Strikes First — the Whip of Agony's special attack, WAP Dark Elves p.41)
  return [...groups, { ...g, attacks: 1, s: x.s ?? g.s, ap: x.ap ?? 0, rules: x.rules || [], weapon: x.name, itemId: null, wflags: x.flags || {}, label: x.name, isChamp: false, ...(x.asf ? { init: STRIKE_FIRST_BAND + initKind(g.init).I } : {}) }]
}
function applyDebuffs (game, a, groups) {
  const ds = (a.status.debuffs || []).filter(d => d.key === turnKey(game))
  if (!ds.length) return groups
  if (ds.some(d => d.noAttacks)) return groups.filter(g => g.isMount) // (the wounded model's own attacks: its mount still fights)
  let out = [...groups]
  const main = () => out.findIndex(g => !g.isMount && !g.stomp && !g.vomit && !g.giant && !g.breath && !g.treeWhack && !/supporting|second rank/.test(g.label || ''))
  for (const d of ds) {
    const i = main(); if (i < 0) break
    const g = out[i]
    if (d.noAttackModels) { const n = Math.max(0, g.n - d.noAttackModels); out.splice(i, 1, ...(n ? [{ ...g, n }] : [])); continue }
    if (d.oneModelAttacks) {
      const slow = d.oneModelASL ? 0.5 + Math.max(0, Math.min(10, initKind(g.init).I)) / 100 : g.init
      const one = { ...g, n: 1, attacks: Math.max(0, g.attacks + d.oneModelAttacks), init: slow, label: `${g.label} (one model${d.oneModelASL ? ', Always Strikes Last' : ''}, ${d.oneModelAttacks} Attack${d.oneModelAttacks === -1 ? '' : 's'})` }
      out.splice(i, 1, ...(g.n > 1 ? [{ ...g, n: g.n - 1 }] : []), ...(one.attacks ? [one] : []))
    }
  }
  return out
}
function attackGroupsInner (game, a, b) {
  const arc = a.engagedWith[b.id] // where b is, as a sees it: 'front' when a charged b
  // (magic-item__master-rune-of-hesitation.md: a unit that charged its front does not count as having charged)
  // WAP Rulebook p.68: enemies charging a war machine lose all charge bonuses
  const charged = !!a.status.charged && !a.status.hesitated && !isWarMachine(b)
  const fileWidth = arc === 'front' || arc === 'rear' ? a.base.w : a.base.d
  const rankLen = arc === 'front' || arc === 'rear' ? filesOf(a) : ranksOf(a)
  let contact = Math.min(rankLen, Math.max(1, Math.ceil(frontOverlap(a, b, arc) / fileWidth - 0.05)))
  const live = alive(a)
  let fighting = Math.min(rankLen, live.length)
  // tow: special-rules__the-lance-in-combat.md: every model on the outside of a Lance is in its fighting rank and in
  // base contact with the enemy's fighting rank
  if (a.formation === 'lance') { contact = fighting = modelSlots(a).filter(s => s.outside).length }
  // WAP Rulebook p.68: against a war machine only an assault party of up to Unit Strength 6 (at least one model) fights
  if (isWarMachine(b)) { const cap = assaultParty(game, a, b); contact = Math.min(contact, cap); fighting = Math.min(fighting, cap) }
  // tow: characters__positioning-characters.md (Rulebook p.207): a joined character stands in the front rank, displacing
  // rank and file to the rear rank (joining.js joinedPlaces); it makes its own attacks (characters__characters-in-combat.md,
  // fightCombat). So fighting through its front, the unit's own models in the fighting rank are fewer by the characters'
  // places, and those in base contact fewer by the characters' places that touch the enemy. `inFront` is how many of the
  // unit's own models stand in its front rank (the rest are further back, for Press of Battle and supporting attacks).
  let inFront = Math.min(filesOf(a), live.length)
  if (arc === 'front' && !isCharacter(a) && a.formation !== 'lance' && joinedOf(a).length) {
    const placed = joinedPlaces(a)
    const held = placed.front
    if (held.length) {
      const files = filesOf(a)
      const row = placed.row.length // the front rank, characters included
      inFront = Math.max(0, row - held.length)
      fighting = Math.min(fighting, inFront)
      // which front-rank places touch b, counted one way for the unit's models and the characters alike
      const span = frontSpan(a, b)
      const offset = (files - row) / 2
      let places = 0
      for (let i = 0; i < row; i++) if (placeTouches(a, offset + i, span)) places++
      const touching = held.filter(h => placeTouches(a, h.file, span)).length
      contact = Math.max(0, places - touching)
    }
  }
  // and the character itself, fighting from its place: in base contact only if that place lies along b (it is drawn
  // and counted there, not at its unit's middle). Not touching, it is still in the fighting rank and makes the one
  // attack of a model there (characters__characters-in-combat.md: attacks by its Attacks and its proximity to the enemy)
  if (isCharacter(a) && a.status.joinedTo) {
    const host = game.units.find(x => x.id === a.status.joinedTo)
    const held = host && host.engagedWith?.[b.id] === 'front' ? joinedPlaces(host).front.filter(h => h.c === a) : []
    if (held.length && !held.some(h => placeTouches(host, h.file, frontSpan(host, b)))) contact = 0
  }
  const groups = []
  // tow: special-rules__giant-attacks.md: a Giant does not attack normally; it makes one Giant Attack
  // (or a Pick Up And... attack) at its Initiative — resolved by giantAttack below
  if (hasRule(a, 'Giant Attacks')) {
    const g = { giant: true, label: 'Giant', n: 1, attacks: 1, ws: live[0]?.profile.WS ?? 3, init: live[0]?.profile.I ?? 1, s: live[0]?.profile.S ?? 6, ap: 0, rules: [], weapon: "Giant's club" }
    return stompGroup(a, g)
  }
  // tow: special-rules__howdah.md: a behemoth with its crew (the Titan Spider): the behemoth fights
  // with its own profile, the crew with theirs (split-profile-chariots.md); its Stomp Attacks come last.
  // weapons-of-war__venom-surge.md: one of its attacks each turn may be the Venom Surge (S, AP -2,
  // Multiple Wounds (D6), Poisoned Attacks, Strike First) — its player is asked (a.status.venomSurge, set
  // in fightCombatInner)
  // tow: special-rules__motherly-love.md: instead of attacking normally, a Motherly Love attack (trolls.js),
  // at its Initiative; its Stomp Attacks are made as usual
  if (a.status.motherlyLove === `${game.round}:${game.active}`) {
    const p = live[0]?.profile || {}
    return stompGroup(a, { motherly: true, label: `${a.name}, Motherly Love`, n: 1, attacks: 1, ws: p.WS ?? 3, init: p.I ?? 1, s: p.S ?? 6, ap: 0, rules: [], weapon: 'Motherly Love' })
  }
  if (hasRule(a, 'Howdah') && !/Chariot/.test((a.troopType || []).join(' '))) {
    const m = live[0]
    if (!m) return []
    const p = m.profile
    const iB = charged && !a.status.disordered ? Math.min(Math.floor(a.status.chargeDistance || 0), arc === 'front' ? 3 : 4) : 0
    const venom = a.status.venomSurge === `${game.round}:${game.active}` && /venom surge/i.test(a.equipmentText) ? 1 : 0
    const A = (p.A ?? 1) - venom
    if (A > 0) groups.push({ label: m.name, n: 1, attacks: A, ws: p.WS, init: Math.min(10, (p.I ?? 1) + iB), s: p.S ?? 5, ap: 0, bane: null, rules: [], weapon: (a.equipmentText.match(/^[^:]*:\s*([^(\n]+?)\s*\(counts as a hand weapon\)/m) || [, 'hand weapon'])[1] })
    if (venom) groups.push({ label: `${m.name}, Venom Surge`, n: 1, attacks: 1, ws: p.WS, init: 10, s: p.S ?? 5, ap: -2, bane: null, rules: ['Multiple Wounds (D6)', 'Poisoned Attacks', 'Strike First'], weapon: 'Venom Surge' })
    const spears = /crew[^\n]*cavalry spear/i.test(a.equipmentText) && charged
    for (const c of a.crew || []) {
      // a character riding it joins the crew and fights with its own weapon (characters__split-profile-chariot-mount.md)
      if (c.character) {
        const cw = meleeWeaponOf(a, { charged })
        groups.push({ label: c.name, n: 1, attacks: (c.profile.A ?? 1) + (cw.rules || []).filter(r => r.startsWith('Extra Attacks')).length, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: meleeStrength(cw, c.profile.S ?? 3, charged), ap: cw.ap ?? 0, bane: (cw.rules || []).find(r => r.startsWith('Armour Bane')), rules: cw.rules || [], weapon: cw.name, itemId: cw.magic ? cw.key.slice(6) : null })
        continue
      }
      groups.push({ label: `${c.count} ${c.name.replace(/\s*\(x\d+\)/, '')}`, n: c.count, attacks: c.profile.A ?? 1, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: (c.profile.S ?? 3) + (spears ? 1 : 0), ap: spears ? -1 : 0, bane: null, rules: [], weapon: spears ? 'cavalry spears (charging)' : 'hand weapons' })
    }
    if (hasRule(a, 'Stomp Attacks') || hasRule(a, 'Stomp')) groups.push(...stompGroup(a, null).filter(Boolean).map(g => ({ ...g, models: 1 })))
    return groups
  }
  // tow: troop-types-in-detail__split-profile-chariots.md: the crew and the beasts fight with their
  // own WS, S, I and A; impact hits are resolved before (see impactHits)
  if (/Chariot/.test((a.troopType || []).join(' '))) {
    const inC = Math.min(contact, live.length)
    const choppas = hasRule(a, 'Choppas') && charged
    const tusks = hasRule(a, 'Tusker Charge') && charged
    // (special-rules__razor-tusks.md: in a turn it charged, the beasts' AP improved by 1)
    const razor = hasRule(a, 'Razor Tusks') && charged ? 1 : 0
    const iB = charged && !a.status.disordered ? Math.min(Math.floor(a.status.chargeDistance || 0), arc === 'front' ? 3 : 4) : 0
    // the crew's weapons: cavalry spears are S+1 AP-1 in a turn it charged (weapons-of-war__cavalry-spear.md)
    const spears = /cavalry spear/i.test(a.equipment + ' ' + a.equipmentText) && charged
    const furious = hasRule(a, 'Furious Charge') && charged && (a.status.chargeDistance || 0) >= 3 ? 1 : 0
    for (const c of a.crew || []) {
      // a character riding the chariot fights with its own weapon (characters__split-profile-chariot-mount.md)
      if (c.character) {
        const cw = meleeWeaponOf(a, { charged })
        groups.push({ label: c.name, n: inC, attacks: (c.profile.A ?? 1) + furious + (cw.rules || []).filter(r => r.startsWith('Extra Attacks')).length, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: meleeStrength(cw, c.profile.S ?? 3, charged), ap: cw.ap ?? 0, bane: (cw.rules || []).find(r => r.startsWith('Armour Bane')), rules: cw.rules || [], weapon: cw.name, itemId: cw.magic ? cw.key.slice(6) : null, rerollWound1: choppas })
        continue
      }
      // tow: special-rules__assorted-weapons.md: three of a War Wagon's crew carry a ball & chain, a hooked
      // halberd and a man-catcher; each may use it or its hand weapon (its player chose: status.assortedUnique)
      if (hasAssortedWeapons(a) && a.status.assortedUnique === `${game.round}:${game.active}` && c.count >= 6) {
        // (a WAP War Wagon's crew use the WAP Empire p.44 weapons: vehicles.js WAP_ASSORTED_COMBAT)
        if (Object.hasOwn(WAP_ARMIES, a.army || '')) {
          const firstRound = (a.status.roundsInCombat || 0) === 0
          const cav = /Cavalry/.test((b.troopType || []).join(' '))
          for (const p of WAP_ASSORTED_COMBAT) {
            const hitB = p.vsCavalryHit && cav ? p.vsCavalryHit : 0
            groups.push({ label: `${c.name.replace(/\s*\(x\d+\)/, '')} with the ${p.name}`, n: inC, attacks: (c.profile.A ?? 1) + furious, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: (c.profile.S ?? 3) + p.sPlus + (firstRound ? (p.firstRoundS || 0) : 0), ap: 0, bane: null, rules: p.rules, weapon: `${p.name} (WAP Empire p.44)`, wflags: { ...(p.flags || {}), ...(hitB ? { hitBonus: hitB, hitBonusWhy: 'hook halberd against cavalry' } : {}) } })
          }
          groups.push({ label: `${inC * (c.count - 3)} more ${c.name.replace(/\s*\(x\d+\)/, '')}`, n: inC * (c.count - 3), attacks: (c.profile.A ?? 1) + furious, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: c.profile.S ?? 3, ap: 0, bane: null, rules: [], weapon: 'hand weapons' })
          continue
        }
        for (const k of ASSORTED.combat) {
          const p = WEAPONS[k]
          const last = (p.rules || []).includes('Strike Last')
          groups.push({ label: `${c.name.replace(/\s*\(x\d+\)/, '')} with the ${p.name.toLowerCase()}`, n: inC, attacks: (c.profile.A ?? 1) + furious, ws: c.profile.WS, init: Math.min(10, (last ? 1 : (c.profile.I ?? 1)) + iB), s: meleeStrength(p, c.profile.S ?? 3, charged), ap: Number(String(p.AP).match(/-?\d+/)?.[0] || 0), bane: (p.rules || []).find(r => r.startsWith('Armour Bane')), rules: p.rules || [], weapon: p.name })
        }
        groups.push({ label: `${inC * (c.count - 3)} more ${c.name.replace(/\s*\(x\d+\)/, '')}`, n: inC * (c.count - 3), attacks: (c.profile.A ?? 1) + furious, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: c.profile.S ?? 3, ap: 0, bane: null, rules: [], weapon: 'hand weapons' })
        continue
      }
      groups.push({ label: `${inC * c.count} ${c.name.replace(/\s*\(x\d+\)/, '')} from ${inC} chariot${inC === 1 ? '' : 's'}`, n: inC * c.count, attacks: (c.profile.A ?? 1) + furious, ws: c.profile.WS, init: Math.min(10, (c.profile.I ?? 1) + iB), s: (c.profile.S ?? 3) + (spears ? 1 : 0), ap: (choppas ? -1 : 0) + (spears ? -1 : 0), bane: null, rules: [], weapon: [spears && 'cavalry spears (charging)', choppas && 'choppas (charging)'].filter(Boolean).join(', ') || 'hand weapons', rerollWound1: choppas })
    }
    if (a.mount) groups.push({ isMount: true, label: `${inC * a.beasts} ${a.mount.name.replace(/\s*\(x\d+\)/, '')}`, n: inC * a.beasts, attacks: typeof a.mount.profile.A === 'string' ? rollSpec(game, rulesOf(a).map(r => /^Random Attacks \(([^)]+)\)/.exec(r)?.[1]).find(Boolean) || a.mount.profile.A) : a.mount.profile.A ?? 1, ws: a.mount.profile.WS, init: Math.min(10, (a.mount.profile.I ?? 1) + iB), s: (a.mount.profile.S ?? 3) + (tusks ? 1 : 0) + (a.status.charged ? mightyOf(a.mount.rules || []) : 0), ap: (tusks ? -1 : 0) - razor - mountAP(a), bane: null, rules: [...(a.mount.rules || []), ...(charged ? a.mount.chargeRules || [] : [])], weapon: tusks ? 'tusks (Tusker Charge)' : 'claws, hooves and teeth' })
    // a chariot with Stomp Attacks (Steam Tank, War Wagon) makes them last, at the chariot's Strength
    if (inC && (hasRule(a, 'Stomp Attacks') || hasRule(a, 'Stomp'))) groups.push(...stompGroup(a, null).filter(Boolean).map(g => ({ ...g, models: inC })))
    return groups
  }
  // magic weapons used against the bearer of a "mundane" item count as mundane weapons of their type (flag mundaneWeapons:
  // the Totem of Ursus, WAP Frostland; the Sword of Westmarch, WAP Knightland; the Star-stone Mace and the Ceremonial Mace of
  // Malachite, WAP Lizardmen; the Dark Mail, WAP Beastmen): its magic rules and the item's own effects are gone
  const w0 = meleeWeaponOf(a, { charged })
  const mundane = w0.magic && [b, ...joinedOf(b)].some(x => itemFlag(x, 'mundaneWeapons', { personal: true }))
  // (the mundane weapon of its type: the rulebook weapon it is, WAP Rulebook p.56-57, with none of the item's own Strength,
  // rules or Attacks; a plain magic weapon becomes a hand weapon)
  const mb = mundane && w0.base && RULEBOOK_WEAPONS[w0.base]
  const w = mundane ? (mb ? { ...mb, key: w0.base, name: `${w0.name} (mundane)`, magic: false, itemId: null, flags: null, ap: Number(String(mb.AP).match(/-?\d+/)?.[0] || 0), twoHanded: (mb.rules || []).includes('Requires Two Hands') } : { ...a.kit.hand, key: 'hand weapon', name: `${w0.name} (mundane)`, magic: false, itemId: null, flags: null, rules: [], S: 'S', ap: 0, twoHanded: false }) : w0
  if (mundane && !a.status.mundaneSaid) { a.status.mundaneSaid = true; say(game, '', `${a.name}'s ${w0.name} counts as a mundane weapon against ${b.name}.`) }
  const champ = live.find(m => m.role === 'champion')
  const rank = live.find(m => m.role === 'rank') || live[0]
  const isMachine = isWarMachine(a)
  const crew = isMachine ? a.crew?.[0] : null
  const base = crew ? { ...crew.profile } : { ...rank.profile }
  // (dwarfs.js: Stoic Defenders, +1 Initiative and Attacks in a turn it was charged)
  // tow: magic-item__pendant-of-damnation.md: +1 Attacks for each Wound its bearer has lost
  // (flag contactEnemyWSMinus on the unit fought: enemy units in base contact with it -1 Weapon Skill — Fly-Infested Rotweed,
  // WAP Albion p.17, p.22)
  // (the unit in contact with such a model fights at -1 WS whoever it strikes, and is struck at -1 WS: strikeInner tWS)
  if (inContactWithFlag(game, a, 'contactEnemyWSMinus') && typeof base.WS === 'number') base.WS = Math.max(1, base.WS - 1)
  { const ws = sharedWS(a); if (ws != null && typeof base.WS === 'number') base.WS = ws }
  const damned = itemFlag(a, 'damnation', { personal: true }) ? Math.max(0, (rank.startW || 1) - (rank.wounds || 0)) : 0
  if (damned && typeof base.A === 'number') base.A = Math.min(10, base.A + damned)
  // (flag attacksPerContact: one more Attack for each enemy model in base contact — the Blades of the Great Seas, WAP Araby
  // p.30; 'noChallenge': not in a challenge, Scourge, WAP Beastmen p.39). A lone model's contacts are counted by base width.
  { const pc = itemFlag(a, 'attacksPerContact', { personal: true })
    if (pc && alive(a).length === 1 && typeof base.A === 'number' && !(pc === 'noChallenge' && (game.duelUnits || []).includes(a))) { const k = inContactWith(a, b); base.A = Math.min(10, base.A + k); a.status.perContactNote = k } }
  if (stoicDefender(game, a)) { base.I = Math.min(10, (base.I ?? 1) + 1); if (typeof base.A === 'number') base.A = Math.min(10, base.A + 1) }
  // per-army characteristic changes (registry 'stat' hook): WS, S, I and A of the attacking unit's front model
  for (const st of ['WS', 'S', 'I', 'A']) { const d = statMod(game, a, st, rank); if (d && typeof base[st] === 'number') base[st] = Math.max(st === 'A' ? 0 : 1, Math.min(10, base[st] + d)) }
  { const ex = armyHooks.extraAttacks(game, a, { foe: b, charged, model: rank }); if (ex && typeof base.A === 'number') base.A = Math.max(0, Math.min(10, base.A + ex)) } // registry 'extraAttacks' hook
  const userS = base.S ?? 3
  // tow: special-rules__numbing-chill.md: in base contact with it, -1 Weapon Skill and Initiative (to 1) (ogres.js)
  // tow: special-rules__martial-prowess.md: +1 Weapon Skill in the first round of combat
  if (martialProwess(a) && (charged || b.status.charged)) base.WS = Math.min(10, (base.WS ?? 3) + 1)
  // tow: special-rules__enfeebling-cold.md: -1 Strength in base contact with a Sea Wyrm
  if (enfeebling(b)) base.S = Math.max(1, (base.S ?? 3) - 1)
  // tow: magic-item__a-befuddlement-of-mischiefs.md: an enemy unit in base contact with its bearer -1 WS and I (to 1)
  if (befuddled(game, a, b)) { base.WS = Math.max(1, (base.WS ?? 3) - 1); base.I = Math.max(1, (base.I ?? 3) - 1) }
  // tow: magic-item__helm-of-the-hunt.md: +1 Weapon Skill and Attacks in a turn its wearer charged
  const helmHunt = charged && itemFlag(a, 'helmHunt', { personal: true }) ? 1 : 0
  if (helmHunt) base.WS = Math.min(10, (base.WS ?? 3) + 1)
  // tow: special-rules__mighty-constitution.md: Lion Captain +1 Strength in a turn he charged 3" or more
  if (mightyConstitution(a) && charged && (a.status.chargeDistance || 0) >= 3) base.S = Math.min(10, (base.S ?? 4) + 1)
  // (earlier-edition Numbing Chill -1 WS/I removed: WAP Ogre Clans p.35 gives Always Strikes Last instead — armies/ogre-clans.js numbingChillApplies)
  // tow: magic-item__rune-of-the-true-beast.md: a monster within 6" of an enemy bearer -1 Weapon Skill
  if (/Monster|Monstrous Creature|Behemoth/i.test(a.category + ' ' + (a.troopType || []).join(' ')) && game.units.some(c => c.side !== a.side && c.placed && !c.status.removed && !isDead(c) && itemFlag(c, 'trueBeast', { personal: true }) && distanceBetween(hostOf(game, c) || c, a) <= 6)) base.WS = Math.max(1, (base.WS ?? 3) - 1)
  // the charge's Initiative bonus
  let iBonus = 0
  if (charged && !a.status.disordered) {
    const inches = Math.floor(a.status.chargeDistance || 0)
    iBonus = Math.min(inches, arc === 'front' ? 3 : 4)
  }
  // WAP weapon effects for this fight (rulebook p.46-47, p.56-57; see weaponEffects.js)
  const firstRound = (a.status.roundsInCombat || 0) === 0 // WAP Rulebook p.29: the first round of this unit's combat
  const wapW = isWapWeapon(w)
  const fx = wapW ? weaponEffects(w, {
    charged, firstRound, target: b, front: arc === 'front', // a unit's 'moved' belongs to its own turn: in the enemy's turn it has not moved (p.57)
    moved: !!a.status.moved && a.side === game.active,
    chargedTarget: a.status.chargedUnit == null || a.status.chargedUnit === b.id,
    enemyChargedMe: !!b.status.charged && (b.status.chargedUnit == null || b.status.chargedUnit === a.id),
    mounted: !!a.mount || /Cavalry/.test((a.troopType || []).join(' '))
  }) : { strength: 0, initiative: 0, strikesLast: false, extraRanks: 0, attacks: 0, notes: [] }
  // WAP Rulebook p.46: Strength Bonus (X) as a unit special rule, first round of a new combat
  const unitSB = firstRound ? Number(ruleValue(a, 'Strength Bonus')) || 0 : 0
  // WAP Rulebook p.58: a pistol (or brace) used in close combat with a hand weapon gives +1 Attack
  const pistolA = wapW && /hand weapon/.test(w.key) && (a.kit?.ranged || []).some(r => /^(brace of )?pistol/.test(r.key)) ? 1 : 0
  // HOUSE RULE (TylenRahl, 2026-12-11; docs/rules/house-rules.md): Mighty Blow (X), which army books give but the rulebook
  // never defines, is +X Strength in the turn the model charged
  const mighty = a.status.charged ? mightyOf([...rulesOf(a), ...(w.rules || [])]) : 0
  const sBonus = fx.strength + unitSB + mighty
  const initOf = (I, rules = []) => {
    let i = I ?? 1
    if (rules === w.rules) i += fx.initiative + armyHooks.initiative(game, a, { penalty: fx.initiative, weapon: w }) // WAP weapon Initiative modifier (spear, pike, lance, great weapon); army hook cancels a penalty (High Elves Swordmaster)
    // tow: magic-item__enchanting-aura.md: an enemy of its bearer cannot Strike First, and strikes last instead
    // (special-rules__blizzard-aura.md: enemies in base contact with a Frost Phoenix Strike Last too)
    // (special-rules__soporific-musk.md: no Strike First against Fiends; the rest Strike Last — daemons.js)
    const charmed = [b, ...joinedOf(b)].some(x => itemFlag(x, 'enchanting', { personal: true })) || blizzard(b) || musky(b)
    const first = !charmed && (rules.includes('Always Strikes First') || hasRule(a, 'Always Strikes First') || rules.includes('Strike First') || hasRule(a, 'Strike First'))
    const last = charmed || rules.includes('Strike Last') || hasRule(a, 'Strike Last') || rules.includes('Always Strikes Last') || hasRule(a, 'Always Strikes Last') || enemyAuraSum(game, a, 'strikesLast') > 0 || (rules === w.rules && fx.strikesLast) // WAP Rulebook p.47
    // WAP Rulebook p.47 (Always Strikes First / Last) and p.48 (Ice Attacks: enemies in base contact with an Ice Attacks
    // model strike last): both on one model cancel; the same ability on both sides is settled by Initiative.
    // A first-striker is put in a band above every Initiative step (100 + I), a last-striker in a band below
    // them but above Stomp Attacks (0.5 + I/100), so the steps still sort by one number.
    // (an Ice Attacks model, or one with Immunity (Ice Attacks), is not slowed by ice; one hit by an Ice missile or spell
    // strikes last until the attacker's next turn: shooting.js resolveHits)
    const iceProof = hasRule(a, 'Ice Attacks') || isImmuneTo(rulesOf(a), 'Ice Attacks')
    // (a character in a chilled unit is chilled with it)
    const chilled = !!a.status.iced || !!(a.status.joinedTo && game.units.find(h => h.id === a.status.joinedTo)?.status.iced)
    const iced = !iceProof && ([b, ...joinedOf(b)].some(x => hasRule(x, 'Ice Attacks')) || chilled)
    const lastIce = last || iced
    i += iBonus
    // tow: magic-item__enhanced-reflexes.md: +2 Initiative fighting with a single hand weapon (an Ensorcelled one too)
    if (itemFlag(a, 'reflexes', { personal: true }) && /hand weapon/i.test(w.name || '') && !/additional/i.test(w.key || '') && !w.magic) i += 2
    // tow: special-rules__mark-of-excess.md: +1 Initiative in the first round of any combat (the turn a charge began it)
    if (slaaneshCalm(a) && (charged || b.status.charged)) i += 1
    // tow: special-rules__elven-reflexes.md: +1 Initiative in the first round (the turn a charge began it), not its mount
    if (elvenReflexes(a) && (charged || b.status.charged)) i += 1
    // thrusting spear: +1 Initiative against chargers in its front (weapons-of-war__thrusting-spear.md)
    if (w.key === 'thrusting spear' && b.status.charged && arc === 'front') i += 1
    i = Math.min(10, i)
    if (first && !lastIce) return STRIKE_FIRST_BAND + i
    if (lastIce && !first) return 0.5 + i / 100
    return i
  }
  // Extra Attacks (+X) from the weapon: a dice value is rolled each time the model fights
  // (magic items: Cackling Blade, Sword of Battle...; special-rules__extra-attacks.md)
  // rolled once a turn for the model and kept (attackGroups is asked again for each enemy and the duel)
  const turnKey = `${game.round}:${game.active}`
  const fresh = !(a.status.xa && a.status.xa.key === turnKey)
  // (magic-item__virtue-of-knightly-temper.md: in a turn it charged, Extra Attacks (+D3))
  const temper = charged && itemFlag(a, 'knightlyTemper', { personal: true })
  if (fresh) a.status.xa = { key: turnKey, ...(a.status.extraAttacksLost ? { n: 0 } : extraAttacks([...(w.rules || []), ...(temper ? ['Extra Attacks (+D3)'] : [])], sides => dN(game.rng, sides))) }
  const xa = a.status.xa
  const extraA = xa.n
  if (fresh && xa.rolled != null) {
    say(game, 'roll', `${a.name}: ${w.name}, Extra Attacks (+${xa.dice}) = ${xa.rolled}.`)
    if (xa.rolled === 6 && w.key === 'magic:cackling-blade') { say(game, 'bad', `A natural 6 for the Cackling Blade: ${a.name} loses a Wound.`); applyWounds(game, a, 1, 'the Cackling Blade'); if (isDead(a) || a.status.removed) return [] }
    // magic-item__the-black-maul.md: a natural 6 for its Extra Attacks, -1 Weapon Skill for the rest of the game (to 1)
    if (xa.rolled === 6 && w.key === 'magic:the-black-maul') { for (const m of a.models) m.profile = { ...m.profile, WS: Math.max(1, (m.profile.WS ?? 3) - 1) }; base.WS = Math.max(1, (base.WS ?? 3) - 1); say(game, 'bad', `A natural 6: the Black Maul's thirst costs ${a.name} a point of Weapon Skill.`) }
    if (xa.rolled === 6 && w.key === 'magic:battleaxe-of-the-last-big-war-cry') { a.status.extraAttacksLostAfterPhase = true; say(game, 'bad', `A natural 6: the Battleaxe of the Last Big War Cry! loses its Extra Attacks at the end of this Combat phase.`) }
  }
  // (special-rules__wilful-beast.md: a Frenzied mount's rider gains no +1 Attack)
  // (special-rules__blood-greed.md: +2 rather than +1 — beastmen.js)
  const frenzy = (bloodGreed(a) ? 2 : 1) * (hasRule(a, 'Frenzy') && !(a.status.wilful && !a.special.has('Frenzy') && !a.special.has('Mark of Wrath')) ? 1 : 0) // WAP Rulebook p.48: +1 Attack always, not only after a charge
  const furious = hasRule(a, 'Furious Charge') && charged && (a.status.chargeDistance || 0) >= 3 ? 1 : 0
  // magic-item__da-banner-of-butchery.md: +1 Strength in a turn the unit charged
  const butcher = charged && itemFlag(a, 'chargeStrength') ? 1 : 0
  // tow: weapons-of-war__wolf-hammer.md: +2 Strength rather than +1 in a turn the wielder charged 3" or more
  const wolf = w.key === 'wolf hammer' && charged && (a.status.chargeDistance || 0) >= 3 ? 1 : 0
  // tow: weapons-of-war__furnace-hammer.md: its Strength an Artillery dice, rolled before Guild Engineer attacks (once a turn
  // here); a Misfire, he loses a single Wound and makes no attacks this turn
  let furnace = null
  if (w.key === 'furnace hammer') {
    if (!(a.status.furnace && a.status.furnace.key === turnKey)) {
      const r = artilleryDie(game.rng)
      a.status.furnace = { key: turnKey, S: r === 'misfire' ? null : r }
      say(game, 'roll', `${a.name}'s Furnace Hammer: Artillery dice ${r === 'misfire' ? 'MISFIRE — he loses a single Wound and makes no attacks this turn' : r + ` — Strength ${r}`}.`)
      if (r === 'misfire') applyWounds(game, a, 1, 'the Furnace Hammer')
    }
    if (a.status.furnace.S == null) return []
    furnace = a.status.furnace.S
  }
  // (special-rules__bestial-charge.md: +1 Strength in a turn it charged 3" or more — beastmen.js)
  // (magic-item__primeval-club.md: its Strength is the wielder's current Leadership)
  if (w.flags?.sIsLd) furnace = Math.min(10, base.Ld ?? 7)
  // (special-rules__slavering-charge.md: +1 Strength in a turn it charged — vampires.js)
  // (weapon flag perWoundLost: +1 Strength and Armour Piercing (1) for each Wound its bearer has lost — the Brazier Mace of
  // Bearfather, WAP Frostland p.33)
  // (weapon flag altarPlus: +1 Strength more while its bearer rides the War Altar — the Staff of Command, WAP Empire p.61)
  const altar = w.flags?.altarPlus && /War Altar/i.test(`${a.mountChoice || ''} ${a.mount?.name || ''}`) ? 1 : 0
  const brazier = w.flags?.perWoundLost ? Math.max(0, (rank.startW || rank.profile?.W || 1) - (rank.wounds || 0)) : 0
  const S = furnace ?? (meleeStrength(w, userS, charged) + brazier + altar + sBonus + butcher + wolf + (bestialCharge(a, charged) ? 1 : 0) + (slavering(a, charged) ? 1 : 0) + (khorneCharge(a, charged) ? 1 : 0))
  // magic-item__totem-of-wrath.md: in a turn it charged, AP improved by 1 and natural 1s To Wound re-rolled
  const wrath = charged && itemFlag(a, 'totemOfWrath')
  // (special-rules__rampant-mutation.md, Razor Talons: AP -2 for all its attacks this phase)
  // (magic-item__gouge-tusks.md: its weapons' AP improved by 1 in combat)
  // (special-rules__precision-strikes.md: Sea Guard joined by Sea Captain, AP improved by 1)
  // (special-rules__dances-of-trickster.md, Whirling Death: AP improved by 2 this Combat phase)
  const ap = mutationAP(game, a) ?? ((w.ap ?? 0) - brazier - (wrath ? 1 : 0) - (itemFlag(a, 'gouge', { personal: true }) ? 1 : 0) - (precisionStrikes(a) ? 1 : 0) - (danceOf(game, a) === 'whirling' ? 2 : 0) - (itemFlag(a, 'harGaneth') ? 1 : 0) - (accursed(a) && /^hand weapon/i.test(w.key || '') ? 1 : 0) - (khopesh(a, w) ? 1 : 0) - (hexstone(a, w) ? 1 : 0) - (obsidian(a, w) ? 1 : 0))
  const choppas = hasRule(a, 'Choppas') && charged
  // magic-item__the-big-red-raggedy-flag.md: +1 Weapon Skill
  if (itemFlag(a, 'wsBonus')) base.WS = Math.min(10, (base.WS ?? 3) + 1)
  // Armour Bane from the weapon, or from the unit's rules (Razor Standard): the better one
  const banes = [(w.rules || []).find(r => r.startsWith('Armour Bane')), rulesOfBane(a)].filter(Boolean)
  const bane = banes.sort((x, y) => Number(y.match(/\d+/)?.[0] || 1) - Number(x.match(/\d+/)?.[0] || 1))[0]
  // (special-rules__flaming-attacks.md: not attacks made with a magic weapon)
  const flamingRules = hasRule(a, 'Flaming Attacks') && !w.magic && !(w.rules || []).includes('Flaming Attacks') ? ['Flaming Attacks'] : []
  // special-rules__prayers-of-wolffather.md, Wrath of Winter: Multiple Wounds (2)
  if (a.status.wrathOfWinter && !(w.rules || []).some(r => r.startsWith('Multiple Wounds')) && !hasRule(a, 'Multiple Wounds')) flamingRules.push('Multiple Wounds (2)')
  // tow: special-rules__guardians-of-the-wildwood.md: against a Fear or Terror causer, +1 Attacks and Multiple Wounds (2)
  const guarding = guardians(a, b)
  // tow: special-rules__accursed-weapons.md: a hand weapon with Magical Attacks (and AP -1, above)
  if ((accursed(a) && /^hand weapon/i.test(w.key || '') || hexstone(a, w)) && !(w.rules || []).includes('Magical Attacks') && !flamingRules.includes('Magical Attacks')) flamingRules.push('Magical Attacks') // (special-rules__hexstone-weapons.md too)
  // WAP Rulebook p.46: Armour Piercing (X) as a unit special rule applies to its close combat attacks
  if (hasRule(a, 'Armour Piercing') && !(w.rules || []).some(r => r.startsWith('Armour Piercing'))) flamingRules.push(`Armour Piercing (${ruleValue(a, 'Armour Piercing') || 1})`)
  if (guarding && !(w.rules || []).some(r => r.startsWith('Multiple Wounds')) && !flamingRules.some(r => r.startsWith('Multiple Wounds'))) flamingRules.push('Multiple Wounds (2)')
  // WAP Rulebook p.43 (Multiple Wounds): a unit's own rule applies to its close combat attacks; two sets: the highest is used
  for (const r of rulesOf(a)) if (r.startsWith('Multiple Wounds') && !flamingRules.includes(r) && !(w.rules || []).includes(r)) flamingRules.push(r)
  // WAP Rulebook p.43 (Lightning Attacks) and p.47 (Heroic Killing Blow), p.49 (Killing Blow): unit rules apply to its blows
  for (const n of ['Lightning Attacks', 'Heroic Killing Blow', 'Ignores Armour Saves']) if (hasRule(a, n) && !(w.rules || []).includes(n)) flamingRules.push(n)
  // (special-rules__razor-tusks.md: a Great Boar's own tusks, in a turn it charged)
  // (flag doubleSvsWounder: Strength doubled against the model or unit that caused its first Wound — the Daemonhead Helmet, WAP
  // Dogs of War p.51, Hobgoblins p.27; damage.js applyWounds records it)
  const helmDouble = !!(itemFlag(a, 'doubleSvsWounder', { personal: true }) && a.status.helmetFoe && a.status.helmetFoe === b.id)
  const common = { s: helmDouble ? Math.min(10, S * 2) : S, ap: ap - (choppas ? 1 : 0) - (hasRule(a, 'Razor Tusks') && charged && !a.mount && !/Chariot/.test((a.troopType || []).join(' ')) ? 1 : 0), bane, rules: [...(w.rules || []), ...flamingRules], weapon: w.name + (butcher ? ', +1 S (Banner of Butchery)' : '') + (wolf ? ', +2 S on the charge' : ''), itemId: w.magic && !w.rune ? w.key.slice(6) : null, wflags: w.rune ? w.flags : null, rerollWound1: choppas || !!wrath || !!(w.flags?.rage) || (itemFlag(a, 'firstRoundWound1') && (charged || b.status.charged)), wrath: !!wrath }
  // tow: special-rules__random-attacks.md: an Attacks characteristic such as D6 is rolled each time
  // the model attacks (once a turn here, as Extra Attacks), separately for each model
  // tow: special-rules__random-attacks.md: an Attacks characteristic such as D6 is rolled each time
  // the model attacks — separately for each model in base contact (once a turn here, as Extra Attacks)
  // (the dice are on the profile, or the profile says "*" and the rule "Random Attacks (D6+1)" gives them)
  const randomA = rulesOf(a).map(r => /^Random Attacks \(([^)]+)\)$/.exec(r)?.[1]).find(Boolean) || (typeof base.A === 'string' ? base.A : null)
  // magic-item__porkos-pigstikka.md: in a turn it charged, +1 Attack for each rank the enemy unit has
  const rankA = charged && w.flags?.rankAttacks ? ranksOf(b) : 0
  // (dances-of-trickster.md, Storm of Blades: Extra Attacks (+1); Guardians of the Wildwood +1; Helm of the Hunt +1)
  const bonusA = extraA + fx.attacks + pistolA + frenzy + furious + rankA + riderCharge(a, charged) + (danceOf(game, a) === 'storm' ? 1 : 0) + (guarding ? 1 : 0) + helmHunt + ownExtraAttacks(game, a, sides => dN(game.rng, sides)) + goaded(game, a) + (a.status.taskmaster ? 1 : 0) + (a.status.furyOfKhaine === `${game.round}:${game.active}` || hostOf(game, a)?.status.furyOfKhaine === `${game.round}:${game.active}` ? 1 : 0)
  // magic-item__mace-of-storm.md: used double-handed, one attack whatever its Attacks
  // (flag contactAttacksMinus on the bearer being attacked: every model fighting it loses one Attack — the Scourging Whip,
  // WAP Daemons; the Shield of Victory, WAP Dogs of War)
  const lostA = itemFlag(b, 'contactAttacksMinus', { personal: true }) ? 1 : 0
  const A = Math.max(0, (w.oneAttack ? 1 : (randomA ? 0 : (base.A ?? 1)) + bonusA) - lostA)
  // war machine crew lose an attack per Wound the crew has lost
  // WAP Rulebook p.67: every crew model left fights, each with the crew's Attacks
  const crewA = isMachine ? live.reduce((x, m) => x + m.wounds, 0) * A : A
  // models in base contact: their Attacks; the rest of the fighting rank: one each
  const inContact = Math.min(contact, fighting)
  const champIn = champ && inContact > 0 ? 1 : 0
  // tow: special-rules__grail-monk.md: a Grail Monk is a second champion (it fights as one)
  const monk = live.find(m => m.role === 'monk')
  const monkIn = monk && inContact > champIn ? 1 : 0
  const rankIn = inContact - champIn - monkIn
  if (rankIn > 0 && randomA) {
    if (!(a.status.ra && a.status.ra.key === turnKey && a.status.ra.rolls.length === rankIn)) {
      const rolls = Array.from({ length: rankIn }, () => rollSpec(game, randomA))
      a.status.ra = { key: turnKey, rolls }
      say(game, 'roll', `${a.name}: Random Attacks (${randomA}) = ${rolls.join(', ')}${rankIn > 1 ? ' (one roll for each model in base contact)' : ''}.`)
    }
    groups.push({ label: `${rankIn} ${rank.name}${rankIn === 1 ? '' : 's'} in base contact`, n: 1, attacks: a.status.ra.rolls.reduce((x, y) => x + y, 0) + bonusA * rankIn, ws: base.WS, init: initOf(base.I, w.rules), ...common })
  } else if (rankIn > 0 && a.motley) {
    // tow: special-rules__motley-crew.md: models of different kinds or weapons in the fighting rank roll
    // their own batches of dice, in their own Initiative order (the first models of the unit are its front)
    const front = live.filter(m => m.role === 'rank').slice(0, rankIn)
    const kinds = new Map()
    for (const m of front) { const k = `${m.name}|${m.kit || ''}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(m) }
    for (const ms of kinds.values()) {
      const p = ms[0].profile
      const kw = meleeWeaponOfKit(a, ms[0].kit, { charged })
      // the kit's own Extra Attacks (additional hand weapons: +1, p.213), not the unit weapon's
      const kA = (typeof p.A === 'number' ? p.A : 1) + bonusA - extraA + (ms[0].kit ? extraAttacks(kw.rules, sides => dN(game.rng, sides)).n || 0 : 0)
      groups.push({ label: `${ms.length} ${ms[0].name}${ms.length === 1 ? '' : 's'}${ms[0].kit ? ` with ${ms[0].kit.toLowerCase()}` : ''} in base contact`, n: ms.length, attacks: kA, ws: p.WS, init: initOf(p.I, kw.rules), ...common, s: meleeStrength(kw, p.S ?? userS, charged) + butcher, ap: (kw.ap ?? 0) - (wrath ? 1 : 0) - (choppas ? 1 : 0), bane: (kw.rules || []).find(r => r.startsWith('Armour Bane')) || common.bane, rules: [...(kw.rules || []), ...flamingRules], weapon: kw.name })
    }
  } else if (rankIn > 0) groups.push({ label: `${rankIn} ${rank.name}${rankIn === 1 ? '' : 's'} in base contact`, n: rankIn, attacks: isMachine ? crewA : A, ws: base.WS, init: initOf(base.I, w.rules), ...common })
  if (champIn) {
    const cA = (typeof champ.profile.A === 'number' ? champ.profile.A : rollSpec(game, champ.profile.A ?? 1)) + bonusA
    // the champion's own magic weapon, where it has one (damage.js champView)
    const cw = a.champItems?.length ? meleeWeaponOf(champView(a), { charged }) : null
    const own = cw?.magic ? { s: meleeStrength(cw, champ.profile.S ?? userS, charged) + butcher, ap: cw.ap ?? 0, bane: (cw.rules || []).find(r => r.startsWith('Armour Bane')) || common.bane, rules: [...(cw.rules || []), ...flamingRules.filter(r => r !== 'Flaming Attacks')], weapon: cw.name, itemId: cw.key.slice(6) } : null
    groups.push({ isChamp: true, label: champ.name, n: 1, attacks: cA + (own ? extraAttacks(cw.rules, sides => dN(game.rng, sides)).n || 0 : 0), ws: Math.min(10, (champ.profile.WS ?? 3) + (itemFlag(a, 'wsBonus') ? 1 : 0)), init: initOf(champ.profile.I, (own || w).rules), ...common, s: meleeStrength(w, champ.profile.S ?? userS, charged) + sBonus + butcher + wolf, ...(own || {}) })
  }
  if (monkIn) groups.push({ label: monk.name, n: 1, attacks: (typeof monk.profile.A === 'number' ? monk.profile.A : 1) + bonusA, ws: monk.profile.WS ?? base.WS, init: initOf(monk.profile.I, w.rules), ...common, s: meleeStrength(w, monk.profile.S ?? userS, charged) + sBonus + butcher })
  const notInContact = fighting - inContact
  if (notInContact > 0) groups.push({ label: `${notInContact} more in the fighting rank, one attack each`, n: notInContact, attacks: 1, ws: base.WS, init: initOf(base.I, w.rules), ...common })
  // mounts in base contact fight with their own profile (split profile, cavalry)
  if (a.mount && inContact) {
    const mp = a.mount.profile
    // tow: special-rules__tusker-charge.md: a charging War Boar's tusks are S+1, AP -1
    const tusker = hasRule(a, 'Tusker Charge') && charged
    const razorM = hasRule(a, 'Razor Tusks') && charged ? 1 : 0 // (special-rules__razor-tusks.md)
    // tow: weapons-of-war__wicked-claws.md: S, AP -2 (the Great Gryphon)
    const claws = a.mount.claws
    groups.push({ isMount: true, label: `${inContact} ${a.mount.name}${inContact === 1 ? '' : 's'}`, n: inContact, attacks: Math.min(10, (mp.A ?? 1) + goaded(game, a, true) + devastatingChargeAttacks([...(a.mountRules || []), ...(a.mount.rules || [])], charged)), ws: mp.WS, init: Math.min(10, (mp.I ?? 1) + iBonus), s: (mp.S ?? 3) + (tusker ? 1 : 0), ap: (claws ? -2 : tusker ? -1 : 0) - razorM - mountAP(a), bane: null, rules: [...(a.mount.rules || []), ...(charged ? a.mount.chargeRules || [] : [])], weapon: claws ? 'wicked claws' : tusker ? 'tusks (Tusker Charge)' : 'hooves and teeth' })
  }
  // WAP Rulebook p.30: a model in the second rank directly behind a fighting model makes one supporting attack (front only,
  // never while in base contact itself). Fight in Extra Ranks (X) (p.47-48; spears 1, pikes 3, or a unit rule) lets that
  // many MORE ranks do so, cumulative with every other source.
  const tt = troopType(a).name
  const ferUnit = hasRule(a, 'Fight in Extra Ranks') ? Number(ruleValue(a, 'Fight in Extra Ranks')) || 1 : (hasRule(a, 'Fight in Extra Rank') ? 1 : 0)
  const ferOld = (w.rules || []).includes('Fight In Extra Rank') || (w.rules || []).includes('Fight in Extra Rank') ? 1 : 0
  // WAP Rulebook p.85-89: every troop type that ranks up supports from the second rank, except Chariots. Monstrous
  // Infantry and Monstrous Beasts with as many Attacks as their profile, at most 3; a Cavalry rider 1 and its mount 1
  // (2 without a mount's profile); a Monstrous Cavalry rider 1 and its mount up to 3 (4 without)
  const supports = ['Infantry', 'War Beasts', 'Cavalry', 'Monstrous Infantry', 'Monstrous Cavalry', 'Monstrous Beasts'].includes(tt)
  const supportRanks = tt === 'Chariots' ? 0 : (supports ? 1 : 0) + fx.extraRanks + ferUnit + ferOld
  if (supportRanks > 0 && arc === 'front') {
    let left = Math.max(0, live.length - inFront); let n = 0
    for (let r = 0; r < supportRanks; r++) { const k = Math.min(filesOf(a), left); n += k; left -= k }
    // (WAP Ratmen p.3, Whip: supporting attacks equal to the wielder's Attacks, the whip's +1 included)
    const own = typeof base.A === 'number' ? Math.max(1, base.A) : 1
    const most = tt === 'Monstrous Infantry' || tt === 'Monstrous Beasts' ? 3 : tt === 'Cavalry' && !a.mount ? 2 : tt === 'Monstrous Cavalry' && !a.mount ? 4 : 1
    const supA = w.whip ? Math.max(1, (typeof base.A === 'number' ? base.A : 1) + fx.attacks) : Math.min(own, most)
    if (n) groups.push({ label: `${n} supporting attack${n === 1 ? '' : 's'}${supA > 1 ? ` x${supA}${w.whip ? ' (whip)' : ' each'}` : ''} (${supportRanks > 1 ? `${supportRanks} ranks, Fight in Extra Ranks` : 'second rank'})`, n, attacks: supA, ws: base.WS, init: initOf(base.I, w.rules), ...common })
    // (the mounts of the second rank: one each, three for a Monstrous Cavalry mount with that many)
    if (n && a.mount && (tt === 'Cavalry' || tt === 'Monstrous Cavalry')) {
      const mp = a.mount.profile
      const each = tt === 'Cavalry' ? 1 : Math.min(3, Math.max(1, mp.A ?? 1))
      groups.push({ isMount: true, label: `${n} supporting ${a.mount.name} attack${n === 1 ? '' : 's'}${each > 1 ? ` x${each} each` : ''} (second rank)`, n, attacks: each, ws: mp.WS, init: Math.min(10, mp.I ?? 1), s: mp.S ?? 3, ap: 0, bane: null, rules: [...(a.mount.rules || [])], weapon: 'hooves and teeth' })
    }
  }
  // tow: special-rules__stomp-attacks.md: a model in base contact makes its Stomp Attacks last,
  // after Initiative 1 (characters__split-profile-ridden-monster.md: with the mount's Strength)
  if (inContact && (hasRule(a, 'Stomp Attacks') || hasRule(a, 'Stomp'))) groups.push(...stompGroup(a, null).filter(Boolean).map(g => ({ ...g, models: inContact })))
  // WAP Rulebook p.47 (Breath Weapon, close combat): instead of its normal attacks, 2D6 automatic hits on one enemy unit in
  // base contact, none on a model twice. Once used, a D6 is rolled each later round: 4+ to use it again.
  // (a once-a-game item breath, damage.js itemBreath, is used only when its player fires it in the Shooting phase: not
  // spent automatically in combat)
  if (inContact && (a.kit || equip(a) || a.kit)?.breath && !a.kit.breath.itemId && !a.status.noBreath) {
    const bc = a.status.breathCC && a.status.breathCC.key === turnKey ? a.status.breathCC : (a.status.breathCC = { key: turnKey, target: null, ...breathWeaponReady(game.rng, !!(a.status.breathUsed || a.status.breathRound != null)) })
    if (bc.rolled && !bc.logged) { bc.logged = true; say(game, 'roll', `${a.name}: Breath Weapon again, D6 = ${bc.die}, needs 4+ — ${bc.ready ? 'ready' : 'out of breath'}.`) }
    if (bc.ready && (!bc.target || bc.target === b.id)) {
      bc.target = b.id
      const k = a.kit.breath
      return [...groups.filter(g => g.stomp), { breath: true, label: `${k.name} (Breath Weapon)`, n: 1, attacks: 1, init: initOf(base.I, []), ws: 0, s: Number(String(k.S).match(/\d+/)?.[0] || 2), ap: Number(String(k.AP).match(/-?\d+/)?.[0] || 0), rules: k.rules || [], weapon: k.name }]
    }
  }
  // tow: weapons-of-war__troll-vomit.md: each model in base contact makes one more attack, last of all
  // (after Stomp Attacks), hitting automatically: S3, AP -2
  if (inContact && /troll vomit/i.test([a.equipment, a.equipmentText, ...(a.options || [])].join(' '))) groups.push({ vomit: true, label: 'Troll Vomit', n: 1, attacks: 1, models: inContact, init: -1, ws: 0, s: 3, ap: -2, rules: [], weapon: 'Troll Vomit' })
  // per-army automatic close-combat hits (registry autoHits), e.g. WAP Orcs & Goblins Troll Vomit (p.49)
  if (inContact) for (const g of armyHooks.autoHits(game, a, { inContact, foe: b })) groups.push({ vomit: true, attacks: 1, n: 1, init: -1, ws: 0, rules: [], ...g })
  // tow: magic-item__bloodskull-pendant.md: instead of attacking, a S8 AP -1 Killing Blow hit on every enemy model in
  // base contact (always used here; the Killing Blow of these hits is not in the game yet)
  if (itemFlag(a, 'bloodskull', { personal: true })) {
    const n = Math.max(1, Math.min(alive(b).length, Math.ceil(frontOverlap(a, b, arc) / (b.base.w || 1) - 0.05)))
    return [{ vomit: true, bloodskull: true, label: 'Bloodskull Pendant', n: 1, attacks: 1, models: n, init: groups[0]?.init ?? 1, ws: 0, s: 8, ap: -1, rules: ['Killing Blow'], weapon: 'Bloodskull Pendant' }]
  }
  // tow: special-rules__monster-handlers.md: each handler adds its attacks to the monster's (with hand weapons)
  for (const h of a.handlers || []) if (h.count > 0 && (h.profile.A ?? 0) > 0) groups.push({ label: `${h.name} (${h.count} handler${h.count === 1 ? '' : 's'})`, n: h.count, attacks: h.profile.A, ws: h.profile.WS, init: h.profile.I ?? 1, s: h.profile.S ?? 3, ap: 0, bane: null, rules: [], weapon: 'hand weapon', isMount: true })
  return groups
}

// The named effects of the magic weapon a group fights with (never another weapon the bearer carries)
// (a Dwarf's runic weapon carries its own flags: runes.js)
// a mount's own weapon rules from its upgrades (rules/upgrades.js applyMountUpgrades: a Griffon's Razorbeak, Armour Piercing (1))
const mountAP = a => Number(((a.mount?.rules || []).find(r => /^Armour Piercing \(\d\)/.test(r)) || '').match(/\d/)?.[0] || 0)
// (with the flags a hand-written upgrade gives the unit's own close combat attacks: data/wap/upgradeEffects.js attackFlags)
const weaponFlags = (g, a) => g.isMount ? {} : { ...(a?.upgradeAttackFlags || {}), ...(a?.status?.tempAttackFlags || {}), ...((g.wflags || (g.itemId ? ITEM_EFFECTS[g.itemId]?.flags : null)) || {}) }
// a unit made up entirely of Goblins of any kind (chariots and war machines crewed by Goblins), not
// joined by an Orc character (special-rules__ignore-goblin-panic.md)
export const isGoblinUnit = u => /goblin/i.test([u.name, ...(u.crew || []).map(c => c.name)].join(' ')) && !/cave[ -]beast/i.test(u.name) && !/\borc\b/i.test(u.name.replace(/goblin/ig, '')) && !joinedOf(u).some(c => /\borc\b/i.test(c.name) && !/goblin/i.test(c.name))
const rulesOfBane = a => hasRule(a, 'Armour Bane') ? `Armour Bane (${ruleValue(a, 'Armour Bane') || 1})` : null

// ---- fighting a combat ----
export async function fightCombat (game, combat, ask) {
  if (combat.assault) { fightAssault(game, combat.assault.a, combat.assault.d); return }
  try { return await fightCombatInner(game, combat, ask) } finally {
    game.onChallengeEnd?.() // (the table's stand-off between the two duellists ends with the fight: view/duelFx.js)
    // WAP Rulebook p.29: count the rounds each unit has fought in this combat (engage() resets it for a new combat)
    for (const u of combat.units) armyHooks.endOfRound(game, u, { units: combat.units }) // registry 'endOfRound' hook (roundsInCombat not yet counted)
    for (const u of combat.units) u.status.roundsInCombat = (u.status.roundsInCombat || 0) + 1
    syncJoined(game)
  }
}
// tow: special-rules__stomp-attacks.md: made last, after Initiative 1; automatic hits at the model's
// unmodified Strength; troop-types-in-detail__thunderstomp.md: a behemoth's are AP -2, and not
// against monsters
function stompGroup (a, first) {
  const st = rulesOf(a).find(r => /^Stomp( Attacks)?( \(|$)/.test(r)) // WAP Rulebook p.43 (Stomp (D3) too: some items word it so)
  // (troop-types-in-detail__split-profile-chariots.md: a chariot's Stomp Attacks use the chariot's Strength;
  // special-rules__grinding-wheels.md AP -2, crushing-weight.md AP -1)
  const chariot = /Chariot/.test((a.troopType || []).join(' '))
  const S = chariot ? alive(a)[0]?.profile.S : (a.mount?.profile.S ?? alive(a)[0]?.profile.S)
  const ap = hasRule(a, 'Grinding Wheels') ? -2 : hasRule(a, 'Crushing Weight') ? -1 : /Behemoth/.test((a.troopType || []).join(' ')) ? -2 : 0
  return st ? [first, { stomp: true, grinding: hasRule(a, 'Grinding Wheels'), spec: (st.match(/\(([^)]+)\)/) || [])[1] || 'D6', label: 'Stomp Attacks', n: 1, attacks: 1, init: 0, ws: 0, s: S ?? 5, ap, rules: [], weapon: 'stomping' }].filter(Boolean) : [first]
}

// WAP Rulebook p.46 (Devastating Charge): +1 Attack in a turn in which it charged. A mount's own rule is the mount's.
const riderCharge = (a, charged) => devastatingChargeAttacks(rulesOf(a).filter(r => !(a.mountRules || []).includes(r)), charged)

// Which side of `b` the attacker `a` is fighting.
const arcFrom = (b, a) => ({ left: 'flank', right: 'flank', rear: 'rear' })[b.engagedWith?.[a.id]] || 'front'

async function fightCombatInner (game, combat, ask) {
  const units = combat.units.filter(u => !u.status.removed && !isDead(u))
  for (const u of units) u.status.foughtThisPhase = true
  const sides = [0, 1].map(s => units.filter(u => u.side === s))
  say(game, 'h', `COMBAT: ${combat.label}.`)
  // tow: special-rules__rampant-mutation.md: the Forsaken's mutation for this phase (chaos.js)
  for (const u of units) rampantMutation(game, u)
  for (const u of units) auraOfPain(game, u, units, impactResolveNoArmour)
  // the Beastmen: Primal Fury, a Cockatrice's Stony Stare (beastmen.js)
  for (const u of units) primalFury(game, u)
  for (const u of units) stonyStare(game, u, units, spellHits)
  for (const u of units) cornucopia(game, u, units, applyWounds)
  // the Wood Elves: a Dance of Trickster for this phase; a Murder of Spites (woodelves.js)
  for (const u of units) await chooseDance(game, u, ask)
  for (const u of units) await murderOfSpites(game, u, units, spellHits, ask)
  for (const u of units) await chooseBefuddled(game, u, units, ask)
  for (const u of units) armyHooks.combatStart(game, u, { units }) // registry 'combatStart' hook
  const itemStartWounds = await itemsAtRoundStart(game, units, ask)
  // tow: special-rules__blazing-body.md: the Fire Construct's burning flesh at the start of the Combat phase (chaosdwarfs.js)
  // (earlier-edition Blazing Body hits removed: the WAP Chaos Dwarfs p.3 rule has none — armies/chaos-dwarfs.js)
  // tow: special-rules__assorted-weapons.md: the War Wagon's crew use their unique weapons or their hand weapons
  for (const u of units.filter(u => hasAssortedWeapons(u))) {
    const key = `${game.round}:${game.active}`
    if (u.status.assortedAsked === key) continue
    u.status.assortedAsked = key
    const yes = ask ? await ask(`${u.name}: its crew fight with their unique weapons (ball & chain, hooked halberd, man-catcher) or their hand weapons?`, [['Unique weapons', true], ['Hand weapons', false]], { side: u.side }) : true
    u.status.assortedUnique = yes ? key : null
  }
  // tow: special-rules__motherly-love.md: its player chooses before it attacks (asked when the combat is fought)
  for (const u of units.filter(u => hasRule(u, 'Motherly Love'))) {
    const key = `${game.round}:${game.active}`
    if (u.status.motherlyAsked === key) continue
    u.status.motherlyAsked = key
    const foes = units.filter(o => o.side !== u.side && u.engagedWith?.[o.id])
    const yes = ask && foes.length ? await ask(`${u.name}: a Motherly Love attack this turn instead of attacking normally (D6: Smother, Mother or Mither)?`, [['Motherly Love', true], ['Attack normally', false]], { side: u.side }) : false
    u.status.motherlyLove = yes ? key : null
    // "nominate an enemy unit that the Troll Hag is engaged in combat with"
    u.status.motherlyTarget = yes ? (foes.length === 1 ? foes[0].id : (await ask(`${u.name}: Motherly Love on which enemy unit?`, foes.map(o => [o.name, o]), { side: u.side })).id) : null
  }
  // weapons-of-war__venom-surge.md: "this model may choose to make one of its attacks each turn with this weapon"
  for (const u of units.filter(u => hasRule(u, 'Howdah') && /venom surge/i.test(u.equipmentText || ''))) {
    const key = `${game.round}:${game.active}`
    if (u.status.venomAsked === key) continue
    u.status.venomAsked = key
    const yes = ask ? await ask(`${u.name}: make one of its attacks this turn with its Venom Surge (S${alive(u)[0]?.profile.S}, AP -2, Multiple Wounds (D6), Poisoned, Strike First)?`, [['Venom Surge', true], ['All with its fangs', false]], { side: u.side }) : false
    u.status.venomSurge = yes ? key : null
  }
  // tow: special-rules__shield-of-the-lady.md: a Handmaiden with a unit of Unit Strength 10+ that has a Chivalrous Vow
  // may retire to its rear: she neither fights nor is attacked, and still casts and lends her rules
  for (const h of units) {
    for (const c of joinedOf(h).filter(c => hasRule(c, 'Shield of the Lady') || verminousValour(c))) {
      c.status.ladyRetired = null
      // (special-rules__verminous-valour.md: a Ratmen leader with a unit of Unit Strength 10+ may do the same — ratmen.js)
      if (verminousValour(c)) { if (ask && unitStrength(h) >= 10 && await ask(`${c.name}: retire to the rear of ${h.name} (Verminous Valour) — no attacks, and none at it?`, [['Retire', true], ['Fight', false]], { side: c.side })) { c.status.ladyRetired = `${game.round}:${game.active}`; say(game, '', `${c.name} scurries to the rear of ${h.name}.`) } continue }
      if (!ask || unitStrength(h) < 10 || !vowOf(h)) continue
      if (await ask(`${c.name}: retire to the rear of ${h.name} (Shield of the Lady) — no attacks, and none at her?`, [['Retire', true], ['Fight', false]], { side: c.side })) { c.status.ladyRetired = `${game.round}:${game.active}`; say(game, '', `${c.name} retires behind the knights of ${h.name}.`) }
    }
  }
  // magic-item__paymasters-coin.md, ring-of-fortune.md: single use — failed rolls To Hit (To Wound) re-rolled in
  // the Combat phase; its player says in which combat (asked when it is fought)
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) {
    u.status.coinNow = null
    // (magic-item__hunt-kings-favour.md: single use, failed rolls To Hit and To Wound in the Combat phase)
    for (const id of ['paymasters-coin', 'ring-of-fortune', 'hunt-kings-favour', 'vermilion-quills'].filter(id => (u.items || []).includes(id) && itemLeft(u, id) > 0)) {
      const yes = ask ? await ask(`${u.name}: use its ${itemName(id)} in this combat (single use: re-roll failed rolls To ${id === 'paymasters-coin' ? 'Hit' : id === 'huntKings-favour' || id === 'vermilion-quills' ? 'Hit and To Wound' : 'Wound'})?`, [['Use it now', true], ['Keep it', false]], { side: u.side }) : false
      if (yes) { spendItem(u, id); const k = ITEM_EFFECTS[id].flags.coin; u.status.coinNow = { ...(u.status.coinNow || {}), ...(k === 'both' ? { hit: itemName(id), wound: itemName(id) } : { [k]: itemName(id) }) }; say(game, '', `${u.name} uses its ${itemName(id)}.`) }
    }
  }
  // magic-item__wollopas-one-hit-wunda.md: once a game, in the first round of a combat (a turn a charge began it)
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) {
    u.status.wollopaNow = false
    if (!(u.items || []).includes('wollopas-one-hit-wunda') || itemLeft(u, 'wollopas-one-hit-wunda') <= 0) continue
    const host = hostOf(game, u) || u
    if (!units.some(x => x.status.charged && (x === host || host.engagedWith?.[x.id] || x.engagedWith?.[host.id]))) continue
    const yes = ask ? await ask(`${u.name}: strike with Wollopa's One Hit Wunda now (S10, AP -3, Strike First — once a game)?`, [['Use it now', true], ['Keep it', false]], { side: u.side }) : false
    if (yes) { u.status.wollopaNow = true; spendItem(u, 'wollopas-one-hit-wunda'); u.kit = null; say(game, 'h', `${u.name} swings Wollopa's One Hit Wunda!`) }
  }
  // magic-item__da-skull-smasha.md: a weapon of two profiles — its player chooses which, when its combat is chosen
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) {
    for (const id of (u.items || []).filter(id => ITEM_EFFECTS[id]?.flags?.chooseProfile)) {
      const profs = ITEMS[id]?.profiles || []
      if (profs.length < 2) continue
      const names = (ITEMS[id].text.match(/^### .+$/gm) || []).map(x => x.slice(4)).concat(ITEMS[id].text.match(/^[A-Z][\w-]+:$/gm) || []).map(x => x.replace(/:$/, ''))
      const label = (p, i) => `${names[i] || 'Profile ' + (i + 1)}: S ${p.S}, AP ${p.AP}${p.rules.length ? ', ' + p.rules.join(', ') : ''}`
      const pick = ask ? await ask(`${u.name}: which profile of ${ITEMS[id].name} for this combat?`, profs.map((p, i) => [label(p, i), i]), { side: u.side }) : 0
      u.status.profileChoice = { ...(u.status.profileChoice || {}), [id]: pick || 0 }
      u.kit = null
      say(game, '', `${u.name} fights with ${ITEMS[id].name} — ${label(profs[pick || 0], pick || 0)}.`)
    }
  }
  // tow: weapons-of-war__more-than-one-combat-weapon.md (p.213): Step 1.1 - a unit (and each character, separately)
  // with two or more combat weapons says which it fights with; asked once a turn (rules/weaponChoice.js)
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) await askCombatWeapons(game, u, ask, say)
  const startUS = {}
  const wounds = [0, 0] // wounds caused BY side
  const overkill = [0, 0]
  for (const s of [0, 1]) wounds[s] = sides[1 - s].reduce((a, u) => a + (u.status.standShootWounds || 0), 0) + itemStartWounds[s]
  if (wounds[0] || wounds[1]) say(game, '', `Stand & Shoot wounds this turn count: ${game.sides[0].name} ${wounds[0]}, ${game.sides[1].name} ${wounds[1]}.`)

  // WAP Rulebook p.41: Fear is a +1 combat result bonus (combatResultScores), not a Leadership test, and it does not
  // stop the enemy hitting; so nobody is 'afraid' in the known world sense.
  const afraid = new Set()

  // everyone's attack groups, by Initiative — characters with a unit fight from its front rank
  // (characters__characters-in-combat.md); enemy attacks go to the unit's rank and file
  syncJoined(game)
  // WAP Rulebook p.63: Make Way! comes before Impact Hits
  makeWay(game, units)
  // WAP Rulebook p.42 (Impact Hits): resolved at the very start of the combat, before challenges, automatic hits at the
  // model's Strength, only on the unit it charged; armour saves at the close combat value, no Parry;
  // heavy chariots' impact hits are AP -2 (troop-types-in-detail__scythed-wheels.md)
  for (const a of units) {
    const ih = rulesOf(a).find(r => r.startsWith('Impact Hits')) // WAP Rulebook p.42: all sets are looked at below, the highest is used
    if (!ih || !a.status.charged || a.status.impactDone) continue // WAP Rulebook p.42: only on the turn of a successful charge, no minimum distance
    a.status.impactDone = true
    const target = units.find(x => a.engagedWith?.[x.id] && (!a.status.chargedId || a.status.chargedId === x.id)) // only the unit it charged (p.42)
    if (!target || isWarMachine(target)) continue // WAP Rulebook p.68: no charge bonuses against a war machine
    // a chariot's Strength (its first row); a cavalry model's MOUNT's Strength (split-profile-cavalry.md)
    const chariot = /Chariot/.test((a.troopType || []).join(' '))
    const S = (!chariot && a.mount ? a.mount.profile.S : alive(a)[0]?.profile.S) ?? 4
    // (special-rules__spiked-ball-and-chains.md: a Mangler Cave Beast's Impact Hits are AP -3)
    // (tow: special-rules__ogre-charge.md: the model's own Impact Hits improve their AP by its unit's Rank Bonus)
    // (magic-item__eadbuttin-at.md: its Impact Hit is AP -2)
    // (special-rules__stampede.md: Bull Centaurs' Impact Hits AP -2 — chaosdwarfs.js)
    const AP = (hasRule(a, 'Spiked Ball & Chains') ? -3 : daemonicCharge(a) ? -2 : itemFlag(a, 'headbutt', { personal: true }) ? -2 : /Heavy Chariot/.test((a.troopType || []).join(' ')) ? -2 : itemFlag(a, 'crownAntlers', { personal: true }) ? -2 : goringImpact(a) ? -1 : 0)
    // only the models in base contact make them
    const arcA = a.engagedWith[target.id]
    const fw = arcA === 'front' || arcA === 'rear' ? a.base.w : a.base.d
    const inContact = Math.min(alive(a).length, Math.max(1, Math.ceil(frontOverlap(a, target, arcA) / fw - 0.05) || 1))
    // WAP Rulebook p.42: with more than one set of Impact Hits only the highest is used (specialRules.js impactHits)
    const ihr = impactHitsRoll(game.rng, [rulesOf(a)], { charged: true, models: inContact })
    const spec = ihr.expr || '1'
    let n = ihr.hits || 0; const parts = ihr.rolls || []
    // WAP Rulebook p.89 (Chariots): each chariot in the second rank adds D3 Impact Hits to those of the first
    const behind = n && troopType(a).name === 'Chariots' ? Math.max(0, Math.min(filesOf(a), alive(a).length - filesOf(a))) : 0
    for (let i = 0; i < behind; i++) { const more = d3(game.rng); n += more; parts.push(`${more} (second rank)`) }
    // (flag extraImpactDie: the dice rolled once more and the higher kept — the Skull of Mugrar, WAP Beastmen)
    if (itemFlag(a, 'extraImpactDie') || (a.joined || []).some(c => itemFlag(c, 'extraImpactDie', { personal: true }))) { const again = impactHitsRoll(game.rng, [rulesOf(a)], { charged: true, models: inContact }); if ((again.hits || 0) > n) { n = again.hits; say(game, 'roll', `The Skull of Mugrar: rolled again, ${n} is kept.`) } }
    say(game, 'roll', `${a.name}: Impact Hits (${spec}) = ${parts.join(' + ')} = ${n} Strength ${S}${AP ? ', AP ' + AP : ''} hits on ${target.name}.`)
    // registry 'impactStrength' hook: Strength added to these hits (Ogre Charge adds the unit's Rank Bonus: WAP Ogre Clans p.3)
    // (flags impactSPlus and impactIAS: the Pump Wagon's Spiky Roller, +1 Strength, and Giant Explodin' Spores, Ignores Armour
    // Saves, WAP O&G p.57)
    const plus = Number(itemFlag(a, 'impactSPlus')) || 0
    const S2 = (Number(itemFlag(a, 'impactS')) || S) + armyHooks.impactStrength(game, a, { rankBonus: rankBonus(game, a), target, S }) + plus
    if (S2 !== S) say(game, 'roll', `${a.name}: Impact Hits Strength ${S} becomes ${S2} (${plus ? itemName(itemWith(a, 'impactSPlus')) : 'army rule'}).`)
    const ias = !!itemFlag(a, 'impactIAS')
    if (ias) say(game, 'roll', `${a.name}: its Impact Hits have Ignores Armour Saves (${itemName(itemWith(a, 'impactIAS'))}).`)
    wounds[a.side] += impactResolve(game, a, target, n, S2, AP, { ias })
  }
  const ch = await challenge(game, units, ask)
  const duel = ch?.refused ? null : ch
  const inDuel = (unit, champ) => duel && [duel.a, duel.b].some(d => d.unit === unit && (champ ? d.model : !d.model))
  game.duelUnits = duel ? [duel.a.unit, duel.b.unit] : [] // (attackGroupsInner: items with no effect in a challenge)
  const retired = ch?.retired || []
  const isRetired = (unit, champ) => retired.some(d => d.unit === unit && (champ ? d.model : !d.model))
  // tow: characters__characters-in-combat.md: a character with a unit is hit only by attacks directed at it, by
  // enemy models in base contact with it. Each attacking unit's player says where its attacks go (asked once a
  // round for each enemy unit with characters in its fighting rank; the first answer is its rank and file).
  const directed = new Map()
  if (ask) {
    for (const host of units) {
      for (const id of Object.keys(host.engagedWith || {})) {
        const b = units.find(x => x.id === id)
        const chars = b ? joinedOf(b).filter(c => !isDead(c) && !c.status.removed && !inDuel(c, false) && !isRetired(c, false) && !c.status.ladyRetired && characterReachable(game, b, c, host)) : []
        if (!chars.length) continue
        const pick = await ask(`${game.sides[host.side].name}: ${host.name} fights ${b.name}. Direct the attacks of the models in base contact at…`, [[`${b.name}'s rank and file`, null], ...chars.map(c => [c.name, c])], { side: host.side })
        if (pick) directed.set(host.id + '>' + b.id, { unit: pick, host: b, name: pick.name, notChallenge: true })
      }
    }
  }
  const plan = []
  for (const host of units) {
    // (every joined character fights: one not yet in the fighting rank may move up through the ranks into it when its
    // combat is chosen — tow: characters__characters-in-combat.md, Rulebook p.209)
    for (const a of [host, ...joinedOf(host)]) {
      for (const id of Object.keys(host.engagedWith || {})) {
        const b = units.find(x => x.id === id)
        if (!b) continue
        const at = directed.get(host.id + '>' + b.id)
        for (const g of attackGroups(game, a, b)) {
          // a Giant makes ONE Giant Attack, against one of the units it fights (giant-attacks.md)
          if (g.giant && plan.some(p => p.a === a && p.g.giant)) continue
          // duellists fight only each other; a retired model does not fight
          // (characters__fighting-a-challenge.md, refusing-a-challenge.md)
          const champ = !!g.isChamp
          const who = a === host ? (champ ? 'champ' : null) : 'char'
          if (who === 'char' && (inDuel(a, false) || isRetired(a, false) || a.status.ladyRetired)) continue
          if (who === 'champ' && (inDuel(host, true) || isRetired(host, true))) continue
          // (a character fighting on its own, in a challenge, fights only there)
          if (who === null && (host.troopType || []).includes('Character') && (inDuel(host, false) || isRetired(host, false)) && !(inDuel(host, false) && (g.stomp || g.breath))) continue
          // attacks at a character with the unit: the models in base contact with it (as many as fit along its base)
          // (only the models in base contact: not the supporting ranks, nor the rest of the fighting rank; how many
          // touch the character — those along its base plus one at a corner — is a guess, no page counts them)
          if (at && !g.stomp && !g.giant && !g.motherly && !g.vomit && !g.treeWhack && !/supporting|second rank|more in the fighting rank/.test(g.label)) {
            const k = Math.min(g.n, Math.max(1, Math.ceil(at.unit.base.w / Math.max(0.5, a.base.w)) + 1))
            plan.push({ a, b, g: { ...g, n: k, label: `${g.label}, at ${at.name}` }, duel: at })
            if (g.n > k) plan.push({ a, b, g: { ...g, n: g.n - k } })
            continue
          }
          plan.push({ a, b, g })
        }
      }
    }
  }
  // the duel itself: each duellist (and its mount) against the other
  if (duel) {
    for (const [me, foe] of [[duel.a, duel.b], [duel.b, duel.a]]) {
      const enemyHost = foe.host
      // duellists from units not in contact with each other: they cannot reach one another
      if (!me.host.engagedWith?.[enemyHost.id]) continue
      for (const g of attackGroups(game, me.unit, enemyHost)) {
        if (me.model ? !g.isChamp : (g.isChamp)) continue
        // WAP Rulebook p.65 (Fighting a Challenge): Breath Weapons, Impact Hits and Stomps are directed at the unit as normal
        if (g.stomp || g.breath) { plan.push({ a: me.model ? me.host : me.unit, b: enemyHost, g }); continue }
        // (rules an item gives only in a challenge, flag challengeRules: the Slayer Sword's and Soulpiercer's Heroic Killing
        // Blow, WAP Daemons; the Great Gutgouger's, WAP Ogre Clans)
        const chR = g.isMount ? [] : [me.unit, me.host].filter(Boolean).flatMap(x => (x.items || []).filter(id => itemLeft(x, id) > 0).flatMap(id => ITEM_EFFECTS[id]?.flags?.challengeRules || []))
        if (me.model || g.isMount || !/supporting|second rank|more in the fighting rank/.test(g.label)) plan.push({ a: me.model ? me.host : me.unit, b: enemyHost, g: { ...challengeBlows(me, foe, g), rules: [...new Set([...(g.rules || []), ...chR])], n: 1, label: `${me.name} in the challenge${g.isMount ? ' (its mount)' : ''}` }, duel: foe, attacker: me, side: me.host.side })
      }
    }
  }
  const pulled = [] // duellists taken into a second challenge (Skilled Duellist): they fight there
  // attacks back queued by strikeInner (game.attackBacks): 'now' ones at once, the rest after every blow has been struck;
  // each with the bearer's own main attack group, n attacks, counted in his side's wounds (and so the combat result)
  game.attackBacks = []
  game.combatBonus = [0, 0] // (combat result a side gains from items during the blows: Sunset Defender)
  const runAttacksBack = (I, all) => {
    const q = game.attackBacks.filter(x => all || x.now)
    game.attackBacks = game.attackBacks.filter(x => !q.includes(x))
    for (const x of q) {
      if (isDead(x.by) || x.by.status.removed || isDead(x.at) || x.at.status.removed) continue
      const g0 = attackGroups(game, x.by, x.at).find(g => !g.isMount && !g.stomp && !g.breath && !g.vomit && !g.giant && !g.treeWhack && !g.motherly && !g.isChamp)
      if (!g0) continue
      // (in a challenge the blows go back at the duellist who struck: the bearer's own plan entry names that duel)
      const back = x.duel ? plan.find(q2 => q2.attacker === x.duel)?.duel || null : null
      say(game, 'roll', `${x.by.name} attacks back: ${x.why} — ${x.n} attack${x.n === 1 ? '' : 's'}.`)
      wounds[x.by.side] += strike(game, x.by, x.at, { ...g0, n: 1, attacks: x.n, attackBack: true, label: `${g0.label}, attacking back` }, I ?? g0.init, false, back)
    }
  }
  await oneAttackerOnly(game, plan, ask)
  await aimAtSkulkers(game, plan, ask)
  const steps = [...new Set(plan.map(p => p.g.init))].sort((x, y) => y - x)
  for (const I of steps) {
    // simultaneous: attackers are counted before anyone at this step removes casualties
    const atStep = plan.filter(p => p.g.init === I).map(p => ({ ...p, n: Math.min(p.g.n, Math.max(0, availableAt(p))) }))
    const order = [...atStep.filter(p => p.a.side === game.active), ...atStep.filter(p => p.a.side !== game.active)]
    // duellists at the same Initiative strike together (characters__challenges-and-mounts.md: only blows
    // not yet struck when one falls are lost)
    const duelAlive = new Map(order.filter(p => p.attacker).map(p => [p.attacker, !duelDead(p.attacker)]))
    for (const p of order) {
      if (pulled.some(d => (d.model ? p.a === d.host && p.g.isChamp : p.a === d.unit) && !p.duel)) continue
      if (isDead(p.b) || p.b.status.removed || !p.n) continue
      // (a model slain at an earlier step makes no attacks: its Stomp Attacks and Troll Vomit too)
      if (isDead(p.a) || p.a.status.removed) continue
      // (a loss an item put on its attacks after the blows were planned, this turn: none at all, or one Attack less for a lone model)
      { const late = (p.a.status.debuffs || []).filter(d => d.key === turnKey(game) && d.late)
        // (blows at the same Initiative step are simultaneous: a loss from this step does not stop them)
        const earlier = late.filter(d => d.atI !== I)
        if (earlier.some(d => d.noAttacks) && !p.g.isMount) continue
        const da = earlier.reduce((t, d) => t + (d.lateAttacks || 0), 0)
        if (da && !p.g.isMount && p.n === 1 && alive(p.a).length === 1) { p.g = { ...p.g, attacks: Math.max(0, p.g.attacks + da) }; if (!p.g.attacks) continue } }
      if (p.g.models && (p.g.stomp || p.g.vomit) && !p.g.bloodskull) p.g = { ...p.g, models: Math.min(p.g.models, modelCount(p.a)) }
      if (p.duel && duelDead(p.duel) && !(p.attacker && duelAlive.get(p.attacker))) continue
      if (p.attacker && !duelAlive.get(p.attacker)) continue
      game.combatKiller = p.a.side
      game.strikeStep = I
      const slainBefore = p.b.models.filter(m => m.wounds <= 0).length
      game.combatKillerUnit = hostOf(game, p.a) || p.a
      const lost = p.g.treeWhack ? treeWhack(game, p.a, p.b, p.g, spellHits) : p.g.motherly ? (p.a.status.motherlyDone === `${game.round}:${game.active}` || p.a.status.motherlyTarget !== p.b.id ? 0 : (p.a.status.motherlyDone = `${game.round}:${game.active}`, motherlyLove(game, p.a, p.b))) : p.g.giant ? await giantAttack(game, p.a, p.b, ask, p.g)
        : p.g.breath ? breathCC(game, p.a, p.b, p.g)
        : p.g.stomp ? stomp(game, p.a, p.b, p.g)
          : p.g.vomit ? (say(game, 'roll', `${p.a.name}: ${p.g.weapon} — ${p.g.models} automatic Strength ${p.g.s ?? 3} hit${p.g.models === 1 ? '' : 's'}, AP ${p.g.ap ?? -2}, on ${p.b.name}.`), impactResolve(game, p.a, p.b, p.g.models, p.g.s ?? 3, p.g.ap ?? -2))
          : p.atSkulkers ? strikeSkulkers(game, p.a, p.b, p.g, p.n)
          : strike(game, p.a, p.b, { ...p.g, n: p.n }, I, afraid.has(p.a.id + '>' + p.b.id), p.duel)
      game.combatKiller = null
      game.combatKillerUnit = null
      if (lost) armyHooks.woundDealt(game, p.a, { n: lost, target: p.b }) // registry 'woundDealt' hook (Blood Frenzy, Life Eater)
      // (special-rules__the-hunger.md: unsaved wounds inflicted this phase — fed at its end, vampires.js)
      if (lost && hasRule(p.a, 'The Hunger')) p.a.status.hungerFed = `${game.round}:${game.active}`
      // (a model of the target slain by these blows: special-rules__the-wyrm-slayer.md)
      if (lost && hasRule(p.a, 'The Wyrm Slayer') && p.b.models.filter(m => m.wounds <= 0).length > slainBefore) wyrmSlain(game, p.a, p.b)
      wounds[p.a.side] += lost
      mawKills(game, p.a, p.b.models.filter(m => m.wounds <= 0).length - slainBefore)
      if (p.duel && p.attacker && !p.duel.slainSeen && duelDead(p.duel)) { p.duel.slainSeen = true; onChallengeSlain(game, p.attacker.unit, p.attacker.host) }
      // tow: special-rules__deathblow.md: each Slayer slain by these blows strikes back, S3 AP -1 (dwarfs.js)
      const blows = deathblows(p.b, p.b.models.filter(m => m.wounds <= 0).length - slainBefore)
      // tow: special-rules__spurting-bile-blood.md: each Wound a Bog Horror loses in combat, the attacking unit a S4 AP -1 hit
      if (lost && hasRule(p.b, 'Spurting Bile Blood') && !p.a.status.removed && !isDead(p.a)) { say(game, 'roll', `${p.b.name}'s Spurting Bile Blood: ${lost} Strength 4 hit${lost === 1 ? '' : 's'}, AP -1, on ${p.a.name}.`); wounds[p.b.side] += impactResolve(game, p.b, p.a, lost, 4, -1) }
      // tow: magic-item__acid-ichor.md: in a challenge, each Wound its bearer loses: a S4 AP -2 hit on the enemy
      if (lost && p.duel && itemFlag(p.b, 'acidIchor', { personal: true }) && !p.a.status.removed && !isDead(p.a)) { say(game, 'roll', `${p.b.name}'s Acid Ichor: ${lost} Strength 4 hit${lost === 1 ? '' : 's'}, AP -2, on ${p.a.name}.`); wounds[p.b.side] += impactResolve(game, p.b, p.a, lost, 4, -2) }
      // tow: magic-item__master-rune-of-spite.md: each Wound its bearer loses, the attacking unit a S5 hit, AP -2
      if (lost && itemFlag(p.b, 'runeSpite', { personal: true }) && !p.a.status.removed && !isDead(p.a)) { say(game, 'roll', `${p.b.name}'s Master Rune of Spite: ${lost} Strength 5 hit${lost === 1 ? '' : 's'}, AP -2, on ${p.a.name}.`); wounds[p.b.side] += impactResolve(game, p.b, p.a, lost, 5, -2) }
      // (flag hitBackOnWoundD6 { S, poisoned }: each unsaved Wound it suffers in close combat, the unit that inflicted it suffers D6
      // hits at that Strength — Scaled Horror, a Cursed Ettin upgrade, WAP Northland p.25: Strength 2, Poisoned Attacks)
      { const hd = itemFlag(p.b, 'hitBackOnWoundD6', { personal: true })
        if (hd && lost && !p.a.status.removed && !isDead(p.a)) { const d = rollDice(game.rng, lost); const k = d.reduce((x, y) => x + y, 0); say(game, 'roll', `${p.b.name}'s ${itemName(itemWith(p.b, 'hitBackOnWoundD6'))}: ${lost} Wound${lost === 1 ? '' : 's'} — D6 each [${d.join(' ')}] = ${k} Strength ${hd.S} hits${hd.poisoned ? ', Poisoned Attacks' : ''} on ${p.a.name}.`); spellHits(game, p.a, k, hd.S, 0, { nonMagical: true, poisonPlus: !!hd.poisoned, label: `${itemName(itemWith(p.b, 'hitBackOnWoundD6'))}: ` }) } }
      // (flag hitBackOnWound: any model wounding it in close combat suffers a single hit at that Strength — Poisonous Blood, WAP
      // Hobgoblins p.23; one hit for each model that struck, at most one for each Wound lost)
      { const hb = Number(itemFlag(p.b, 'hitBackOnWound', { personal: true })) || 0; const k = Math.min(lost, p.n || 1)
        if (hb && lost && !p.a.status.removed && !isDead(p.a)) { say(game, 'roll', `${p.b.name}'s ${itemName(itemWith(p.b, 'hitBackOnWound'))}: ${k} Strength ${hb} hit${k === 1 ? '' : 's'} on ${p.a.name}.`); wounds[p.b.side] += impactResolve(game, p.b, p.a, k, hb, 0, { label: itemName(itemWith(p.b, 'hitBackOnWound')) }) } }
      { const slainNow = p.b.models.filter(m => m.wounds <= 0).length - slainBefore; if (slainNow > 0 && !p.a.status.removed && !isDead(p.a)) wounds[p.b.side] += armyHooks.deathblow(game, p.b, { killer: p.a, slain: slainNow, strike: g => strike(game, p.b, p.a, g, I, false, null) }) } // WAP Dwarfs p.3 (registry)
      if (blows && !p.a.status.removed && !isDead(p.a)) { say(game, 'roll', `${p.b.name}: Deathblow — ${blows} Strength 3 hit${blows === 1 ? '' : 's'}, AP -1, on ${p.a.name}.`); wounds[p.b.side] += impactResolve(game, p.b, p.a, blows, 3, -1) }
      // magic-item__laurels-of-victory.md: each unsaved wound by the bearer (not its mount) is worth 2
      if (lost && !p.g.isMount && itemFlag(p.a, 'laurels', { personal: true })) { wounds[p.a.side] += lost; say(game, '', `${p.a.name}'s Laurels of Victory: its ${lost} wound${lost === 1 ? '' : 's'} count double.`) }
      // (weapon flag harrowMeat: each model it slays is a D6 at the end of the round, each 6 +1 Attack for the game — Harrow Meat,
      // WAP Daemons p.52)
      if (p.g.itemId && ITEM_EFFECTS[p.g.itemId]?.flags?.harrowMeat) p.a.status.harrowSlain = (p.a.status.harrowSlain || 0) + Math.max(0, p.b.models.filter(m => m.wounds <= 0).length - slainBefore)
      // (flag slainRevenge: slain by a model in base contact, that model's unit suffers D3 Wounds, Ignores Armour Saves — the
      // Baleflame Amulet, WAP Empire p.57)
      { const v = p.duel ? (p.duel.model ? null : p.duel.unit) : p.b
        if (v && lost && isDead(v) && itemFlag(v, 'slainRevenge', { personal: true }) && !v.status.revenged && !isDead(p.a)) { v.status.revenged = true; const k = d3(game.rng); say(game, 'bad', `${v.name}'s ${itemName(itemWith(v, 'slainRevenge'))}: ${p.a.name} suffers D3 = ${k} Wounds, Ignores Armour Saves.`); wounds[v.side] += spellHits(game, p.a, k, 0, 0, { autoWound: true, noArmour: true, label: `${itemName(itemWith(v, 'slainRevenge'))}: ` }) } }
      // (flag bloodShard: each unsaved Wound its bearer causes in close combat is +1 to cast in its next Magic phase, at most +3 —
      // the Blood Shard, WAP Frostland p.42; flag spiteWizardKill: each enemy Wizard it slays in close combat +1 to cast for the
      // game — the Daemonspite Crucible, WAP Chaos Dwarfs p.40; both read by magic.js)
      if (lost && !p.g.isMount && itemFlag(p.a, 'bloodShard', { personal: true })) p.a.status.bloodShard = Math.min(3, (p.a.status.bloodShard || 0) + lost)
      { const v = p.duel ? (p.duel.model ? null : p.duel.unit) : p.b; if (v && !p.g.isMount && v.wizard?.level > 0 && isDead(v) && !v.status.spiteCounted && itemFlag(p.a, 'spiteWizardKill', { personal: true })) { v.status.spiteCounted = true; p.a.status.spiteBonus = (p.a.status.spiteBonus || 0) + 1; say(game, 'good', `${p.a.name} slays the Wizard ${v.name}: ${itemName(itemWith(p.a, 'spiteWizardKill'))} +1 to cast for the rest of the game.`) } }
      runAttacksBack(I, false)
      // magic-item__sword-of-reaving.md: did its wielder cause any wounds this round?
      if (p.g.itemId === 'sword-of-reaving') p.a.status.reaving = { key: `${game.round}:${game.active}`, wounds: (p.a.status.reaving?.key === `${game.round}:${game.active}` ? p.a.status.reaving.wounds : 0) + (lost || 0) }
      if (p.duel?.overkill) { overkill[p.a.side] += p.duel.overkill; p.duel.overkill = 0 }
      // tow: special-rules__skilled-duellist.md: having slain his enemy in a challenge in a turn he charged,
      // Harald may issue a second challenge, fought at once (Harald, not his mount)
      if (p.attacker && !p.attacker.model && p.duel && duelDead(p.duel) && !duelDead(p.attacker) && hasRule(p.attacker.unit, 'Skilled Duellist') && (p.attacker.unit.status.charged || p.attacker.host.status.charged) && p.attacker.unit.status.secondDuel !== `${game.round}:${game.active}`) {
        p.attacker.unit.status.secondDuel = `${game.round}:${game.active}`
        const foe = await secondChallenge(game, units, ask, p.attacker)
        if (foe) {
          pulled.push(foe)
          const mine = attackGroups(game, p.attacker.unit, foe.host).filter(g => !g.isMount && !g.stomp && !g.isChamp && !/supporting|second rank|more in the fighting rank/.test(g.label)).map(g => ({ a: p.attacker.unit, g: { ...g, n: 1, label: `${p.attacker.name} in the second challenge` }, duel: foe, attacker: p.attacker }))
          const theirs = attackGroups(game, foe.model ? foe.host : foe.unit, p.attacker.host).filter(g => !g.stomp && (foe.model ? g.isChamp : !g.isChamp) && (foe.model || g.isMount || !/supporting|second rank|more in the fighting rank/.test(g.label))).map(g => ({ a: foe.model ? foe.host : foe.unit, g: { ...g, n: 1, label: `${foe.name} in the second challenge${g.isMount ? ' (its mount)' : ''}` }, duel: p.attacker, attacker: foe }))
          for (const I2 of [...new Set([...mine, ...theirs].map(q => q.g.init))].sort((x, y) => y - x)) {
            const now = [...mine, ...theirs].filter(q => q.g.init === I2)
            const alive2 = new Map(now.map(q => [q.attacker, !duelDead(q.attacker)]))
            for (const q of now) {
              if (!alive2.get(q.attacker) || duelDead(q.duel)) continue
              const l2 = strike(game, q.a, q.duel.host, q.g, I2, false, q.duel)
              wounds[q.a.side] += l2
              if (q.duel.overkill) { overkill[q.a.side] += q.duel.overkill; q.duel.overkill = 0 }
            }
          }
        }
      }
    }
  }

  runAttacksBack(null, true)
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) {
    const k = u.status.harrowSlain || 0; u.status.harrowSlain = 0
    if (!k || isDead(u)) continue
    const d = rollDice(game.rng, k); const six = d.filter(x => x === 6).length
    say(game, 'roll', `${u.name}: Harrow Meat, a D6 for each of ${k} model${k === 1 ? '' : 's'} slain: [${d.join(' ')}]${six ? ` — +${six} Attack${six === 1 ? '' : 's'} for the rest of the game` : ''}.`)
    if (six) for (const m of u.models) if (typeof m.profile.A === 'number') m.profile = { ...m.profile, A: Math.min(10, m.profile.A + six) }
  }
  for (const s of [0, 1]) wounds[s] += game.combatBonus[s]
  game.combatBonus = null
  // magic-item__sword-of-reaving.md: "If, after making their attacks, the wielder of this weapon has failed to cause
  // any wounds, they suffer D3 Strength 4 hits with an AP of -1"
  for (const u of new Set([...units, ...units.flatMap(joinedOf)])) {
    const r = u.status.reaving
    if (!r || r.key !== `${game.round}:${game.active}` || r.done) continue
    r.done = true
    if (r.wounds || isDead(u) || u.status.removed) continue
    const n = Math.ceil(rollDice(game.rng, 1)[0] / 2)
    say(game, 'bad', `${u.name} caused no wounds with the Sword of Reaving: D3 = ${n} Strength 4 hits, AP -1, on itself.`)
    spellHits(game, u, n, 4, -1, { label: 'Sword of Reaving: ' })
  }
  // the result (WAP Rulebook p.32-33)
  const { score, parts, usSide } = combatResultScores(game, sides, wounds, overkill)
  say(game, 'h', `COMBAT RESULT — ${game.sides[0].name}: ${score[0]} (${parts[0].join(', ')}). ${game.sides[1].name}: ${score[1]} (${parts[1].join(', ')}).`)
  for (const u of units) u.status.standShootWounds = 0

  const wiped = [0, 1].map(s => sides[s].every(u => isDead(u) || u.status.removed))
  let winner = null
  if (wiped[0] && !wiped[1]) winner = 1
  else if (wiped[1] && !wiped[0]) winner = 0
  else if (score[0] !== score[1]) winner = score[0] > score[1] ? 0 : 1
  // WAP Rulebook p.60 ("Stand Fast!"): a drawn combat is won by 1 by the side with a musician in the front rank of one
  // or more of its units, unless the other side has one too
  let standFast = false
  if (winner == null && !wiped[0] && !wiped[1]) {
    const m = onwardsToVictory(game, sides, distanceBetween, hostOf)
    if (m != null) { winner = m; standFast = true; say(game, 'h', `STAND FAST!: the combat is drawn, but only ${game.sides[m].name} has a musician in the front rank: it wins by 1.`) }
  }
  if (winner == null) {
    say(game, 'h', 'A DRAW: the units stay locked in combat.')
    return
  }
  const loser = 1 - winner
  const diff = standFast ? 1 : Math.abs(score[0] - score[1])
  // magic-item__grim-verdict.md: losing a round of combat, its wielder suffers a wound, no armour save
  for (const c of new Set([...sides[loser], ...sides[loser].flatMap(joinedOf)]).values()) {
    if (!(c.items || []).includes('grim-verdict') || isDead(c) || c.status.removed) continue
    say(game, 'bad', `${c.name} lost the round: the Grim Verdict turns on its wielder.`)
    spellHits(game, c, 1, 99, 0, { noArmour: true, nonMagical: true, label: 'Grim Verdict: ', autoWound: true })
  }
  say(game, 'h', `${game.sides[winner].name.toUpperCase()} WINS the combat${wiped[loser] ? ' (the enemy is wiped out)' : ` by ${diff}`}.`)
  // Frenzy is lost by losing (special-rules__frenzy.md)
  // (magic-item__banner-of-rage.md: its unit never loses Frenzy)
  for (const u of sides[loser]) if (hasRule(u, 'Frenzy') && !itemFlag(u, 'rage') && !itemFlag(u, 'cannotLoseFrenzy', { personal: true }) /* the Berserker Sword, WAP Rulebook p.95 */) { u.special.delete([...u.special].find(r => r.startsWith('Frenzy'))); u.status.frenzyLost = true; say(game, '', `${u.name} loses its Frenzy.`) }

  const winners = sides[winner].filter(u => !isDead(u) && !u.status.removed)
  if (wiped[loser]) {
    for (const w of winners) {
      disengageAll(game, w)
      if (!w.status.charged) continue
      if (armyHooks.restrain(game, w, { stage: 'overrun', diff }).some(r => r && r.noOverrun)) continue // registry 'restrain' hook, e.g. Bloodgreed
      const go = ask ? await ask(`${w.name} has destroyed its enemy. Overrun (2D6" straight ahead) or restrain?`, [['Overrun', true], ['Restrain', false]], { side: w.side }) : false
      // WAP Rulebook p.34: only a unit that charged this turn may overrun
      if (go && w.status.charged) overrun(game, w)
    }
    return
  }

  // tow: special-rules__unstable.md: losing a round, an Unstable unit loses one more Wound for every point it lost by,
  // after the combat result and before Break tests; no Regeneration
  for (const u of sides[loser].filter(u => !isDead(u) && !u.status.removed && hasRule(u, 'Unstable'))) {
    // (special-rules__indomitable.md, banner-of-the-count.md, wight-banner.md: fewer — vampires.js)
    const red = unstableReduction(game, u, distanceBetween, commandRange)
    const n = Math.max(0, diff - red.n)
    say(game, 'bad', `${u.name} is Unstable: it lost by ${diff}${red.n ? `, less ${red.n} (${red.why})` : ''} — it loses ${n} more Wound${n === 1 ? '' : 's'}.`)
    if (n) applyWounds(game, u, n, 'Unstable')
  }
  // tow: special-rules__daemonic-instability.md: Daemons losing a round test instead (daemons.js)
  for (const u of sides[loser].filter(u => !isDead(u) && !u.status.removed && hasRule(u, 'Daemonic Instability'))) armyHooks.instability(game, u, { diff, applyWounds, removeUnit }) // the army's WAP test (armies/chaos-daemons.js; WAP Daemons p.3)
  // (Unstable may leave no loser standing: the winners are then free, as when the enemy is wiped out — no pursuit)
  if (sides[loser].every(u => isDead(u) || u.status.removed)) {
    say(game, '', 'The losers crumble to dust: nothing is left to break or pursue.')
    for (const w of winners) if (!Object.keys(w.engagedWith || {}).some(id => game.units.find(x => x.id === id && !x.status.removed && !isDead(x)))) disengageAll(game, w)
    return
  }
  // Break tests
  const outcome = new Map()
  usSide[winner] = winners.reduce((a, u) => a + unitStrength(u), 0)
  for (const u of sides[loser]) {
    if (isDead(u) || u.status.removed) continue
    if (hasRule(u, 'Unbreakable')) { outcome.set(u, 'stand'); say(game, '', `${u.name} is Unbreakable: it stands its ground.`); continue }
    // TODO: Citystate Stoicism is not in the WAP data (src/data/wap), so no rule is implemented for it here.
    for (const c of joinedOf(u)) c.status.brokeTested = true
    const ld = leadershipFor(game, u, { kind: 'break' })
    // (magic-item__banner-of-the-ladys-grace.md: no negative modifier to its Leadership)
    // tow: magic-item__dark-hearts.md: a winning unit of Dark Hearts, -1 (not to Dark Hearts, Terror or Immune to Psychology)
    const hearts = winners.some(w => (w.items || []).includes('dark-hearts')) && !(u.items || []).includes('dark-hearts') && !hasRule(u, 'Terror') && !hasRule(u, 'Immune to Psychology') && !itemFlag(u, 'ladysGrace')
    // WAP Rulebook p.44: Terror is just Fear plus immunities; it gives no extra Break test penalty
    const LD = ld.value - (hearts ? 1 : 0)
    // magic-item__valorous-standard.md: its unit rolls 3D6 for a Break test and discards the highest
    const valor = itemFlag(u, 'valorous') || hasRule(u, 'Cold-blooded') || armyHooks.testDice(game, u, { kind: 'break' }) // e.g. WAP Empire p.14 Hold the Line (registry)
    const roll = () => { if (!valor) return sumDice(game.rng, 2); const d = rollDice(game.rng, 3); const kept = [...d].sort((x, y) => x - y).slice(0, 2); say(game, 'roll', `${u.name}: the Valorous Standard — 3D6 ${d.join(', ')}, the highest discarded.`); return { dice: kept, total: kept[0] + kept[1] } }
    // WAP Rulebook p.34 (Taking a Break Test): the combat-result difference is a penalty on the loser's Leadership;
    // 2D6 equal to or under the modified Leadership stands; over it flees. A penalty equal to or greater than the
    // Leadership is an automatic break with no dice. Doubles mean nothing, and there is no Falling Back in Good
    // Order or Giving Ground in WAP.
    // Steadfast and the automatic break (WAP Rulebook p.34, p.45): see breakVerdict. "Its enemy" is read as the
    // highest-Unit-Strength winner this unit is fighting (all winners if none is recorded as engaged).
    const foesOfU = winners.filter(w => u.engagedWith?.[w.id])
    const enemyUS = Math.max(0, ...(foesOfU.length ? foesOfU : winners).map(unitStrength))
    u.status.lostRound = game.round // (the Pendant of Delmair asks whether its wearer has lost a round: commandItems.js)
    for (const c of joinedOf(u)) c.status.lostRound = game.round
    const { steadfast, modLd, auto } = breakVerdict(game, u, { ld: LD, diff, enemyUS, ownLd: (ld.ownLd ?? ld.value) - (hearts ? 1 : 0) })
    const judge = r => (r.total <= modLd ? 'stand' : 'break')
    // an item that passes the first Break test automatically, once (item flag firstBreakPass: WAP Empire p.50 Rod of
    // Command; the bearer and its unit)
    const passer = [u, ...joinedOf(u)].find(x => itemFlag(x, 'firstBreakPass', { personal: true }) && !x.status.firstBreakPassed)
    if (passer) passer.status.firstBreakPassed = true
    let r = auto || passer ? { dice: [], total: 0 } : roll()
    let res = passer ? 'stand' : auto ? 'break' : judge(r)
    let text = passer ? `${u.name} — Break test: passed automatically (${itemName(itemWith(passer, 'firstBreakPass'))}, one use)` : auto
      ? `${u.name} — Break test: -${diff} (lost by ${diff}) is not less than Leadership ${LD}${ld.from ? ` (${ld.from})` : ''}, so no dice are rolled`
      : `${u.name} — Break test: rolled ${r.dice.join('+')}=${r.total}, needs ${modLd} or less (Leadership ${LD}${steadfast ? ', Steadfast: not reduced' : ` -${diff} lost by`}${ld.from ? `; ${ld.from}` : ''})`
    const again = why => { r = roll(); res = judge(r); text += `; re-rolled (${why}): ${r.dice.join('+')}=${r.total}` }
    if (res !== 'stand' && !auto && bsbNear(game, u)) again('the Battle Standard')
    else if (res !== 'stand' && !auto && [u, ...joinedOf(u)].some(x => itemLeft(x, 'fistful-of-laurels') > 0)) {
      // magic-item__fistful-of-laurels.md: single use, the bearer and its unit re-roll the 2D6 of a Break test
      const x = [u, ...joinedOf(u)].find(x => itemLeft(x, 'fistful-of-laurels') > 0); spendItem(x, 'fistful-of-laurels')
      again('Fistful of Laurels, single use')
    } else if (res !== 'stand' && !auto && [u, ...joinedOf(u)].some(x => (x.items || []).includes('virtue-of-stoicism'))) again('Virtue of Stoicism') // magic-item__virtue-of-stoicism.md
    say(game, 'roll', `${text} — ${res === 'break' ? 'BREAKS AND FLEES' : 'STANDS ITS GROUND'}.`)
    outcome.set(u, res)
  }

  // the winners choose before the losers move
  const choices = new Map()
  for (const w of winners) {
    const foes = [...outcome.keys()].filter(l => w.engagedWith?.[l.id])
    const stillEngaged = Object.keys(w.engagedWith || {}).some(id => { const o = game.units.find(x => x.id === id); return o && !outcome.has(o) && !isDead(o) && !o.status.removed })
    if (!foes.length || stillEngaged) continue
    const target = foes[0]
    const res = outcome.get(target)
    if (res === 'stand') continue // the loser held: nobody moves, the combat is finished for the turn (WAP Rulebook p.34)
    const canPursue = !isWarMachine(w)
    let choice = 'restrain'
    // tow: special-rules__it-and-run.md: Tooth Thief and a Goblin Wolf Rider Mob he has joined may Fall Back in
    // Good Order rather than make a follow up or pursuit move
    const itRun = hasRule(w, "'It & Run") || (w.entryId === 'goblin-wolf-rider-mob' && joinedOf(w).some(c => hasRule(c, "'It & Run")))
    const runOpt = itRun ? [["Fall back in good order ('It & Run)", 'itrun']] : []
    if (canPursue) {
      choice = (ask ? await ask(`${target.name} breaks and flees. ${w.name}: pursue (2D6") or restrain and reform?`, [['Pursue', 'pursue'], ['Restrain', 'restrain'], ...runOpt], { side: w.side }) : 'pursue')
    }
    if (choice === 'restrain') {
      // WAP Rulebook p.48 (Frenzy): a Frenzied unit restraining suffers a Leadership modifier equal to the margin it won by
      const wonBy = hasRule(w, 'Frenzy') ? Math.abs(diff) : 0
      const rItems = armyHooks.restrain(game, w, { stage: 'restrain', fleeing: target, diff }) // registry 'restrain' hook: Predatory Fighter's penalty ({ld}); fires BEFORE the test
      const armyLd = rItems.reduce((a, r) => a + (r && typeof r.ld === 'number' ? r.ld : 0), 0)
      const lt = leadershipTest(game, w, { label: `${w.name} — Restraint test${wonBy ? ` (Frenzy -${wonBy})` : ''}`, noWarband: true, kind: 'restrain', mod: -wonBy + armyLd })
      say(game, 'roll', lt.text)
      if (!lt.passed) { choice = 'pursue'; say(game, 'bad', `${w.name} cannot hold back: it pursues.`) }
      armyHooks.restrainResult(game, w, { fleeing: target, passed: lt.passed, diff }) // registry 'restrainResult' hook: AFTER the Restraint test (Backstabbers, WAP Chaos Dwarfs p.3)
    }
    choices.set(w, { target, choice })
  }

  // the losers move
  const fledFromCombat = []
  for (const [u, res] of outcome) {
    const enemies = winners.filter(w => u.engagedWith?.[w.id])
    const from = greatestDanger(game, enemies.length ? enemies : winners)
    if (res === 'break') {
      if (isWarMachine(u)) { destroy(game, u, 'its crew abandon it'); continue }
      if (hasRule(u, 'Cave Beasts Go Wild')) { squigsGoWild(game, u); continue }
      // WAP Rulebook p.41: the 6" is measured from where the unit stood before it flees
      u.status.nearAtBreak = onTable(game).filter(o => o.side === u.side && o !== u && distanceBetween(o, u) <= 6).map(o => o.id)
      disengageAll(game, u)
      fleeFrom(game, u, from, { label: 'breaks and flees' })
      u.status.brokeTurn = `${game.round}:${game.active}` // status.brokeTurn: the turn it broke from combat (read by Down to the Ironguts etc.)
      fledFromCombat.push(u)
    } else if (res === 'stand') {
      // WAP Rulebook p.34: it stands its ground; no one moves
    }
  }
  // the winners move
  for (const [w, { target, choice }] of choices) {
    if (choice === 'restrain') { disengageIfFree(game, w); continue }
    if (choice === 'itrun') {
      say(game, 'h', `${w.name} FALLS BACK IN GOOD ORDER ('It & Run) from ${target.name}.`)
      disengageAll(game, w)
      fleeFrom(game, w, target, { label: "falls back in good order ('It & Run)", keepHighest: true })
      if (!w.status.removed) { w.status.fleeing = false; reformToFace(game, w, target) }
      continue
    }
    if (choice === 'follow') {
      if (target.status.removed) continue
      const arcF = closestArc(target, w)
      if (!placeInContact(game, w, target, arcF)) { say(game, '', `${w.name} cannot follow up: there is no room.`); disengageIfFree(game, w); continue }
      engage(game, w, target, arcF)
      w.status.followedUp = true
      // tow: special-rules__cathayan-cataphracts.md: it counts as having charged next turn (cathay.js)
      if (cataphracts(w)) w.status.pursuedIn = true
      say(game, '', `${w.name} follows up into contact with ${target.name}.`)
      continue
    }
    pursue(game, w, target)
  }
  // Nearby Friend Breaks: friends within 6" of a unit that started the phase with Unit Strength 10+ and broke (measured
  // before its flee move). WAP Rulebook p.41.
  for (const u of fledFromCombat) {
    if (insignificant(u)) continue // (special-rules__largely-insignificant.md: no friendly Panic from Lesser Goblins)
    if ((u.status.phaseStartUS ?? unitStrength(u)) < 10) continue
    for (const f of onTable(game).filter(o => o.side === u.side && o !== u && !o.status.engaged && !o.status.fleeing && !o.status.panicTested)) {
      if (!(u.status.nearAtBreak || []).includes(f.id)) continue
      if (hasRule(f, 'Ignore Panic') && !hasRule(u, 'Ignore Panic')) continue
      // tow: special-rules__ignore-goblin-panic.md: Orcs do not panic when Goblins break and flee
      // tow: special-rules__levies.md: nobody panics when Levies break and flee
      if (hasRule(u, 'Levies') && !hasRule(f, 'Levies')) continue
      // tow: special-rules__peasants-duty.md: nor a unit with Peasant's Duty when friendly Levies break within 6"
      if (hasRule(u, 'Levies') && peasantsDuty(f)) continue
      if (hasRule(f, 'Ignore Goblin Panic') && isGoblinUnit(u)) { say(game, '', `${f.name} ignores ${u.name} fleeing (Ignore Goblin Panic).`); continue }
      f.status.panicTested = true
      const nearestEnemy = onTable(game).filter(o => o.side !== f.side && !o.status.fleeing).sort((a, b) => distanceBetween(f, a) - distanceBetween(f, b))[0]
      if (nearestEnemy) panicTest(game, f, nearestEnemy, `${u.name} fled from combat within 6"`)
    }
  }
}

// Put the winner in contact with `target` — unless that would stand it on rocks or another unit,
// in which case it stays where it is. Returns whether it moved.
function placeInContact (game, w, target, arc) {
  const was = { pos: w.pos, facing: w.facing }
  Object.assign(w, contactPlacement(w, target, arc))
  const bad = onImpassable(game, w) || solid(game).some(o => o !== w && o !== target && distanceBetween(w, o) < 0.01)
  if (bad) { Object.assign(w, was); return false }
  return true
}

function closestArc (target, from) {
  const c = centre(from)
  const cs = corners(target)
  const mids = { front: mul(add(cs[0], cs[1]), 0.5), right: mul(add(cs[1], cs[2]), 0.5), rear: mul(add(cs[2], cs[3]), 0.5), left: mul(add(cs[3], cs[0]), 0.5) }
  return Object.entries(mids).sort((a, b) => dist(a[1], c) - dist(b[1], c))[0][0]
}

function disengageIfFree (game, w) {
  for (const id of Object.keys(w.engagedWith || {})) {
    const o = game.units.find(x => x.id === id)
    if (!o || o.status.removed || isDead(o) || o.status.fleeing || !touching(w, o)) delete w.engagedWith[id]
  }
  if (!Object.keys(w.engagedWith || {}).length) w.status.engaged = false
}
const touching = (a, b) => distanceBetween(a, b) < 0.05

// Models that can still fight at this point: alive, and not stepped forward.
function availableAt (p) {
  const live = alive(p.a).length
  return Math.min(p.g.n, live)
}

// One group's attacks: To Hit, To Wound, saves, casualties. Returns the Wounds caused.
// tow: magic-item__rune-of-endless-battle.md: in a turn it charged, each attack that causes an unsaved wound allows
// one more attack (not those extra attacks themselves). (Read here as one more attack per Wound caused.)
function strike (game, a, b0, g00, I, afraidOfB, duel = null) {
  const side = {}
  const g0 = { ...g00, side }
  // (the Mace of Might's natural 6s To Hit, taken out in strikeInner: automatic hits at their own Strength; sixPass: those
  // hits were already counted as hits, so nothing triggered by a hit fires for them again)
  const sixes = () => { if (!side.six) return 0; const s6 = side.six; side.six = null; return strikeInner(game, a, b0, { ...g0, side: null, n: 1, attacks: s6.n, s: s6.s, autoHits: true, sixPass: true, label: `${g0.label}, natural 6s at Strength ${s6.s}` }, I, afraidOfB, duel) }
  let lost = strikeInner(game, a, b0, g0, I, afraidOfB, duel)
  lost += sixes()
  if (lost) chaosOnWound(game, a, duel ? (duel.model ? duel.host : duel.unit) : b0, g0, lost, duel)
  // (flag extraAttackPerWound: for each unsaved Wound its bearer causes in close combat, one more attack at once, making no
  // more — the Cloak of the Great Bear, WAP Frostland p.38)
  const baseLost = lost // (the Rune of Endless Battle below counts the blows' own wounds, not the Cloak of the Great Bear's extra ones)
  if (lost && !g0.endless && !g0.isMount && !g0.attackBack && itemFlag(a, 'extraAttackPerWound', { personal: true })) { say(game, 'roll', `${a.name}'s ${itemName(itemWith(a, 'extraAttackPerWound'))}: ${lost} more attack${lost === 1 ? '' : 's'}.`); lost += strikeInner(game, a, b0, { ...g0, n: 1, attacks: lost, endless: true, label: `${g0.label} (${itemName(itemWith(a, 'extraAttackPerWound'))})` }, I, afraidOfB, duel) + sixes() }
  if (!lost || g0.endless || g0.isMount || !a.status.charged || !itemFlag(a, 'endlessBattle', { personal: true })) return lost
  say(game, 'roll', `${a.name}'s Rune of Endless Battle: ${baseLost} more attack${baseLost === 1 ? '' : 's'}.`)
  const more = strikeInner(game, a, b0, { ...g0, n: 1, attacks: baseLost, endless: true, label: `${g0.label} (Rune of Endless Battle)` }, I, afraidOfB, duel)
  return lost + more + sixes()
}
function strikeInner (game, a, b0, g0, I, afraidOfB, duel = null) {
  let g = g0
  // (the Sword of Crownlands: a model of this unit failed its Initiative test — the bearer's attacks at it hit automatically)
  // (the bearer directs those attacks at the models that failed: read as all his attacks at that unit. Other units' attacks at
  // those models still roll To Hit — the engine does not track which model each blow falls on)
  if (!g.isMount && a.status.autoHitAt?.key === turnKey(game) && a.status.autoHitAt.ids.includes(b0.id) && !g.autoHits) g = { ...g, autoHits: true, label: `${g.label}, hitting automatically (${itemName(itemWith(a, 'initiativeLock'))})` }
  // in a challenge the blows land on the duellist: a character (its own unit record) or a champion model
  const b = duel ? (duel.model ? duel.host : duel.unit) : b0
  // (flag enemyStrengthMinus on the target: attacks at its bearer at -1 Strength, minimum 1 — the Vambraces of Yin, WAP Grand
  // Cathay; the Cloak of Stars, WAP High Elves, which works against shooting too: shooting.js resolveHits)
  // ('ice': not against an attacker with Immunity (Ice Attacks), the Frost Phoenix, WAP High Elves p.33)
  if (itemFlag(b, 'enemyStrengthMinus', { personal: true }) && typeof g.s === 'number' && !(itemFlag(b, 'enemyStrengthMinus', { personal: true }) === 'ice' && isImmuneTo(rulesOf(a), 'Ice Attacks'))) g = { ...g, s: Math.max(1, g.s - 1), weapon: `${g.weapon}, -1 Strength (${itemName(itemWith(b, 'enemyStrengthMinus'))})` }
  // (dwarfs.js: a Dragon or Daemon Slayer's wounds on a behemoth have Multiple Wounds (D3))
  if (slayerMultiple(a, b) && !(g.rules || []).some(r => r.startsWith('Multiple Wounds'))) g = { ...g, rules: [...(g.rules || []), 'Multiple Wounds (D3)'] }
  const target = duel?.model || alive(b).find(m => m.role === 'rank') || alive(b)[0]
  // (flags untouchable / untouchableCombat on the model struck, put there for the turn by an item used: no close combat attack
  // can harm it — the Torc of Protection, WAP Albion p.28; no attacks can be allocated against it — Aladora's Necklace, WAP
  // Halflings p.26; a lone model or a duellist)
  { const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null
    if (v && (itemFlag(v, 'untouchable', { personal: true }) || itemFlag(v, 'untouchableCombat', { personal: true }))) { say(game, 'roll', `${a.name}'s attacks cannot harm ${v.name} this turn (${itemName(itemWith(v, 'untouchable') || itemWith(v, 'untouchableCombat'))}).`); return 0 } }
  // (its target has already fallen at this Initiative step: nothing left to strike)
  if (!target || (duel?.model && duel.model.wounds <= 0)) return 0
  // war machines and chariots are hit on their crew's Weapon Skill (split profiles)
  const tWS0 = (isWarMachine(b) || hasCrewPlatform(b)) && !duel ? (b.crew?.[0]?.profile.WS ?? 2) : target.profile.WS
  const T0 = isWarMachine(b) ? (b.crew?.[0]?.profile.T ?? 3) : target.profile.T
  // per-army characteristic changes on the defender (registry 'stat' hook)
  const tWSs = target?.role !== 'champion' && !duel ? sharedWS(b) : null
  const tWS = typeof tWS0 === 'number' ? Math.max(1, Math.min(10, (tWSs ?? tWS0) + statMod(game, b, 'WS', target) - (inContactWithFlag(game, b, 'contactEnemyWSMinus') ? 1 : 0))) : tWS0
  // (flag contactEnemyTMinus: models in base contact with one or more such models -1 Toughness, to 1, whoever strikes them —
  // the Hexstone Sentinel, WAP Cathay p.41)
  const T = typeof T0 === 'number' ? Math.max(1, Math.min(10, T0 + statMod(game, b, 'T', target) - (inContactWithFlag(game, b, 'contactEnemyTMinus') ? 1 : 0))) : T0
  // conditional magic-weapon bonuses (itemConditions.js): the condition is tested now, against this target
  // (flag bonusVs: +S against the things it names — a Phoenix's Cleansing Flames, WAP High Elves p.33)
  { const bv = !g.isMount && itemFlag(a, 'bonusVs'); if (bv && bv.tags.some(t => targetMatchesTag(b, t))) g = { ...g, s: (g.s ?? 3) + bv.S } }
  { const c = applyItemConditions(game, a, b, g, T); g = c.g; for (const t of c.applied) say(game, 'roll', `${itemName(g.itemId)}: ${t}`) }
  // (a conditional Multiple Wounds that replaces the weapon's own: Dragonslayer's D6 against Dragons)
  if (g.wflags?.multiWoundsAre) g = { ...g, rules: [...(g.rules || []).filter(r => !r.startsWith('Multiple Wounds')), `Multiple Wounds (${g.wflags.multiWoundsAre})`] }
  let n = g.n * g.attacks // (lowered below by items that take attacks away: the Cloak of Constriction, the Eye Pendant)
  if (!g.isMount && a.status.noAttacksTurn === turnKey(game)) return 0 // (it did something else instead: the Voodoo Dolls, Fierce Dragon)
  if (!g.isMount) { const lostOne = takeSerpent(game, a, n); n -= lostOne }
  if (!g.isMount) { const gone = takeDrained(game, a, n); if (gone) { n -= gone; say(game, 'roll', `${a.name}: ${gone} Attack${gone === 1 ? '' : 's'} lost (drained by an enemy weapon).`) } }
  // magic-item__the-big-red-raggedy-flag.md: the target unit's Weapon Skill +1 (max 10)
  const tWSb = Math.min(10, tWS + (itemFlag(b, 'wsBonus') ? 1 : 0))
  // magic-item__slayers-hourglass.md: an enemy monster in base contact with the bearer: -1 Weapon Skill
  const glass = /Monstrous Creature|Behemoth/.test((a.troopType || []).join(' ')) && [b, ...joinedOf(b)].some(x => itemFlag(x, 'hourglass', { personal: true }))
  if (glass) g = { ...g, ws: Math.max(1, g.ws - 1), label: g.label + '; WS -1 (Slayer\'s Hourglass)' }
  // tow: magic-item__shield-of-sunlord.md: models attacking its bearer in combat -1 Weapon Skill
  if ([b.troopType?.includes('Character') ? b : null, duel?.unit, duel?.model].some(x => x && (x.items || []).includes('shield-of-sunlord'))) g = { ...g, ws: Math.max(1, (g.ws ?? 3) - 1), label: g.label + '; WS -1 (Shield of Sunlord)' }
  // tow: magic-item__shield-of-north-tower.md: attacks directed at its bearer -1 Strength (to 1) (the bearer: a lone
  // character, or the character the attacks are directed at)
  if ([b.troopType?.includes('Character') ? b : null, duel?.unit, duel?.model].some(x => x && (x.items || []).includes('shield-of-north-tower'))) g = { ...g, s: Math.max(1, (g.s ?? 3) - 1), label: g.label + '; S -1 (Shield of North Tower)' }
  { const cap = armyHooks.enemyStrengthCap(game, b, { foe: a, S: g.s, magical: !!g.itemId || (g.rules || []).includes('Magical Attacks') }); if (cap.length && g.s > Math.min(...cap)) g = { ...g, s: Math.min(...cap) } }
  const base0 = combatToHit(g.ws, tWSb)
  let need = base0
  need -= armyHooks.toHit(game, a, { foe: b, shooting: false, isMount: !!g.isMount }) // per-army to-hit modifier (registry): +1 makes the needed roll 1 easier
  need -= armyHooks.toHitAgainst(game, b, { foe: a, shooting: false }) // per-army modifier from the DEFENDER's rules (registry), e.g. Slimy Shanks -1
  if (afraidOfB) need += 1
  // WAP Rulebook p.81 (Acropolis of Heroes): a unit garrisoning it gets +1 to hit in close combat
  if (acropolisGarrison(game, a)) need -= 1
  // WAP Rulebook p.76 (Obstacles and Close Combat): -1 To Hit for a charge over a wall or fence (the whole unit is taken as touching it)
  if (a.status.charged && a.status.obstacleCharge) need += 1
  if (b.status.glitter) need += 1 // Glittering Robe (spell__glittering-robe.md)
  // (Defensive Stakes, WAP Knightland p.20: -1 To Hit from the front in the first round, while the unit stands behind them)
  if (itemFlag(b, 'stakes') && !b.status.moved && (b.status.roundsInCombat || 0) === 0 && (b.engagedWith?.[a.id] || 'front') === 'front') need += 1
  // tow: special-rules__slimy-shanks.md: -1 To Hit for any enemy model directing its attacks at the Troll Hag
  const slimy = hasRule(b, 'Slimy Shanks')
  if (slimy) need += 1
  // magic-item__the-collar-of-zorga.md: a beast of burden (a cavalry mount, a chariot's beasts, a ridden monster)
  // attacking the wearer or its unit: -1 To Hit
  const collar = g.isMount && [b, ...joinedOf(b), hostOf(game, b)].filter(Boolean).some(x => itemFlag(x, 'collarOfZorga', { personal: true }))
  if (collar) need += 1
  // tow: special-rules__dances-of-trickster.md, Woven Mist: attacks directed at the unit -1 To Hit
  const mist = wovenMist(game, b) || lightProtected(game, b, distanceBetween) // (special-rules__vortex-of-souls.md, Light of Protection: -1 To Hit too)
  if (mist) need += 1
  // tow: magic-item__an-annoyance-of-netlings.md: its opponent in a challenge -1 To Hit
  const netted = !!duel && !duel.notChallenge && [b, duel.unit, duel.model].some(x => x && netlings(x))
  if (netted) need += 1
  // tow: special-rules__cloud-of-flies.md: attacks at a Plague Priest -1 To Hit (a lone one, or the character attacked)
  const flies = !g.isMount && [b.troopType?.includes('Character') ? b : null, duel?.unit, duel?.model].some(x => cloudOfFlies(x) || (x?.items || []).includes('aura-of-featherlord') || (x?.items || []).includes('guardian-feng-shi-bo')) /* magic-item__guardian-feng-shi-bo.md too */ // (magic-item__aura-of-featherlord.md: the same)
  if (flies) need += 1
  // tow: spell__storm-of-ash.md: within 9" of its caster, -1 To Hit (a natural 6 still hits)
  const ash = inStormOfAsh(game, hostOf(game, a) || a, distanceBetween)
  if (ash) need += 1 // (a natural 6 hits whatever: hitOk)
  // magic items: Sword of Striking +1 To Hit (the weapon in use); Bedazzling Helm, Effigy of Cunning
  // -1 to hit their wearer (each)
  let wf = weaponFlags(g, a)
  // (a weapon against the enemy nominated at the start of the battle, actions.js beginBattle: the Grudge Rune, WAP Dwarfs
  // p.7; the Sword of Justice, WAP Empire: +1 To Hit, and failed To Wound rolls re-rolled below)
  const nominated = !g.isMount && (wf.grudgeRune || wf.nominateFoe) && a.status.nominated != null && a.status.nominated === b.id
  const hitBonus = (wf.hitBonus || 0) + (nominated ? 1 : 0)
  // (magic-item__slug-skin.md: attacks directed at its bearer or its unit -1)
  // (flag hitPenaltyVsDestruction: models of the Forces of Destruction, WAP Rulebook p.85, -1 To Hit the bearer in close combat
  // — the Grail Shield, WAP Knightland p.34; the Sword of Retaliation, WAP High Elves p.48)
  const destPen = !g.isMount && alignmentOf(a.army) === 'destruction' && itemFlag(b, 'hitPenaltyVsDestruction', { personal: true }) ? 1 : 0
  const hitPen = destPen + itemSum(b, 'hitPenalty') + ([b, ...joinedOf(b)].some(x => itemFlag(x, 'slugSkin', { personal: true })) ? 1 : 0) + (b.upgradeHitPenalty?.combat ? 1 : 0) // (an upgrade's -1 To Hit: rules/upgrades.js)
  // tow: magic-item__rune-of-the-reckless.md: its bearer +1 To Hit in combat, and so is anyone striking at it
  const reckless = (itemFlag(a, 'reckless', { personal: true }) ? 1 : 0) + (itemFlag(b, 'reckless', { personal: true }) ? 1 : 0)
  // WAP Rulebook p.98 (Banner of Might): a unit with the standard has +1 To Hit in the first round of close combat
  const bannerHit = !g.isMount && (a.status.roundsInCombat || 0) === 0 ? (Number(itemFlag(a, 'unitHitBonus')) || 0) : 0
  need = need - hitBonus + hitPen - reckless - bannerHit
  // spell modifiers to hit: the attacker's own (+) and any placed on the target to be hit (WAP Rulebook p.21-22, p.90-94)
  if (a.status.cursedHit && !g.isMount) need += 1 // (the Blessed Blade of Sunlord's curse, above)
  need = need - spellMod(game, a, 'toHit') - spellMod(game, a, 'toHitCombat') - spellMod(game, b, 'toHitAgainst') // (toHitCombat: close combat only — the Samisen of Oracular Vision, commandItems.js)
  // WAP Dogs of War p.5 (Hands of Karkora): attacks against the unit hit on 3+ or better, and its own models hit on 4+ or worse
  if (spellFlagOn(game, b, 'karkora')) need = Math.min(need, 3)
  if (spellFlagOn(game, a, 'karkora')) need = Math.max(need, 4)
  // a weapon that always hits on a set score (flag hitsOn: Lizard-bane, WAP Amazons: "always hits on a 2+"); an item making
  // close combat attacks at its bearer need natural 6s (flag enemyHitsOn6: Kaustubha, WAP Kingdoms of Ind)
  if (wf.hitsOn && !g.isMount) need = wf.hitsOn
  if (itemFlag(b, 'enemyHitsOn6', { personal: true })) need = 6
  // (Doom of Dol: the chosen knight hits and wounds its victim on 2+, no armour save)
  const doomed = !g.isMount && a.status.doomFoe != null && (a.status.doomFoe === b.id || a.status.doomFoe === duel?.unit?.id)
  if (doomed) need = 2
  // (a model wounded but not slain by the Whip of Agony this round hits only on 6s, WAP Dark Elves p.41: its debuff)
  if (!g.isMount && (a.status.debuffs || []).some(d => d.key === turnKey(game) && d.hitsOn6)) need = 6
  // tow: special-rules__beguiling-aura.md: a Leadership test first; failed, only natural 6s hit (knightland.js)
  // tow: magic-item__glamourweave.md: attacks at its wearer in the Combat phase — a Leadership test first; failed, only
  // natural 6s hit (the wearer: a lone character, or the character the attacks are directed at)
  const glam = !g.isMount && [b.troopType?.includes('Character') ? b : null, duel?.unit, duel?.model].some(x => x && (x.items || []).some(id => ITEM_EFFECTS[id]?.flags?.glamourweave)) // (magic-item__beguile.md: the same)
  const glamItem = glam ? [b, duel?.unit].filter(Boolean).flatMap(x => x.items || []).find(id => ITEM_EFFECTS[id]?.flags?.glamourweave) : null
  const charmed = (hasRule(b, 'Beguiling Aura') || glam) && beguiled(game, a, glamItem ? itemName(glamItem) : 'a Beguiling Aura') // (the Ruby Eye, WAP Araby p.30, uses the same test)
  // tow: the-combat-phase__roll-to-hit-combat.md: a natural 1 always fails, a natural 6 always hits
  // magic-item__the-seal-of-cliffmarch.md: a roll To Hit of 3+ always succeeds (not the mount's)
  const seal = !g.isMount && itemFlag(a, 'seal', { personal: true })
  const hitOk = d => charmed ? d === 6 : base0 <= 1 ? true : d === 6 || (d !== 1 && (d >= need || (seal && d >= 3))) // (WS 0 targets are hit automatically)
  // (flag strikerStrengthTest on the target: each model striking the bearer takes a Strength test or loses 1 Attack — the Cloak
  // of Constriction, WAP Daemons p.59; attacks at its unit's rank and file are not at her)
  if (!g.autoHits && !g.attackBack && !g.endless && itemFlag(duel?.unit || b, 'strikerStrengthTest', { personal: true }) && (duel ? !duel.model : alive(b).length === 1)) {
    const S0 = (g.isMount ? a.mount?.profile?.S : alive(a)[0]?.profile?.S) ?? 3; const d = rollDice(game.rng, g.n); const fails = d.filter(x => x !== 1 && (x === 6 || x > S0)).length
    say(game, 'roll', `${itemName(itemWith(duel?.unit || b, 'strikerStrengthTest'))}: ${g.n} model${g.n === 1 ? '' : 's'} striking test Strength ${S0}: [${d.join(' ')}] — ${fails} lose 1 Attack.`)
    if (fails) { n = Math.max(0, n - fails); if (!n) return 0 }
  }
  // (flag undeadTestLd on the target: each Undead model wishing to attack the bearer tests Leadership; failed, it may not attack
  // this round — the Eye Pendant, WAP Araby p.33)
  if (!g.autoHits && !g.attackBack && !g.endless && /Undead/.test(rulesOf(a).join(' ')) && itemFlag(duel?.unit || b, 'undeadTestLd', { personal: true }) && (duel ? !duel.model : alive(b).length === 1)) {
    const ld = leadershipFor(game, a).value; const t = Array.from({ length: g.n }, () => rollDice(game.rng, 2)); const fails = t.filter(x => x[0] + x[1] > ld).length
    say(game, 'roll', `${itemName(itemWith(duel?.unit || b, 'undeadTestLd'))}: ${g.n} Undead model${g.n === 1 ? '' : 's'} test Leadership ${ld} to attack: [${t.map(x => x.join('+')).join(' ')}] — ${fails} may not attack.`)
    if (fails) { if (fails >= g.n) return 0; g = { ...g, n: g.n - fails }; n = Math.min(n, g.n * g.attacks) }
  }
  // (g.autoHits: hits already scored, resolved here at another Strength — the Mace of Might's 6s, below)
  let dice = g.autoHits ? Array.from({ length: n }, () => 6) : rollDice(game.rng, n)
  // general-principles__re-rolls.md: no single dice is re-rolled more than once
  let rerolled = dice.map(() => false)
  const reroll = (which, why) => {
    if (g.autoHits) return
    const idx = dice.map((d, i) => i).filter(i => !rerolled[i] && which(dice[i]))
    if (!idx.length) return
    const again = rollDice(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; rerolled[i] = true })
    g = { ...g, label: g.label + `; ${idx.length} re-rolled (${why}) [${again.join(' ')}]` }
  }
  // spell re-rolls To Hit (WAP Rulebook p.92: Harmonic Convergence re-rolls 1s, Curse of the Midnight Wind re-rolls 6s)
  for (const rr of spellRerolls(game, a, 'toHit')) reroll(d => rr.test(d, hitOk(d)), rr.why)
  for (const rr of spellRerolls(game, b, 'toHitAgainst')) reroll(d => rr.test(d, hitOk(d)), rr.why) // WAP O&G p.9 (Kunnin' Beast Spirits): the attacker re-rolls its 6s against the target
  // Evil Sun Shinin' (spell__evil-sun-shinin.md): re-roll natural 1s To Hit, AP improved by 1
  const sun = inAura(game, 'evilSun', a)
  // War Cry! (special-rules__war-cry.md): re-roll natural 1s To Hit too
  if (sun || a.status.warCry) reroll(d => d === 1, `natural 1s, ${sun ? 'Evil Sun' : 'War Cry!'}`)
  // special-rules__prayers-of-founder.md, Hammer of Founder: natural 1s To Hit re-rolled in combat
  if (a.status.hammerOfSigmar) reroll(d => d === 1, 'natural 1s, Hammer of Founder')
  // special-rules__prayers-of-wolffather.md, Winter's Chill: attacks on the priest and its unit re-roll natural 6s To Hit
  if (b.status.wintersChill) reroll(d => d === 6, "natural 6s, Winter's Chill")
  if (sun) g = { ...g, ap: (g.ap || 0) - 1 }
  if (a.status.apBonus) g = { ...g, ap: (g.ap || 0) - a.status.apBonus } // Daemonic Vessel
  // tow: special-rules__hatred.md: re-roll failed To Hit rolls against a hated enemy in the first
  // round of combat (taken as the turn the combat began with a charge)
  // (whom it hates: hatred.js hates — Hatred (X); army hates hook, e.g. WAP Empire p.4 Crush the Weak)
  // (magic-item__the-soiled-tapestry.md: every enemy hates the unit carrying it)
  // (flag hatedBy { armies, rules }: those enemies hate the bearer and his unit — the Skull of the Unicorn Lord, WAP Beastmen
  // p.44: Wood Elves and Forest Spirits; the Old Bloodied Cloak, WAP Northland p.29: Lizardmen)
  const hatedBy = [b, ...joinedOf(b)].map(x => itemFlag(x, 'hatedBy', { personal: true })).find(Boolean)
  const hatesBearer = !!hatedBy && ((hatedBy.armies || []).includes(a.army) || (hatedBy.rules || []).some(r => hasRule(a, r)))
  const hated = !g.isMount && (hatesBearer || hates(rulesOf(a), b) || armyHooks.hates(game, a, { foe: b }) || itemFlag(b, 'soiled') || ((a.status.charged) && itemFlag(a, 'knightlyTemper', { personal: true })))
  // (special-rules__eternal-hatred.md: against High Elves, in every round — not its mount)
  // WAP Rulebook p.46 (Hatred): re-roll failed To Hit in the first round of the combat; a unit that gains Hatred in a later
  // round treats that round as its first
  const rc = a.status.roundsInCombat || 0
  a.status.hatredFirst ??= {}
  if (rc === 0) delete a.status.hatredFirst[b.id]
  if (hated && a.status.hatredFirst[b.id] == null) a.status.hatredFirst[b.id] = rc
  if (hated && (a.status.hatredFirst[b.id] === rc)) reroll(d => !hitOk(d), 'misses, Hatred')
  // WAP Rulebook p.47 (Always Strikes First / Last): a first-striker with higher Initiative than its enemy re-rolls failed To Hit;
  // a last-striker with lower Initiative re-rolls successful ones
  if (!g.isMount && !g.stomp) {
    const ik = initKind(g.init); const eb = alive(b)[0]?.profile?.I ?? 1
    const so = strikeOrder({ rules: ik.kind === 'first' ? ['Always Strikes First'] : ik.kind === 'last' ? ['Always Strikes Last'] : [], I: ik.I }, { rules: [], I: eb })
    if (so.aRerollsFailed) reroll(d => !hitOk(d), 'misses, Always Strikes First')
    if (so.aRerollsSuccessful) reroll(d => hitOk(d), 'hits, Always Strikes Last')
  }
  // magic items: Pearl Daggers, Da Akrit Axe re-roll failed rolls To Hit
  if (armyHooks.rerollHit(game, a, { foe: b, shooting: false }) && !g.isMount) reroll(d => !hitOk(d), 'misses, army rule') // per-army re-roll (registry)
  if (armyHooks.rerollHit1(game, a, { foe: b, shooting: false }) && !g.isMount) reroll(d => d === 1 && !hitOk(d), 'natural 1s, army rule') // per-army re-roll of 1s (registry), e.g. Killa Beat
  if (wf.rerollHit) reroll(d => !hitOk(d), `misses, ${itemName(g.itemId)}`)
  if (a.status.coinNow?.hit && !g.isMount) reroll(d => !hitOk(d), `misses, ${a.status.coinNow.hit}`)
  // magic-item__virtue-of-audacity.md: failed rolls To Hit re-rolled against an enemy of higher Weapon Skill
  if (!g.isMount && itemFlag(a, 'audacity', { personal: true }) && tWSb > g.ws) reroll(d => !hitOk(d), 'misses, Virtue of Audacity')
  // magic-item__virtue-of-noble-disdain.md, banner-of-honourable-warfare.md: in the first round, against an enemy
  // equipped with missile weapons, failed rolls To Hit re-rolled
  if (!g.isMount && itemFlag(a, 'honourable') && (a.status.charged || b.status.charged) && (b.kit?.ranged || []).length) reroll(d => !hitOk(d), 'misses, against a foe with missile weapons')
  // magic-item__virtue-of-confidence.md: in a challenge, failed rolls To Hit re-rolled
  if (duel && !duel.notChallenge && !g.isMount && itemFlag(a, 'confidence', { personal: true })) reroll(d => !hitOk(d), 'misses, Virtue of Confidence')
  // magic-item__backstabbers-blade.md: in the enemy's rear arc, failed rolls To Hit and To Wound are
  // re-rolled; in its flank arc, failed rolls To Wound
  const stabArc = wf.backstab ? b.engagedWith?.[(hostOf(game, a) || a).id] : null
  if (stabArc === 'rear') reroll(d => !hitOk(d), `misses, ${itemName(g.itemId)} in the rear`)
  // magic-item__crystal-ball.md: once a turn, a single roll To Hit (or To Wound) against a friendly character within
  // the bearer's Command range is re-rolled (on the first hit; a guess at when the player would use it)
  const ball = (b.troopType || []).includes('Character') && crystalBall(game, b)
  if (ball) {
    const i = dice.findIndex((d, k) => hitOk(d) && !rerolled[k])
    if (i >= 0) { ball.status.ballTurn = `${game.round}:${game.active}`; const r = rollDice(game.rng, 1)[0]; g = { ...g, label: g.label + `; a hit of ${dice[i]} re-rolled (${ball.name}'s Crystal Ball) [${r}]` }; dice[i] = r; rerolled[i] = true }
  }
  // magic-item__glittering-scales.md: once a turn the wearer's player makes the enemy re-roll a single roll To
  // Hit made against it (taken on the first hit; a guess at when the player would use it)
  if (itemFlag(b, 'glitterScales', { personal: true }) && b.status.scalesTurn !== `${game.round}:${game.active}`) {
    const i = dice.findIndex((d, k) => hitOk(d) && !rerolled[k])
    if (i >= 0) { b.status.scalesTurn = `${game.round}:${game.active}`; const r = rollDice(game.rng, 1)[0]; g = { ...g, label: g.label + `; a hit of ${dice[i]} re-rolled (Glittering Scales) [${r}]` }; dice[i] = r; rerolled[i] = true }
  }
  // tow: special-rules__silversteel-weapons.md: a single non-magical hand weapon, natural 1s To Hit re-rolled
  if (ithilmarWeapons(a) && !g.isMount && !g.itemId && /hand weapon/i.test(g.weapon || '') && !/additional|two hand/i.test(g.weapon || '') && dice.includes(1)) reroll(d => d === 1, 'Silversteel Weapons')
  // tow: special-rules__primal-fury.md: natural 1s To Hit re-rolled (beastmen.js)
  if (inPrimalFury(game, a) && dice.includes(1)) reroll(d => d === 1, 'Primal Fury')
  // tow: spell__jackals-incantation-of-cursed-blades.md, special-rules__soul-reaper.md: natural 1s To Hit re-rolled (tombkings.js)
  else if (!g.isMount && dice.includes(1) && ((game.effects || []).some(e => e.kind === 'jackal' && e.unitId === (hostOf(game, a) || a).id) || soulMarked(game, a, duel?.model ? duel.host : duel?.unit || b))) reroll(d => d === 1, soulMarked(game, a, duel?.unit || b) ? 'Soul Reaper' : "Jackal's Incantation")
  // tow: special-rules__ghostsight.md: failed To Hit rolls re-rolled against magic (beastmen.js)
  if (ghostsight(a, b, saveFor(b, {}))) reroll(d => !hitOk(d), 'Ghostsight')
  // tow: magic-item__armour-of-the-damned.md: successful rolls To Hit against its wearer re-rolled in combat
  if (itemFlag(b, 'damned', { personal: true })) reroll(hitOk, 'Armour of the Damned')
  // tow: magic-item__rune-of-the-dauntless.md: in a challenge, failed rolls To Hit re-rolled
  if (duel && itemFlag(a, 'dauntless', { personal: true })) reroll(d => !hitOk(d), 'Rune of the Dauntless')
  // tow: special-rules__mark-of-plague.md: attacks directed at it re-roll natural 6s To Hit (first: they must)
  // (special-rules__daemon-of-plague.md: the same against a Daemon of Plague — daemons.js)
  if ((nurgleFlies(b) || (!duel?.model && nurgleSixes(duel?.unit || b))) && dice.includes(6)) reroll(d => d === 6, 'Mark of Plague')
  // tow: magic-item__the-golden-shield.md: attacks directed at its bearer re-roll natural 6s To Hit
  if (itemFlag(b, 'goldenShield', { personal: true }) && dice.includes(6)) reroll(d => d === 6, 'the Golden Shield')
  // tow: magic-item__dragonhide-banner.md: its unit re-rolls natural 1s To Hit
  if (itemFlag(a, 'dragonhide') && dice.includes(1)) reroll(d => d === 1, 'the Dragonhide Banner')
  // tow: magic-item__grudge-rune.md: each Grudge Rune re-rolls a single natural 1 To Hit in the Combat phase
  if (wf.grudge) { let k = wf.grudge; reroll(d => d === 1 && k-- > 0, `Grudge Rune${wf.grudge > 1 ? 's' : ''}`) }
  // tow: special-rules__feint-and-dodge.md / the-wandering-duelists.md: once per game, successful rolls To Hit re-rolled (renegade.js)
  if (dice.some((d, k) => hitOk(d) && !rerolled[k]) && feintAndDodge(game, b)) reroll(hitOk, 'Feint & Dodge')
  // an item making enemies re-roll successful To Hit rolls against its bearer in close combat (flag enemyRerollHits:
  // WAP Araby p.28 Armour of the Sun, Northland p.30 Valkmira, Albion p.28 the Black Shield ...)
  if (!g.isMount && itemFlag(b, 'enemyRerollHits', { personal: true })) reroll(hitOk, `hits, ${itemName(itemWith(b, 'enemyRerollHits'))}`)
      // magic-item__spiteful-shield.md: each natural 1 To Hit (and To Wound, below) against its bearer in combat: a S4 hit
  // back on that attacker
  let spite = itemFlag(b, 'spiteful', { personal: true }) ? dice.filter(d => d === 1).length : 0
  // a weapon that re-rolls (WAP item effect 'reroll toHit'): failed rolls To Hit, at the point the dice are read
  if (wf.rerollHit) reroll(d => !hitOk(d), `misses, ${itemName(g.itemId)}`)
  // (a weapon re-rolling natural 1s To Hit, flag rerollHit1: the Sword of Virtue, WAP Knightland p.39)
  else if (wf.rerollHit1) reroll(d => d === 1, `natural 1s, ${itemName(g.itemId) || a.upgradeAttackFrom?.rerollHit1 || a.status.tempAttackFlags && 'an item used this turn' || 'its upgrade'}`)
  // (flag challengeRerollOnes: in a challenge, 1s To Hit, To Wound and on saves re-rolled — the Purifying Salt, WAP Nippon p.42)
  const salted = x => duel && !duel.notChallenge && itemFlag(x, 'challengeRerollOnes', { personal: true }) ? itemName(itemWith(x, 'challengeRerollOnes')) : null
  if (!g.isMount && salted(a)) reroll(d => d === 1, `natural 1s, ${salted(a)}`)
  if (!g.isMount && idolBlesses(game, a)) reroll(d => !hitOk(d), 'misses, the Great Idol')
  // (Sneaky Stabbin': into a flank or rear, failed rolls To Hit and To Wound are re-rolled)
  if (armyHooks.enemyRerollHit(game, b, { foe: a }) || itemFlag(b, 'forceHitReroll', { personal: true })) reroll(d => hitOk(d), `hits, forced by ${b.name}`)
  if (!g.isMount && sunBlesses(game, a)) reroll(d => d === 1, 'natural 1s, the Evil Sun')
  if (a.status.reroll6s) reroll(d => d === 6, `natural 6s, ${a.status.reroll6s}`)
  const stabbing = a.status.sneaky && ['left', 'right', 'rear'].includes(b.engagedWith?.[a.id])
  if (stabbing) reroll(d => !hitOk(d), "misses, Sneaky Stabbin'")
  let hits = dice.filter(hitOk).length
  // WAP Lizardmen p.3 (Predatory Fighter): each natural 6 To Hit in close combat is one more Attack, rolled To Hit as normal,
  // making no further ones (armies/lizardmen.js predatoryExtraAttacks); on a 5+ with the Mace of Ulumak (flag predatory5,
  // WAP Lizardmen). An item doing the same (flag extraAttackOn6: Floki's Old Bloodied Cloak, WAP Northland).
  if (!g.isMount && !g.stomp && !g.breath && !g.autoHits && (hasRule(a, 'Predatory Fighter') || itemFlag(a, 'extraAttackOn6', { personal: true }))) {
    const at = hasRule(a, 'Predatory Fighter') && (itemFlag(a, 'predatory5', { personal: true }) || predatoryThreshold(game, a) === 5) ? 5 : 6 // (5+ under a Primeval Roar too)
    const k = predatoryExtraAttacks(dice, at)
    if (k) { let ex = rollDice(game.rng, k); const ex0 = ex
      // (rolled To Hit as normal: the weapon's own re-rolls apply — failed rolls, or natural 1s)
      if (wf.rerollHit) ex = ex.map(d => hitOk(d) ? d : rollDice(game.rng, 1)[0]); else if (wf.rerollHit1) ex = ex.map(d => d === 1 ? rollDice(game.rng, 1)[0] : d)
      if (ex.some((d, i) => d !== ex0[i])) say(game, 'roll', `${a.name}: the extra Attacks' misses re-rolled (${itemName(g.itemId)}): [${ex0.join(' ')}] → [${ex.join(' ')}].`)
      const eh = ex.filter(hitOk).length; hits += eh; say(game, 'roll', `${a.name}: ${k} natural ${at === 5 ? '5s and ' : ''}6s To Hit — ${k} more Attack${k === 1 ? '' : 's'} (${hasRule(a, 'Predatory Fighter') ? 'Predatory Fighter' : itemName(itemWith(a, 'extraAttackOn6'))}): [${ex.join(' ')}] — ${eh} more hit${eh === 1 ? '' : 's'}.`) }
  }
  // WAP Rulebook p.95 (Dragon Blade): every successful roll To Hit with the weapon is multiplied into more hits
  const hitsRolled = hits
  // (flag ignoreFirstHit: the first hit its bearer suffers each Close Combat phase is ignored — the Buckler of the Red Rooster,
  // WAP Halflings p.25; a lone model or a duellist)
  { const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null
    if (v && hits > 0 && !g.sixPass && itemFlag(v, 'ignoreFirstHit', { personal: true }) && v.status.roosterKey !== turnKey(game)) { v.status.roosterKey = turnKey(game); hits -= 1; say(game, 'roll', `${v.name}'s ${itemName(itemWith(v, 'ignoreFirstHit'))}: the first hit this phase is ignored.`) } }
  // ATTACKS BACK, queued for the fight loop (runAttacksBack): each attack that misses the bearer (flag attackBackOnMiss:
  // the Blades of the Duellist, WAP Estalia p.33, "immediately"), each enemy hit on him (attackBackOnHit: the Armour of
  // Bearfather, WAP Frostland p.31, "after his enemies' attacks have been resolved"). An attack back makes none of its own.
  if (!g.attackBack && !g.sixPass) {
    const missed = dice.filter(d => !hitOk(d)).length
    if (missed && itemFlag(b, 'attackBackOnMiss', { personal: true })) (game.attackBacks ||= []).push({ by: b, at: a, n: missed, now: true, duel, why: `${itemName(itemWith(b, 'attackBackOnMiss'))}: ${missed} miss${missed === 1 ? '' : 'es'}` })
    if (hitsRolled && itemFlag(b, 'attackBackOnHit', { personal: true })) (game.attackBacks ||= []).push({ by: b, at: a, n: hitsRolled, now: false, duel, why: `${itemName(itemWith(b, 'attackBackOnHit'))}: ${hitsRolled} hit${hitsRolled === 1 ? '' : 's'} on him` })
  }
  // hits that wound automatically by their To Hit roll: duplicated dice (flag autoWoundDuplicates: the Impaler, WAP
  // Beastmen), a roll of the flag's score or more (autoWoundOnHit: the Blue Nightshade Dagger, WAP Amazons, 5+)
  const autoByRoll = g.autoHits ? 0 : wf.autoWoundDuplicates ? dice.filter(d => hitOk(d) && dice.filter(x => x === d).length > 1).length : wf.autoWoundOnHit ? dice.filter(d => hitOk(d) && d >= wf.autoWoundOnHit).length : 0
  // weapons that destroy magic weapons: each hit on a model with one, on the flag's score it is destroyed (breakWeaponOnHit:
  // the Morning Star of Fracasse, WAP Knightland, 4+; Thagi-az, WAP O&G, 4+; the Dimashquine Blade, WAP Araby, 5+); and an
  // item breaking the attacker's magic weapon for each hit it lands on the bearer (breakAttackerWeaponOnHit: Beast Hunter Duke's
  // Shield, WAP Knightland, 6)
  // weapons that destroy the magic items of a model they hit (a lone model or a duellist; one-use items already used and mounts
  // are not counted): all of them on a 6 (destroyAllOnHit: the Cobra Mace of Sun Mage-Lord, WAP Lizardmen p.34); one at random on
  // a 4+ (destroyOneOnHit: Destroyer, WAP Dark Elves p.37)
  if (hitsRolled && !g.isMount && !g.sixPass && (wf.destroyAllOnHit || wf.destroyOneOnHit)) {
    const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null
    const live = v ? [...new Set(v.items || [])].filter(id => itemLeft(v, id) > 0 && ITEMS[id] && !/mount/i.test(ITEMS[id].type || '')) : []
    if (live.length) {
      const need = wf.destroyAllOnHit || wf.destroyOneOnHit; const r = d6(game.rng)
      const lose = r < need ? [] : wf.destroyAllOnHit ? live : [live[Math.floor(game.rng() * live.length)]]
      say(game, 'roll', `${itemName(g.itemId)} hits ${v.name}, who carries magic items: D6 ${r}, needs ${need}+${lose.length ? ` — destroyed: ${lose.map(itemName).join(', ')}` : ''}.`)
      for (const id of lose) { for (let k = itemLeft(v, id); k > 0; k--) spendItem(v, id); v.wards = (v.wards || []).filter(x => x.item !== id) }
      if (lose.length) v.kit = null
    }
  }
  if (hitsRolled && !g.isMount && !g.sixPass) {
    const need = Number(wf.breakWeaponOnHit) || 0
    if (need && hasMagicWeapon(b)) { const r = rollDice(game.rng, hitsRolled); say(game, 'roll', `${itemName(g.itemId)} against ${b.name}'s magic weapon: [${r.join(' ')}], needs ${need}+.`); if (r.some(d => d >= need)) breakMagicWeapon(game, b, itemName(g.itemId)) }
    const back = Number(itemFlag(b, 'breakAttackerWeaponOnHit', { personal: true })) || 0
    if (back && g.itemId && hasMagicWeapon(a)) { const r = rollDice(game.rng, hitsRolled); const by = itemName(itemWith(b, 'breakAttackerWeaponOnHit')); say(game, 'roll', `${by}: ${hitsRolled} hit${hitsRolled === 1 ? '' : 's'} from a magic weapon: [${r.join(' ')}], needs ${back}+.`); if (r.some(d => d >= back)) breakMagicWeapon(game, a, by) }
  }
  // items that strike back at the attacker (the strength is the flag's value): each natural 1 To Hit against the bearer
  // (hitBackOn1: the Deathsword and the Cursed Blade, WAP Dark Elves, S4), each successful hit on him (hitBackOnHit: the
  // Armour of Grief, WAP Dark Elves, S5)
  { const s1 = Number(itemFlag(b, 'hitBackOn1', { personal: true })) || 0; const sh = Number(itemFlag(b, 'hitBackOnHit', { personal: true })) || 0
    const n1 = s1 ? dice.filter(d => d === 1).length : 0
    if (n1) { say(game, 'roll', `${b.name}'s ${itemName(itemWith(b, 'hitBackOn1'))}: ${n1} natural 1${n1 === 1 ? '' : 's'} To Hit — ${n1} Strength ${s1} hit${n1 === 1 ? '' : 's'} on ${a.name}.`); spellHits(game, a, n1, s1, 0, { label: `${itemName(itemWith(b, 'hitBackOn1'))}: ` }) }
    if (sh && hitsRolled && !g.sixPass) { say(game, 'roll', `${b.name}'s ${itemName(itemWith(b, 'hitBackOnHit'))}: ${hitsRolled} Strength ${sh} hit${hitsRolled === 1 ? '' : 's'} back on ${a.name}.`); spellHits(game, a, hitsRolled, sh, 0, { label: `${itemName(itemWith(b, 'hitBackOnHit'))}: ` }) } }
  if (wf.hitMultiply && hits) hits *= wf.hitMultiply
  // (WAP Empire p.44, Ball & Chain: each successful Hit is multiplied into D3 Hits, rolled per hit)
  let multD = null
  if (wf.hitMultiplyD && hits) { multD = rollDice(game.rng, hits).map(d => wf.hitMultiplyD === 3 ? Math.ceil(d / 2) : d); hits = multD.reduce((x, y) => x + y, 0) }
  // tow: magic-item__daemonsword.md: each natural 1 To Hit is a hit on the wielder's own unit (or the wielder)
  // tow: spell__accursed-mirror.md: natural 1s To Hit a S3 AP -1 hit on its own unit
  if (!g.isMount && dice.includes(1) && (game.effects || []).some(e => e.kind === 'accursedMirror' && e.unitId === (hostOf(game, a) || a).id)) { const ones = dice.filter(d => d === 1).length; const own = hostOf(game, a) || a; say(game, 'bad', `The Accursed Mirror: ${ones} natural 1${ones === 1 ? '' : 's'} — Strength 3 hits on ${own.name}.`); spellHits(game, own, ones, 3, -1, { label: 'Accursed Mirror: ' }) }
  if (wf.daemonsword && dice.includes(1)) { const ones = dice.filter(d => d === 1).length; const own = hostOf(game, a) || a; say(game, 'bad', `The Daemonsword turns: ${ones} hit${ones === 1 ? '' : 's'} on ${own.name}.`); impactResolve(game, a, own, ones, g.s, g.ap) }
  // WAP Rulebook p.49 (Poisoned Attacks): the model gets a +1 modifier to its To Wound rolls (every hit, not just
  // natural 6s as the known world had it); armour saves are modified by Strength as normal.
  // (a mount's Poisoned Attacks are the mount's alone: mountUp records them in a.mountRules)
  // (magic-item__mantle-of-the-damsel-elena.md: its bearer is immune to Poisoned Attacks)
  // (special-rules__mighty-constitution.md: Lion Captain is immune to Poisoned Attacks)
  const poisoned = !itemFlag(b, 'poisonImmune', { personal: true }) && !mightyConstitution(b) && !isImmuneTo(rulesOf(b), 'Poisoned Attacks') && hasRule(a, 'Poisoned Attacks') && (!a.mountRules?.includes('Poisoned Attacks') || g.isMount) && !g.itemId ? hits : 0
  const label = `Initiative ${I}: ${a.name} — ${g.label} (${g.weapon}), ${n} attack${n === 1 ? '' : 's'}`
  const hitMods = [afraidOfB && '-1, Fear', slimy && '-1, Slimy Shanks', mist && (wovenMist(game, b) ? '-1, Woven Mist' : '-1, the Light of Protection'), flies && '-1, Cloud of Flies', ash && '-1, the Storm of Ash', netted && '-1, an Annoyance of Netlings', collar && '-1, the Collar of Zorga', hitBonus && `+${hitBonus}, ${nominated ? 'the nominated enemy' : wf.hitBonusWhy || itemName(g.itemId)}`, bannerHit && `+${bannerHit}, first round, magic standard`, hitPen && `-${hitPen}, ${(b.items || []).filter(id => ITEM_EFFECTS[id]?.flags?.hitPenalty || (destPen && ITEM_EFFECTS[id]?.flags?.hitPenaltyVsDestruction)).map(itemName).join(' and ') || 'its upgrade'}`, tWSb > tWS && 'target WS +1, Big Red Raggedy Flag'].filter(Boolean)
  say(game, 'roll', `${label}. To Hit WS${g.ws} against WS${tWSb} need ${Math.max(2, Math.min(need, 6))}+${hitMods.length ? ` (${hitMods.join('; ')})` : ''}: [${dice.join(' ')}] — ${hitsRolled} hit${hitsRolled === 1 ? '' : 's'}${multD ? `, each multiplied into D3 (${multD.join(' ')}): ${hits} hits` : hits !== hitsRolled ? `, each multiplied into ${wf.hitMultiply} by ${itemName(g.itemId)}: ${hits} hits` : ''}.`)
  // a natural 6 To Hit resolved at another Strength (flag strengthOn6: the Mace of Might, WAP Dogs of War, 10): those hits
  // are taken out here and resolved by strike() as automatic hits at that Strength
  if (wf.strengthOn6 && !g.autoHits && g.side && !g.isMount) { const six = Math.min(hits, dice.filter(d => d === 6 && hitOk(d)).length); if (six) { hits -= six; g.side.six = { n: six, s: Number(wf.strengthOn6) }; say(game, 'roll', `${itemName(g.itemId)}: ${six} natural 6${six === 1 ? '' : 's'} To Hit — resolved at Strength ${wf.strengthOn6}.`) } }
  const spiteBack = () => { if (spite) { say(game, 'roll', `${b.name}'s Spiteful Shield bites back: ${spite} Strength 4 hit${spite === 1 ? '' : 's'} on ${a.name}.`); spellHits(game, a, spite, 4, 0, { label: 'Spiteful Shield: ' }); spite = 0 } }
  if (!hits) { spiteBack(); return 0 }
  // magic-item__hammer-of-righteousness.md: a Leadership test for each hit; failed, the hit wounds
  // automatically with no armour save (Ward and Regeneration as normal)
  let righteous = 0
  if (wf.ldTestHits) {
    const ld = leadershipFor(game, b).value
    const tests = Array.from({ length: hits }, () => rollDice(game.rng, 2))
    righteous = tests.filter(t => t[0] + t[1] > ld).length
    say(game, 'roll', `${itemName(g.itemId)}: ${b.name} tests Leadership ${ld} for each of ${hits} hit${hits === 1 ? '' : 's'}: [${tests.map(t => t.join('+')).join(' ')}] — ${righteous} failed (wounded automatically, no armour save).`)
    hits -= righteous
  }
  const righteousLost = righteous ? autoWounds(game, a, b, righteous, g, duel) : 0
  if (!hits) return righteousLost
  // magic-item__runeblade.md (2+), magic-item__meteor-hammer.md (3+): always wounds on that roll
  // (dwarfs.js: the Slayers and the Doomseeker always wound on a 4+)
  // (magic-item__master-rune-of-dragon-slaying.md: 2+ against a behemoth)
  // (flag skalf: the Master Rune of Black Hammer, WAP Dwarfs p.6 — 2+, but 3+ against a model in magic armour)
  const inMagicArmour = wf.skalf && [duel?.model ? null : (duel?.unit || b)].filter(Boolean).some(x => (x.items || []).some(id => ITEMS[id]?.type === 'armor' || RUNE[id]?.slot === 'armour'))
  // (the Rod of Corruption's Toughness test before any roll To Wound; Bishamonten's Might and Heartrender drain what they hit)
  { const rod = toughnessOrSlain(game, a, b, g, hits, duel)
    // (the models it slays are already gone: their Wounds count for the combat result, and a victim with none left leaves the table)
    if (rod.taken) {
      const v = duel ? (duel.model ? duel.host : duel.unit) : b
      v.status.woundsTaken = (v.status.woundsTaken || 0) + rod.taken
      if (game.combatBonus) game.combatBonus[a.side] += rod.taken
      if (isDead(v)) removeUnit(game, v, 'wiped out')
    }
    hits = rod.hits }
  onGearHits(game, a, b, g, hits, duel)
  overdriveBurn(game, a, g, dice)
  if ((g.rules || []).includes('Flaming Attacks')) hits = reflectFlames(game, a, b, hits, g.s) // (Torgrim's Circlet)
  if (!hits) return 0
  const wOn = Math.min(inMagicArmour ? 3 : (wf.woundOn || 7), woundsOnFour(a) || (!g.isMount && itemFlag(a, 'woundOnFour', { personal: true })) ? 4 : 7, wf.woundOnBehemoth && /Behemoth/.test((b.troopType || []).join(' ')) ? wf.woundOnBehemoth : 7)
  const woundOn = wOn < 7 ? wOn : null
  // (a spell's To Wound bonus lowers the score needed; WAP Rulebook p.90-94)
  const wn0 = Math.max(2, toWoundNeed(g.s, T) - spellMod(game, a, 'toWound') - armyHooks.toWound(game, a, { foe: b, shooting: false }) - woundBonus(game, b) - (wf.woundBonus || 0)) // (wf.woundBonus: a magic weapon's +N To Wound, itemEffects.js) // WAP Rulebook p.77: Bane Stone, +1 to wound against units within 6"
  const wn1 = woundOn ? Math.min(wn0 ?? 7, woundOn) : wn0
  // (flag enemyWoundPenalty on the target: close combat attacks at its bearer -1 To Wound — the Seal of Chath, WAP Albion;
  // the Crystal Cloak, WAP Frostland)
  // (a natural 6 always wounds, WAP Rulebook: the penalty never makes the need worse than 6+)
  const wn = doomed ? 2 : itemFlag(b, 'enemyWoundPenalty', { personal: true }) && wn1 < 6 ? wn1 + 1 : wn1
  // a weapon whose hits "Wound automatically" (WAP Empire p.49-55: the Founder Hammer and the Runeblades; item flag autoWound):
  // no roll To Wound is made; each hit is a wound (shown as 0 below, never a natural 1 or 6)
  const autoN = wf.autoWound ? hits : Math.min(hits, autoByRoll)
  let wd = [...Array.from({ length: autoN }, () => 0), ...rollDice(game.rng, hits - autoN)]
  let note = poisoned ? ` (Poisoned Attacks: +1 To Wound, WAP Rulebook p.49)` : ''
  const plus = i => (i < poisoned ? 1 : 0)
  // (magic-item__daemon-flesh.md: its bearer is never wounded on a roll of 2)
  const flesh = itemFlag(b, 'daemonFlesh', { personal: true })
  const wOk = (d, i) => (i < autoN && d === 0) || (d !== 1 && !(flesh && d === 2) && d + plus(i) >= wn)
  const wRer = wd.map(() => false)
  // tow: magic-item__deathcheater.md: once a game, a single successful roll To Wound against its bearer re-rolled
  if (itemFlag(b, 'deathcheater', { personal: true }) && !b.status.deathcheated) { const i = wd.findIndex((d, k) => wOk(d, k) && !(k < autoN && d === 0)); if (i >= 0) { b.status.deathcheated = true; const r = rollDice(game.rng, 1)[0]; say(game, 'roll', `${b.name} is a Deathcheater: a roll To Wound of ${wd[i]} re-rolled — ${r}.`); wd[i] = r; wRer[i] = true } }
  const rerollW = (which, why) => {
    // (an automatic wound has no roll To Wound, so there is nothing to re-roll: WAP Empire p.49)
    const idx = wd.map((d, i) => i).filter(i => !wRer[i] && !(i < autoN && wd[i] === 0) && which(wd[i], i))
    if (!idx.length) return
    const again = rollDice(game.rng, idx.length)
    idx.forEach((i, k) => { wd[i] = again[k]; wRer[i] = true })
    note += ` (${why}: ${idx.length} re-rolled [${again.join(' ')}])`
  }
  for (const rr of spellRerolls(game, a, 'toWound')) rerollW((d, i) => rr.test(d, wOk(d, i)), rr.why) // WAP Rulebook p.92
  for (const rr of spellRerolls(game, b, 'toWoundAgainst')) rerollW((d, i) => rr.test(d, wOk(d, i)), rr.why) // WAP O&G p.5 ('Ard as Nails): the attacker re-rolls its successful wounds against the target
  if (a.status.hammerOfSigmar) rerollW(d => d === 1, 'natural 1s, Hammer of Founder')
  if (a.status.coinNow?.wound && !g.isMount) rerollW((d, i) => !wOk(d, i), `failed, ${a.status.coinNow.wound}`)
  // WAP Rulebook p.44 (Flammable): a Flaming Attack may re-roll all its failed rolls To Wound
  if ((g.rules || []).includes('Flaming Attacks') && hasRule(b, 'Flammable')) rerollW((d, i) => !wOk(d, i), 'failed, Flammable')
  // magic-item__virtue-of-the-joust.md: failed rolls To Wound re-rolled when using a lance
  if (!g.isMount && itemFlag(a, 'joust', { personal: true }) && /lance/i.test(g.weapon || '')) rerollW((d, i) => !wOk(d, i), 'failed, Virtue of the Joust')
  // (special-rules__herdstones.md, Bestial Fury: Beastmen within 12" of their Herdstone re-roll natural 1s To Wound)
  if (!g.rerollWound1 && !g.isMount && armyHooks.rerollWound(game, a, { foe: b, shooting: false })) rerollW(d => d === 1, 'natural 1s, army rule') // per-army re-roll of 1s To Wound (registry), e.g. Violent Fury
  if (g.rerollWound1) rerollW(d => d === 1, `natural 1s, ${g.wrath ? 'Totem of Wrath' : g.weapon?.includes('Rage') ? 'the Axes of Rage' : hasRule(a, 'Choppas') && a.status.charged ? 'Choppas' : 'Tapestry of Founder\'s Triumph'}`)
  // magic-item__sword-of-justice.md: re-roll any failed rolls To Wound
  if (wf.rerollWound || (g.isMount ? a.mount?.rerollWound : (a.rerollWoundAll && !g.itemId)) || ((wf.grudgeRune || wf.nominateFoe) && !g.isMount && a.status.nominated != null && a.status.nominated === b.id)) rerollW((d, i) => !wOk(d, i), `failed, ${wf.rerollWound ? itemName(g.itemId) : g.isMount || a.rerollWoundAll ? 'its upgrade' : 'against the nominated enemy'}`)
  else if (wf.rerollWound1 && !g.rerollWound1) rerollW(d => d === 1, `natural 1s, ${itemName(g.itemId) || a.upgradeAttackFrom?.rerollWound1 || a.status.tempAttackFlags && 'an item used this turn' || 'its upgrade'}`) // (flag rerollWound1: the Sword of Virtue)
  // tow: magic-item__armour-of-the-ages.md: successful rolls To Wound against its wearer re-rolled
  else if ([b.troopType?.includes('Character') ? b : null, duel?.unit, duel?.model].some(x => x && itemFlag(x, 'ages', { personal: true }))) rerollW((d, i) => wOk(d, i), 'successful, the Armour of the Ages')
  // tow: special-rules__murderous.md: a single non-magical hand weapon, natural 1s To Wound re-rolled (darkelves.js)
  else if (murderous(a, g)) rerollW(d => d === 1, 'natural 1s, Murderous')
  // (attack flags rerollWoundMinT: failed rolls To Wound re-rolled against Toughness N or more — the Vampire Slayer, WAP Dwarfs
  // p.14; rerollWoundOnCharge: in a turn it charged — the Knights of the Righteous Spear, WAP Estalia p.21)
  if (!g.isMount && salted(a)) rerollW((d, i) => d === 1, `natural 1s, ${salted(a)}`)
  if (stabbing) rerollW((d, i) => !wOk(d, i), "failed, Sneaky Stabbin'")
  if (armyHooks.enemyRerollWound(game, b, { foe: a })) rerollW((d, i) => wOk(d, i), `wounds, forced by ${b.name}`)
  if (a.status.reroll6s) rerollW((d, i) => d === 6, `natural 6s, ${a.status.reroll6s}`)
  if ((wf.rerollWoundMinT && typeof T === 'number' && T >= wf.rerollWoundMinT) || (wf.rerollWoundOnCharge && a.status.charged)) rerollW((d, i) => !wOk(d, i), `failed, ${wf.rerollWoundMinT ? `Toughness ${wf.rerollWoundMinT} or more` : 'in a turn it charged'}`)
  // magic-item__beast-reaver.md: failed rolls To Wound re-rolled against Beastmen Brayherds
  if (wf.rerollWoundVs && b.army === wf.rerollWoundVs) rerollW((d, i) => !wOk(d, i), `failed, ${itemName(g.itemId)} against Beastmen`)
  // WAP Rulebook p.96 (Trickster's Helm): any successful roll To Wound against its wearer must be re-rolled
  if (!g.isMount && itemFlag(b, 'enemyRerollWounds', { personal: true })) rerollW((d, i) => wOk(d, i), `successful, ${itemName(itemWith(b, 'enemyRerollWounds'))}`)
  // magic-item__ironhide-talisman.md: rolls To Wound of a natural 6 against its bearer are re-rolled
  if (itemFlag(b, 'ironhide', { personal: true })) rerollW(d => d === 6, 'natural 6s, Ironhide Talisman')
  if (itemFlag(b, 'spiteful', { personal: true })) spite += wd.filter(d => d === 1).length
  spiteBack()
  if (stabArc === 'rear' || stabArc === 'left' || stabArc === 'right') rerollW((d, i) => !wOk(d, i), `failed, ${itemName(g.itemId)} in the ${stabArc === 'rear' ? 'rear' : 'flank'}`)
  // magic-item__flail-of-wrecks.md: a natural 1 To Wound in the Combat phase: -1 Initiative for the rest of the game
  if (wf.flailWrecks && wd.includes(1)) { for (const m of a.models) m.profile = { ...m.profile, I: Math.max(1, (m.profile.I ?? 1) - 1) }; say(game, 'bad', `${a.name} rolled a natural 1 To Wound with the ${itemName(g.itemId)}: -1 Initiative for the rest of the game.`) }
  const wounds = wd.filter((d, i) => wOk(d, i))
  // tow: special-rules__killing-blow.md: a natural 6 To Wound in combat against infantry or
  // cavalry allows no armour or Regeneration save and takes all the model's Wounds
  // magic-item__jade-amulet.md, armour-of-fortune.md: immune to Killing Blow (saved as usual, one Wound)
  const kbImmune = itemFlag(b, 'kbImmune', { personal: true }) || (itemFlag(b, 'anointed', { personal: true }) && !!blessingWard(game, b, 0))
  // tow: special-rules__monster-slayer.md: the same against monsters (no armour or Regeneration save, all its Wounds)
  const monster = /Monstrous Creature|Behemoth/.test((b.troopType || []).join(' ')) || b.category === 'monster'
  // magic-item__virtue-of-heroism.md: unless using a magic weapon, Killing Blow and Monster Slayer
  const heroic = !g.isMount && !g.itemId && itemFlag(a, 'heroism', { personal: true })
  const slayer = (heroic || hasRule(a, 'Monster Slayer') || (g.rules || []).includes('Monster Slayer')) && monster
  // WAP Rulebook p.49 (Killing Blow): a natural 6 To Wound slays Infantry, Cavalry and War Beasts outright; against any
  // other troop type it is one Wound with no armour or Regeneration save. p.47 (Heroic Killing Blow): works on every
  // troop type except Swarms.
  const heroicKB = hasRule(a, 'Heroic Killing Blow') || (g.rules || []).includes('Heroic Killing Blow')
  const hasKB = (heroic || heroicKB || hasRule(a, 'Killing Blow') || (g.rules || []).includes('Killing Blow')) && !kbImmune
  const ttB = troopType(b).name
  const kbFull = slayer || (hasKB && killingBlowRule({ heroic: heroicKB, troopType: ttB, woundRoll: 6 }).slain) // the table is specialRules.js killingBlow
  const kb = hasKB || slayer
  // (Killing Blow on a 5+ as well: a weapon or bearer with the killingBlow5 flag, e.g. WAP Dark Elves p.43 the First Draich)
  const kb5 = !!(wf.killingBlow5 || (!g.isMount && itemFlag(a, 'killingBlow5', { personal: true })))
  let killing = kb ? wounds.filter(d => d === 6 || (kb5 && d === 5)).length : 0
  const killingRolled = killing
  const baneN = g.bane ? Number((g.bane.match(/\((\d+)/) || [])[1] || 1) : 0
  const sixes = baneN ? wounds.filter(d => d === 6).length : 0
  if (wf.autoWound) say(game, 'roll', `${itemName(g.itemId)}: ${hits} hit${hits === 1 ? '' : 's'} wound automatically (no roll To Wound).`)
  else say(game, 'roll', `To Wound S${g.s} against T${T} need ${wn}+: [${wd.join(' ')}]${autoN ? ` (${autoN} hit${autoN === 1 ? '' : 's'} wound${autoN === 1 ? 's' : ''} automatically by the To Hit roll, ${itemName(g.itemId)}, shown as 0)` : ''}${note} — ${wounds.length} wound${wounds.length === 1 ? '' : 's'}${sixes ? ` (${sixes} natural 6, Armour Bane ${baneN})` : ''}.`)
  // a lone victim hit but not wounded loses 1 Attack this turn (flag hitNoWoundLosesAttack: the Lash of Claws, WAP Wood Elves p.42)
  if (!wounds.length && wf.hitNoWoundLosesAttack && !g.isMount && !duel?.model) { const v = duel ? duel.unit : alive(b).length === 1 ? b : null; if (v) { addDebuff(game, v, { late: true, lateAttacks: -1 }); say(game, 'roll', `${v.name} is hit but not wounded by ${itemName(g.itemId)}: 1 Attack less this turn.`) } }
  if (!wounds.length) return 0
  // saves: the shield is not used with a two-handed weapon; Parry for infantry with hand weapon and shield
  // (a champion in a challenge saves with its own magic armour and talismans: damage.js champView)
  const bs = duel?.model?.role === 'champion' && b.champItems?.length ? champView(b) : b
  // a Motley Crew defender: the weapon of the majority of its models (special-rules__motley-crew.md p.174, Different Armour)
  const kitCount = new Map()
  if (b.motley) for (const m of alive(b).filter(m => m.role === 'rank')) kitCount.set(m.kit || '', (kitCount.get(m.kit || '') || 0) + 1)
  const majorityKit = [...kitCount.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] || null
  const bw = meleeWeaponOfKit(bs, majorityKit, { charged: !!b.status.charged })
  // WAP Rulebook p.45 (Magical Attacks) and p.48 (Ethereal: its own attacks are Magical Attacks)
  const magicalAtt = attackIsMagical({ rules: [...(g.rules || []), ...(hasRule(a, 'Magical Attacks') ? ['Magical Attacks'] : []), ...(hasRule(a, 'Ethereal') ? etherealRules() : [])] })
  // (flag mundaneAll: the enemy's magic items lose their magic, armour counting as mundane armour — the Sword of Westmarch,
  // WAP Knightland; the Star-stone Mace, WAP Lizardmen)
  const stripped = !g.isMount && itemFlag(a, 'mundaneAll', { personal: true }) && (bs.items || []).length
  const sv = saveFor(stripped ? { ...bs, items: (bs.items || []).filter(id => ITEM_EFFECTS[id]?.armour), wards: [] } : bs, { phase: 'combat', arc: ({ left: 'flank', right: 'flank', rear: 'rear' })[b.engagedWith?.[a.id]] || 'front', attacker: a, attackInit: g.init, twoHanded: bw.twoHanded, magical: magicalAtt, flaming: (g.rules || []).includes('Flaming Attacks'), strength: g.s, fearsome: hasRule(a, 'Fear') || hasRule(a, 'Terror') })
  // WAP Rulebook p.43 (Lightning Attacks): ignores armour saves of every kind except Natural Armour
  if ((g.rules || []).includes('Lightning Attacks')) { const nat = armourWorn(bs).natural; sv.armour = nat ? 7 - nat : 7; sv.armourText = nat ? `Lightning Attacks: Natural Armour only` : 'Lightning Attacks: no armour save' }
  let av = sv.armour
  // tow: magic-item__master-rune-of-the-mad-smith.md: no armour save (runes.js)
  // WAP Rulebook p.45 (Ignores Armour Saves): a weapon with the rule allows no armour save (Ward saves as normal) — read from
  // the attack's rules as well as the noArmour flag (until now only the flag was read: every magic weapon printing the rule
  // still allowed armour saves)
  if ((g.rules || []).includes('Ignores Armour Saves') || doomed) wf = { ...wf, noArmour: true }
  // (weapon flag noMundaneArmour: non-magical armour saves cannot be taken against its wounds — the Blade of Bel-Korhadris, WAP
  // High Elves p.45; read as: no armour save unless the model struck wears magic armour, whose save stands)
  // (the model struck: a duellist champion's own items are on champView(b), bs below; a mundane suit worn with a magic shield
  // keeps its whole save — the engine does not split the armour value by source)
  if (wf.noMundaneArmour && !wf.noArmour && ![duel?.model ? (b.champItems?.length ? { items: b.champItems } : null) : (duel?.unit || b)].filter(Boolean).some(x => (x.items || []).some(id => ITEMS[id]?.type === 'armor' || RUNE[id]?.slot === 'armour'))) { wf = { ...wf, noArmour: true }; say(game, 'roll', `${itemName(g.itemId)}: ${b.name} wears no magic armour — no armour save.`) }
  // (flag armourAlways: its armour save may be taken even against mundane attacks that allow none — the Armour of Golden
  // Magnificence, WAP Desert Dead p.31; not against a magic weapon or Magical Attacks)
  if (wf.noArmour && itemFlag(bs, 'armourAlways', { personal: true }) && !g.itemId && !magicalAtt) { wf = { ...wf, noArmour: false }; say(game, 'roll', `${b.name}'s ${itemName(itemWith(bs, 'armourAlways'))}: its armour save stands against a mundane attack.`) }
  if (wf.noArmour) av = 7
  // tow: magic-item__sword-of-ruin.md: no Ward or Regeneration save either
  if (wf.ruin) { sv.ward = null; sv.wardNoRegen = null; sv.noWards = true }
  // tow: magic-item__blade-of-revered-waterlord.md: no Ward save (Regeneration as normal)
  if (wf.noWard || (!g.isMount && itemFlag(a, 'noWardAll', { personal: true }))) { sv.ward = null; sv.wardNoRegen = null; sv.noWards = true }
  // tow: magic-item__rune-of-banishment.md: no Ward save for a Warp-spawned model
  if (wf.noWardWarp && hasRule(b, 'Warp-spawned')) { sv.ward = null; sv.wardNoRegen = null; sv.noWards = true }
  // WAP Rulebook p.45 (Parry) and p.58-59 (shield and buckler carry Parry (6+), only with a hand weapon): a Ward save in
  // close combat, not against flank or rear attacks, automatic hits, attacks at +3 Strength or more over the model's own,
  // or by mounted models. It joins the other ward saves (never better than 4+ combined, p.28).
  const ownS = alive(b)[0]?.profile.S ?? 3
  // Parry comes from a shield or buckler used with a hand weapon (p.58-59), from the weapon itself (two hand weapons, p.57:
  // Parry (6+)) and from a special rule an item or upgrade gives (Parry (X+), p.45: "cumulative with other sources of Parry",
  // so each source joins the ward saves). It is not used against attacks that hit automatically (g.autoHits).
  const parryVals = [...(!!(bs.kit?.shield || bs.kit?.buckler) && (/^(rune:)?hand weapon$/.test(bw.key) || (bw.magic && !bw.twoHanded && (!bw.base || bw.base === 'hand weapon'))) ? [6] : []), ...[...(bw.rules || []), ...rulesOf(bs)].map(r => /^Parry \((\d)\+\)$/.exec(r)?.[1]).filter(Boolean).map(Number)]
  const parry = parryVals.length > 0 && !g.autoHits && !bs.mount && !/Chariot|Monster/.test((b.troopType || []).join(' ')) && (!b.engagedWith?.[a.id] || b.engagedWith[a.id] === 'front') && g.s < ownS + 3
  // (flag noParry: no Parry save against the weapon — Guard-breaker, WAP Nippon)
  if (parry && !wf.ruin && !wf.noWard && !wf.noParry) {
    const pText = parryVals.map(v => `Parry (${v}+)`).join(' + ')
    const pw = wardSaveNeed([...parryVals, ...(sv.ward ? [sv.ward] : [])]).need
    if (!sv.ward || pw < sv.ward) { sv.ward = pw; sv.wardText = [sv.wardText, pText].filter(Boolean).join(' + ') }
    // Killing Blow removes armour and Regeneration only (p.45), so Parry counts against it too
    const pk = wardSaveNeed([...parryVals, ...(sv.wardNoRegen ? [sv.wardNoRegen] : [])]).need
    if (!sv.wardNoRegen || pk < sv.wardNoRegen) sv.wardNoRegen = pk
  }
  // (flag challengeWard: a Ward save only in a challenge — the Key to the Eternity Chamber, WAP Lizardmen p.37)
  const keyWard = duel && !duel.notChallenge && !wf.noWard && !wf.ruin ? Number(itemFlag(bs, 'challengeWard', { personal: true })) || 0 : 0
  if (keyWard) {
    sv.ward = wardSaveNeed([keyWard, ...(sv.ward ? [sv.ward] : [])]).need
    sv.wardText = [sv.wardText, itemName(itemWith(bs, 'challengeWard'))].filter(Boolean).join(' + ')
    sv.wardNoRegen = wardSaveNeed([keyWard, ...(sv.wardNoRegen ? [sv.wardNoRegen] : [])]).need
  }
  let killedByBlow = 0
  if (killing) {
    say(game, 'roll', `${killing} ${slayer ? 'MONSTER SLAYING BLOW' : 'KILLING BLOW'}${killing === 1 ? '' : 'S'} (natural 6 To Wound): no armour or Regeneration save.`)
    // WAP Rulebook p.45: Regeneration cannot be used against a Killing Blow, so only the ward saves without it count
    if (sv.wardNoRegen) {
      const kd = rollDice(game.rng, killing)
      const ks = kd.filter(d => d >= sv.wardNoRegen).length
      say(game, 'roll', `${b.name} Ward save ${sv.wardNoRegen}+${sv.wardText ? ` (${sv.wardText})` : ''} against the Killing Blow${killing === 1 ? '' : 's'}: [${kd.join(' ')}] — ${ks} saved.`)
      killing -= ks
    }
  }
  if (killing && !kbFull) {
    // one Wound each, no armour or Regeneration save (Ward saves were taken above)
    if (duel?.model) { const lose = Math.min(duel.model.wounds, killing); duel.model.wounds -= lose; duel.host.status.woundsTaken = (duel.host.status.woundsTaken || 0) + lose; killedByBlow = lose; say(game, 'bad', `${duel.name} loses ${lose} Wound${lose === 1 ? '' : 's'} to the Killing Blow${duel.model.wounds <= 0 ? ' and falls' : ''}.`); if (isDead(duel.host)) removeUnit(game, duel.host, 'wiped out') } else {
      const dw = duel ? duel.unit : b
      const had = dw.models.reduce((x, m) => x + Math.max(0, m.wounds), 0)
      applyWounds(game, dw, killing, 'Killing Blow, one Wound')
      killedByBlow = killing
      if (!duel) killing = Math.min(killing, had)
    }
  } else if (killing) {
    if (duel) {
      const m = duel.model || alive(duel.unit)[0]
      killedByBlow = m ? m.wounds : 0
      // WAP Rulebook p.65 (Overkill): each further Killing Blow scores the slain character's Wounds again
      if (!duel.notChallenge && killing > 1) duel.overkill = (duel.overkill || 0) + (killing - 1) * (m ? (m.startW ?? m.profile?.W ?? killedByBlow) : killedByBlow) // each extra blow scores the character's profile Wounds, not what it had left
      if (m) { if (duel.model) { m.wounds = 0; duel.host.status.woundsTaken = (duel.host.status.woundsTaken || 0) + killedByBlow; say(game, 'bad', `${duel.name} is slain.`); if (isDead(duel.host)) removeUnit(game, duel.host, 'wiped out') } else applyWounds(game, duel.unit, killedByBlow, 'Killing Blow') }
    } else killing = applyMultipleWounds(game, b, Array(killing).fill(99), 'Killing Blow') // scores the Wounds the slain models had left (p.49)
  }
  const rest = wounds.length - killingRolled
  if (!rest) return (duel ? killedByBlow : killing) + righteousLost
  // magic-item__dragonhide-cloak.md: the AP of a non-magical weapon used against its wearer is reduced by 2
  if (itemFlag(bs, 'dragonhide', { personal: true }) && !g.itemId && g.ap) g = { ...g, ap: Math.min(0, g.ap + 2) }
  // tow: special-rules__cleaving-blow.md: a natural 6 To Wound in combat against regular or heavy infantry, light or
  // heavy cavalry or war beasts — no armour or Regeneration save; magic-item__the-brass-cleaver.md: on a 6, no save at all
  const cleaveTroop = /^Infantry|Cavalry|War Beast/.test((b.troopType || []).join(' '))
  const cleaveN = (hasRule(a, 'Cleaving Blow') && cleaveTroop) || wf.brassCleaver ? Math.max(0, wounds.filter(d => d === 6).length - killingRolled) : 0
  if (cleaveN) say(game, 'roll', `${cleaveN} ${wf.brassCleaver ? 'blow' : 'CLEAVING BLOW'}${cleaveN === 1 ? '' : 'S'} (natural 6 To Wound): no armour${wf.brassCleaver ? ', Ward' : ''} or Regeneration save.`)
  const okS = (d, i) => { if (i < cleaveN) return false; const needS = wf.noArmour ? 7 : armourNeed(sv, g.s, armourPiercingOf(g.rules) + (i < sixes ? baneN : 0)); return d !== 1 && needS <= 6 && d >= needS } // WAP Rulebook p.27-28, p.46
  const rr = itemSaveRerolls(game, bs, 'armour', rollDice(game.rng, rest), okS, { rerollOnes: salted(bs) })
  let sd = rr.dice
  // tow: magic-item__daiths-reaper.md: successful Armour Save rolls against its wounds must be re-rolled
  // (flag rerollSavedArmour, the same for other weapons: the Rune Axe of Warfather, WAP Dwarfs; the Dagger of Truth, WAP Araby)
  if ((wf.daith || wf.rerollSavedArmour) && sd.some((d, i) => okS(d, i))) { const was = sd; sd = sd.map((d, i) => okS(d, i) ? rollDice(game.rng, 1)[0] : d); rr.note = `${rr.note || ''}; saves re-rolled (${wf.daith ? 'Daith\'s Reaper' : itemName(g.itemId)}) [${was.join(' ')}] → [${sd.join(' ')}]` }
  let unsaved = 0
  sd.forEach((d, i) => { if (!okS(d, i)) unsaved++ })
  // (flag hitBackOnSave: each successful armour save in close combat, a hit at that strength on the striker — the Hexstone
  // Armour, WAP Ratmen, S5)
  // (flag crPerSave: each successful armour save in close combat, +1 combat result that round — Sunset Defender, WAP Nippon p.37)
  if (rest - unsaved > 0 && itemFlag(bs, 'crPerSave', { personal: true }) && game.combatBonus) { game.combatBonus[b.side] += rest - unsaved; say(game, 'roll', `${b.name}'s ${itemName(itemWith(bs, 'crPerSave'))}: ${rest - unsaved} armour save${rest - unsaved === 1 ? '' : 's'} — +${rest - unsaved} combat result.`) }
  { const sv5 = Number(itemFlag(bs, 'hitBackOnSave', { personal: true })) || 0; const saved = rest - unsaved
    if (sv5 && saved > 0) { say(game, 'roll', `${b.name}'s ${itemName(itemWith(bs, 'hitBackOnSave'))}: ${saved} save${saved === 1 ? '' : 's'} — ${saved} Strength ${sv5} hit${saved === 1 ? '' : 's'} on ${a.name}.`); spellHits(game, a, saved, sv5, 0, { label: `${itemName(itemWith(bs, 'hitBackOnSave'))}: ` }) } }
  say(game, 'roll', `${b.name} Armour Save ${wf.noArmour ? 'none' : armourNeed(sv, g.s, armourPiercingOf(g.rules)) + '+'} (armour value ${av}+, Strength ${g.s} modifier -${strengthSaveMod(g.s)}; ${sv.armourText}${parry ? ' + Parry' : ''}${bw.twoHanded && b.kit?.shield ? ', no shield with a two-handed weapon' : ''})${armourPiercingOf(g.rules) ? `, Armour Piercing (${armourPiercingOf(g.rules)})` : ''}: [${sd.join(' ')}]${rr.note} — ${rest - unsaved} saved, ${unsaved} unsaved.`)
  // a Ward save after a failed armour save (the-shooting-phase__more-than-one-save.md)
  unsaved -= charmedWard(game, bs, unsaved, sv)
  // (the Brass Cleaver's 6s allow no Ward save)
  const wardPool = wf.brassCleaver ? unsaved - cleaveN : unsaved
  if (wardPool > 0 && sv.ward) {
    const wr = itemSaveRerolls(game, bs, 'ward', rollDice(game.rng, wardPool), d => d >= sv.ward, { dodge: sv.dodge, rerollOnes: salted(bs) })
    // (flag challengeRerollParry: failed Parry saves re-rolled in a challenge — the Headband of the Second Sun, WAP Nippon p.43;
    // when the Ward rolled is Parry alone)
    if (duel && !duel.notChallenge && parry && /^Parry \(\d\+\)( \+ Parry \(\d\+\))*$/.test(sv.wardText || '') && itemFlag(bs, 'challengeRerollParry', { personal: true })) {
      const idx = wr.dice.map((d, i) => i).filter(i => wr.dice[i] < sv.ward && !wr.done?.[i])
      if (idx.length) { const again = rollDice(game.rng, idx.length); idx.forEach((i, k) => { wr.dice[i] = again[k] }); wr.note = `${wr.note || ''}; ${idx.length} failed Parry re-rolled (${itemName(itemWith(bs, 'challengeRerollParry'))}) [${again.join(' ')}]` }
    }
    // (magic-item__spangleshard.md: a natural 1 destroys it)
    if (wr.dice.includes(1) && itemLeft(bs, 'spangleshard') > 0 && sv.wardText === 'Spangleshard') { spendItem(bs, 'spangleshard'); bs.wards = (bs.wards || []).filter(x => x.item !== 'spangleshard'); say(game, 'bad', `${b.name}'s Spangleshard shatters on a natural 1.`) }
    // (weapon flag rerollEnemyParry: successful Parry or Dodge saves against it re-rolled — the Nameless Blades, WAP Nippon p.43;
    // when the Ward rolled is Parry or a Dodge alone)
    if (wf.rerollEnemyParry && ((sv.dodge && /^[^+]*$/.test(sv.wardText || '')) || (parry && /^Parry \(\d\+\)( \+ Parry \(\d\+\))*$/.test(sv.wardText || ''))) && wr.dice.some((d, i) => d >= sv.ward && !wr.done?.[i])) { const was = [...wr.dice]; wr.dice = wr.dice.map((d, i) => d >= sv.ward && !wr.done?.[i] ? rollDice(game.rng, 1)[0] : d); wr.note = `${wr.note || ''}; successful saves re-rolled (${itemName(g.itemId)}) [${was.join(' ')}] → [${wr.dice.join(' ')}]` }
    const ws = wr.dice.filter(d => d >= sv.ward).length
    say(game, 'roll', `${b.name} Ward save ${sv.ward}+${sv.wardText ? ` (${sv.wardText})` : ''}: [${wr.dice.join(' ')}]${wr.note} — ${ws} saved.`)
    unsaved -= ws
    // (flag hitBackOnWardFail: each failed Ward save in close combat, a hit at the flag's Strength on the striker — the
    // Hellshard Amulet, WAP Chaos Dwarfs p.40, S2)
    const wf2 = Number(itemFlag(bs, 'hitBackOnWardFail', { personal: true })) || 0
    if (wf2 && wardPool - ws > 0) { const k = wardPool - ws; say(game, 'roll', `${b.name}'s ${itemName(itemWith(bs, 'hitBackOnWardFail'))}: ${k} failed Ward save${k === 1 ? '' : 's'} — ${k} Strength ${wf2} hit${k === 1 ? '' : 's'} on ${a.name}.`); spellHits(game, a, k, wf2, 0, { label: `${itemName(itemWith(bs, 'hitBackOnWardFail'))}: ` }) }
    // (flag attackBackOnParry: each successful Parry, an attack back — the Blade of the Two Moons, WAP Cathay p.45;
    // counted when the ward rolled was Parry alone)
    if (ws && parry && !g.attackBack && /^Parry \(\d\+\)( \+ Parry \(\d\+\))*$/.test(sv.wardText || '') && itemFlag(bs, 'attackBackOnParry', { personal: true })) (game.attackBacks ||= []).push({ by: b, at: a, n: ws, now: true, duel, why: `${itemName(itemWith(bs, 'attackBackOnParry'))}: ${ws} parried` })
  }
  // Regeneration is a ward save in WAP and is already inside sv.ward (WAP Rulebook p.45), so nothing is rolled separately
  const regenSaved = 0
  // a model wounded by the weapon makes no attacks this turn (flag woundedNoAttacks: Biting Wind, WAP Nippon p.44) — a lone
  // model or a duellist: in a unit, the wounded models are those removed
  if (unsaved && wf.woundedNoAttacks && !g.isMount) { const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null; if (v) { addDebuff(game, v, { noAttacks: true, late: true }); say(game, 'roll', `${v.name} is wounded by ${itemName(g.itemId)}: no attacks this turn.`) } }
  // (weapon flag ldMinusOnWound: the unit wounded suffers -N Leadership for the rest of the player turn — the Whip of Domination,
  // WAP Ratmen p.53, -2)
  // (weapon flag woundedHitsOn6: a model wounded but not slain by it must roll 6s To Hit that round — the Whip of Agony, WAP Dark
  // Elves p.41; a lone model or a duellist)
  if (unsaved && wf.woundedHitsOn6 && !g.isMount) { const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null; if (v && !isDead(v)) { addDebuff(game, v, { late: true, hitsOn6: true }); say(game, 'roll', `${v.name} is overcome with pain (${g.weapon}): it hits only on 6s this round.`) } }
  // (weapon flag cursesLoneHit: a lone model suffering an unsaved Wound from it is -1 To Hit, shooting and close combat, for
  // the rest of the game — the Blessed Blade of Sunlord, WAP Desert Dead p.31)
  if (unsaved && wf.cursesLoneHit && !g.isMount) { const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null; if (v && !v.status.cursedHit) { v.status.cursedHit = itemName(g.itemId); say(game, 'roll', `${v.name} is cursed by ${itemName(g.itemId)}: -1 To Hit for the rest of the game.`) } }
  // (weapon flag breakArmourOnWound: a victim suffering an unsaved Wound loses its magic armour for the game — Klad Brakak,
  // WAP Dwarfs p.43; flag wizardLevelOnWound: a Wizard wounded, 4+ he loses a Wizard level — Destroyer, WAP Dark Elves p.37)
  if (unsaved && !g.isMount && (wf.breakArmourOnWound || wf.wizardLevelOnWound)) {
    const v = duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null
    if (v && wf.breakArmourOnWound) { const arm = [...new Set(v.items || [])].filter(id => itemLeft(v, id) > 0 && (ITEMS[id]?.type === 'armor' || RUNE[id]?.slot === 'armour')); if (arm.length) { for (const id of arm) { for (let k = itemLeft(v, id); k > 0; k--) spendItem(v, id); v.wards = (v.wards || []).filter(x => x.item !== id) } v.kit = null; say(game, 'bad', `${itemName(g.itemId)}: ${v.name}'s magic armour is destroyed (${arm.map(itemName).join(', ')}).`) } }
    if (v && wf.wizardLevelOnWound && (v.wizard?.level || 0) > 0) { const r = d6(game.rng); say(game, 'roll', `${itemName(g.itemId)} wounds the Wizard ${v.name}: D6 ${r}${r >= 4 ? ' — he loses a Wizard level' : ''}.`); if (r >= 4) { v.wizard.level -= 1; v.special = new Set([...v.special].filter(x => !/^Level \d Wizard$/.test(x))); if (v.wizard.level) v.special.add(`Level ${v.wizard.level} Wizard`); const sp = v.wizard.spells || []; if (sp.length) { const lost = sp[Math.floor(game.rng() * sp.length)]; v.wizard.spells = sp.filter(x => x !== lost); say(game, 'bad', `${v.name} is now Level ${v.wizard.level} and forgets a spell at random (WAP Rulebook p.20): ${lost}.`) } } }
  }
  if (unsaved && wf.ldMinusOnWound && !g.isMount) { const v = duel ? duel.host : b; if (v.status.whipped !== turnKey(game)) { v.status.whipped = turnKey(game); addEffect(game, { kind: 'itemLd', side: a.side, unitId: v.id, until: 'endOfTurn', revert: statModFor(game, v, ['Ld'], -wf.ldMinusOnWound) }); say(game, 'roll', `${v.name}: -${wf.ldMinusOnWound} Leadership for the rest of the turn (${itemName(g.itemId)}).`) } }
  if (!unsaved) return duel ? killedByBlow : killing
  // a weapon whose victims test or suffer more Wounds (flag woundTest { stat, per, extra, ias }): the Witstealer Sword, WAP
  // Daemons (a model wounded: Initiative test or another Wound, Ignores Armour Saves); the Blade of Corruption, WAP Ratmen
  // (each Wound: Toughness test or another, no saves); the Shard Blade, WAP Frostland (a model wounded: Toughness test or D3
  // more, no saves). Only a model of more than one Wound can suffer them (a slain model has none left to lose).
  if (wf.woundTest && !g.isMount && (target.profile?.W ?? 1) > 1) {
    const t = wf.woundTest
    const tests = t.per === 'wound' ? unsaved : 1
    const val = target.profile?.[t.stat] ?? 3
    const dice = rollDice(game.rng, tests)
    const fails = dice.filter(d => d !== 1 && (d === 6 || d > val)).length
    let extra = 0
    for (let k = 0; k < fails; k++) extra += t.extra === 'D3' ? d3(game.rng) : 1
    let saved = 0
    if (extra && t.ias && sv.ward && !sv.noWards) { const wd = rollDice(game.rng, extra); saved = wd.filter(d => d >= sv.ward).length }
    say(game, 'roll', `${itemName(g.itemId)}: ${t.stat === 'I' ? 'Initiative' : 'Toughness'} test${tests === 1 ? '' : 's'} for ${b.name} (${val}): [${dice.join(' ')}] — ${fails} failed${extra ? `, ${extra} more Wound${extra === 1 ? '' : 's'}${t.ias ? ` (Ignores Armour Saves${saved ? `, ${saved} warded` : ''})` : ', no saves'}` : ''}.`)
    unsaved += extra - saved
  }
  // magic-item__bog-wood-staff.md: for each unsaved Wound inflicted with it, the bearer recovers a lost Wound
  // (attack flag healOn6Wound: each unsaved Wound in close combat, a D6 — a natural 6 regains one lost Wound; none against
  // Animated Constructs, Daemons, Spirits, Undead or Vampires — Fleshgreed, WAP Ogre Clans p.35)
  if (wf.healOn6Wound && unsaved && !/Animated Construct|Daemon|Spirit|Undead|Vampir/i.test([...rulesOf(b), ...(b.troopType || [])].join(' '))) {
    const m = alive(a)[0]; const d = rollDice(game.rng, unsaved); const k = m ? Math.min(d.filter(x => x === 6).length, (m.startW || m.profile?.W || 1) - m.wounds) : 0
    say(game, 'roll', `${a.name}: Fleshgreed, a D6 for each of ${unsaved} unsaved Wound${unsaved === 1 ? '' : 's'}: [${d.join(' ')}]${k > 0 ? ` — regains ${k} Wound${k === 1 ? '' : 's'}` : ''}.`)
    if (k > 0) m.wounds += k
  }
  onGearWounds(game, a, b, g, unsaved - regenSaved, hostOf(game, a))
  feast(game, a, unsaved - regenSaved)
  if (unsaved - regenSaved > 0 && !g.isMount) onPoisonWound(game, a, loneVictim(b, duel), wf)
  // (flag multiWoundOn6: each unsaved Wound from a natural 6 To Wound is Multiple Wounds (N) — the Darktide Axe, WAP Chaos
  // Dwarfs p.42; the saves are dealt to the 6s first, as for Armour Bane)
  const n6 = wf.multiWoundOn6 && !g.isMount ? Math.max(0, wounds.filter(d => d === 6).length - killingRolled) : 0
  const bigN = n6 ? Math.min(unsaved - regenSaved, sd.slice(0, n6).filter((d, i) => !okS(d, i)).length) : 0
  if (bigN) say(game, 'roll', `${itemName(g.itemId)}: ${bigN} unsaved wound${bigN === 1 ? '' : 's'} from a 6 To Wound — Multiple Wounds (${wf.multiWoundOn6}).`)
  if (wf.healOnWound) {
    const m = alive(a)[0]
    const back = m ? Math.min(unsaved, (m.startW || 1) - m.wounds) : 0
    if (back > 0) { m.wounds += back; say(game, 'good', `${a.name} recovers ${back} Wound${back === 1 ? '' : 's'} (${itemName(g.itemId)}).`) }
  }
  // magic-item__foebreaker.md: the wounded model takes a Toughness test; failed, -1 WS and A until the end of the next
  // Combat phase. magic-item__morning-star-of-fracasse.md: any magic weapon of the wounded model is destroyed.
  if (wf.foebreaker && unsaved) foebreak(game, b, duel)
  if (wf.breaksMagicWeapons && unsaved) breakMagicWeapon(game, duel ? (duel.model ? duel.host : duel.unit) : b)
  // tow: special-rules__dry-as-dust.md: a Flaming Attack's unsaved wounds, 4+ one more Wound each (tombkings.js)
  if ((g.rules || []).includes('Flaming Attacks')) { const dw = duel ? (duel.model ? duel.host : duel.unit) : b; const extra = dryAsDust(game, dw, unsaved - regenSaved); if (extra) applyWounds(game, dw, extra, 'Dry as Dust') }
  // a Flammable model that suffers an unsaved wound from the weapon is slain outright (flag slayFlammable: the Black Hammer
  // of Bullfather, WAP Chaos Dwarfs p.39; the Sword of Fiery Curses, WAP Araby p.32): each wound takes all of a model's Wounds
  if (wf.slayFlammable && unsaved && hasRule(b, 'Flammable')) { const W = target.startW || target.profile?.W || 1; if (W > 1) { g = { ...g, rules: [...(g.rules || []).filter(r => !r.startsWith('Multiple Wounds')), `Multiple Wounds (${W})`] }; say(game, 'roll', `${b.name} is Flammable: ${itemName(g.itemId)} slays a model outright for each unsaved wound.`) } }
  if (duel) {
    const m = duel.model || alive(duel.unit)[0]
    const had = m ? m.wounds : 0
    const mwD = multipleWounds(g.rules, sides => dN(game.rng, sides))
    const dealt = mwD ? Array.from({ length: unsaved - regenSaved }, () => mwD()).reduce((x, y) => x + y, 0) : unsaved - regenSaved + bigN * ((wf.multiWoundOn6 || 1) - 1)
    if (mwD && dealt) say(game, 'roll', `Multiple Wounds: ${unsaved - regenSaved} unsaved wound${unsaved - regenSaved === 1 ? '' : 's'} cause ${dealt} Wounds.`)
    const lose = Math.min(had, dealt)
    if (duel.model) {
      m.wounds -= lose
      duel.host.status.woundsTaken = (duel.host.status.woundsTaken || 0) + lose
      say(game, lose ? 'bad' : '', `${duel.name} loses ${lose} Wound${lose === 1 ? '' : 's'}${m.wounds <= 0 ? ' and falls' : ''}.`)
      if (m.wounds <= 0) duel.host.status.lost_champion = true
      if (isDead(duel.host)) removeUnit(game, duel.host, 'wiped out')
    } else applyWounds(game, duel.unit, lose, `${a.name}'s attacks in the challenge`)
    // WAP Rulebook p.65 (Overkill): if one model slays the other, the wounds above those needed to slay count for combat
    // resolution (the cap of +3 is applied in combatResultScores). All wounds inflicted are added up, including those
    // of Multiple Wounds and of Killing Blows.
    if (!duel.notChallenge && dealt > had) duel.overkill = (duel.overkill || 0) + (dealt - had)
    return Math.min(had, unsaved) + killedByBlow
  }
  // Multiple Wounds (X) on the weapon (special-rules__multiple-wounds.md): each unsaved wound
  // becomes X Wounds on one model; Regeneration is rolled per wound first
  const mw = multipleWounds(g.rules, sides => dN(game.rng, sides))
  if (mw && unsaved - regenSaved > 0) {
    const each = Array.from({ length: unsaved - regenSaved }, () => mw())
    const taken = applyMultipleWounds(game, b, each, `${a.name}'s ${g.weapon}, Multiple Wounds`)
    return taken + killing
  }
  if (bigN) return applyMultipleWounds(game, b, [...Array(bigN).fill(wf.multiWoundOn6), ...Array(unsaved - regenSaved - bigN).fill(1)], `${a.name}'s ${g.weapon}`) + killing
  applyWounds(game, b, unsaved - regenSaved, `${a.name}'s attacks`)
  return unsaved + killing
}

// tow: special-rules__cave-beasts-go-wild.md: a Cave Beast Herd that breaks: with five or more Cave Cave Beasts, every
// unit (friend or foe) within 2D6" suffers D3 Strength 5 hits, AP -1 (+1 to the D3 for every further
// five Cave Cave Beasts); then the herd counts as destroyed in combat and is removed.
function squigsGoWild (game, u) {
  const caveBeasts = alive(u).filter(m => /cave cave[ -]beast/i.test(m.name)).length
  const at = centre(u)
  if (caveBeasts >= 5) {
    const d = rollDice(game.rng, 2)
    const range = d[0] + d[1]
    const plus = Math.floor(caveBeasts / 5) - 1
    say(game, 'bad', `${u.name} breaks: THE CAVE BEASTS GO WILD! ${caveBeasts} Cave Cave Beasts bounce off ${d.join('+')} = ${range}" in every direction — D3${plus ? `+${plus}` : ''} Strength 5 hits, AP -1, on every unit within reach.`)
    for (const o of onTable(game).filter(o => o !== u && !o.status.fanatic && distanceBetween(u, o) <= range)) {
      const n = Math.ceil(rollDice(game.rng, 1)[0] / 2) + plus
      say(game, 'roll', `${o.name}: ${n} Strength 5 hits, AP -1.`)
      impactResolve(game, u, o, n, 5, -1)
    }
  } else say(game, 'bad', `${u.name} breaks: too few Cave Cave Beasts to go wild (${caveBeasts}).`)
  disengageAll(game, u)
  destroy(game, u, 'the cave beasts went wild')
  return at
}

// ---- moves after combat ----
function pursue (game, w, target) {
  disengageAll(game, w)
  const c = centre(w)
  // it pivots about its centre to face the fleeing enemy — as near that way as rocks and other units allow
  // (movement-in-detail__fleeing-through-terrain.md has a fleeing unit turn aside like this; a pursuer is taken
  // to do the same rather than pivot into impassable terrain)
  const want = angleOf(sub(centre(target), c))
  const was = { pos: w.pos, facing: w.facing }
  let placed = false
  for (const da of [0, 0.26, -0.26, 0.52, -0.52, 0.79, -0.79, 1.05, -1.05, 1.31, -1.31, 1.57, -1.57]) {
    w.facing = want + da
    w.pos = add(c, mul(dirOf(w.facing), depth(w) / 2))
    if (!onImpassable(game, w) && !solid(game).some(o => o !== w && !o.status.fanatic && polysOverlapC(corners(w), corners(o)))) { placed = true; break }
  }
  if (!placed) Object.assign(w, was)
  // WAP Rulebook p.35 (Roll to Pursue): a pursuing unit rolls 2D6 (the sum). Swiftstride: 3D6 drop the lowest if
  // Move 7+ (p.83). Caught: a pursuit roll equal to or higher than the fleeing unit's Flee roll (p.35).
  let r
  let d
  let swift = ''
  if (hasRule(w, 'Swiftstride')) { const sw = swiftstrideRoll(game, w); r = sw.dice; d = sw.total; swift = ' (Swiftstride)' } else { r = rollDice(game.rng, 2); d = r[0] + r[1] }
  { const ap = armyHooks.pursuit(game, w, { from: target }); if (ap) { d += ap; swift += ` (army rule ${ap > 0 ? '+' : ''}${ap})` } } // per-army pursuit modifier (registry)
  const fleeRoll = target.status.fleeRoll
  const need = distanceBetween(w, target)
  const gone = target.status.removed || isDead(target)
  const caught = !gone && target.status.fleeing && fleeRoll != null && d >= fleeRoll
  if (caught) {
    // WAP Rulebook p.35 (Caught!): 2 Wounds, no saves, per point of the pursuer's Unit Strength, as for a charge
    // against a fleeing enemy (p.15).
    const wounds = 2 * unitStrength(w)
    say(game, 'roll', `${w.name} pursues: Pursuit roll ${r.join('+')}${swift} = ${d}, Flee roll was ${fleeRoll} — CAUGHT. ${target.name} takes ${wounds} wounds (2 x Unit Strength ${unitStrength(w)}), no saves.`)
    applyWounds(game, target, wounds, 'caught by pursuers')
  } else if (gone) {
    say(game, 'roll', `${w.name} pursues: Pursuit roll ${r.join('+')}${swift} = ${d}"; ${target.name} is already gone, so it just surges forward.`)
  } else {
    say(game, 'roll', `${w.name} pursues: Pursuit roll ${r.join('+')}${swift} = ${d}, Flee roll was ${fleeRoll ?? '?'} — ${target.name} escapes. ${w.name} moves ${d}" towards it (needs ${need.toFixed(1)}" to touch).`)
  }
  // WAP Rulebook p.36 (Move Pursuers): the pursuer moves its pursuit roll in a straight line even if the enemy was
  // caught or destroyed; if survivors remain it stops 1" short of them (p.35, p.39).
  moveStraight(game, w, d, { stopAt: gone || target.status.removed || isDead(target) ? null : target })
}

// WAP Rulebook p.37 (Overrun!): a unit that charged and wiped out its enemy may move 2D6" straight forward, as a
// pursuit move (Swiftstride dice as for pursuit).
function overrun (game, w) {
  let r; let d
  if (hasRule(w, 'Swiftstride')) { const sw = swiftstrideRoll(game, w); r = sw.dice; d = sw.total } else { r = rollDice(game.rng, 2); d = r[0] + r[1] }
  say(game, 'roll', `${w.name} overruns: ${r.join('+')} = ${d}" straight ahead.`)
  moveStraight(game, w, d)
}

// A pursuit (or overrun) move straight ahead.
// tow: the-combat-phase__pursuit-into-a-fresh-enemy.md / pursuit-into-a-new-combat.md: touching
//   an enemy that is not fleeing, the pursuer counts as charging it and they are engaged (locked
//   until the next turn; it counts as having charged then). A fleeing one is run down.
// tow: the-combat-phase__pursuit-into-an-obstacle.md: it stops at a friendly unit.
// tow: the-combat-phase__pursuit-off-the-battlefield.md: leaving the table it is removed (not
//   destroyed) and comes back in its next Compulsory Moves sub-phase where it left.
function moveStraight (game, w, d, opts = {}) {
  const from = { pos: { ...w.pos }, facing: w.facing }
  const r = moveStraightInner(game, w, d, opts)
  sweptThroughFanatics(game, w, from)
  sweptThroughVortices(game, w, from)
  return r
}
function moveStraightInner (game, w, d, { stopAt = null } = {}) {
  const f = dirOf(w.facing)
  for (let gone = 0; gone + 0.1 <= d; gone += 0.1) {
    const was = w.pos
    w.pos = add(w.pos, mul(f, 0.1))
    if (!corners(w).every(p => p.x >= 0 && p.y >= 0 && p.x <= TABLE.w && p.y <= TABLE.h)) {
      w.pos = was
      w.status.offTable = { pos: { ...w.pos }, facing: w.facing }
      w.placed = false
      say(game, '', `${w.name} pursues off the edge of the table. It will return in its next Compulsory Moves sub-phase.`)
      return
    }
    // WAP Rulebook p.88 (Bottleneck): pursuers and overrunners stop 1" short of the long table edges
    if (stopsAtLongEdge(game, w, corners(w))) { w.pos = was; say(game, '', `${w.name} stops 1" from the cliffs (Bottleneck).`); return }
    const friend = solid(game).find(o => o !== w && o.side === w.side && distanceBetween(w, o) < 0.01)
    if (friend) { w.pos = was; say(game, '', `${w.name} stops at ${friend.name}.`); return }
    // tow: the-combat-phase__pursuit-into-an-obstacle.md: it stops at impassable terrain
    if (onImpassable(game, w)) { w.pos = was; say(game, '', `${w.name} stops at the rocks.`); return }
    const foe = solid(game).find(o => o.side !== w.side && distanceBetween(w, o) < 0.01)
    if (foe) {
      // WAP Rulebook p.39 (Direction of Pursuit): a pursuer that catches up with the unit it is chasing, which got
      // away, stops 1" short of it.
      if (foe === stopAt) { w.pos = add(was, mul(f, -0.9)); say(game, '', `${w.name} stops 1" short of ${foe.name}.`); return }
      // WAP Rulebook p.37 (Pursuit into Fleeing Foes): another fleeing unit in the way is run down like a charge
      // against a fleeing enemy: 2 Wounds per Unit Strength, no saves; if it is wiped out the pursuit goes on.
      if (foe.status.fleeing) {
        applyWounds(game, foe, 2 * unitStrength(w), 'run down by pursuers')
        say(game, 'roll', `${w.name} runs down ${foe.name}: ${2 * unitStrength(w)} wounds, no saves.`)
        if (foe.status.removed || isDead(foe)) continue
        w.pos = add(was, mul(f, -0.9)); return
      }
      // tow: characters__evade.md: a Lone character about to be contacted by a pursuing unit takes an Initiative
      // test; passed, it moves up to its Movement away from the enemy, and the pursuit goes on (always tried here)
      if (isLoneCharacter(foe) && !foe.status.fanatic && !foe.status.engaged && foe.status.evadeTried !== `${game.round}:${game.active}`) {
        foe.status.evadeTried = `${game.round}:${game.active}`
        w.pos = was
        if (evade(game, foe, w)) continue
        w.pos = add(was, mul(f, 0.1))
      }
      const arc = closestArc(foe, w)
      if (!placeInContact(game, w, foe, arc)) { w.pos = was; return }
      engage(game, w, foe, arc)
      w.status.pursuedIn = true
      say(game, 'h', `${w.name} crashes into ${foe.name}: they are engaged; ${w.name} counts as having charged.`)
      return
    }
  }
}

// The Evade move (characters__evade.md): returns true when the character got out of the way
function evade (game, c, from) {
  const I = alive(c)[0]?.profile.I ?? 1
  const r = rollDice(game.rng, 1)[0]
  const passed = r === 1 || (r !== 6 && r <= I)
  say(game, 'roll', `${c.name} tries to EVADE ${from.name}: Initiative test, rolled ${r}, needs ${I} or less — ${passed ? 'passed' : 'failed'}.`)
  if (!passed) return false
  // it moves straight away from the pursuer, keeping its facing (the page asks no turn), up to its Movement, and may
  // not end closer to any enemy unit than it was
  const away = dirOf(angleOf(sub(centre(c), centre(from))))
  const was = { ...c.pos }
  const enemies = solid(game).filter(o => o.side !== c.side)
  const before = new Map(enemies.map(o => [o, distanceBetween(c, o)]))
  const M = movementOf(c)
  let gone = 0
  for (; gone + 0.1 <= M + 1e-9; gone += 0.1) {
    const p = c.pos
    c.pos = add(c.pos, mul(away, 0.1))
    const blocked = !corners(c).every(q => q.x >= 0 && q.y >= 0 && q.x <= TABLE.w && q.y <= TABLE.h) || onImpassable(game, c) || solid(game).some(o => o !== c && polysOverlapC(corners(c), corners(o)))
    if (blocked) { c.pos = p; break }
  }
  if (enemies.some(o => distanceBetween(c, o) < before.get(o) - 1e-6)) { c.pos = was; gone = 0 }
  if (!gone) { say(game, '', `${c.name} has no room to evade.`); return false }
  say(game, 'good', `${c.name} evades ${gone.toFixed(1)}" away from ${from.name}.`)
  syncJoined(game)
  return true
}

// ---- challenges ----
// tow: characters__issuing-a-challenge.md: one per combat, the active player first, then the
//   inactive; a character or champion in or adjacent to the fighting rank.
// tow: characters__accepting-a-challenge.md / refusing-a-challenge.md: the other side accepts with
//   one of its own, or refuses — and the challenger's side names one that must retire (no attacks,
//   none directed at it).
// tow: characters__to-the-death.md: a challenge both survive continues into the next round.
function duellists (game, units, side) {
  const out = []
  for (const host of units.filter(u => u.side === side && !u.status.removed && !isDead(u))) {
    // a character fighting on its own (a Lone character, or one riding a monster or chariot) may challenge too
    if ((host.troopType || []).includes('Character')) out.push({ unit: host, host, name: host.name })
    for (const c of joinedOf(host).filter(c => !c.status.ladyRetired)) out.push({ unit: c, host, name: c.name })
    // WAP Rulebook p.65 (Issuing a Challenge): "choose one of your characters": a champion is not one, so only
    // characters (and the army-book models below that are said to fight as characters) can issue or accept.
    // tow: special-rules__living-saints.md: every Grail Knight may issue and accept challenges as a character does
    if (hasRule(host, 'Living Saints')) { const k = alive(host).find(m => m.role === 'rank'); if (k) out.push({ unit: host, host, model: k, name: `a Grail Knight of ${host.name}` }) }
    // (dwarfs.js: Fight Me!, Royal Guard: any model of the unit, as a character)
    else if (fightsLikeCharacter(host) || kingsGuard(host)) { const k = alive(host).find(m => m.role === 'rank'); if (k) out.push({ unit: host, host, model: k, name: `${k.name} of ${host.name}` }) }
  }
  return out
}
// WAP Rulebook p.65: only a character in a unit that is in base contact with the unit of the one who issued can accept
export const challengeAnswerers = (theirs, who) => theirs.filter(d => d.host === who.host || d.host.engagedWith?.[who.host.id] || who.host.engagedWith?.[d.host.id])
// WAP Rulebook p.65: a character cannot refuse if he cannot be placed out of base contact: a lone character, a Shrine
// (it must stay in the front rank), or a unit in a single rank, every model of which is in contact with the enemy.
export const canRetire = d => {
  if (d.unit === d.host) return false
  if (troopType(d.unit).name === 'Shrines') return false
  return modelCount(d.host) > filesOf(d.host)
}
const duelDead = d => d.model ? d.model.wounds <= 0 : (d.unit.status.removed || isDead(d.unit))
const sameDuellist = (x, y) => x.unit === y.unit && !!x.model === !!y.model

async function challenge (game, units, ask) {
  const key = units.map(u => u.id).sort().join('+')
  game.challenges = game.challenges || {}
  // one carried over from the last round, if both still stand
  const old = Object.values(game.challenges).find(c => !c.refused && [c.a, c.b].every(d => units.includes(d.host) && !duelDead(d)))
  if (old) { say(game, 'h', `The challenge between ${old.a.name} and ${old.b.name} goes on.`); await game.onChallenge?.({ a: old.a, b: old.b, resume: true }); return old }
  const shamed = Object.values(game.challenges).find(c => c.refused && units.includes(c.a.host) && !duelDead(c.a) && c.retired.every(d => units.includes(d.host) && d.host.engagedWith?.[c.a.host.id]))
  if (shamed) { say(game, '', `${shamed.retired.map(d => d.name).join(', ')} still hides at the back after refusing the challenge.`); return shamed }
  for (const k of Object.keys(game.challenges)) if (Object.values(game.challenges[k]).some(d => d?.unit && duelDead(d))) delete game.challenges[k]
  if (!ask) return null
  for (const side of [game.active, 1 - game.active]) {
    const mine = duellists(game, units, side)
    const theirsAll = duellists(game, units, 1 - side)
    if (!mine.length) continue
    const who = await ask(`${game.sides[side].name}: issue a challenge in this combat?`, [['No challenge', null], ...mine.map(d => [`Challenge with ${d.name}`, d])], { side })
    if (!who) continue
    // WAP Rulebook p.65 (Accepting a Challenge): only a character whose unit is in base contact with the unit of the issuer
    const theirs = challengeAnswerers(theirsAll, who)
    if (!theirs.length) { say(game, '', `${who.name} issues a challenge — there is no one to answer it.`); return null }
    // tow: special-rules__the-grail-vow.md, magic-item__virtue-of-confidence.md: such a model cannot refuse a challenge
    // (magic-item__gauntlet-of-the-duel.md: a challenge its bearer issues cannot be refused)
    // (magic-item__rune-of-the-dauntless.md: must always accept)
    const mustAccept = theirs.filter(d => !d.model && (vowOf(d.unit) === 'The Grail Vow' || (d.unit.items || []).includes('virtue-of-confidence') || (d.unit.items || []).includes('rune-of-the-dauntless')))
    if (!who.model && itemFlag(who.unit, 'gauntlet', { personal: true })) mustAccept.push(who)
    // tow: special-rules__oathstone.md: a challenge issued from an Oathstone cannot be refused
    if (!who.model && hasRule(who.unit, 'Oathstone')) mustAccept.push(who)
    // (magic-item__giantbreaker.md: its bearer cannot refuse a challenge)
    if (theirs.some(d => !d.model && itemFlag(d.unit, 'giantbreaker', { personal: true }))) mustAccept.push(who)
    // registry 'challengeBan' hook: a character of such a unit cannot refuse (Griffon, Oath Stone)
    if (theirs.some(d => !d.model && armyHooks.challengeBan(game, d.unit, { action: 'refuse', issuer: who.unit }))) mustAccept.push(who)
    const ans = await ask(`${game.sides[1 - side].name}: ${who.name} issues a challenge. Accept it?`, [...theirs.map(d => [`Accept with ${d.name}`, d]), ...(mustAccept.length || !theirs.some(d => canRetire(d)) ? [] : [['Refuse', null]])], { side: 1 - side })
    if (ans) {
      const c = side === 0 ? { a: who, b: ans } : { a: ans, b: who }
      game.challenges[key] = c
      say(game, 'h', `CHALLENGE: ${who.name} against ${ans.name}. They fight only each other.`)
      // the table plays the heroes' meeting before any dice (view/duelFx.js); a picture only: no state is read from it
      await game.onChallenge?.({ a: c.a, b: c.b })
      return c
    }
    // WAP Rulebook p.65 (Refusing a Challenge): the CHALLENGER nominates which of the characters that could have accepted
    // retires (one that cannot be placed out of base contact cannot be made to). It does not attack that round, and its
    // Leadership cannot be used for any test that turn; a Battle Standard Bearer loses Hold Your Ground (p.66)
    const retirable = theirs.filter(d => canRetire(d))
    const out = retirable.length === 1 ? retirable[0] : await ask(`${game.sides[side].name}: the challenge is refused. Who must retire from the fighting?`, retirable.map(d => [d.name, d]), { side })
    say(game, 'h', `${game.sides[1 - side].name} refuses the challenge: ${out.name} retires to the back of its unit and will not fight, and its Leadership cannot be used this turn.`)
    if (!out.model) out.unit.status.refusedChallenge = `${game.round}:${game.active}`
    // tow: special-rules__blessings-of-the-lady.md: a character that refuses a challenge loses the Blessing
    if (!out.model) loseBlessing(game, out.unit, 'refused a challenge')
    // it stays retired while its unit is engaged with the challenger (characters__refusing-a-challenge.md)
    const r = { a: who, b: who, retired: [out], refused: true }
    game.challenges[key] = r
    return r
  }
  return null
}

// tow: special-rules__skilled-duellist.md: "he may immediately issue a second challenge. If this challenge is
// accepted, it is fought immediately". (A refusal here makes no one retire — the page names no penalty for
// this second challenge; a guess.) Returns the enemy duellist who accepted, or null.
async function secondChallenge (game, units, ask, me) {
  if (!ask) return null
  const theirs = duellists(game, units, 1 - me.host.side).filter(d => !duelDead(d) && me.host.engagedWith?.[d.host.id])
  if (!theirs.length) return null
  const go = await ask(`${game.sides[me.host.side].name}: ${me.name} has slain his foe (Skilled Duellist). Issue a second challenge?`, [['Second challenge', true], ['No', false]], { side: me.host.side })
  if (!go) return null
  const ans = await ask(`${game.sides[1 - me.host.side].name}: ${me.name} issues a second challenge. Accept it?`, [...theirs.map(d => [`Accept with ${d.name}`, d]), ['Refuse', null]], { side: 1 - me.host.side })
  if (!ans) { say(game, '', `The second challenge is refused.`); return null }
  const key = units.map(u => u.id).sort().join('+')
  game.challenges[key] = me.host.side === 0 ? { a: me, b: ans } : { a: ans, b: me }
  say(game, 'h', `SECOND CHALLENGE (Skilled Duellist): ${me.name} against ${ans.name}, fought at once.`)
  return ans
}

// Wounds that land automatically with no armour save (magic-item__hammer-of-righteousness.md): Ward, then
// Regeneration; on the duellist in a challenge. Returns the wounds that count for the combat result.
function autoWounds (game, a, b, n, g, duel) {
  const sv = saveFor(b, { magical: true, autoHit: true, strength: g.s })
  let un = n
  un -= charmedWard(game, b, un, sv)
  if (un && sv.ward) { const d = rollDice(game.rng, un); const k = d.filter(x => x >= sv.ward).length; say(game, 'roll', `${b.name} Ward save ${sv.ward}+: [${d.join(' ')}] — ${k} saved.`); un -= k }
  const counted = un
  if (!un) return counted
  if (duel?.model) {
    const m = duel.model
    const lose = Math.min(m.wounds, un)
    m.wounds -= lose
    duel.host.status.woundsTaken = (duel.host.status.woundsTaken || 0) + lose
    say(game, 'bad', `${duel.name} loses ${lose} Wound${lose === 1 ? '' : 's'}${m.wounds <= 0 ? ' and falls' : ''}.`)
    if (isDead(duel.host)) removeUnit(game, duel.host, 'wiped out')
  } else applyWounds(game, duel ? duel.unit : b, un, `${a.name}'s ${g.weapon}`)
  return counted
}

function foebreak (game, b, duel) {
  const m = duel?.model || alive(b).find(x => x.role === 'rank') || alive(b)[0]
  if (!m) return
  const T = m.profile.T ?? 3
  const r = rollDice(game.rng, 1)[0]
  const failed = r === 6 || (r !== 1 && r > T)
  say(game, 'roll', `Foebreaker: ${b.name} Toughness test, rolled ${r}, needs ${T} or less — ${failed ? 'FAILED: -1 Weapon Skill and Attacks until the end of the next Combat phase' : 'passed'}.`)
  if (!failed || m.status?.foebroken) return
  const was = { WS: m.profile.WS, A: m.profile.A }
  m.profile = { ...m.profile, WS: Math.max(1, (m.profile.WS ?? 1) - 1), A: typeof m.profile.A === 'number' ? Math.max(1, m.profile.A - 1) : m.profile.A }
  addEffect(game, { kind: 'statMod', spell: 'Foebreaker', side: game.active, unitId: b.id, until: 'nextStartOfTurn', revert: () => { m.profile = { ...m.profile, ...was } } })
}
function breakMagicWeapon (game, t, by = 'The Morning Star of Fracasse') {
  const id = (t.items || []).find(x => ITEM_EFFECTS[x]?.weapon && itemLeft(t, x) > 0)
  if (!id) return false
  spendItem(t, id)
  t.kit = null
  say(game, 'bad', `${by} destroys ${t.name}'s ${itemName(id)}.`)
  return true
}
const hasMagicWeapon = t => (t?.items || []).some(x => ITEM_EFFECTS[x]?.weapon && itemLeft(t, x) > 0)

// The Crystal Ball that may help this friendly character now: its bearer within Command range, unused this turn
function crystalBall (game, c) {
  const key = `${game.round}:${game.active}`
  return game.units.find(o => o.side === c.side && o.placed && !o.status.removed && !isDead(o) && itemFlag(o, 'crystalBall', { personal: true }) && o.status.ballTurn !== key && (o === c || distanceBetween(hostOf(game, o) || o, hostOf(game, c) || c) <= commandRange(o))) || null
}

function rollSpec (game, spec) {
  spec = String(spec).split(',')[0].trim()
  const m = String(spec).match(/^(\d*)D(\d)(?:\+(\d+))?$/i)
  if (!m) return Number(spec) || 1
  let t = 0
  for (let i = 0; i < (Number(m[1]) || 1); i++) { const r = rollDice(game.rng, 1)[0]; t += Number(m[2]) === 3 ? Math.ceil(r / 2) : r }
  return t + Number(m[3] || 0)
}
// (magic-item__aura-of-pain.md: hits with no armour or Regeneration save)
// ITEMS AT THE START OF A ROUND OF CLOSE COMBAT, on the enemy models in base contact with their bearer (a lone character,
// or one fighting in his unit's front rank). Returns the wounds each side caused, counted in the combat result.
//   contactHitsStart S    an automatic hit at Strength S on each (the Mantle of Crows, WAP Dogs of War p.55, an Impact Hit
//                         at S2; Biting Wind, WAP Nippon p.44, S4 "at the start of each round of close combat")
//   contactToughness      a Toughness test each or a wound, Ignores Armour Saves and Magical Attacks, Clan Pestilens +1
//                         (the Censer Mace, WAP Ratmen p.55; tested as the Plague Censer is, armies/skavenRules.js)
//   initiativeLock        an Initiative test each; failed: that model makes no attacks this round and the bearer's attacks
//                         at its unit hit automatically (the Sword of Crownlands, WAP Knightland p.32)
//   oneLosesAttacks n     one enemy model of the player's choice loses n (or 'D3') Attacks this turn, and with fanSlow
//                         Always Strikes Last (the Phoenix Feather Fan, WAP Cathay p.48, 1 and slow; the Soul-Binder
//                         Chains, WAP Ogre Clans p.45, D3)
// The models in contact: the bearer's base width over theirs (at least one), as many as the enemy unit has.
const turnKey = game => `${game.round}:${game.active}`
const mightyOf = rules => Math.max(0, ...rules.map(r => Number(/^Mighty Blow \((\d)\)/.exec(r)?.[1]) || 0))
// (flag unitUsesMyWS { only }: the unit's models of that kind use the joined bearer's Weapon Skill — the Mask of Heavens, WAP
// Lizardmen p.40, Gliders)
const sharedWS = u => { const c = joinedOf(u).find(c => { const f = itemFlag(c, 'unitUsesMyWS', { personal: true }); return f && new RegExp(f.only, 'i').test(`${u.name} ${u.entryId || ''}`) }); return c ? (alive(c)[0]?.profile?.WS ?? null) : null }
// is unit x engaged with an enemy unit carrying the flag (on itself or a joined character)?
const inContactWithFlag = (game, x, flag) => (game.units || []).some(o => o.side !== x.side && !o.status.removed && !isDead(o) && (x.engagedWith?.[o.id] || o.engagedWith?.[x.id]) && [o, ...joinedOf(o)].some(c => itemFlag(c, flag, { personal: true })))
const inContactWith = (x, foe) => Math.min(alive(foe).length, Math.max(1, Math.ceil((x.base?.w || 1) / (foe.base?.w || 1) - 1e-6)))
export function addDebuff (game, u, d) { u.status.debuffs = [...(u.status.debuffs || []).filter(x => x.key === turnKey(game)), { key: turnKey(game), atI: game.strikeStep ?? null, ...d }] }
async function itemsAtRoundStart (game, units, ask) {
  const out = [0, 0]
  for (const host of units) {
    for (const x of [host, ...joinedOf(host)]) {
      if (isDead(x) || x.status.removed || x.status.ladyRetired === turnKey(game)) continue
      const lone = x === host
      const foes = units.filter(o => o.side !== x.side && !isDead(o) && !o.status.removed && (host.engagedWith?.[o.id] || o.engagedWith?.[host.id]) && (lone || (host.engagedWith?.[o.id] || 'front') === 'front'))
      if (!foes.length) continue
      const flag = f => itemFlag(x, f, { personal: true })
      const by = f => itemName(itemWith(x, f))
      out[x.side] += await gearRoundStart(game, x, foes, ask, impactResolve, inContactWith)
      const S = Number(flag('contactHitsStart')) || 0
      if (S) for (const o of foes) { const n = inContactWith(x, o); say(game, 'roll', `${x.name}'s ${by('contactHitsStart')}: ${n} automatic Strength ${S} hit${n === 1 ? '' : 's'} on ${o.name}, in base contact.`); out[x.side] += impactResolve(game, x, o, n, S, 0, { label: by('contactHitsStart') }) }
      if (flag('contactToughness')) for (const o of foes) out[x.side] += censerTests(game, x, o, { bearers: 1, models: inContactWith(x, o), label: by('contactToughness'), page: 'WAP Ratmen p.55' })
      if (flag('initiativeLock')) {
        for (const o of foes) {
          const n = inContactWith(x, o); const I = alive(o)[0]?.profile?.I ?? 3
          const d = rollDice(game.rng, n); const failed = d.filter(r => r !== 1 && (r === 6 || r > I)).length
          say(game, 'roll', `${x.name}'s ${by('initiativeLock')}: ${n} model${n === 1 ? '' : 's'} of ${o.name} in base contact test Initiative ${I}: [${d.join(' ')}] — ${failed} failed${failed ? `: no attacks this round, and ${x.name}'s attacks at ${o.name} hit automatically` : ''}.`)
          if (failed) { addDebuff(game, o, { noAttackModels: failed }); x.status.autoHitAt = { key: turnKey(game), ids: [...(x.status.autoHitAt?.key === turnKey(game) ? x.status.autoHitAt.ids : []), o.id] } }
        }
      }
      const loseA = flag('oneLosesAttacks')
      if (loseA) {
        const pick = foes.length === 1 || !ask ? foes[0] : await ask(`${x.name}'s ${by('oneLosesAttacks')}: which enemy unit's model in base contact?`, foes.map(o => [o.name, o]), { side: x.side })
        const k = loseA === 'D3' ? d3(game.rng) : Number(loseA) || 1
        const slow = !!flag('fanSlow')
        addDebuff(game, pick, { oneModelAttacks: -k, oneModelASL: slow })
        say(game, 'roll', `${x.name}'s ${by('oneLosesAttacks')}: a model of ${pick.name} in base contact loses ${loseA === 'D3' ? `D3 = ${k}` : k} Attack${k === 1 ? '' : 's'}${slow ? ' and Always Strikes Last' : ''} this turn.`)
      }
    }
  }
  return out
}
function impactResolveNoArmour (game, a, b, n, S) { return spellHits(game, b, n, S, 0, { noArmour: true, noRegen: true, nonMagical: true, label: 'Aura of Pain: ' }) }
function impactResolve (game, a, b, n, S, AP, { label = 'Impact Hits', flaming = false, ias = false } = {}) {
  if (!n) return 0
  const T = (alive(b).find(m => m.role === 'rank') || alive(b)[0])?.profile.T ?? 3
  const need = toWoundNeed(S, T)
  if (need == null) return 0
  const d = rollDice(game.rng, n)
  // tow: magic-item__bull-standard.md: failed rolls To Wound for Impact Hits re-rolled
  if (itemFlag(a, 'bullStandard') && d.some(x => x === 1 || x < need)) { const idx = d.map((x, i) => i).filter(i => d[i] === 1 || d[i] < need); const again = rollDice(game.rng, idx.length); idx.forEach((i, k) => { d[i] = again[k] }); say(game, 'roll', `${a.name}'s Bull Standard: ${idx.length} failed Impact Hit wound${idx.length === 1 ? '' : 's'} re-rolled [${again.join(' ')}].`) }
  const w = d.filter(x => x !== 1 && x >= need).length
  const sv = saveFor(b, { strength: S, arc: arcFrom(b, a), attacker: a, fearsome: hasRule(a, 'Fear') || hasRule(a, 'Terror'), flaming: flaming || hasRule(a, 'Flaming Attacks') })
  if (sv.apImmune) AP = 0
  const needI = ias ? 7 : armourNeed(sv, S, -AP) // AP here is the old negative number; WAP Rulebook p.27-28 (ias: Ignores Armour Saves, p.45)
  const okI = x => x !== 1 && needI <= 6 && x >= needI
  const ir = itemSaveRerolls(game, b, 'armour', rollDice(game.rng, w), okI)
  const sd = ir.dice
  let unsaved = sd.filter(x => !okI(x)).length
  say(game, 'roll', `${label}: To Wound S${S} against T${T} need ${need}+: [${d.join(' ')}] — ${w} wounds; ${b.name} Armour Save ${needI}+: [${sd.join(' ')}]${ir.note} — ${unsaved} unsaved.`)
  unsaved -= charmedWard(game, b, unsaved, sv)
  if (unsaved && sv.ward) { const wd = rollDice(game.rng, unsaved); const k = wd.filter(x => x >= sv.ward).length; unsaved -= k; say(game, 'roll', `${b.name} Ward save ${sv.ward}+: [${wd.join(' ')}] — ${k} saved.`) }
  const counted = unsaved // Regeneration recovers Wounds that still count for the result (special-rules__regeneration.md)
  if (unsaved) applyWounds(game, b, unsaved, label)
  return counted
}

function breathCC (game, a, b, g) {
  a.status.breathUsed = true
  if (a.kit?.breath?.itemId) { spendItem(a, a.kit.breath.itemId); say(game, '', `${a.name}'s ${a.kit.breath.name} is used up.`); a.kit = null } // (once a game: damage.js itemBreath)
  // WAP Rulebook p.47: 2D6 automatic hits, no model hit more than once (specialRules.js breathWeaponCombatHits)
  const { dice, total, hits } = breathWeaponCombatHits(game.rng, alive(b).length)
  say(game, 'roll', `${a.name}: ${g.weapon} (Breath Weapon) 2D6 = ${dice.join(' + ')} = ${total} automatic Strength ${g.s} hits${g.ap ? `, AP ${g.ap}` : ''} on ${b.name}; no model is hit twice, so ${hits} hit${hits === 1 ? '' : 's'}.`)
  return impactResolve(game, a, b, hits, g.s, g.ap, { label: 'Breath Weapon', flaming: (g.rules || []).includes('Flaming Attacks'), ias: (g.rules || []).includes('Ignores Armour Saves') })
}

function stomp (game, a, b, g) {
  // troop-types-in-detail__thunderstomp.md: only the AP -2 is lost against a monster, not the stomp
  // special-rules__grinding-wheels.md: not used against behemoths at all
  // magic-item__monster-hunters-tapestry.md: no Stomp Attacks against its unit
  if (itemFlag(b, 'noStomp')) { say(game, 'roll', `${a.name} cannot Stomp ${b.name}: the Monster Hunter's Tapestry.`); return 0 }
  // WAP Rulebook p.43 (Stomp): one roll for each model in base contact; D6 automatic hits (D3 against lone Infantry models
  // and skirmishers) on Infantry, War Beasts or Swarms only; the roll is specialRules.js stompHits
  const opts = { loneInfantry: alive(b).length === 1, skirmishers: b.formation === 'skirmish', targetTroopType: troopType(b).name }
  const first = stompHits(game.rng, opts)
  if (!first.legal) { say(game, 'roll', `${a.name} cannot Stomp ${b.name}: only Infantry, War Beasts and Swarms (p.43).`); return 0 }
  const rolls = [first.hits]
  for (let i = 1; i < (g.models || 1); i++) rolls.push(stompHits(game.rng, opts).hits)
  const n = rolls.reduce((x, y) => x + y, 0)
  const spec = opts.loneInfantry || opts.skirmishers ? 'D3' : 'D6'
  say(game, 'roll', `${a.name}: Stomp Attacks (${spec}) = ${rolls.join(' + ')}${rolls.length > 1 ? ` = ${n}` : ''} automatic Strength ${g.s} hits${g.ap ? `, AP ${g.ap}` : ''} on ${b.name}.`)
  return impactResolve(game, a, b, n, g.s, g.ap)
}

// tow: special-rules__giant-attacks.md — D6: 1 'Eadbutt, 2 Belly Flop, 3-4 Mighty Swing, 5 Thump
// with Club, 6 Jump Up & Down; or tow: special-rules__pick-up-and.md against regular or heavy infantry.
async function giantAttack (game, a, b, ask, g) {
  // its profile as the step began: blows at the same Initiative land together
  const S = g.s
  const WS = g.ws
  const I = g.init
  const infantry = /^Infantry/.test((b.troopType || []).join(' '))
  const pick = infantry && ask ? await ask(`${a.name}: a Giant Attack (roll on the table), or Pick Up And... ${b.name}?`, [['Giant Attack', false], ['Pick Up And...', true]], { side: a.side }) : false
  if (pick) {
    let removed = 0
    for (let k = 0; k < 50 && !isDead(b); k++) {
      const Ib = (alive(b).find(m => m.role === 'rank') || alive(b)[0]).profile.I ?? 3
      const r = rollDice(game.rng, 1)[0]
      // a characteristic test: a natural 6 always fails, a natural 1 always passes
      const passed = r === 1 || (r !== 6 && r <= Ib)
      say(game, 'roll', `Pick Up And...: ${b.name} Initiative test, rolled ${r}, needs ${Ib} or less — ${passed ? 'they dodge' : 'one is snatched up'}.`)
      if (!passed) { removed += applyWounds(game, b, (alive(b).find(m => m.role === 'rank') || alive(b)[0]).wounds, 'picked up by the Giant') }
      const go = rollDice(game.rng, 1)[0]
      if (go <= 3) { say(game, 'roll', `D6 ${go}: the Giant forgets what it was doing.`); break }
      say(game, 'roll', `D6 ${go}: the Giant reaches for another.`)
    }
    return removed
  }
  const r = rollDice(game.rng, 1)[0]
  const target = alive(b).find(m => m.role === 'rank') || alive(b)[0]
  // (flag rerollGiant: Runes of Hate, WAP Chaos Dwarfs p.37: a poor number of Hits or Attacks is rolled again)
  const giantD6 = poor => { let v = rollDice(game.rng, 1)[0]; if (v <= poor && itemFlag(a, 'rerollGiant', { personal: true })) { const again = rollDice(game.rng, 1)[0]; say(game, 'roll', `Runes of Hate: the ${v} re-rolled, ${again}.`); v = again } return v }
  if (r === 1) {
    const w = Math.ceil(giantD6(2) / 2) + 1
    say(game, 'roll', `Giant Attacks D6 = 1: 'EADBUTT — one model of ${b.name} suffers D3+1 = ${w} wounds, no armour or Regeneration save.`)
    const sv = saveFor(b, { strength: S, arc: arcFrom(b, a), attacker: a, fearsome: hasRule(a, 'Fear') || hasRule(a, 'Terror'), flaming: hasRule(a, 'Flaming Attacks') })
    if (sv.ward) { const wd = rollDice(game.rng, 1)[0]; if (wd >= sv.ward) { say(game, 'roll', `Ward save ${sv.ward}+: ${wd} — saved.`); return 0 } }
    return applyMultipleWounds(game, b, [w], "'Eadbutt")
  }
  if (r === 2) {
    say(game, 'roll', `Giant Attacks D6 = 2: BELLY FLOP — a 3" template on ${b.name}, Strength ${S} hits, AP -2, friend or foe.`)
    // only the wounds it does to the ENEMY count for its side
    const before = new Map(onTable(game).filter(o => o.side !== a.side).map(o => [o, o.status.woundsTaken || 0]))
    templateHits(game, centre(b), 1.5, S, -2, { except: a, label: 'Belly Flop: ', nonMagical: true })
    let lost = 0
    for (const [o, w0] of before) lost += (o.status.woundsTaken || 0) - w0
    return lost
  }
  if (r <= 4) {
    const n = giantD6(3) + 1
    say(game, 'roll', `Giant Attacks D6 = ${r}: MIGHTY SWING — D6+1 = ${n} attacks at Strength ${S + 1}, AP -2.`)
    // (flag giantReroll: failed rolls To Wound with the club re-rolled — the Obelisk of Tor Crania, WAP Albion p.33)
    return strike(game, a, b, { label: 'Mighty Swing', n: 1, attacks: n, ws: WS, init: 0, s: S + 1, ap: -2, rules: [], weapon: "Giant's club", ...(itemFlag(a, 'giantReroll', { personal: true }) ? { wflags: { rerollWound: true } } : {}) }, I, false)
  }
  if (r === 5) {
    say(game, 'roll', `Giant Attacks D6 = 5: THUMP WITH CLUB — one attack at Strength ${S + 4}, Multiple Wounds (D6), on one model.`)
    const ws = WS
    const hit = rollDice(game.rng, 1)[0]
    const need = combatToHit(ws, target.profile.WS)
    if (hit === 1 || (hit !== 6 && hit < need)) { say(game, 'roll', `To Hit need ${need}+: ${hit} — missed.`); return 0 }
    const wn = toWoundNeed(S + 4, target.profile.T)
    const wr = rollDice(game.rng, 1)[0]
    if (wn == null || wr === 1 || wr < wn) { say(game, 'roll', `Hit (${hit}); To Wound need ${wn}+: ${wr} — no wound.`); return 0 }
    const sv = saveFor(b, { strength: S + 4, arc: arcFrom(b, a), attacker: a, fearsome: hasRule(a, 'Fear') || hasRule(a, 'Terror') })
    const needT = armourNeed(sv, S + 4, 0)
    const okT = x => needT <= 6 && x !== 1 && x >= needT
    const sr = itemSaveRerolls(game, b, 'armour', rollDice(game.rng, 1), okT).dice[0]
    if (needT <= 6 && sr !== 1 && sr >= needT) { say(game, 'roll', `Hit, wounded; Armour Save ${needT}+: ${sr} — saved.`); return 0 }
    if (sv.ward) { const wd = rollDice(game.rng, 1)[0]; if (wd >= sv.ward) { say(game, 'roll', `Hit, wounded; Ward save ${sv.ward}+: ${wd} — saved.`); return 0 } }
    const mw = rollDice(game.rng, 1)[0]
    say(game, 'roll', `Hit (${hit}), wounded (${wr}), not saved: Multiple Wounds D6 = ${mw}.`)
    return applyMultipleWounds(game, b, [mw], 'Thump with Club')
  }
  const n = rollDice(game.rng, 1)[0] + 1
  say(game, 'roll', `Giant Attacks D6 = 6: JUMP UP & DOWN — ${b.name} suffers D6+1 = ${n} Strength ${S} hits, no armour save.`)
  return spellHitsCombat(game, b, n, S)
}

function spellHitsCombat (game, b, n, S) {
  const T = (alive(b).find(m => m.role === 'rank') || alive(b)[0]).profile.T ?? 3
  const need = toWoundNeed(S, T)
  const d = rollDice(game.rng, n)
  let w = need == null ? 0 : d.filter(x => x !== 1 && x >= need).length
  say(game, 'roll', `To Wound S${S} against T${T} need ${need}+: [${d.join(' ')}] — ${w} wounds, no armour save.`)
  const sv = saveFor(b, { strength: S, magical: true, spell: true })
  if (w && sv.ward) { const wd = rollDice(game.rng, w); w -= wd.filter(x => x >= sv.ward).length }
  const counted = w
  if (w) applyWounds(game, b, w, 'Jump Up & Down')
  return counted
}
