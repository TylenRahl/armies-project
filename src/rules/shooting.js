import { spellShield, spellVolley } from './armySpells.js'
import { stampede, isStampeder } from './gearUnits.js'
import { cloakRoll, reflectFlames } from './gearMore.js'
import { gearShot, afterGearVolley } from './gearShooting.js'
// The Shooting phase, one unit at a time, and Stand & Shoot.
//
// tow: the-shooting-phase__the-shooting-phase-sequence.md (Rulebook p.136): choose a unit and
//   declare its target, roll To Hit, roll To Wound and make saves, remove casualties and test
//   for Panic — the whole sequence for one unit before the next.
// tow: the-shooting-phase__who-can-shoot.md: not after charging or marching, not engaged, not fleeing.
// tow: the-shooting-phase__how-many-shots.md: once a phase; Attacks do not add shots.
// tow: the-shooting-phase__check-line-of-sight.md / check-range.md / we-cant-all-shoot.md:
//   each front-rank model checks its own sight and range; models that cannot, do not shoot.
//   Stand & Shoot assumes the charger came into range.
// tow: the-shooting-phase__shooting-into-combat.md: not at units engaged in combat.
// tow: the-shooting-phase__shooting-with-more-than-one-rank.md: Volley Fire — half the models
//   in each rank behind the front rank also shoot, rounding up.
// tow: the-shooting-phase__roll-to-hit-shooting.md: BS1 6+, BS2 5+, BS3 4+, BS4 3+, BS5 2+;
//   a natural 1 always misses.
// WAP Rulebook p.26: To Hit modifiers are cumulative; there is no long range penalty in WAP (a target is
//   either within the weapon's maximum range or it is not).
// tow: the-shooting-phase__moving-and-shooting.md: moved for any reason this turn, including
//   rallying and reforming.
// tow: the-shooting-phase__target-behind-partial-cover.md / target-behind-full-cover.md.
// tow: the-shooting-phase__7-to-hit.md: 7 = a 6 then 4+, 8 = 6 then 5+, 9 = 6 then 6, 10 impossible.
// tow: the-shooting-phase__bs-of-6-or-higher.md: BS6+ re-rolls misses (the modifiers apply to
//   the first roll only).
// tow: the-shooting-phase__roll-to-wound-shooting.md: the To Wound chart; a natural 1 fails.
// tow: the-shooting-phase__too-tough-to-wound.md: S six or more below T cannot wound.
// tow: the-shooting-phase__make-armour-saves-shooting.md / armour-piercing.md /
//   determining-armour-value.md / more-than-one-save.md / ward-saves.md.
// tow: the-shooting-phase__remove-casualties-shooting.md, removing-casualties__*.md.
// tow: the-shooting-phase__make-panic-tests.md: lost more than a quarter of the models it had
//   at the start of the phase: Panic test (Leadership). Once a phase (no-need-for-hysterics).
// tow: the-shooting-phase__fall-back-or-flee.md: failed — more than half its starting models
//   (WAP Rulebook p.40: failed, it flees directly away from the shooters.)

import { attackIsMagical, etherealRules, armourSourceAllowed } from './specialRules.js'
import { inStormOfAsh } from './chaosdwarfs.js'
import { drenched } from './lizardmen.js'
import { screenedTeam } from './ratmen.js'
import { arrowsOfAsaph, dryAsDust, lightProtected } from './tombkings.js'
import { petrifying } from './darkelves.js'
import { abyssal } from './highelves.js'
import { armyHooks, statMod } from './armies/index.js'
import { hawkEyed, spectralHounds } from './woodelves.js'
import { insignificant } from './ogres.js'
import { bannersOf as bannersOfT } from './items.js'
import { addEffect } from './spells.js'
import { commandRange } from './leadership.js'
import { dwarfCrafted, standsBack, opticsLongRange, artilleryMaster, useArtilleryMaster } from './dwarfs.js'
import { vowIgnoresPanic } from './knightland.js'
import { disdains } from './renegade.js'
import { holyFervour } from './leadership.js'
import { breathOfChange, weaponChoices, breathe, pigeonBomb } from './specialShots.js'
import { ASSORTED, stableFiringPlatform } from './vehicles.js'
import { protectedBoss } from './trolls.js'
import { say } from './game.js'
import { rollDice } from './dice.js'
import { add, sub, mul, dot, dirOf, rightOf, pointSegDist } from './geometry.js'
import { corners, centre, arcOfUnit, chargeZone, alive, filesOf, ranksOf, modelCount, distanceBetween, hasRule, modelSlots, isDead, fearsFire } from './units.js'
import { sightTo, eyes } from './sight.js'
import { onTable } from './game.js'
import { armourPiercingOf, strengthSaveMod } from './saves.js'
import { routeHits, separateTargetHits, separateTargetOk } from './characterHits.js'
import { rangedWeaponsOf, toWoundNeed, armourNeed, saveFor, spellMod, spellRerolls, applyWounds, applyMultipleWounds, isChariot, hasCrewPlatform, itemSaveRerolls, charmedWard, armourWorn } from './damage.js'
import { itemFlag, multipleWounds, itemWith, itemName, itemLeft, spendItem } from './items.js'
import { dN } from './dice.js'
import { leadershipTest } from './leadership.js'
import { fleeFrom, fleeMove, reformToFace } from './charge.js'
import { machineShoot, isWarMachine, machineTargets, diveForCover, divingForCover } from './warMachines.js'
import { effectsOn, inAura, spellHits } from './spells.js'
import { onHill, terrainCover } from './terrain.js'
import { garrisonDistance, garrisonShooters } from './buildings.js'
import { woundBonus } from './terrainFeatures.js'
import { unitStrength, modelStrength } from './troops.js'
import { lightTroopsPenalty } from './specialRules.js'

export function canShoot (game, u, weapon = null) {
  if (u.status.removed || isDead(u)) return { ok: false, reason: 'it is gone' }
  if (u.status.noShoot) return { ok: false, reason: 'it cannot shoot out of the sandstorm' }
  if (u.status.itemBan?.shoot) return { ok: false, reason: `${u.status.itemBan.from}: it cannot shoot` } // (the Guqin of Everlasting Repose, commandItems.js)
  { const ban = armyHooks.shootBan(game, u, { weapon }); if (ban.length) return { ok: false, reason: ban.join('; ') } } // registry 'shootBan' hook (Treachery, Animosity, Bicker)
  if (isWarMachine(u)) {
    if (u.status.shot) return { ok: false, reason: 'it has already shot' }
    if (u.status.fleeing) return { ok: false, reason: 'its crew are fleeing' }
    if (u.status.engaged) return { ok: false, reason: 'it is engaged in combat' }
    if (u.status.stupid) return { ok: false, reason: 'it is Stupid this turn' }
    // WAP Rulebook p.68 (War Machines and Panic): the crew dived for cover and cannot shoot in their next Shooting phase
    if (divingForCover(game, u)) return { ok: false, reason: 'its crew are sheltering after a failed Panic test' }
    return { ok: true }
  }
  const w = rangedWeaponsOf(u)
  if (!w.length && !weaponChoices(u).length) return { ok: false, reason: 'no missile weapons' }
  if (u.status.stupid) return { ok: false, reason: 'it is Stupid this turn' }
  if (u.status.shot) return { ok: false, reason: 'it has already shot' }
  if (u.status.charged || u.status.declaredCharge) return { ok: false, reason: 'it charged' }
  // (special-rules__stable-firing-platform.md: a War Wagon's crew shoot even after it marched)
  // WAP Rulebook p.44: a unit that marched, reformed or rallied cannot shoot; p.44 (Fire on the March) and p.50: Fast Cavalry
  // and Skirmishers can (at -1, unless the weapon is Move or Fire)
  const onTheMarch = hasRule(u, 'Fast Cavalry') || u.formation === 'skirmish'
  if ((u.status.reformed || u.status.rallied) && !onTheMarch) return { ok: false, reason: 'it reformed or rallied' }
  if (u.status.marched && !stableFiringPlatform(u) && !onTheMarch) return { ok: false, reason: 'it marched' }
  if (u.status.engaged) return { ok: false, reason: 'it is engaged in combat' }
  if (u.status.fleeing) return { ok: false, reason: 'it is fleeing' }
  if (w.some(x => hasRuleW(x, 'Move or Shoot')) && (u.status.moved || u.status.countsAsMoved)) return { ok: false, reason: 'its weapons are Move or Shoot and it moved' }
  return { ok: true }
}
// The WAP books print some rules under other names than the known world table: Move or Fire = Move or Shoot,
// Quick to Fire = Quick Shot, March & Shoot = Move & Shoot (WAP Rulebook p.57-58 weapon profiles, p.45 Move or Fire, p.48 Quick to Fire).
const RULE_ALIASES = { 'Move or Shoot': ['Move or Fire'], 'Quick Shot': ['Quick to Fire'], 'Move & Shoot': ['March & Shoot'] }
const hasRuleW = (w, name) => [name, ...(RULE_ALIASES[name] || [])].some(n => (w.rules || []).some(r => r === n || r.startsWith(n + ' (')))

