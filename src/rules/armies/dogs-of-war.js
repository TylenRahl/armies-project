// Dogs of War army rules (WAP Dogs of War, sources/text/dogs-of-war.txt). Reaches the engine only through the registry (index.js).
// Cite as "WAP Dogs of War p.N". Page numbers are the book's printed pages (the text file's === PAGE n === markers).
//
// WHAT IS REAL RULES in the parsed armyRules (46 entries): p.3 army special rules (Backstabbers .. Resolute), p.4 weapon profiles
// (Dwarfen crossbow, Dwarfen pistol, Elven shortbow/longbow, Ogre pistols, Oriental longsword, Pavise, Gut-plate, Ironfist: data
// profiles, not engine hooks), p.6-7 Quirks of Character (a list of options a character or unit BUYS, up to two each: not a roll).
// There is no pay chest "pay" mechanic in the book: the Paychest / Paycart are Paymaster mounts (p.21-22), the Paymaster is p.14.
//
// Mechanical now (registered hooks):
//   fieldUnit  -> Quirks of Character p.6-7 (sel.quirks = array of quirk names: grants rules, Veteran WS+1, Wealthy armour+1);
//                 Mercenaries renamed 'Mercenary Loyalty' so the known world Mercenaries rule in leadership.js / joining.js / game.js does
//                 not apply to them (that rule would take away Inspiring Presence and Hold Your Ground from every Dogs of War unit);
//                 Paymaster follows the Battle Standard Bearer rules p.14; Mighty Athlete p.48 (rolled once on deployment)
//   rulesOf    -> Bodyguard p.28; Blood Rage p.31; Ogre Charge p.3 (Impact Hits (1)); Murderous Charge p.50; Vampiric p.56;
//                 Stand Fast! p.3 (Disciplined on the next Rally test)
//   leadership -> Resolute p.3; Wavering Loyalty p.3 (-1 Leadership); Paymaster slain p.14 (-1 for all friendly units);
//                 Money Lender p.14 (+1 to Hold Your Ground tests)
//   hates      -> Paymaster slain p.14 (Hatred against the killer); Vampire Hunter p.56
//   toHit      -> Cowardly Despoilers p.3 (reuses the Chaos Dwarf function: the same text)
//   toHitAgainst -> Duck & Weave p.3 (-1 To Hit against Infantry)
//   toHitShot  -> Ded Shooty p.3 (no penalty for Moving and Shooting, mounted models only)
//   wards      -> Elven Grace p.3 (Dodge 6+ in close combat); Blessings of Lethe p.50 (Magical Ward 3+ until failed)
//   combatResult -> Fights on Foot p.48
//   joinCheck  -> Racial Distrust p.3
//   subPhaseEnd (charges) -> Animosity p.36 and Treachery p.37, reusing the Orc / Chaos Dwarf test code (the same text)
//   turnEnd    -> Stand Fast! ends
// Pure functions written and tested but NOT wired: see 'NEEDS HOOK' at the end.
import { registerArmy } from './index.js'
import { WAP_ARMIES } from '../../data/wap/index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'
import { spellHits } from '../spells.js'
import { backstabberHits, despoilersBonus, treacheryTest } from './chaos-dwarfs.js'
import { animosityEligible, animosityTest } from './orcs-goblins.js'
import { elvenGraceWard } from './high-elves.js'

const SLUG = 'dogs-of-war'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const live = c => !!c && c.placed !== false && !c.status?.removed && alive(c).length > 0
const near = (a, b, r) => { try { return distanceBetween(a, b) <= r } catch { return false } }
const joinedLive = u => (u?.joined || []).filter(live)
const carriers = u => [u, ...joinedLive(u)]
const friends = (g, u) => (g?.units || []).filter(c => c.side === u.side && c.army === SLUG && live(c))
const entryOf = u => WAP_ARMIES[u?.army]?.units?.find(e => e.id === u.entryId)
const tagsOf = u => entryOf(u)?.troopTags || []
const isPaymaster = u => u?.entryId === 'paymaster'
const nameIs = (u, re) => re.test(`${u?.entryId || ''} ${u?.name || ''}`)
const isInfantry = u => /Infantry/.test([u?.troopType].flat().join(' '))
const turnKey = g => `${g?.round}:${g?.active}`

