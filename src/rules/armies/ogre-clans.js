// Ogre Clans army rules (WAP Ogre Clans, sources/text/ogre-clans.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf       -> Ogre Charge Impact Hits (1) p.3; Impale p.3 / Earth-shattering Charge p.34 (Mighty Blow (1), Devastating Charge on a charge);
//                    Beneath Contempt (Expendable) p.3; Vessel of the Gulping God (Inspiring Presence (6), Stubborn) p.19;
//                    Running with the Pack (Vanguard) p.45; Big Names that grant a rule (Daemonkiller, Mageswallower, Brawlerguts, Mawseeker)
//   castModifier  -> Gutseers p.31 (+1 per 3 Cleavers), Vessel of the Gulping God +1 p.19
//   wards         -> Magical Ward (4+) of the Vessel of the Gulping God p.19
//   combatResult  -> Hoardmaster p.40 (+1 for friends within 18" of Gold Tyrant)
//   rerollHit1/rerollWound -> Hunt-father p.45; Down to the Ironguts p.20
//   turnStart     -> Bicker p.3 (rolled and logged; sets u.status.bickering for the turn)
//   leadership / chargeRange: none needed.
// Pure functions written and tested but NOT wired (no hook point exists): see the 'needs hook' list at the end of the file.
// There is no 'Bellower' rule in this book (the Ice Mammoth's 'Bellow' result p.36 is a table row; Great Maw lore: p.5).
import { registerArmy } from './index.js'
import { d6, d3 } from '../dice.js'
import { applyWounds } from '../damage.js'
import { say } from '../game.js'
import { unitStrength } from '../troops.js'
import { distanceBetween } from '../units.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r.toLowerCase() === n.toLowerCase() || r.toLowerCase().startsWith(n.toLowerCase() + ' ('))
const alive = u => !u?.status?.removed && (u?.models || []).some(m => m.wounds > 0)
const turnKey = g => `${g?.round}:${g?.active}`
const typeText = u => (u?.troopType || []).join(' ')
const onFoot = u => !u?.mount && !/Cavalry|Chariot|Monster|Beast|Creature|War Machine/.test(typeText(u).replace(/Monstrous Infantry/, ''))
const modelsAlive = u => (u?.models || []).filter(m => m.wounds > 0).length

// WAP Ogre Clans p.3 (Ogre Charge): a model ON FOOT that charges successfully has Impact Hits (1), and adds its current Rank Bonus to the
// Strength of those hits (Strength added; the engine's combat.js still adds it as AP from the known world rule: see 'needs hook').
export const ogreChargeStrength = (baseS, rankBonus) => baseS + rankBonus
// p.3 (Ogre Charge): counts as one more rank for Steadfast in any turn it charges.
export const ogreChargeRanks = (u, ranks, charged) => (has(u, 'Ogre Charge') && charged ? ranks + 1 : ranks)

// p.3 (Gut-plate): 6+ armour save against attacks to the front (the engine reads u.kit.gutPlate in damage.js; nothing to add here).

// p.3 (Bicker): at the start of each of your turns roll a D6 for each unit with it that is not in combat or fleeing and has Unit Strength 5+.
// A 1 = it may not move or shoot this turn. Returns [{unit, roll, bickers}].
export function bickerRolls (game, side) {
  const out = []
  for (const u of game.units || []) {
    if (u.side !== side || !has(u, 'Bicker') || !alive(u) || u.status?.removed || u.status?.engaged || u.status?.fleeing) continue
    if (unitStrength(u) < 5) continue
    const roll = d6(game.rng)
    u.status.bickering = roll === 1 ? turnKey(game) : null
    say(game, 'roll', `${u.name}: Bicker D6 = ${roll}${roll === 1 ? ' - squabbling, it may not move or shoot this turn (WAP Ogre Clans p.3).' : ' - no squabble (needs a 1).'}`)
    out.push({ unit: u, roll, bickers: roll === 1 })
  }
  return out
}
export const isBickering = (game, u) => u?.status?.bickering === turnKey(game)

// p.4 (Luck-Lesser Goblin): once per battle an Ogre may re-roll a single armour or invulnerable save.
export function useLuckGnoblar (u) { if (!/Luck-Lesser Goblin/i.test(JSON.stringify(u?.options || []) + names(u).join()) || u.status?.luckUsed) return false; u.status.luckUsed = true; return true }
// p.4 (Sword-Lesser Goblin): one extra Attack at WS 2, S 2, I 2 (an attack group for the combat engine).
export const swordGnoblarAttack = () => ({ label: 'Sword-Lesser Goblin', attacks: 1, n: 1, ws: 2, s: 2, init: 2 })
// p.4 (Tooth-Lesser Goblin): after casting a Great Maw spell sacrifice one for +1 casting value (one use each).
export const toothGnoblarBonus = used => (used ? 1 : 0)
// p.4 (Name-Lesser Goblin): one extra Big Name per Name-Lesser Goblin.
export const bigNamesAllowed = nameGnoblars => 1 + nameGnoblars

// p.5 (Lore Attribute: Bloodgruel): D6 after a successful Great Maw spell. 2-6: the caster recovers one lost Wound and gets +1 on his next cast or
// dispel total; 1: the caster suffers a Strength 6 hit. Returns the outcome; the caller applies it.
export function bloodgruel (rollD6) { return rollD6 === 1 ? { heal: 0, hitS: 6, nextBonus: 0 } : { heal: 1, hitS: 0, nextBonus: 1 } }

// p.31 (Cleavers, Gutseers): +1 casting bonus for every 3 models in the unit with it.
export const gutseersBonus = u => (has(u, 'Gutseers') ? Math.floor(modelsAlive(u) / 3) : 0)
// p.31: a Miscast does not roll on the table; the unit suffers D3 Wounds, no saves of any kind.
export const gutseersMiscast = rollD3 => ({ wounds: rollD3, noSaves: true })

// p.19 (Great Mawpot): Vessel of the Gulping God: Inspiring Presence (6), Magical Ward (4+), Stubborn, +1 casting, +6" spell range.
export const hasMawpot = u => has(u, 'Vessel of the Gulping God') || /Great Mawpot/i.test([...(u?.options || [])].map(o => (typeof o === 'string' ? o : o?.name || o?.text || '')).join('|'))
export const mawpotSpellRange = (u, range) => (hasMawpot(u) ? range + 6 : range)
// p.19 (Battlebroth): when the Slaughtermaster casts an augment spell the target unit regains 1 Wound's worth of models, as a summoning spell.
export const battlebrothHeals = (u, spellType) => has(u, 'Battlebroth') && /augment/i.test(spellType || '')

// p.34 (Stone Skeleton): Multiple Wounds that wound a Rock Horn: halve the number of Wounds, rounding up.
export const stoneSkeletonWounds = n => Math.ceil(n / 2)
// p.34 (Belligerent Charger upgrade): may re-roll failed charge distances. p.34 (Rockmane Elder): attacks against it -1 To Wound.
export const rockmaneToWound = u => (has(u, 'Rockmane Elder') ? -1 : 0)
export const belligerentCharger = u => has(u, 'Belligerent Charger')
// p.35 (Frost Tusker, Numbing Chill): enemy units within 6" have Always Strikes Last (no effect on Immunity (Ice Attacks)).
export const numbingChillApplies = (tusk, foe, dist) => has(tusk, 'Numbing Chill') && dist <= 6 && !has(foe, 'Immunity (Ice Attacks)')
// p.35 (Fleshgreed): unsaved Wound in close combat: natural 6 regains a Wound; not against Animated Constructs, Daemons, Spirits, Undead, Vampires.
export const fleshgreedHeals = (u, d6roll, foeTags = []) => has(u, 'Fleshgreed') && d6roll === 6 && !foeTags.some(t => /Animated Construct|Daemon|Spirit|Undead|Vampire/i.test(t))
// p.35 (Sphere of Frost-wreathed Ice) profile: stone thrower 6-24", S 3(6), Ice Attacks, Multiple Wounds (D3); a misfire only skips this turn.
export const SPHERE_OF_FROST = { min: 6, range: 24, S: 3, holeS: 6, mw: 'D3', rules: ['Ice Attacks'], misfire: 'does not fire this turn' }
// p.34 (Earth-shattering Charge) / p.3 (Impale)
export const chargeRules = u => {
  const out = []
  if (has(u, 'Impale') || has(u, 'Earth-shattering Charge')) out.push('Mighty Blow (1)')
  if (has(u, 'Earth-shattering Charge')) out.push('Devastating Charge')
  return out
}

// p.29 (Scraplauncher Misfire chart, D6): 1 destroyed; 2 may not shoot this turn and Random Movement (2D6) from now; 3-4 one Wound ignoring armour,
// may not shoot this or next turn; 5-6 may not fire this turn.
export function scraplauncherMisfire (r) {
  if (r === 1) return { destroyed: true, name: 'Kerrr-unch!' }
  if (r === 2) return { noShootTurns: 1, rule: 'Random Movement (2D6)', name: 'Groink?!?' }
  if (r <= 4) return { wounds: 1, ignoresArmour: true, noShootTurns: 2, name: 'Splang!' }
  return { noShootTurns: 1, name: "It's Mine!" }
}
// p.33 (Great Ogre Cannon Misfire chart, D6): 1 destroyed, units within D6" take 2D6 S5 hits; 2 cannon never fires again; 3-4 may not fire this or next turn;
// 5-6 turn to face a scatter-dice direction, may not shoot this turn.
export function ironblasterMisfire (r) {
  if (r === 1) return { destroyed: true, blast: { radius: 'D6', hits: '2D6', S: 5 }, name: 'Krakabooom!' }
  if (r === 2) return { disabledForever: true, name: 'Krrack!' }
  if (r <= 4) return { noShootTurns: 2, name: 'Squelch!' }
  return { turnToScatter: true, noShootTurns: 1, name: 'Lurch!' }
}
// p.33: Cannon of the Sky-titans 12-72", S10, Multiple Wounds (D6); the bounce roll uses the highest of two artillery dice; no bounce only if both misfire.
export const SKY_TITAN_CANNON = { min: 12, range: 72, S: 10, mw: 'D6', grapeshotS: 10 }
export const bounceDice = (a, b) => ({ highest: Math.max(a, b), noBounce: a === 'misfire' && b === 'misfire' })
// p.29: Scraplauncher catapult 12-48", S 3(3), Killing Blow.
export const SCRAPLAUNCHER_CATAPULT = { min: 12, range: 48, S: 3, holeS: 3, rules: ['Killing Blow'] }

// p.17 (Everwinter Prayers): a Rimespeaker takes a Leadership test on his own Leadership at the start of his turn; passed: one prayer.
export const PRAYERS = { 'Call of the Blizzard': { shootingToHitAgainst: -1 }, 'Keening Gale': { M: 3 }, 'Pulverising Hailstorm': { hits: 'D6', S: 4 } }
// p.40 (Hoardmaster): unless Gold Tyrant is fleeing, friends within 18" (Gold Tyrant too) +1 Combat Result. Exposed for tests.
export const hoardmasterBonus = (game, u, dist) => {
  const g = (game.units || []).find(x => x.side === u.side && alive(x) && has(x, 'Hoardmaster') && !x.status?.fleeing)
  return g && (g === u || dist(g, u) <= 18) ? 1 : 0
}
// p.40 (Everyone Has Their Price): D3 enemy units within 18" get Stupidity for the turn, unless Immunity (Psychology).
export const priceTargets = (cands, n) => cands.filter(u => !has(u, 'Immunity (Psychology)')).slice(0, n)
// p.44 (Avatar of the Fire Mouth): unsaved wound in combat -> S4 Flaming hit on each enemy model in base contact; when slain, small template S4 Flaming.
export const AVATAR_OF_FIRE_MOUTH = { S: 4, rules: ['Flaming Attacks'], onWound: 'each enemy model in base contact', onSlain: 'small template' }
// p.45 (Hunt-father): Red Captain re-rolls 1s to hit and wound vs War Beasts, Monstrous Beasts/Cavalry/Creatures and Monsters (shooting too).
export const huntFatherTarget = foe => /War Beast|Monstrous (Beast|Cavalry|Creature)|Monster/.test(typeText(foe))
// p.20 (Down to the Ironguts): a friendly Ogre unit within 6" broke from combat this turn -> re-roll 1s to hit and wound in close combat.
export const downToTheIronguts = (game, u, dist) => has(u, 'Down to the Ironguts') && (game.units || []).some(f => f !== u && f.side === u.side && f.status?.brokeTurn === turnKey(game) && /Ogre/.test(f.name + ' ' + f.army) && dist(u, f) <= 6)

export function ogreRulesOf (u, joined) {
  const out = []
  const j = (joined || []).filter(alive)
  if (has(u, 'Ogre Charge') && onFoot(u) && u.status?.charged) out.push('Impact Hits (1)') // p.3
  if (u.status?.charged) out.push(...chargeRules(u)) // p.3 Impale, p.34 Earth-shattering Charge
  if (has(u, 'Beneath Contempt')) out.push('Expendable') // p.3
  if (hasMawpot(u)) out.push('Inspiring Presence (6)', 'Stubborn') // p.19 Vessel of the Gulping God
  if (/^sabre[ -]cats?$/.test(u.entryId || '') && j.some(c => has(c, 'Running with the Pack'))) out.push('Vanguard') // p.45
  if (has(u, 'Running with the Pack') && u.status?.joinedTo) out.push('Vanguard')
  return out
}

registerArmy('ogre-clans', {
  rulesOf: (g, u, ctx) => ogreRulesOf(u, ctx?.joined || u.joined),
  castModifier: (g, u) => gutseersBonus(u) + (hasMawpot(u) ? 1 : 0), // p.31, p.19
  wards: (g, u) => (hasMawpot(u) ? [{ value: 4, source: 'Vessel of the Gulping God, Magical Ward (4+) (WAP Ogre Clans p.19)' }] : []),
  combatResult: (g, u) => hoardmasterBonus(g, u, distanceBetween), // p.40
  rerollHit1: (g, u, ctx) => (has(u, 'Hunt-father') && huntFatherTarget(ctx?.foe)) || (!ctx?.shooting && downToTheIronguts(g, u, distanceBetween)), // p.45; p.20 (status.brokeTurn)
  rerollWound: (g, u, ctx) => (has(u, 'Hunt-father') && huntFatherTarget(ctx?.foe)) || (!ctx?.shooting && downToTheIronguts(g, u, distanceBetween)),
  // p.3 Ogre Charge: the Impact Hits add the unit's current Rank Bonus to their Strength (ogreChargeStrength)
  impactStrength: (g, u, ctx) => (has(u, 'Ogre Charge') && onFoot(u) && u.status?.charged ? ogreChargeStrength(0, ctx?.rankBonus || 0) : 0),
  // p.3 Ogre Charge: counts as one more rank for Steadfast in a turn it charged (ogreChargeRanks). WAP Steadfast asks for a full rank, so the
  // extra rank is read as: the unit has any rank behind its front rank once the extra is counted, i.e. ogreChargeRanks(...) >= 2.
  steadfastRank: (g, u) => ogreChargeRanks(u, 0, !!u.status?.charged) >= 1 && onFoot(u) && has(u, 'Ogre Charge'),
  // p.34 Stone Skeleton: Multiple Wounds wounds on a Rock Horn are halved, rounding up (stoneSkeletonWounds)
  halveMultipleWounds: (g, u) => has(u, 'Stone Skeleton'),
  // p.35 Numbing Chill: enemy units within 6" of a Frost Tusker (not Immunity (Ice Attacks)) Always Strike Last
  enemyAura: (g, u, ctx) => (g?.units || []).some(t => t.side !== u.side && t.army === 'ogre-clans' && t.placed && alive(t) && numbingChillApplies(t, u, distanceBetween(t, u)))
    ? [{ what: 'strikesLast', mod: 1, source: 'Numbing Chill (WAP Ogre Clans p.35)' }] : [],
  turnStart: g => { const side = g.active; bickerRolls(g, side) }, // p.3 Bicker
  // p.3 Bicker: a unit that rolled a 1 may not move or shoot this turn
  moveBan: (g, u) => (isBickering(g, u) ? ['Bicker: the unit squabbles and may not move this turn (WAP Ogre Clans p.3)'] : []),
  shootBan: (g, u) => (isBickering(g, u) ? ['Bicker: the unit squabbles and may not shoot this turn (WAP Ogre Clans p.3)'] : []),
  // p.31 Gutseers: a Cleaver unit's Miscast skips the table: D3 Wounds, no saves of any kind
  miscast: (g, u) => {
    if (!has(u, 'Gutseers')) return false
    const n = gutseersMiscast(d3(g.rng)).wounds
    say(g, 'bad', `${u.name} miscasts: the Gutseers suffer ${n} Wound${n === 1 ? '' : 's'}, no saves of any kind (WAP Ogre Clans p.31).`)
    applyWounds(g, u, n, 'Gutseers miscast')
    return true
  }
})

// Also wired in the engine-hooks round: Bicker enforcement (moveBan, shootBan), Gutseers miscast (miscast).
// WIRED in the shared-engine gaps round: Ogre Charge Strength (impactStrength) and Steadfast rank (steadfastRank), Numbing Chill (enemyAura 'strikesLast'),
// Stone Skeleton (halveMultipleWounds). Down to the Ironguts (status.brokeTurn, rerollHit1/rerollWound).
// NEEDS HOOK (pure functions above, no engine call point yet):
//  - Rockmane Elder (-1 to be wounded: toWound runs for the ATTACKER's army only),
//    Fleshgreed and Avatar of the Fire Mouth (no on-unsaved-wound hook), Belligerent Charger and Running with the Pack charge re-roll (chargeRange adds inches only)
//  - Bloodgruel attribute, Tooth-/Scalp-Lesser Goblin, The First Butcher (no post-cast / casting-dice re-roll hook), Mawpot +6" spell range, Battlebroth (no spell hook)
//  - Everyone Has Their Price, Rimespeaker prayers (no Command-phase/active-ability hook), Their Master's Voice (joinCheck can only forbid a join, not allow one),
//    Scraplauncher/Great Ogre Cannon/Sphere of Frost (chariots are not machineType war machines), Luck-/Sword-Lesser Goblin (no extra-attack-group hook for non-auto-hit attacks)