// Distance from a point to the nearest part of a unit.
function pointToUnit (p, t) {
  const cs = corners(t)
  let best = Infinity
  for (let i = 0; i < 4; i++) best = Math.min(best, pointSegDist(p, cs[i], cs[(i + 1) % 4]))
  return best
}

export function shootingTargets (game, u) {
  if (isWarMachine(u)) return machineTargets(game, u).map(x => ({ unit: x.unit, distance: x.distance, long: false }))
  const out = []
  const w = isWarMachine(u) ? null : rangedWeaponsOf(u)[0]
  // WAP Rulebook p.64: a lone character can be targeted; a hit on him may be passed on by "Look Out, Sir!" (characterHits.js)
  const enemies = onTable(game).filter(t => t.side !== u.side && !t.status.engaged)
  const closest = enemies.slice().sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
  for (const t of onTable(game)) {
    if (t.side === u.side || t.status.engaged) continue
    // (special-rules__hawk-eyed-archer.md: a Waystalker may target any enemy character it can see)
    // tow: special-rules__spectral-hounds.md: Hunt King, whilst his Hounds remain, cannot be targeted by enemy shooting
    if (spectralHounds(t)) continue
    // tow: special-rules__targeting-weapon-teams.md: a Weapon Team by its parent, unless the closest (ratmen.js)
    if (t !== closest && screenedTeam(game, t, distanceBetween)) continue
    if (protectedBoss(game, t, closest)) continue // special-rules__protect-da-boss.md (trolls.js)
    if (standsBack(game, t)) continue // special-rules__stand-back-chief.md (dwarfs.js)
    // magic-item__mantle-of-drifting-shadow.md: not targeted by shooting from more than 6" away
    if (itemFlag(t, 'farShotImmune', { personal: true }) && distanceBetween(u, t) > 6) continue
    const s = sightTo(game, u, t)
    if (!s.sees) continue
    const d = garrisonDistance(game, u, t) // WAP Rulebook p.79: from the closest point of the building
    const range = w ? w.range : (u.machine?.range ?? 0)
    if (range && d > range) continue
    out.push({ unit: t, distance: d, long: w ? d > w.range / 2 : false, cover: s.visibleFraction })
  }
  return out.sort((a, b) => a.distance - b.distance)
}

// How many models shoot (the `long` count is kept for the callers but carries no penalty in WAP, p.26).
function shooters (game, u, t, w, standAndShoot) {
  // tow: troop-types-in-detail__firing-platform.md / split-profile-chariots.md: every chariot's
  // crew shoot, in any direction; each chariot in range shoots with its whole crew
  if (hasCrewPlatform(u)) {
    const crew = u.crew?.[0]?.count || 1
    const d = distanceBetween(u, t)
    if (!standAndShoot && d > w.range) return { n: 0, long: 0, volley: 0 }
    const n = modelCount(u) * crew
    return { n, long: !standAndShoot && d > w.range / 2 ? n : 0, volley: 0 }
  }
  // WAP Rulebook p.79: five models a floor shoot from a building, range measured from the building
  if (u.status.garrison) { const n = garrisonDistance(game, u, t) <= w.range || standAndShoot ? garrisonShooters(game, u) : 0; return { n, long: 0, volley: 0 } }
  const es = eyes(u)
  let inRange = 0; let long = 0
  for (const e of es) {
    const d = pointToUnit(e, t)
    if (!standAndShoot && d > w.range) continue
    inRange++
    if (!standAndShoot && d > w.range / 2) long++
  }
  // models in the front rank that are there (an incomplete single rank is all front)
  inRange = Math.min(inRange, Math.min(filesOf(u), modelCount(u)))
  long = Math.min(long, inRange)
  // tow: battlefield-terrain__vantage-point.md / special-rules__large-target.md: one more rank shoots
  // from a hill
  let volley = 0
  // (Large Target only changes the Line of Sight value, WAP Rulebook p.77; the old extra rank is gone)
  const extraRank = onHill(game, u) ? 1 : 0
  for (let r = 1; r <= extraRank && r < ranksOf(u); r++) volley += Math.max(0, Math.min(filesOf(u), modelCount(u) - r * filesOf(u)))
  // tow: special-rules__volley-fire.md: not after moving for any reason, not when standing and shooting
  if (hasRuleW(w, 'Volley Fire') && !standAndShoot && !(u.status.moved || u.status.countsAsMoved || u.status.reformed)) {
    const per = filesOf(u)
    const n = modelCount(u)
    for (let r = 1 + extraRank; r < ranksOf(u); r++) {
      const inRank = Math.min(per, n - r * per)
      volley += Math.ceil(inRank / 2)
    }
  }
  return { n: inRange + volley, long: long + (volley && long === inRange ? volley : 0), volley }
}

// The score to hit for a Ballistic Skill: BS1 needs 6, BS2 5 ... BS6 needs 1, and it keeps going
// down (BS7 0, BS8 -1 ... BS10 -3), so high BS soaks up shooting penalties. A natural 1 still always fails.
// WAP Rulebook p.26 (Roll To Hit, Ballistic Skill table)
export const baseToHit = bs => 7 - bs

// Roll To Hit for `n` dice needing `need` (which may be 7+). Returns { dice, hits, text }.
export function rollToHit (game, n, need, { bs = 3, rerollMisses = false, firstNeed, rerollOnes = null, rerollSixes = null, spellRerolls: spellRr = [] } = {}) {
  rerollSixes = rerollSixes || game.lastShooter?.status?.reroll6s || null // (Brawn-Khan'll Fix It)
  let dice = rollDice(game.rng, n)
  let onesNote = ''
  // spell re-rolls To Hit (WAP Rulebook p.92): each die at most once (general-principles re-rolls)
  const spellDone = dice.map(() => false)
  for (const rr of spellRr) {
    const idx = dice.map((d, i) => i).filter(i => !spellDone[i] && rr.test(dice[i], dice[i] !== 1 && dice[i] >= need))
    if (!idx.length) continue
    const again = rollDice(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; spellDone[i] = true })
    onesNote += `; ${idx.length} re-rolled (${rr.why}): [${again.join(' ')}]`
  }
  // (spell__swirling-mists.md: shooting at the caster or its unit, natural 6s To Hit must be re-rolled)
  if (rerollSixes && dice.includes(6)) {
    const k = dice.filter(d => d === 6).length
    const again = rollDice(game.rng, k)
    onesNote += `; ${k} natural 6${k === 1 ? '' : 's'} re-rolled (${rerollSixes}): [${again.join(' ')}]`
    dice = [...dice.filter(d => d !== 6), ...again]
    // (general-principles__re-rolls.md: a die re-rolled once is not re-rolled again — those stand)
    rerollOnes = null; rerollMisses = false
  }
  let rerolledMissed = 0
  if (rerollOnes && dice.includes(1)) {
    const k = dice.filter(d => d === 1).length
    const again = rollDice(game.rng, k)
    onesNote += `; ${k} natural 1${k === 1 ? '' : 's'} re-rolled (${rerollOnes}): [${again.join(' ')}]`
    // no dice is re-rolled twice (general-principles__re-rolls.md)
    rerolledMissed = again.filter(d => d === 1 || (need <= 6 && d < need) || need > 6).length
    dice = [...dice.filter(d => d !== 1), ...again]
  }
  let hits = 0
  const notes = []
  const follow = { 7: 4, 8: 5, 9: 6 }
  const extra = []
  for (const d of dice) {
    if (d === 1) continue
    if (need <= 6) { if (d >= need) hits++ } else if (need <= 9 && d === 6) extra.push(follow[need])
  }
  if (extra.length) {
    const again = rollDice(game.rng, extra.length)
    const ok = again.filter((d, i) => d >= extra[i]).length
    hits += ok
    notes.push(`natural 6s rolled again needing ${extra[0]}+: [${again.join(' ')}] — ${ok} hit`)
  }
  let text = `To Hit: ${n} dice [${dice.join(' ')}] need ${need > 9 ? 'impossible (10+)' : need > 6 ? `${need}+ (a 6, then ${follow[need]}+)` : need + '+'} — ${hits} hit${hits === 1 ? '' : 's'}`
  if (rerollMisses) {
    const misses = Math.max(0, n - hits - rerolledMissed)
    const r = rollDice(game.rng, misses)
    const second = Math.max(2, firstNeed)
    const ok = r.filter(d => d !== 1 && d >= second).length
    hits += ok
    text += `; BS${bs} re-rolls the ${misses} misses needing ${second}+: [${r.join(' ')}] — ${ok} more`
  }
  if (notes.length) text += '; ' + notes.join('; ')
  return { dice, hits, text: text + onesNote }
}