// ---------------------------------------------------------------- Quirks of Character, p.6-7
// A Quirk is BOUGHT as an option (character or unit, at most two each), not rolled. The parsed unit options only say "May take Quirks of
// Character"; the list builder passes the chosen names as sel.quirks. Most simply grant a rule that already exists in the engine.
export const QUIRK_RULES = {
  'Charismatic Leader': ['Inspiring Presence (6)'], // p.6 (Army General only)
  'Eagle Eye': ['Sniper'], // p.6
  'Beastslayer': ['Multiple Wounds (2)'], // p.6
  'Blood Feud': ['Hatred'], // p.6
  'Defiant': ['Stubborn'], // p.6
  'Executioner': ['Killing Blow'], // p.6
  'Fearsome Reputation': ['Fear'], // p.6
  'Ranger': ['Scouts'], // p.6 (on foot characters and Skirmishers only)
  'Berserker': ['Frenzy'], // p.6
  'Blademaster': ['Parry (6+)'], // p.6
  'Hard Hitter': ['Mighty Blow (1)'], // p.6
  'Poisoner': ['Poisoned Attacks'], // p.6
  'Battle-Eager': ['Vanguard'], // p.6
  'Drilled': ['Disciplined'], // p.6-7
  'Fearless': ['Immunity (Fear, Panic)'], // p.7
  'Fleet-Footed': ['Swiftstride'], // p.7
  'Furious Charger': ['Devastating Charge'], // p.7
  'Precision Striker': ['Armour Piercing (1)'], // p.7
  'Quick Draw': ['Rapid Fire'], // p.7
  'Raider': ['Ambushers'] // p.7 (Skirmishers and Fast Cavalry only)
}
// Quirks with no existing engine rule: kept as marker rules on the unit so tests and the log can see them.
export const QUIRK_MARKERS = ['Grizzled Warrior', 'Greedy', 'Tactician', 'Diplomat', 'Marksman', 'Steady Aim', 'Veteran', 'Wealthy']
export const QUIRK_NAMES = [...Object.keys(QUIRK_RULES), ...QUIRK_MARKERS]
const canon = q => QUIRK_NAMES.find(n => n.toLowerCase() === norm(q).toLowerCase().replace(/ quirk$/, ''))

// p.6: up to two Quirks each; each Quirk once per army, except that one character and one unit may take the same one; Tactician one per army;
// p.7: Veteran and Wealthy once per full 1000 points. entries = [{ name, isCharacter, quirks:[...] }]; returns problem strings.
export function quirkProblems (entries, armyPoints = 0) {
  const out = []; const seen = {}
  for (const e of entries) {
    const qs = (e.quirks || []).map(canon).filter(Boolean)
    if (qs.length > 2) out.push(`${e.name} has ${qs.length} Quirks of Character: at most two (WAP Dogs of War p.6)`)
    if (new Set(qs).size !== qs.length) out.push(`${e.name} takes the same Quirk twice (WAP Dogs of War p.6)`)
    for (const q of new Set(qs)) { const k = e.isCharacter ? 'c' : 'u'; (seen[q] ||= { c: 0, u: 0 })[k]++ }
  }
  for (const [q, n] of Object.entries(seen)) {
    if (n.c > 1 || n.u > 1) out.push(`Quirk ${q} is taken more than once by ${n.c > 1 ? 'characters' : 'units'}: one character and one unit only (WAP Dogs of War p.6)`)
    if (q === 'Tactician' && n.c + n.u > 1) out.push('Tactician: one per army (WAP Dogs of War p.6)')
    if ((q === 'Veteran' || q === 'Wealthy') && n.c + n.u > Math.floor(armyPoints / 1000)) out.push(`${q}: once per full 1000 points in the army (WAP Dogs of War p.7)`)
  }
  return out
}
// A unit's Quirks, wherever the builder stored them.
export const quirksOf = u => (u?.quirks || u?.status?.dowQuirks || []).map(canon).filter(Boolean)
export const hasQuirk = (u, q) => quirksOf(u).includes(q)

// p.6 Grizzled Warrior: every SUCCESSFUL To Wound roll against this model is re-rolled (the second result stands). NEEDS HOOK (defender side).
export function grizzledReroll (u, firstRoll, rerolled) { return hasQuirk(u, 'Grizzled Warrior') ? { roll: rerolled(), rerolled: true } : { roll: firstRoll, rerolled: false } }
// p.6 Tactician and Battle Strategy p.53: +1 when determining who chooses the table side. NEEDS HOOK (deployment roll-off): pure.
export const deploymentSideBonus = units => units.reduce((a, u) => a + (hasQuirk(u, 'Tactician') ? 1 : 0) + (has(u, 'Battle Strategy') ? 1 : 0), 0)
// p.6 Diplomat: one unit of Dwarfs, Norse, Elves, Halflings, Ogres, Orcs or Hobgoblins moves one slot down (Special->Core, Rare->Special).
export const DIPLOMAT_RACES = ['Dwarf', 'Norse', 'Elf', 'Halfling', 'Ogre', 'Orc', 'Hobgoblin']
export const diplomatCategory = (cat, tags) => (tags.some(t => DIPLOMAT_RACES.includes(t)) ? ({ 'SPECIAL UNITS': 'CORE UNITS', 'RARE UNITS': 'SPECIAL UNITS' })[cat] || cat : cat)
// p.7 Marksman: no penalty for shooting at long range. Steady Aim: no penalty for moving and shooting. NEEDS HOOK (toHitShot ctx has no range): pure.
export const marksmanPenalty = (u, penalty) => (hasQuirk(u, 'Marksman') ? 0 : penalty)
export const steadyAimPenalty = (u, penalty) => (hasQuirk(u, 'Steady Aim') ? 0 : penalty)
// p.7 Wealthy: only light or medium armour; armour save one point better (a 5+ becomes 4+).
export const wealthyEligible = u => /\b(light|medium) armour/i.test([u?.armour, u?.equipmentText, u?.kit?.wornBody].filter(Boolean).join(' ')) && !/heavy armour/i.test(String(u?.armour || ''))

// ---------------------------------------------------------------- Mercenaries, p.3
// Every time a unit with this rule fails a Break test, roll D6: 1-3 Wavering Loyalty (flees, -1 Leadership for the rest of the battle);
// 4-5 Soldier On (flees as normal); 6 Stand Fast! (Disciplined on the next Rally test). No effect on a unit joined by the Army General or Paymaster.
// NEEDS HOOK (combat.js break handling has no army call): the pure function is called by whoever runs the failed Break test.
export const hasMercenaryRule = u => has(u, 'Mercenary Loyalty') || has(u, 'Mercenaries')
const leaderJoined = u => carriers(u).some(c => c.isGeneral || isPaymaster(c))
export function mercenaryLoyalty (game, u) {
  if (!hasMercenaryRule(u) || leaderJoined(u)) return { applies: false }
  const roll = d6(game.rng)
  const result = roll <= 3 ? 'Wavering Loyalty' : roll <= 5 ? 'Soldier On' : 'Stand Fast!'
  u.status ||= {}
  if (result === 'Wavering Loyalty') u.status.dowWavering = true
  if (result === 'Stand Fast!') u.status.dowStandFast = true
  say(game, 'roll', `${u.name}: Mercenary Loyalty D6 = ${roll}: ${result} (WAP Dogs of War p.3).`)
  return { applies: true, roll, result, switchedSides: false }
}
// p.54 A Fistful of Crowns: Ulli and Marquand roll a NATURAL 1 on the table and they change sides. (The 1 is the same table roll.)
export const fistfulOfCrowns = (u, roll) => has(u, 'A Fistful of Crowns') && roll === 1

// ---------------------------------------------------------------- Paymaster, p.14
// "The Paymaster follows all the rules for Battle Standard Bearers": fieldUnit sets isBSB.
// Slain: all friendly units -1 Leadership for the rest of the game and Hatred against the enemy unit that killed him. NEEDS HOOK (a casualty
// event for a character); call paymasterSlain from whatever removes him. The leadership / hates hooks read the record.
export function paymasterSlain (game, paymaster, killer) {
  paymaster.status ||= {}; paymaster.status.dowSlain = true; paymaster.status.dowKiller = killer || null
  say(game, 'bad', `${paymaster.name} is slain: every friendly unit has -1 Leadership for the rest of the game and Hatred against ${killer?.name || 'the killer'} (WAP Dogs of War p.14).`)
}
const slainPaymasters = (g, u) => (g?.units || []).filter(c => c.side === u.side && c.army === SLUG && isPaymaster(c) && c.status?.dowSlain)
// Money Lender: placed with the Paymaster; any unit using the Paymaster's Hold Your Ground adds +1 Leadership.
export const hasMoneyLender = pm => has(pm, 'Money Lender') || alive(pm).some(m => /money lender/i.test(m.name || m.role || m.profile?.name || '')) || !!pm?.status?.moneyLender
// p.52 Sheikh Yadosh the Money Lender: on the Paycart, the modifier is +D3 rather than +1. NEEDS HOOK (a sum hook cannot roll per test): pure.
export const moneyLenderBonus = (game, pm) => (has(pm, 'Sheikh Yadosh the Money Lender') ? d3(game.rng) : 1)
// p.6 Greedy: units using the Paymaster's Hold Your Ground re-roll just one of the dice on Break / Panic tests. NEEDS HOOK (re-roll of one die).
export const greedyAllowsOneDieReroll = (game, general) => hasQuirk(general, 'Greedy') && !!general?.isGeneral