export async function shoot (game, u, t, ask, { standAndShoot = false, point = null, weapon = null, grapeshot, indirect = false, sniper = false, targetCharacter = null, multiple = null } = {}) {
  game.lastShooter = u // (special-rules__curse-of-the-necropolis.md: whose attack slew it — tombkings.js)
  { const why = spellShield(game, u, t); if (why) { say(game, 'bad', `${why}.`); return } }
  // (Curse of the Midnight Wind: shooting that does not use Ballistic Skill needs a 4+ first)
  if (u.status.windCursed && (isWarMachine(u) || /^breath/.test(weapon || ''))) { const d = rollDice(game.rng, 1)[0]; say(game, 'roll', `Curse of the Midnight Wind: ${d}, needs 4+${d < 4 ? ' — the shot is lost' : ''}.`); if (d < 4) { u.status.shot = true; return } }
  if (!cloakRoll(game, u, t, 'shoot at')) { u.status.shot = true; return }
  if (t.status.sandHidden) { say(game, 'bad', `${u.name} cannot see ${t.name} through the sandstorm.`); return }
  if (isWarMachine(u)) {
    // WAP Rulebook p.68: war machine weapons have Slow to Fire (no Stand & Shoot) as well as Move or Fire
    if (standAndShoot) { say(game, 'bad', `${u.name} cannot Stand & Shoot: Slow to Fire (WAP Rulebook p.68).`); return }
    const c = canShoot(game, u)
    if (!c.ok) { say(game, 'bad', `${u.name} cannot shoot: ${c.reason}.`); return }
    return machineShoot(game, u, t, ask, { point, grapeshot, indirect })
  }
  // WAP Rulebook p.46 (Slow to Fire): such a weapon cannot be used to Stand and Shoot
  if (standAndShoot && rangedWeaponsOf(u).length && rangedWeaponsOf(u).every(x => hasRuleW(x, 'Slow to Fire'))) { say(game, 'bad', `${u.name} cannot Stand & Shoot: Slow to Fire (WAP Rulebook p.46).`); return }
  const c = standAndShoot ? { ok: true } : canShoot(game, u, weapon)
  if (!c.ok) { say(game, 'bad', `${u.name} cannot shoot: ${c.reason}.`); return }
  // which weapon (specialShots.js weaponChoices): the first of its missile weapons unless one is named
  const choice = weapon || weaponChoices(u)[0]?.id || null
  const s = sightTo(game, u, t)
  // (a Breath Weapon is the flame template: it needs no line of sight of its own)
  // (weapons-of-war__pigeon-bombs.md: "an enemy unit that is within 24"" — no line of sight asked for either)
  if (!standAndShoot && !s.sees && !/^breath/.test(choice || '') && choice !== 'pigeon') { say(game, 'bad', `${u.name} cannot see ${t.name}.`); return }
  if (choice === 'breath:change' && !standAndShoot) return breathOfChange(game, u, t)
  if (/^breath:\d+$/.test(choice || '') && !standAndShoot) { u.kit.breath = u.kit.breaths[Number(choice.slice(7))] || u.kit.breath; return breathe(game, u, t) }
  if (choice === 'breath' && !standAndShoot) return breathe(game, u, t)
  if (choice === 'pigeon' && !standAndShoot) return pigeonBomb(game, u, t)
  if (choice === 'machine' && !standAndShoot) return machineShoot(game, u, t, ask, { point })
  // tow: special-rules__assorted-weapons.md: each crew member with a missile weapon shoots it
  if (choice === 'crew') {
    u.status.shot = true
    for (const w of rangedWeaponsOf(u).filter(w => ASSORTED.missile.includes(w.key))) {
      if (t.status.removed || isDead(t)) break
      await shootWeapon(game, u, t, ask, w, s, { standAndShoot, one: true, targetCharacter })
    }
    if (standAndShoot) panicTheChargers(game, t, u)
    else afterShooting(game, t, u)
    return
  }
  const w = (choice?.startsWith('ranged:') && rangedWeaponsOf(u).find(x => x.key === choice.slice(7))) || rangedWeaponsOf(u)[0]
  if (!w) { say(game, 'bad', `${u.name} has nothing to shoot with.`); return }
  // (a weapon shot as a bolt thrower, stone thrower or its own way: rules/gearShooting.js; not a Stand & Shoot)
  if (w.flags?.shot) {
    if (standAndShoot) { say(game, 'bad', `${w.name} cannot Stand & Shoot.`); return }
    // (a shot refused, out of range, spends nothing)
    if (await gearShot(game, u, t, w, s) === false) return
    if (w.flags.oneShot && w.itemId && itemLeft(u, w.itemId) > 0) { spendItem(u, w.itemId); u.kit = null; say(game, '', `${u.name}'s ${w.name} is spent (one use only).`) }
    return
  }
  u.status.shot = true
  game.lastHits = 0
  const lost = await shootWeapon(game, u, t, ask, w, s, { standAndShoot, sniper: sniper && hasRule(u, 'Sniper'), targetCharacter, multiple })
  afterGearVolley(game, u, t, w, game.lastHits, lost || 0, unitStrength)
  // (a weapon used as well as the one shot: War Hawks, WAP Albion p.15)
  if (!standAndShoot) for (const extra of rangedWeaponsOf(u).filter(x => x.flags?.alsoShoots && x.key !== w.key)) {
    if (t.status.removed || isDead(t) || distanceBetween(u, t) > extra.range) continue
    if (extra.flags.shot) await gearShot(game, u, t, extra, s)
    else await shootWeapon(game, u, t, ask, extra, s, { one: true })
  }
  // Stand & Shoot wounds count towards the combat result (the-combat-phase__unsaved-wounds-inflicted.md)
  if (standAndShoot) t.status.standShootWounds = (t.status.standShootWounds || 0) + (lost || 0)
  if (standAndShoot) panicTheChargers(game, t, u)
  else afterShooting(game, t, u)
}

// WAP Rulebook p.69 (Heavy Casualties): chargers that lose 25% or more to a Stand & Shoot test for Panic at once; if
// they flee, their charge is over
function panicTheChargers (game, charger, shooter) {
  afterShooting(game, charger, shooter)
  if (!charger.status.fleeing && !charger.status.removed) return
  charger.status.declaredCharge = null
  charger.status.chargeFailed = true
  charger.status.moved = true
}

// THE TO HIT SUMS for unit `u` shooting weapon `w` at `t`: the Ballistic Skill and every modifier, [name, value]
// (negative makes it harder), WAP Rulebook p.26-27. Decides nothing and rolls nothing: shootWeapon uses it to shoot,
// and the battle screen's Shoot pips (ui/phases.js shootMode) show it before the shot. `s` is sightTo(game, u, t).
// (spell modifiers are added per batch by shootWeapon; shotPreview below adds them too)
export function toHitModifiers (game, u, t, w, s, { standAndShoot = false, sniper = false, multiple = false } = {}) {
  const blunder = w.key === 'blunderbuss'
  const moved = !standAndShoot && (u.status.moved || u.status.countsAsMoved || u.status.reformed)
  // tow: special-rules__clouds-of-soot-and-smoke.md: an Engineer on foot within 3" of a friendly war machine is behind full cover
  const soot = sootCover(game, t)
  // (dwarfs.js: an Entrenched unit is behind partial cover at least)
  // (weapons-of-war__blood-vulture.md: Ignores Cover)
  const cover = hasRuleW(w, 'Ignores Cover') || hasRule(u, 'Ignores Cover') ? 0 : soot || itemFlag(t, 'disguise') ? -2 : s.visibleFraction >= 1 ? (t.status.entrenched ? -1 : 0) : s.visibleFraction >= 0.5 ? -1 : -2
  const bs = Math.max(1, Math.min(10, ((hasCrewPlatform(u) ? u.crew?.[0]?.profile.BS : (alive(u).find(m => m.role === 'rank') || alive(u)[0]).profile.BS) ?? 3) + statMod(game, u, 'BS', alive(u)[0]))) // registry 'stat' hook
  const mods = []
  // tow: special-rules__ponderous.md (-2 for moving), quick-shot.md (no moving penalty)
  if (moved && !hasRuleW(w, 'Move & Shoot') && !hasRuleW(w, 'Quick Shot') && !hasRule(u, 'Quick Shot') && !hasRule(u, 'Quick to Fire') && !hasRule(u, 'Move & Shoot')) mods.push(['moved', hasRuleW(w, 'Ponderous') ? -2 : -1])
  // (special-rules__dwarf-crafted.md: no -1 for Dwarf Crafted missile weapons)
  // (magic-item__banner-of-confidence.md: nor for its unit)
  if (standAndShoot && !blunder && !dwarfCrafted(u) && !itemFlag(u, 'standShootNoPenalty')) mods.push(['Stand & Shoot', -1])
  // (special-rules__vortex-of-souls.md, Light of Protection: -1 to hit a unit it shields — tombkings.js)
  if (lightProtected(game, t, distanceBetween)) mods.push(['the Light of Protection', -1])
  // (spell__monsoon.md: a drenched unit -1 To Hit — lizardmen.js)
  if (drenched(u)) mods.push(['drenched', -1])
  // (spell__storm-of-ash.md: within 9" of its caster — chaosdwarfs.js)
  if (inStormOfAsh(game, u, distanceBetween)) mods.push(['the Storm of Ash', -1])
  if (t.status.glitter) mods.push(['Glittering Robe', -1])
  if (skirmishersPenalty(t)) mods.push(['Skirmishers', -1])
  // a lone model of Unit Strength 2 or less: -1   WAP Rulebook p.26 (Lone Model)
  if (modelCount(t) === 1 && (t.joined || []).filter(c => !c.status?.removed).length === 0 && unitStrength(t) <= 2) mods.push(['lone model', -1])
  // magic-item__banner-of-swirling-wind.md: -1 To Hit to shoot at its unit
  if (itemFlag(t, 'shotAtPenalty')) mods.push([t.banner === 'icon-of-darkness' || bannersOfT(t).includes('icon-of-darkness') ? 'Icon of Darkness' : 'Banner of Swirling Wind', -1])
  // tow: magic-item__diabolic-splendour.md: shooting at its bearer or the unit it has joined, -1
  if ([t, ...(t.joined || []).filter(c => !c.status?.removed)].some(c => itemFlag(c, 'splendour', { personal: true }))) mods.push(['Diabolic Splendour', -1])
  // magic items with phase 'shooting' (itemEffects.js): the shooter's unit (and a character joined to it) +To Hit
  // (Focal Lens of the Engineer, WAP Dwarfs p.4); missile attacks at the target or its joined characters -To Hit (Sacred Incense ...)
  { const bonus = [u, ...(u.joined || []).filter(c => !c.status?.removed)].reduce((n, c) => n + (Number(itemFlag(c, 'shootHitBonus', { personal: true })) || 0), 0)
    if (bonus) mods.push(['magic item', bonus])
    const pen = Math.max([t, ...(t.joined || []).filter(c => !c.status?.removed)].reduce((n, c) => Math.max(n, Number(itemFlag(c, 'shootHitPenalty', { personal: true })) || 0), 0), t.upgradeHitPenalty?.missile ? 1 : 0) // (an upgrade's -1 To Hit against missiles: rules/upgrades.js)
    if (pen) mods.push(['magic item, shot at', -pen]) }
  // WAP Rulebook p.82 (Sniper): a Sniper shot is a further -1 To Hit (a template weapon cannot, checked by the caller)
  if (sniper) mods.push(['Sniper shot', -1])
  if (u.status?.cursedHit) mods.push([u.status.cursedHit, -1]) // (the Blessed Blade of Sunlord, WAP Desert Dead p.31: for the rest of the game)
  if (cover === -1) mods.push(['partial cover', -1])
  if (cover === -2) mods.push(['full cover', -2])
  // WAP Rulebook p.26-27, p.74, p.76: soft (-1) or hard (-2) cover from forests, obstacles and the like; the worse
  // of that and any cover above applies, they do not stack
  if (!(hasRuleW(w, 'Ignores Cover') || hasRule(u, 'Ignores Cover'))) {
    const tc = terrainCover(game, u, t)
    if (tc < cover || (tc < 0 && cover === 0)) {
      const i = mods.findIndex(m => /cover/.test(m[0])); if (i >= 0) mods.splice(i, 1)
      mods.push([tc === -1 ? 'soft cover (terrain)' : 'hard cover (terrain)', tc])
    }
  }
  // tow: special-rules__multiple-shots.md: X times each at a further -1 To Hit (the choice is the caller's)
  if (multiple && !blunder) mods.push(['Multiple Shots', -1])
  { const tsa = armyHooks.toHitShotAgainst(game, t, { foe: u, weapon: w, moved }); if (tsa) mods.push(['army rule (target)', tsa]) } // registry 'toHitShotAgainst' hook, run for the TARGET's army (Forest Stalker, Chameleon)
  { const ts = armyHooks.toHitShot(game, u, { foe: t, weapon: w, moved }); if (ts) mods.push(['army rule', ts]) } // registry 'toHitShot' hook: +1 helps the shooter (same sign as the other mods)
  // tow: magic-item__rune-of-accuracy.md: no negative To Hit modifiers (runes.js)
  if (w.flags?.accuracy) mods.length = 0
  return { bs, mods }
}

// What a shot at `t` would need, for the Shoot pips: { need, first, bs, mods, models } or null when it cannot be
// worked out (a war machine, no weapon, out of sight). Rolls nothing. Multiple Shots and a Sniper shot are the
// player's choice when shooting, so they are left out here.
export function shotPreview (game, u, t, weaponId = null, { multiple = false } = {}) {
  // (a war machine, a crew platform, a breath or pigeon bombs, a unit of assorted weapons shoot by their own rules: no
  // preview; with no weapon named the shot is the first of weaponChoices, so that must be a plain ranged weapon)
  if (isWarMachine(u) || hasCrewPlatform(u) || (weaponId && !weaponId.startsWith('ranged:'))) return null
  if (!weaponId && weaponChoices(u)[0] && !weaponChoices(u)[0].id.startsWith('ranged:')) return null
  const ws = rangedWeaponsOf(u)
  const w = (weaponId && ws.find(x => x.key === weaponId.slice(7))) || ws[0]
  if (!w || w.template || w.breath) return null
  const s = sightTo(game, u, t)
  if (!s.sees) return null
  const ms = hasRuleW(w, 'Multiple Shots') ? ((w.rules.find(r => r.startsWith('Multiple Shots')).match(/\(([^)]+)\)/) || [])[1] || '1') : null
  const { bs, mods } = toHitModifiers(game, u, t, w, s, { multiple: !!(ms && multiple) })
  const m = [...mods]
  if (!arrowsOfAsaph(u)) { const sm = spellMod(game, u, 'toHit') + spellMod(game, t, 'toHitAgainst'); if (sm) m.push(['spell', sm]) }
  const total = arrowsOfAsaph(u) ? 0 : m.reduce((a, [, v]) => a + v, 0)
  const first = baseToHit(bs)
  // multipleShots: 'N' or 'D3' when the weapon may fire several times each (the Shoot pips then offer both)
  return { need: first - total, first, bs, mods: m, models: shooters(game, u, t, w, false).n, weapon: w.name, multipleShots: ms }
}

// The same for a unit of assorted weapons (a War Wagon's crew, each shooting its own weapon once: shoot() 'crew'):
// one line per weapon, [{ weapon, need, mods }], or null when it is not such a unit or cannot see the target.
// Rolls nothing. (Multiple Shots asked per weapon in the shot are left out here, as in shotPreview.)
export function crewShotPreview (game, u, t) {
  if (weaponChoices(u)[0]?.id !== 'crew') return null
  const s = sightTo(game, u, t)
  if (!s.sees) return null
  // (only the weapons that reach: shootWeapon fires nothing from a weapon with no model in range)
  return rangedWeaponsOf(u).filter(w => ASSORTED.missile.includes(w.key) && shooters(game, u, t, w, false).n > 0).map(w => {
    const { bs, mods } = toHitModifiers(game, u, t, w, s)
    const m = [...mods]
    const sm = spellMod(game, u, 'toHit') + spellMod(game, t, 'toHitAgainst')
    if (sm) m.push(['spell', sm])
    const total = arrowsOfAsaph(u) ? 0 : m.reduce((a, [, v]) => a + v, 0) // (the Arrows of Aspqueen ignore every modifier)
    return { weapon: w.name, bs, need: baseToHit(bs) - total, mods: m }
  })
}