// ---------------------------------------------------------------- Racial Distrust, p.3
// Characters may only join units of the same race; only a Human may be the Army General (Raider Khan p.51 may, and then Hobgoblins and
// Orcs are Core).
export const RACES = ['Human', 'Dwarf', 'Elf', 'Halfling', 'Ogre', 'Orc', 'Hobgoblin']
export const raceOf = u => tagsOf(u).find(t => RACES.includes(t)) || null
export function racialProblem (character, host) {
  const a = raceOf(character); const b = raceOf(host)
  if (a && b && a !== b) return `${character.name} (${a}) may only join units of its own race: ${host.name} is ${b} (WAP Dogs of War p.3 Racial Distrust)`
  return null
}
export const mayBeGeneral = u => raceOf(u) === 'Human' || has(u, 'Commander of the Black Wolves') // p.3, p.51

// ---------------------------------------------------------------- Rules of single unit types
// p.3 Ogre Charge: Impact Hits (1), plus the current Rank Bonus added to the Strength of those hits; counts one more rank for Steadfast on a
// charge turn. NEEDS HOOK (Impact Hits strength / Steadfast count are inside combat.js): pure answers.
export const ogreChargeStrength = (baseS, rankBonus) => baseS + rankBonus
export const ogreChargeSteadfastRanks = (ranks, charged) => ranks + (charged ? 1 : 0)
// p.3 Relentless: units entirely of such models need no Leadership test to march. NEEDS HOOK (movement.js march test): pure.
export const relentlessMarch = u => carriers(u).every(c => has(c, 'Relentless'))
// p.3 Cunning Retreat: when an enemy declares a shot at the unit, it may make a Feigned Flight move directly away first. NEEDS HOOK (shooting declaration).
export const cunningRetreatOffered = u => has(u, 'Cunning Retreat') && !u.status?.fleeing
// p.3 Backstabbers and p.4 Ironfist / Gut-plate: the hits function is shared with the Chaos Dwarfs (same text); NEEDS HOOK (restraint event).
export { backstabberHits }
// p.4 Ironfist: a natural 6 on a Parry save inflicts an extra Hit back. NEEDS HOOK (save roll event): pure.
export const ironfistHitBack = parryRoll => parryRoll === 6
// p.4 Gut-plate: 6+ armour save against attacks to the front. NEEDS HOOK (front-arc armour): pure.
export const gutPlateSave = (u, fromFront) => (fromFront && has(u, 'Gut-plate') ? 6 : null)
// p.4 Pavise: missile armour +3/4+ in the front arc only (profile of the shield, not a hook).
export const PAVISE = { combat: null, missile: '+3/4+', frontArcOnly: true }
// p.4 Oriental Longsword: +1 To Wound for the wielder. NEEDS HOOK (toWound has no weapon).
export const orientalLongswordWound = weaponName => (/oriental longsword/i.test(weaponName || '') ? 1 : 0)
// p.31 Blood Rage: after a successful charge (Counter-Charge, Pursuit, Overrun too) Frenzy next round and ranks count double for Steadfast.
export const bloodRageSteadfastRanks = (ranks, u) => (has(u, 'Blood Rage') && u.status?.charged ? ranks * 2 : ranks)
// p.30 Net Fighters: D6 for each model with nets; each 4+ entangles an enemy model (-1 Attack until end of the round). NEEDS HOOK (combatStart can run it,
// but the entangle status has no engine reader); recorded as status.dowEntangled.
export function netFighters (game, u, netModels, foe) {
  const dice = []; for (let i = 0; i < netModels; i++) dice.push(d6(game.rng))
  const hits = dice.filter(x => x >= 4).length
  if (foe) { foe.status ||= {}; foe.status.dowEntangled = hits }
  say(game, 'roll', `${u.name}: Net Fighters D6 [${dice.join(',')}]: ${hits} enemy model${hits === 1 ? '' : 's'} entangled, -1 Attack until the end of the round (WAP Dogs of War p.30).`)
  return { dice, hits }
}
// p.46 Difficult to Slay (Siege Prince): at 0 Wounds D6: 4+ stands back up on one Wound; not against outright kills.
export function difficultToSlay (game, outright) { if (outright) return { survives: false, roll: null }; const roll = d6(game.rng); return { roll, survives: roll >= 4 } }
// p.46 Master of Siegecraft: as General, one more duplicate war machine unit. (List rule.)
export const extraWarMachineAllowed = general => has(general, 'Master of Siegecraft') && !!general.isGeneral
// p.48 Mighty Athlete (Wolf Condottiero): D6 at the start of the battle: 1-2 +1 Toughness, 3-4 +1 Attack, 5-6 +1 Strength.
export const mightyAthlete = roll => (roll <= 2 ? { stat: 'T', pursuit: 'Running' } : roll <= 4 ? { stat: 'A', pursuit: 'Wrestling' } : { stat: 'S', pursuit: 'Rowing' })
export function applyMightyAthlete (game, u) {
  if (!has(u, 'Mighty Athlete') || u.status?.dowAthlete) return null
  const roll = d6(game.rng); const r = mightyAthlete(roll); u.status ||= {}; u.status.dowAthlete = r.stat
  for (const m of u.models || []) m.profile = { ...m.profile, [r.stat]: (m.profile[r.stat] ?? 0) + 1 }
  say(game, 'roll', `${u.name}: Mighty Athlete D6 = ${roll}: ${r.pursuit}, +1 ${r.stat} (WAP Dogs of War p.48).`)
  return { roll, ...r }
}
// p.49 Crossbow Hunter: Marco ignores Ponderous with crossbows. NEEDS HOOK (weapon rules at the shot).
export const ignoresPonderous = u => has(u, 'Crossbow Hunter')
// p.49 Navigator's Telescope: enemy Hidden models within LoS and 24" are revealed at the start of the owner's turn.
export const telescopeReveals = (marco, enemy) => has(marco, "Navigator's Telescope") && near(marco, enemy, 24)
// p.50 Blessings of Lethe: Magical Ward (3+); once failed it is lost for good and from the next turn -1 Toughness and Leadership.
export function lethePrayerFailed (u) { (u.status ||= {}).dowLetheLost = true }
// p.51 War Cry of the Steppes: a unit Raider charges cannot Stand and Shoot or Flee as a charge reaction (not vs Immunity (Psychology)).
export const warCryDenies = (charger, target) => has(charger, 'War Cry of the Steppes') && !has(target, 'Immunity (Psychology)')
// p.53 Artillery Accuracy: one war machine within 3" uses Leonardo's BS or re-rolls one artillery/scatter dice per Shooting phase.
export const artilleryAccuracyFor = (leo, machine) => has(leo, 'Artillery Accuracy') && near(leo, machine, 3)
// p.53 Crossbow Accuracy: a unit with crossbows and Leonardo re-rolls natural 1s To Hit when shooting. NEEDS HOOK (rerollHit is failed dice, not 1s, in shooting).
export const crossbowAccuracy = (u, weaponName) => carriers(u).some(c => has(c, 'Crossbow Accuracy')) && /crossbow/i.test(weaponName || '')
// p.55 Needle and Thread: Simius, natural 6 To Wound a Character in close combat: the model cannot lend Leadership; Wizards cannot cast.
export function needleAndThread (victim) { (victim.status ||= {}).dowSewn = true; return victim }
// p.55 Black Lotus: a natural 6 To Hit by Johann automatically wounds (armour saves as normal).
export const blackLotusAutoWound = hitRoll => hitRoll === 6
// p.55 Crimson Shade: once per battle, +1 Movement, Strength, Initiative and Attacks for the turn.
export function crimsonShade (u) { if (u.status?.dowCrimsonUsed) return false; (u.status ||= {}).dowCrimsonUsed = true; u.status.dowCrimsonTurn = true; return { M: 1, S: 1, I: 1, A: 1 } }
// p.55 Knife Fighter Extraordinaire: Multiple Shots (3), (6) if he has not moved.
export const knifeShots = moved => (moved ? 3 : 6)
// p.56 Invincible Swordsman: Aenur hits on 2+ in close combat.
export const invincibleToHit = u => (has(u, 'Invincible Swordsman') ? 2 : null)
// p.56 The Red Thirst: after killing at least one model in close combat, D6 at end of phase, 5+ recovers a Wound (not Animated Construct, Daemons, Spirits, Vampires).
export function redThirst (game, killed, foe) {
  if (!killed || ['Animated Construct', 'Daemonic', 'Spirit', 'Forest Spirit', 'Vampiric'].some(r => has(foe, r))) return { roll: null, heals: false }
  const roll = d6(game.rng); return { roll, heals: roll >= 5 }
}
// p.56 Vampire Hunter: enemy Vampires hate Marianna, and she has Poisoned Attacks against Vampires.
export const isVampire = u => has(u, 'Vampiric') || has(u, 'Vampire') || /vampire|necrarch|blood dragon|lahmia|strigoi|von carstein/i.test(`${u?.name} ${u?.entryId}`)
// p.56 Vampiric: -1 To Wound against Marianna unless Magical or Flaming Attacks; rivers are Deadly Terrain to her. NEEDS HOOK (toWound registers under the attacker).
export const vampiricWoundPenalty = ({ magical, flaming }) => (magical || flaming ? 0 : -1)
// p.30 Gladiators and others: the Giant's Fall Over (p.43), Giant Special Attacks (p.43), Port City Land Ship (p.45) are NOT implemented: see end.