// One weapon's volley. `one`: a single crew member shoots it (a War Wagon's assorted weapons).
async function shootWeapon (game, u, t, ask, w, s, { standAndShoot = false, one = false, sniper = false, targetCharacter = null, multiple = null } = {}) {
  const sh0 = shooters(game, u, t, w, standAndShoot)
  const sh = one ? { n: sh0.n ? 1 : 0, long: sh0.long ? 1 : 0 } : sh0
  if (!sh.n) { say(game, 'bad', `${u.name}: no model is in range of ${t.name}${one ? ` with its ${w.name}` : ''}.`); return 0 }
  // weapons-of-war__blunderbuss.md: no negative modifiers for long range, Multiple Shots or Stand & Shoot
  const blunder = w.key === 'blunderbuss'
  // WAP Rulebook p.82 (Sniper): not with a template weapon
  if (sniper && (w.template || w.breath)) { say(game, 'bad', `${u.name}: Sniper cannot be used with a template weapon (WAP Rulebook p.82).`); return 0 }
  // tow: special-rules__multiple-shots.md: fire once, or X times each at a further -1 To Hit
  let shots = 1
  let many = false
  let rolledShots = 0 // the sides of a Multiple Shots (D3) dice, rolled per model
  if (hasRuleW(w, 'Multiple Shots')) {
    // (Multiple Shots (D3): the number is rolled — weapons-of-war__blunderbuss.md)
    const spec = (w.rules.find(r => r.startsWith('Multiple Shots')).match(/\(([^)]+)\)/) || [])[1] || '1'
    // (chosen beforehand on the Shoot pip: `multiple` true or false; otherwise asked)
    many = multiple != null ? !!multiple : ask ? await ask(`${u.name}: fire ${w.name} once each, or ${spec} times each${blunder ? '' : ' at -1 To Hit'} (Multiple Shots)?`, [[`${spec} shots each${blunder ? '' : ' (-1)'}`, true], ['One shot each', false]], { side: u.side }) : true
    if (many) {
      // special-rules__multiple-shots.md: "Where the number of Multiple Shots is generated by a dice roll, roll
      // separately for each model" — rolled per model below (shotsFor), else X each
      const m = String(spec).match(/^D(\d)$/i)
      if (m) rolledShots = Number(m[1])
      else shots = Number(spec) || 1
    }
  }
  const { bs, mods } = toHitModifiers(game, u, t, w, s, { standAndShoot, sniper, multiple: many })
  say(game, 'h', `${u.name} ${standAndShoot ? 'STANDS & SHOOTS at' : 'shoots at'} ${t.name} with ${w.name} (range ${w.range}", S${w.S}${w.AP ? ', AP ' + w.AP : ''}${w.rules?.length ? ', ' + w.rules.join(', ') : ''}).`)
  const batches = []
  const normal = sh.n - sh.long
  const shotsFor = k => {
    if (!rolledShots || !k) return k * shots
    const r = rollDice(game.rng, k).map(d => rolledShots === 3 ? Math.ceil(d / 2) : d)
    say(game, 'roll', `${w.name}: Multiple Shots (D${rolledShots}), one roll for each of ${k} model${k === 1 ? '' : 's'}: ${r.join(' + ')} = ${r.reduce((a, b) => a + b, 0)} shots.`)
    return r.reduce((a, b) => a + b, 0)
  }
  if (normal) batches.push({ n: shotsFor(normal), long: false })
  if (sh.long) batches.push({ n: shotsFor(sh.long), long: true })
  let hits = 0
  let poisoned = 0
  for (const b of batches) {
    // (flag autoHit: every shot hits automatically, no roll — the Pinaka, WAP Kingdoms of Ind)
    if (w.flags?.autoHit) { hits += b.n; say(game, 'roll', `${b.n} shot${b.n === 1 ? '' : 's'} from ${w.name}: they hit automatically.`); continue }
    // (special-rules__range-finding-optics.md: Guild Engineer and his unit, no -1 for Long Range)
    // (special-rules__abyssal-cloak.md: shooting a Sea Wyrm at long range, -2)
    // (WAP has no long range modifier: the Shooting Modifiers on WAP Rulebook p.26 do not list one)
    const m = [...mods]
    // tow: special-rules__arrows-of-aspqueen.md: no To Hit modifier of any kind (tombkings.js)
    if (!arrowsOfAsaph(u)) { // spell modifiers To Hit (WAP Rulebook p.21-22, p.90-94): +n helps the shooter; toHitAgainst is on the target
      const sm = spellMod(game, u, 'toHit') + spellMod(game, t, 'toHitAgainst')
      if (sm) m.push(['spell', sm])
    }
    const total = arrowsOfAsaph(u) ? 0 : m.reduce((a, [, v]) => a + v, 0)
    const first = baseToHit(bs)
    // modifiers are negative numbers, so they raise the score needed; 7+ needs a 6 then a second roll, 10+ is impossible
    // WAP Rulebook p.26 (7+ To Hit)
    const need = first - total
    // (no BS6+ re-rolls in WAP: the To Hit table on WAP Rulebook p.26 simply keeps going down)
    let ones = effectsOn(game, 'arrowAttraction', e => e.unitId === t.id).length ? 'the Curse of Arrow Attraction' : inAura(game, 'evilSun', u) ? "Evil Sun Shinin'" : u.status.warCry ? 'War Cry!' : null
    // (spell__jackals-incantation-of-cursed-blades.md: any rolls To Hit of a natural 1 — shooting too)
    if (!ones && effectsOn(game, 'jackal', e => e.unitId === u.id).length) ones = "Jackal's Incantation"
    // tow: special-rules__artillery-master.md: Quarrellers and Thunderers within an Engineer's Command range re-roll natural 1s (dwarfs.js)
    const master = !ones && artilleryMaster(game, u, commandRange)
    if (master) { useArtilleryMaster(game, master); ones = `${master.name}, Artillery Master` }
    if (!ones && w.flags?.rerollHit1) ones = itemName(itemWith(u, 'rerollHit1')) || (u.upgradeShootFlags?.rerollHit1 ? 'its upgrade' : w.name) // (a weapon's or upgrade's re-roll of 1s: the Aspect of Riverlord, WAP Desert Dead p.22)
    if (!ones && armyHooks.rerollHit1(game, u, { foe: t, shooting: true, weapon: w })) ones = 'an army rule' // registry 'rerollHit1' hook, now asked for shooting too (Yin Harmony)
    const mists = effectsOn(game, 'swirlingMists', e => e.unitId === t.id || (t.joined || []).some(c => c.id === e.unitId)).length ? 'Swirling Mists' : null
    // an item making missile fire at its bearer re-roll successful To Hit rolls (flag enemyRerollShotHits: the Black Shield,
    // WAP Albion; Valkmira, WAP Northland; the Light of Victory, WAP Estalia)
    const shotRr = itemFlag(t, 'enemyRerollShotHits', { personal: true }) ? [{ test: (d, ok) => ok, why: `hits, ${itemName(itemWith(t, 'enemyRerollShotHits'))}` }] : []
    const r = rollToHit(game, b.n, need, { bs, rerollMisses: !!w.flags?.rerollHit || (!isWarMachine(u) && !!itemFlag(u, 'rerollMissiles', { personal: true })) /* (a missile weapon re-rolling failed rolls To Hit: the Antique Handgun, Kurnotheal's Wrath) */, rerollOnes: ones, rerollSixes: mists, spellRerolls: [...spellRerolls(game, u, 'toHit'), ...spellRerolls(game, t, 'toHitAgainst'), ...shotRr] })
    // the line under the dice (ui/diceStrip.js) spells out the sum: base score, each modifier, the score needed
    say(game, 'roll', `${b.n} shot${b.n === 1 ? '' : 's'}, BS${bs} hits on ${first}+${m.length ? ': ' + m.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ') + ` = needs ${need}+` : ''}. ${r.text}.`)
    hits += r.hits
    // (spell__accursed-mirror.md: its natural 1s To Hit a S3 AP -1 hit on itself)
    if (effectsOn(game, 'accursedMirror', e => e.unitId === u.id).length && (r.dice || []).includes(1)) { const ones = r.dice.filter(d => d === 1).length; say(game, 'bad', `The Accursed Mirror: ${ones} natural 1${ones === 1 ? '' : 's'} — Strength 3 hits on ${u.name}.`); spellHits(game, u, ones, 3, -1, { label: 'Accursed Mirror: ' }) }
    // WAP Rulebook p.49 (Poisoned Attacks): +1 to the To Wound roll of every hit (not only natural 6s to hit); shooting too
    // (weapons-of-war__hagbane-tips.md: an Wood Elf longbow with them is Poisoned)
    if ((hasRule(u, 'Poisoned Attacks') || hasRuleW(w, 'Poisoned Attacks')) && !w.magic) poisoned += r.hits
  }
  // THE TABLE DRAWS THE VOLLEY (src/view/shotFx.js): who shot,
  // at whom, with what, how many shots and how many hit, once the To Hit dice are rolled. Told only; it decides nothing,
  // and with no table listening (node tests) nothing happens.
  game.onShot?.({ kind: 'volley', shooter: u, target: t, weapon: w.name, key: w.key, shots: batches.reduce((a, b) => a + b.n, 0), hits })
  if (hits) hits = spellVolley(game, u, t, hits, w.S) // (a Warp Shield, a Missile Mirror: armySpells.js)
  if (hits && hasRuleW(w, 'Flaming Attacks')) hits = reflectFlames(game, u, t, hits, w.S) // (Torgrim's Circlet)
  game.lastHits = hits
  // a one-shot magic missile (flag oneShot: the Black Arrow, WAP Knightland; the Mercurial Shot, WAP Empire): spent once fired
  if (w.flags?.oneShot && w.itemId && itemLeft(u, w.itemId) > 0) { spendItem(u, w.itemId); u.kit = null; say(game, '', `${u.name}'s ${w.name} is spent (one use only).`) }
  if (!hits) return 0
  // weapons-of-war__grenade-launching-blunderbuss.md: each successful hit causes D3+1 hits
  // tow: weapons-of-war__rivet-gun.md: each successful hit causes D3 hits
  if (w.key === 'rivet gun' || w.key === 'ogre gunner gun scatter shot') {
    const each = Array.from({ length: hits }, () => Math.ceil(rollDice(game.rng, 1)[0] / 2))
    say(game, 'roll', `${w.name}: each hit is D3 hits — ${each.join(' + ')} = ${each.reduce((a, b) => a + b, 0)}.`)
    hits = each.reduce((a, b) => a + b, 0)
  }
  if (w.key === 'grenade launching blunderbuss') {
    const each = Array.from({ length: hits }, () => Math.ceil(rollDice(game.rng, 1)[0] / 2) + 1)
    say(game, 'roll', `${w.name}: each hit is D3+1 hits — ${each.join(' + ')} = ${each.reduce((a, b) => a + b, 0)}.`)
    hits = each.reduce((a, b) => a + b, 0)
  }
  // a magic missile weapon whose every hit is D3 or D6 hits (flag hitMultiplyD: the Silver Shard, WAP Frostland: D6)
  if (w.flags?.hitMultiplyD) {
    const each = Array.from({ length: hits }, () => { const d = rollDice(game.rng, 1)[0]; return w.flags.hitMultiplyD === 3 ? Math.ceil(d / 2) : d })
    say(game, 'roll', `${w.name}: each hit is D${w.flags.hitMultiplyD} hits — ${each.join(' + ')} = ${each.reduce((a, b) => a + b, 0)}.`)
    hits = each.reduce((a, b) => a + b, 0)
  }
  // tow: magic-item__master-rune-of-bursting-flame.md: each hit is 2D3 hits
  if (w.flags?.burst) {
    const each = Array.from({ length: hits }, () => Math.ceil(rollDice(game.rng, 1)[0] / 2) + Math.ceil(rollDice(game.rng, 1)[0] / 2))
    say(game, 'roll', `${w.name}: the Master Rune of Bursting Flame — each hit is 2D3 hits: ${each.join(' + ')} = ${each.reduce((a, b) => a + b, 0)}.`)
    hits = each.reduce((a, b) => a + b, 0)
  }
  // tow: magic-item__rune-of-concussive-force.md: the unit hit is Stupid until the shooter's next Start of Turn
  if (w.flags?.concussive && !t.special.has('Stupidity')) {
    t.special.add('Stupidity')
    addEffect(game, { kind: 'concussive', side: u.side, until: 'nextStartOfTurn', revert: () => t.special.delete('Stupidity'), say: `${t.name} shakes off the Rune of Concussive Force.` })
    say(game, 'bad', `${t.name} is struck by the Rune of Concussive Force: it has Stupidity until ${u.name}'s next Start of Turn.`)
  }
  w = { ...w }
  if (inAura(game, 'evilSun', u)) w.AP = (w.AP || 0) - 1
  if (u.status.apBonus) w.AP = (w.AP || 0) - u.status.apBonus
  // (Sniper hits are not distributed, and Look Out, Sir! cannot be used: p.82)
  // WAP Rulebook p.63 (Shooting): a character of a troop type with a higher Unit Strength than the rest of his unit may be
  // targeted separately (missile attacks only, not templates): each hit on him is a D6, and on a 4+ it goes to the unit.
  if (targetCharacter && !sniper) {
    const ok = separateTargetOk(t, targetCharacter) && !w.template && !w.breath
    if (!ok) say(game, 'bad', `${targetCharacter.name} cannot be shot at separately (WAP Rulebook p.63): the hits go on ${t.name}.`)
    else {
      const sep = separateTargetHits(game, targetCharacter, t, hits)
      const src = standAndShoot ? 'Stand & Shoot' : 'shooting'
      let total = 0
      if (sep.toChar > 0) total += await resolveHits(game, u, targetCharacter, sep.toChar, w, { source: src, poisoned, routed: true })
      if (sep.toUnit > 0) total += await resolveHits(game, u, t, sep.toUnit, w, { source: src, poisoned })
      return total
    }
  }
  return resolveHits(game, u, t, hits, w, { source: standAndShoot ? 'Stand & Shoot' : 'shooting', poisoned, routed: sniper })
}

// (Evasive is an earlier-edition rule with no WAP equivalent: removed.)

// Wound, save and remove. Shared with the war machines.
export async function resolveHits (game, from, t, hits, w, { source = 'shooting', charged = false, poisoned = 0, routed = false } = {}) {
  // WAP Rulebook p.76 (Ice Attacks): hit by an Ice spell or missile, a unit Always Strikes Last until the start of the
  // attacker's next turn (strategy.js startOfTurn clears it)
  const icy = (w?.rules || []).includes('Ice Attacks') || (/^(shooting|Stand)/.test(source) && !!from && hasRule(from, 'Ice Attacks'))
  // WAP Rulebook p.74 (Flaming Attacks): remembered, for the Panic test its casualties may cause (not a spell's)
  const fiery = (w?.rules || []).includes('Flaming Attacks') || (!!from?.special && hasRule(from, 'Flaming Attacks'))
  if (hits > 0 && fiery && /^(shooting|Stand)/.test(source)) t.status.hitByFire = `${game.round}:${game.active}:${game.phase}`
  if (icy && hits > 0 && !t.status.iced && !hasRule(t, 'Ice Attacks') && !hasRule(t, 'Immunity (Ice Attacks)')) {
    t.status.iced = { by: from?.side ?? game.active }
    say(game, 'bad', `${t.name} is chilled by the ice: it Always Strikes Last until the attacker's next turn (WAP Rulebook p.76).`)
  }
  // (flag untouchable, for the turn: no missile attack can harm its bearer — the Torc of Protection, WAP Albion p.28)
  if (alive(t).length === 1 && itemFlag(t, 'untouchable', { personal: true })) { say(game, 'roll', `${t.name} cannot be harmed this turn (${itemName(itemWith(t, 'untouchable'))}).`); return 0 }
  // (flag enemyStrengthMinus 'all': missile attacks at its bearer at -1 Strength — the Cloak of Stars, WAP High Elves)
  if (itemFlag(t, 'enemyStrengthMinus', { personal: true }) === 'all' && typeof w.S === 'number') w = { ...w, S: Math.max(1, w.S - 1) }
  // WAP Rulebook p.63-64: hits on a unit with characters, or on a lone character, may be passed on (characterHits.js)
  if (!routed && hits > 0) {
    const parts = routeHits(game, t, hits, { template: !!(w.template || w.breath) })
    if (parts) {
      let total = 0
      for (const p of parts) if (p.hits > 0) total += await resolveHits(game, from, p.unit, p.hits, w, { source, charged, poisoned: p.unit === t ? poisoned : 0, routed: true })
      return total
    }
  }
  // tow: special-rules__flaming-attacks.md / magical-attacks.md: a model with the rule makes such attacks
  // when shooting too (Flaming: not with a magic weapon); `from` may be a spell or item source without rules
  if (from?.special) {
    const add = [hasRule(from, 'Magical Attacks') && 'Magical Attacks', hasRule(from, 'Flaming Attacks') && !w.magic && 'Flaming Attacks'].filter(r => r && !(w.rules || []).includes(r))
    if (add.length) w = { ...w, rules: [...(w.rules || []), ...add] }
  }
  // (weapons-of-war__petrifying-gaze.md: To Wound against its Initiative instead — darkelves.js)
  const T = petrifying(w) ? ((alive(t).find(x => x.role === 'rank') || alive(t)[0])?.profile.I ?? 1) : Math.max(1, Math.min(10, targetToughness(t) + statMod(game, t, 'T', alive(t)[0]))) // registry 'stat' hook
  // (magic-item__master-rune-of-slaying.md: 3+ against a behemoth, whatever its Toughness)
  // a spell's To Wound modifier on the shooter (WAP Rulebook p.90-94)
  // (flag enemyWoundPenalty on the target: -1 on To Wound rolls against its bearer — the Seal of Chath, WAP Albion p.29; 'combat': close combat only)
  const need0 = Math.min(7, Math.max(2, toWoundNeed(w.S, T) - (from?.id != null ? spellMod(game, from, 'toWound') : 0) - woundBonus(game, t)) + (itemFlag(t, 'enemyWoundPenalty', { personal: true }) && itemFlag(t, 'enemyWoundPenalty', { personal: true }) !== 'combat' && toWoundNeed(w.S, T) < 6 ? 1 : 0)) // WAP Rulebook p.77: Bane Stone +1 to wound within 6"
  // (flag vsMonster { woundOn, rules }: against Monstrous Creatures and Monsters it wounds on that score unless it needs less,
  // with those rules — the Amber Bow, WAP Empire p.56: 4+, Ignores Armour Saves and Multiple Wounds (D3))
  const vm = w.flags?.vsMonster && /Monstrous Creature|Monster|Behemoth/i.test(`${(t.troopType || []).join(' ')} ${t.category || ''}`) ? w.flags.vsMonster : null
  if (vm) w = { ...w, rules: [...new Set([...(w.rules || []), ...(vm.rules || [])])] }
  const need = vm ? Math.min(need0 ?? 7, vm.woundOn) : w.flags?.woundOnBehemoth && /Behemoth/.test((t.troopType || []).join(' ')) ? Math.min(need0 ?? 7, w.flags.woundOnBehemoth) : need0
  let dice = rollDice(game.rng, hits)
  // magic-item__ironhide-talisman.md: rolls To Wound of a natural 6 against its bearer are re-rolled
  if (itemFlag(t, 'ironhide', { personal: true }) && dice.includes(6)) { const again = rollDice(game.rng, dice.filter(d => d === 6).length); let j = 0; say(game, 'roll', `Ironhide Talisman: ${again.length} natural 6 To Wound re-rolled [${again.join(' ')}].`); dice = dice.map(d => d === 6 ? again[j++] : d) }
  // spell re-rolls To Wound (WAP Rulebook p.92)
  if (from?.id != null) for (const rr of spellRerolls(game, from, 'toWound')) {
    const idx = dice.map((d, i) => i).filter(i => rr.test(dice[i], dice[i] !== 1 && dice[i] >= need))
    if (idx.length) { const again = rollDice(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k] }); say(game, 'roll', `${idx.length} To Wound re-rolled (${rr.why}): [${again.join(' ')}]`) }
  }
  // WAP Rulebook p.44 (Flammable): a Flaming Attack may re-roll all its failed rolls To Wound
  if ((w.rules || []).includes('Flaming Attacks') && hasRule(t, 'Flammable')) {
    const idx = dice.map((d, i) => i).filter(i => dice[i] === 1 || dice[i] + (i < poisoned ? 1 : 0) < need)
    if (idx.length) { const again = rollDice(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k] }); say(game, 'roll', `Flammable: ${idx.length} failed To Wound re-rolled [${again.join(' ')}].`) }
  }
  // (poisoned hits: +1 To Wound on the first dice, one for each; WAP Rulebook p.49)
  // (magic-item__daemon-flesh.md: its bearer is never wounded on a roll of 2)
  const flesh = itemFlag(t, 'daemonFlesh', { personal: true })
  const wounds = dice.filter((d, i) => d !== 1 && !(flesh && d === 2) && d + (i < poisoned ? 1 : 0) >= need)
  const bane = hasRuleW(w, 'Armour Bane') ? Number((w.rules.find(r => r.startsWith('Armour Bane')).match(/\((\d+)/) || [])[1] || 1) : 0
  const sixes = bane ? wounds.filter(d => d === 6).length : 0
  say(game, 'roll', `To Wound: ${hits} dice [${dice.join(' ')}] S${w.S} against T${T} need ${need}+${poisoned ? ` (${poisoned} poisoned: +1, WAP Rulebook p.49)` : ''} — ${wounds.length} wound${wounds.length === 1 ? '' : 's'}${sixes ? ` (${sixes} natural 6, Armour Bane ${bane})` : ''}.`)
  if (!wounds.length) return 0
  const unsaved = saveRolls(game, t, wounds.length, w.AP || 0, sixes, bane, w, from)
  if (w.flags?.huntersScorn) huntersScorn(game, from, t, unsaved)
  // (flag healOnWound on a magic missile: an unsaved Wound gives the shooter a lost Wound back — the Talon of Dawn, WAP Wood Elves)
  if (w.flags?.healOnWound && unsaved && from) { const m = alive(from).find(x => x.wounds < (x.startW || x.profile?.W || 1)); if (m) { const back = 1; m.wounds += back; /* "regains a single Wound" */ say(game, 'good', `${from.name} recovers ${back} Wound${back === 1 ? '' : 's'} (${w.name}).`) } }
  // Multiple Wounds (X) (special-rules__multiple-wounds.md): the Dragon Bow and other such weapons
  const mw = multipleWounds(w.rules, sides => dN(game.rng, sides))
  // tow: special-rules__dry-as-dust.md (tombkings.js)
  const dry = (w.rules || []).includes('Flaming Attacks') ? dryAsDust(game, t, unsaved) : 0
  if (mw && unsaved) { if (dry) applyWounds(game, t, dry, 'Dry as Dust'); return applyMultipleWounds(game, t, Array.from({ length: unsaved }, () => mw()), `${source}, Multiple Wounds`) }
  return applyWounds(game, t, unsaved + dry, source)
}