// ---------------------------------------------------------------- Hooks
// Animosity (Orcs p.36) and Treachery (Hobgoblins p.37) are tested in the Declare Charges sub-phase, in the same words as the Orc and Chaos Dwarf books.
function treacherousEligible (game, u) {
  return live(u) && u.placed !== false && alive(u).length >= 5 && !u.status?.declaredCharge && !u.status?.charged && !u.status?.engaged && !u.status?.garrison && !u.status?.fleeing
}
export function dogsCharges (game) {
  const out = []
  for (const u of (game.units || []).filter(x => x.side === game.active && x.army === SLUG)) {
    if (has(u, 'Animosity') && animosityEligible(game, u)) out.push(animosityTest(game, u))
    else if (has(u, 'Treacherous Gits') && treacherousEligible(game, u)) {
      // p.19 Quell Treachery: a unit joined by a Hobgoblin Captain re-rolls failed Treachery tests (the first roll is made by treacheryTest; re-roll on a fail)
      const r = treacheryTest(game, u)
      if (!r.passed && joinedLive(u).some(c => has(c, 'Quell Treachery'))) say(game, 'roll', `${u.name}: Quell Treachery lets a joined captain re-roll a failed Treachery test (WAP Dogs of War p.19): re-roll by hand if the first result stands.`)
      out.push(r)
    }
  }
  return out
}

registerArmy(SLUG, {
  fieldUnit: (g, u, ctx) => {
    // earlier-edition Mercenaries (mercenaries.js) is a different rule: rename so leadership.js / joining.js / game.js do not catch it. p.3
    if (u.special?.has?.('Mercenaries')) { u.special.delete('Mercenaries'); u.special.add('Mercenary Loyalty') }
    if (isPaymaster(u)) u.isBSB = true // p.14: follows all the rules for Battle Standard Bearers
    const qs = (ctx?.sel?.quirks || []).map(canon).filter(Boolean)
    if (qs.length) {
      u.quirks = qs
      for (const q of qs) { for (const r of QUIRK_RULES[q] || []) u.special.add(r); if (QUIRK_MARKERS.includes(q)) u.special.add(q) }
      // p.7 Veteran: +1 Weapon Skill (Pikemen, Sellswords and Stradiots)
      if (qs.includes('Veteran')) for (const m of u.models || []) m.profile = { ...m.profile, WS: (m.profile.WS ?? 0) + 1 }
      // p.7 Wealthy: armour save one point better (light or medium armour only)
      if (qs.includes('Wealthy') && u.kit && wealthyEligible(u)) u.kit.armourBonus = (u.kit.armourBonus || 0) + 1
      if (qs.includes('Wealthy')) (u.status ||= {}).dowWealthy = true
    }
  },
  deployment: (g, u) => { if (u.army === SLUG) applyMightyAthlete(g, u) }, // p.48
  rulesOf: (g, u) => {
    const out = []
    const cs = carriers(u)
    // p.28 Bodyguard: with a living Paymaster in the unit it is Stubborn
    if (has(u, 'Bodyguard') && joinedLive(u).some(isPaymaster)) out.push('Stubborn')
    if (has(u, 'Blood Rage') && u.status?.charged) out.push('Frenzy') // p.31
    if (has(u, 'Ogre Charge')) out.push('Impact Hits (1)') // p.3
    if (cs.some(c => has(c, 'Murderous Charge'))) out.push('Devastating Charge') // p.50
    if (has(u, 'Vampiric')) out.push('Fear', 'Immunity (Psychology)') // p.56
    if (u.status?.dowStandFast) out.push('Disciplined') // p.3 Stand Fast!
    return out
  },
  leadership: (g, u, ctx) => {
    let n = 0
    const cs = carriers(u)
    if (ctx?.kind === 'break' && cs.some(c => has(c, 'Resolute'))) n += 1 // p.3 Resolute
    if (u.status?.dowWavering) n -= 1 // p.3 Wavering Loyalty
    if (slainPaymasters(g, u).length) n -= 1 // p.14
    // p.14 Money Lender: units using the Paymaster's Hold Your Ground (Break, Panic) within 12" add +1
    if (g && (ctx?.kind === 'break' || ctx?.kind === 'panic')) {
      const pm = friends(g, u).find(c => isPaymaster(c) && !c.status?.fleeing && hasMoneyLender(c) && (c === u || near(c, u, 12)))
      if (pm) n += 1
    }
    return n
  },
  hates: (g, u, ctx) => {
    if (slainPaymasters(g, u).some(p => p.status.dowKiller && p.status.dowKiller === ctx?.foe)) return true // p.14
    return carriers(u).some(c => has(c, 'Vampire Hunter')) && isVampire(ctx?.foe) // p.56
  },
  toHit: (g, u, ctx) => despoilersBonus(u, ctx?.shooting), // p.3 Cowardly Despoilers (same text as Chaos Dwarfs p.3)
  toHitAgainst: (g, u) => (has(u, 'Duck & Weave') && isInfantry(u) ? -1 : 0), // p.3 Duck & Weave
  toHitShot: (g, u, ctx) => ((has(u, 'Ded Shooty') && /Cavalry|Mounted|War Beasts/.test([u.troopType].flat().join(' ')) || hasQuirk(u, 'Steady Aim')) && ctx?.moved ? 1 : 0), // p.3 Ded Shooty, p.7 Steady Aim (cancel the -1)
  wards: (g, u, ctx) => {
    const out = []
    if (has(u, 'Elven Grace')) { const e = elvenGraceWard(u, ctx || {}); if (e) out.push({ ...e, source: 'Elven Grace, Dodge (6+) (WAP Dogs of War p.3)' }) }
    if (carriers(u).some(c => has(c, 'Blessings of Lethe') && !c.status?.dowLetheLost)) out.push({ value: 3, source: 'Blessings of Lethe, Magical Ward (3+) (WAP Dogs of War p.50)' })
    return out
  },
  combatResult: (g, u) => (isInfantry(u) && joinedLive(u).some(c => has(c, 'Fights on Foot')) ? 1 : 0), // p.48
  joinCheck: (g, u, ctx) => {
    const p = ctx?.character && ctx?.host && ctx.character.army === SLUG && ctx.host.army === SLUG ? racialProblem(ctx.character, ctx.host) : null
    return p ? [p] : []
  },
  subPhaseEnd: (g, u, ctx) => { if (ctx?.phase === 'movement' && ctx?.sub === 'charges') dogsCharges(g) },
  turnStart: (g) => {
    // p.50 Blessings of Lethe: from the turn after the ward fails, -1 Toughness and Leadership
    for (const u of g?.units || []) if (u.army === SLUG && u.side === g.active && u.status?.dowLetheLost && !u.status.dowLetheApplied) {
      u.status.dowLetheApplied = true
      for (const m of u.models || []) m.profile = { ...m.profile, T: Math.max(1, (m.profile.T ?? 3) - 1), Ld: Math.max(1, (m.profile.Ld ?? 7) - 1) }
    }
  },
  turnEnd: (g) => { for (const u of g?.units || []) if (u.army === SLUG && u.side === g.active && u.status?.dowStandFast) delete u.status.dowStandFast }, // p.3
  // p.3 Relentless: no Leadership test to march (movement.js tryMarch)
  testWaived: (g, u, ctx) => ctx?.kind === 'march' && relentlessMarch(u),
  // p.3 Backstabbers: after a SUCCESSFUL Restraint test, D6 per rank Strength 3 hits on the fleeing unit (same text as Chaos Dwarfs p.3)
  restrainResult: (g, u, ctx) => { if (ctx?.passed && ctx.fleeing) { const n = backstabberHits(g, u); if (n > 0) spellHits(g, ctx.fleeing, n, 3, 0, { label: 'Backstabbers: ' }) } },
  // p.3 Ogre Charge: the Rank Bonus is added to the Strength of the Impact Hits, and one more rank counts for Steadfast, on a charge turn
  impactStrength: (g, u, ctx) => (has(u, 'Ogre Charge') && u.status?.charged ? ogreChargeStrength(0, ctx?.rankBonus || 0) : 0),
  steadfastRank: (g, u) => has(u, 'Ogre Charge') && !!u.status?.charged && ogreChargeSteadfastRanks(0, true) >= 1,
  // p.14 Paymaster slain: -1 Leadership for friends and Hatred against the killer (modelsSlain runs for the victim's army)
  modelsSlain: (g, u, ctx) => { if (isPaymaster(u) && alive(u).length === 0 && !u.status?.dowSlain) paymasterSlain(g, u, ctx?.killer) }
})