// magic-item__hunters-scorn.md: an enemy of 2 or more Wounds that suffers unsaved wounds from it: it and its unit
// -1 Initiative (minimum 1) for the rest of the game; if the wielder fails to wound its target, the effect is lost
// (every -1 it has given is taken back)
function huntersScorn (game, from, t, unsaved) {
  const marks = from.status.scorned = from.status.scorned || []
  const W = (alive(t).find(m => m.role === 'rank') || alive(t)[0])?.profile.W ?? 1
  if (unsaved && W >= 2) {
    if (marks.some(x => x.unit === t)) return
    const changed = t.models.filter(m => (m.profile.I ?? 1) > 1)
    for (const m of changed) m.profile = { ...m.profile, I: m.profile.I - 1 }
    marks.push({ unit: t, changed })
    say(game, 'bad', `Hunter's Scorn: ${t.name} suffers -1 Initiative for the rest of the game.`)
  } else if (!unsaved && marks.length) {
    for (const x of marks) for (const m of x.changed) m.profile = { ...m.profile, I: m.profile.I + 1 }
    say(game, '', `Hunter's Scorn failed to wound: its curse is lost (${marks.map(x => x.unit.name).join(', ')} recover their Initiative).`)
    from.status.scorned = []
  }
}

export function targetToughness (t) {
  const m = alive(t).find(x => x.role === 'rank') || alive(t)[0]
  return m?.profile.T ?? 3
}

// Armour Save rolls, then Ward saves for those that failed. Returns unsaved wounds.
export function saveRolls (game, t, n, ap, baneSixes = 0, bane = 0, w = {}, from = null) {
  const rules = w.rules || []
  // WAP Rulebook p.58: a shield's missile save depends on whether the shot comes from the target's front or rear
  // (and a buckler gives no missile save, p.59); a shooter with no position counts as the front
  // (and the side is the one holding most of the shooter's front rank, WAP Rulebook "Shooting Into Flank or Rear")
  const front = !(from?.pos && t.pos) || chargeZone(t, from).arc !== 'rear'
  // WAP Rulebook p.44-45: Ethereal takes a 5+ Ward against Magical Attacks (magic weapons, magical shooters, Ethereal shooters), 2+ against the rest
  const magical = attackIsMagical({ rules: [...rules, ...(from ? [...(from.special || [])].filter(r => r === 'Magical Attacks') : []), ...(from?.special?.has?.('Ethereal') ? etherealRules() : [])], magicItem: !!w.magic })
  const sv = saveFor(t, { magical, flaming: rules.includes('Flaming Attacks'), phase: game.phase === 'shooting' ? 'shooting' : null, strength: w.S, missile: !w.template && !w.breath, front })
  // (flag noDodge: no Dodge save against the weapon — the Pinaka, WAP Kingdoms of Ind)
  if (w.flags?.noDodge && sv.dodge) { sv.ward = null; sv.wardText = '' }
  // WAP Rulebook p.45 (Ignores Armour Saves): no armour save of any kind, Ward saves as normal; p.43 (Lightning Attacks): no
  // armour save but Natural Armour (specialRules.js armourSourceAllowed)
  if (!armourSourceAllowed(rules, 'armour') && !armourSourceAllowed(rules, 'natural') && !(itemFlag(t, 'armourAlways', { personal: true }) && !magical)) { sv.armour = 7; sv.armourText = 'Ignores Armour Saves' } else if (!armourSourceAllowed(rules, 'armour')) { const nat = armourWorn(t).natural; sv.armour = nat ? 7 - nat : 7; sv.armourText = nat ? 'Lightning Attacks: Natural Armour only' : 'Lightning Attacks: no armour save' }
  let unsaved = 0
  const parts = []
  // (weapons-of-war__petrifying-gaze.md: no armour save)
  if (sv.armour <= 6 && !petrifying(w)) {
    const normal = n - baneSixes
    // the save needed: armour as a plus-value, less the Strength modifier and Armour Piercing (X); WAP Rulebook p.27-28, p.46
    const apX = armourPiercingOf(rules)
    const needAt = i => armourNeed(sv, w.S, apX + (i < normal ? 0 : bane))
    const ok = (d, i) => d !== 1 && needAt(i) <= 6 && d >= needAt(i)
    const rr = itemSaveRerolls(game, t, 'armour', rollDice(game.rng, n), ok)
    const dice = rr.dice
    const saved = dice.filter((d, i) => ok(d, i)).length
    const needAll = armourNeed(sv, w.S, apX)
    parts.push(`Armour Save (${sv.armourText}, armour value ${sv.armour}+, Strength ${w.S} modifier -${strengthSaveMod(w.S)}${apX ? `, Armour Piercing (${apX})` : ''}${baneSixes ? `, ${baneSixes} at a further -${bane}` : ''}): [${dice.join(' ')}]${rr.note} need ${needAll > 6 ? 'more than 6 — no save' : needAll + '+'} — ${saved} saved`)
    unsaved = n - saved
  } else {
    parts.push(`no armour save (${sv.armourText || 'no armour'})`)
    unsaved = n
  }
  // magic-item__sword-of-sorrow.md: no Ward or Regeneration saves against its wounds
  const noWR = !!w.flags?.noWardRegen
  if (!noWR) unsaved -= charmedWard(game, t, unsaved, sv)
  if (unsaved && sv.ward && !noWR) {
    const wr = itemSaveRerolls(game, t, 'ward', rollDice(game.rng, unsaved), d => d >= sv.ward)
    const saved = wr.dice.filter(d => d >= sv.ward).length
    parts.push(`Ward save ${sv.ward}+ (${sv.wardText}): [${wr.dice.join(' ')}]${wr.note} — ${saved} saved`)
    unsaved -= saved
  }
  say(game, 'roll', `${t.name}: ${parts.join('; ')}. ${unsaved} unsaved.`)
  return unsaved
}