// WIRED in the sweep: Relentless (testWaived), Backstabbers (restrainResult), Ogre Charge Strength + Steadfast (impactStrength, steadfastRank),
// Steady Aim (toHitShot, merged with Ded Shooty), Paymaster slain (modelsSlain).
// NEEDS HOOK (pure functions above still have no engine call point):
//  - Mercenary Loyalty table (mercenaryLoyalty): no hook on a failed Break test (the Wavering Loyalty -1 and Stand Fast! Disciplined are wired once the status is set).
//  - Blood Rage double ranks for Steadfast (steadfastRank is boolean and cannot see the rank count); Marksman (toHitShot ctx has no range).
//  - Money Lender Sheikh Yadosh +D3 and Greedy (a sum hook cannot roll per test / no one-die re-roll).
//  - Cunning Retreat (no shot-declaration hook), Gut-plate and Ironfist (no front-arc save / Parry-roll event), Oriental Longsword (toWound has no weapon),
//    Crossbow Accuracy (rerollHit is failed dice, not 1s, in shooting), Grizzled Warrior and Vampiric -1 (toWound/rerollWound run for the ATTACKER's army, no defender hook),
//    Net Fighters entangle (no combatStart-reachable -1 Attack on single enemy models), Difficult to Slay, Needle and Thread, Black Lotus, Crimson Shade,
//    Invincible Swordsman, Red Thirst (modelsSlain runs for the victim's army, not the killer's), Blessings of Lethe failure (no failed-save event).
//  - NOT IMPLEMENTED (large): Giant (Fall Over, Special Attacks p.43), Port City Land Ship (p.45), Decay of Ages (p.55), Motley Crew (p.40), Trinkets (p.17), A Fistful of Crowns side switch.

// WAP Dogs of War p.53 (Leonardo da Miragliano, Prism of Power): "may be used in any of your opponent's Magic phases after determining
// the Winds of Magic and channelling rolls for that turn. Roll a D6; on a 4+, Leonardo may remove 1 Power dice from the
// opponent's pool." Taking a die away never hurts its owner, so it is always used (the roll is logged). magic.js calls
// magicPool after the winds and channelling.
registerArmy(SLUG, {
  magicPool: (game, u, ctx) => {
    if (ctx?.kind !== 'power' || !game) return 0
    const leo = (game.units || []).find(c => c.army === SLUG && c.side !== ctx.side && c.entryId === 'leonardo-da-miragliano' && c.placed && !c.status?.removed && c.models?.some(m => m.wounds > 0))
    if (!leo || !(game.magic?.power > 0)) return 0
    const r = d6(game.rng)
    say(game, 'roll', `${leo.name}: Prism of Power, D6 = ${r}, needs 4+ — ${r >= 4 ? 'one Power dice removed from the enemy pool' : 'no effect'} (WAP Dogs of War p.53).`)
    return r >= 4 ? -1 : 0
  }
})