// Heavy Casualties: a unit that loses 25% or more of the Unit Strength it started the phase with takes a Panic test
// immediately. WAP Rulebook p.40 (Panic, Heavy Casualties). Counted in Unit Strength, not models.
export const heavyCasualties = (startUS, nowUS) => startUS > 0 && (startUS - nowUS) * 4 >= startUS
// (a War Elephant wounded by shooting tests for Stampede at once, WAP Kingdoms of Ind p.25)
function stampedeCheck (game, t) {
  if (!isStampeder(t) || t.status.removed || isDead(t) || t.status.fleeing) return
  const lost = (t.models || []).reduce((n, m) => n + Math.max(0, (m.startW || 1) - Math.max(0, m.wounds)), 0)
  if (lost > (t.status.stampedeSeen || 0)) { t.status.stampedeSeen = lost; stampede(game, t) }
}
export function afterShooting (game, t, shooter) {
  stampedeCheck(game, t)
  // WAP Rulebook p.69 (Panic Tests): none for a unit in close combat or already fleeing
  if (t.status.removed || isDead(t) || t.status.fleeing || t.status.engaged) return
  const start = t.status.phaseStartUS ?? unitStrength(t)
  const now = unitStrength(t)
  if (heavyCasualties(start, now) && !t.status.panicTested) {
    t.status.panicTested = true
    panicTest(game, t, shooter, `lost ${start - now} of the Unit Strength ${start} it had at the start of the phase`, { flaming: t.status.hitByFire === `${game.round}:${game.active}:${game.phase}` })
  }
}

// Direction of flight for a Panic flee: directly away from the non-fleeing enemy with the highest Unit Strength,
// the nearest of those on a tie (the page says a random one). WAP Rulebook p.39 (Direction of Flight); p.40 sends a
// failed Panic test to "flee as described", so the same rule is used. Falls back to `fallback`.
export function panicFleeFoe (game, f, fallback) {
  const foes = onTable(game).filter(o => o.side !== f.side && !o.status.fleeing && !o.status.removed)
  if (!foes.length) return fallback
  const top = Math.max(...foes.map(o => unitStrength(o)))
  return foes.filter(o => unitStrength(o) === top).sort((a, b) => distanceBetween(f, a) - distanceBetween(f, b))[0]
}

export function panicTest (game, t, from, why, { forced = false, testOnly = false, flaming = false } = {}) {
  if (!forced && (hasRule(t, 'Immune to Psychology') || hasRule(t, 'Unbreakable') || hasRule(t, 'Immunity (Panic)') || hasRule(t, 'Immunity (Psychology)'))) {
    // WAP Rulebook p.68: immunity to Panic/Psychology means no Panic test (Frenzy and 'Ignore Panic' are earlier-edition leftovers)
    say(game, '', `${t.name} ${why}: no Panic test (${['Immune to Psychology', 'Unbreakable', 'Immunity (Panic)', 'Immunity (Psychology)'].find(r => hasRule(t, r))}).`)
    return true
  }
  // tow: special-rules__hold-the-line.md: this character (and a unit it has joined) passes Panic tests
  // (special-rules__mark-of-excess.md: a unit mostly of it passes its Panic tests)
  if (!forced && hasRule(t, 'Mark of Excess')) { say(game, '', `${t.name} ${why}: the Mark of Excess — it passes its Panic test automatically.`); return true }
  // (magic-item__pure-of-heart.md: a character with it and its unit pass Panic tests)
  if (!forced && [t, ...(t.joined || []).filter(c => !c.status?.removed)].some(c => itemFlag(c, 'pureOfHeart', { personal: true }))) { say(game, '', `${t.name} ${why}: Pure of Heart — it passes its Panic test automatically.`); return true }
  // (special-rules__oathstone.md: so too a character on an Oathstone and its unit)
  if (!forced && ([t, ...(t.joined || []).filter(c => !c.status?.removed)].some(c => hasRule(c, 'Oathstone') || c.status?.grudgestone))) { say(game, '', `${t.name} ${why}: ${[t, ...(t.joined || [])].some(c => c.status?.grudgestone) ? 'the Grudgestone' : 'the Oathstone'} — it passes its Panic test automatically.`); return true }
  if (!forced && (hasRule(t, '"Hold the Line!"') || (t.joined || []).some(c => !c.status?.removed && hasRule(c, '"Hold the Line!"')))) { say(game, '', `${t.name} ${why}: "Hold the Line!" — it passes its Panic test automatically.`); return true }
  // WAP Rulebook p.74 (Flaming Attacks): -1 Leadership on a Panic test those who fear fire take from a Flaming Attack
  const burnt = flaming && fearsFire(t)
  const lt = leadershipTest(game, t, { mod: burnt ? -1 : 0, label: `${t.name} — Panic test (${why}${burnt ? ', -1: fire' : ''})`, kind: 'panic', reroll: holyFervour(game, t) ? 'Holy Fervour' : armyHooks.rerollPanic(game, t, { from, why }) ? 'Valour of Ages' : null })
  say(game, 'roll', lt.text)
  if (lt.passed || testOnly) return lt.passed
  // WAP Rulebook p.68 (War Machines and Panic): a war machine that fails does not flee; its crew cannot shoot next Shooting phase
  if (isWarMachine(t)) { diveForCover(game, t); return false }
  // WAP Rulebook p.40 (Panic): a unit that fails its Panic test flees directly away; there is no falling back in good order.
  say(game, 'bad', `${t.name} panics and FLEES directly away from ${from.name}.`)
  fleeFrom(game, t, panicFleeFoe(game, t, from), { label: 'flees' })
  return false
}

// tow: the-psychology-of-war__common-causes-of-panic.md: a friendly unit of Unit Strength 5 or more destroyed within
// 6", and a friendly unit fleeing (or falling back) through it, cause Panic tests; failed, the unit flees from the
// nearest enemy that is not fleeing. `source`: the unit that caused it.
export function panicFromFriend (game, f, source, why) {
  if (f.status.removed || isDead(f) || f.status.engaged || f.status.fleeing || f.status.panicTested || !f.placed) return
  if (hasRule(source, 'Expendable') && !hasRule(f, 'Expendable')) return // WAP Rulebook p.48
  // tow: special-rules__largely-insignificant.md: Lesser Goblins never cause friendly Panic tests (ogres.js)
  if (insignificant(source)) return
  if (disdains(f, source)) { say(game, '', `${f.name} looks down on ${source.name} (Noble Disdain): no Panic test.`); return }
  if (vowIgnoresPanic(f, source) || armyHooks.ignoresPanicFrom(game, f, { source })) { say(game, '', `${f.name} is not troubled by ${source.name} (its Vow).`); return }
  const nearestEnemy = onTable(game).filter(o => o.side !== f.side && !o.status.fleeing).sort((a, b) => distanceBetween(f, a) - distanceBetween(f, b))[0]
  if (!nearestEnemy) return
  f.status.panicTested = true
  panicTest(game, f, nearestEnemy, why)
}
// Nearby Friend Annihilated: a unit that started the phase with Unit Strength 10 or more is destroyed: every friendly
// unit within 6" tests for Panic. WAP Rulebook p.41.
export const PANIC_US = 10
export const PANIC_RANGE = 6
export function friendDestroyed (game, u, usBefore) {
  if (Math.max(usBefore, u.status.phaseStartUS ?? 0) < PANIC_US || !u.placed) return
  for (const f of onTable(game).filter(o => o.side === u.side && o !== u && distanceBetween(o, u) <= PANIC_RANGE)) panicFromFriend(game, f, u, `${u.name} was destroyed within 6"`)
}

export function standAndShoot (game, t, charger) {
  if (!rangedWeaponsOf(t).length) return
  t.status.shot = false
  return shoot(game, t, charger, null, { standAndShoot: true }).then(() => { t.status.shot = false })
}

const familyOf = u => /cavalry/i.test((u.troopType || []).join(' ') + u.category) ? 'cavalry' : /infantry/i.test((u.troopType || []).join(' ') + u.category) ? 'infantry' : 'other'
// (a Fanatic is shot at as if it were a lone character: special-rules__release-the-fanatics.md)
export const isLoneCharacter = u => !!u.status?.fanatic || ((u.troopType || []).includes('Character') && u.models.length === 1 && familyOf(u) !== 'other')

// tow: special-rules__clouds-of-soot-and-smoke.md: an Engineer on foot within 3" of a friendly war machine
// is behind full cover (every shooting path asks this)
export function sootCover (game, t) {
  return hasRule(t, 'Clouds of Soot & Smoke') && !t.mount && onTable(game).some(o => o.side === t.side && o !== t && isWarMachine(o) && distanceBetween(o, t) <= 3)
}
// WAP Rulebook p.50 (Skirmishers, Light Troops): shots at a unit of two or more Skirmisher models, each with an
// individual Unit Strength of 2 or less, are at a further -1 To Hit. Characters joined to them count as models.
export function skirmishersPenalty (t) {
  if (t.formation !== 'skirmish') return false
  const group = [t, ...(t.joined || []).filter(c => !c.status.removed)]
  const models = group.reduce((a, c) => a + modelCount(c), 0)
  return lightTroopsPenalty({ models, individualUnitStrength: Math.max(...group.map(modelStrength)) }) < 0
}
