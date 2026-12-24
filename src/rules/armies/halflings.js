// Halfling army rules (WAP Halflings v3.1, sources/text/halflings.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf          -> Homesteaders p.3 (Stubborn while partly in the deployment zone); Piggyback Riders p.3 (Fight in Extra Ranks (1));
//                       Ogre Charge p.22 (Impact Hits (1) on the charge); Master Chef Spices p.9, Herbalist Herbs p.10 and Chuck Wagon
//                       Field Provisions p.21 (rules granted until the start of the owner's next turn)
//   toHitAgainst     -> Duck & Weave p.3 (-1 to be hit in close combat for Infantry)
//   dispelModifier   -> Natural Resistance p.3 (+1 to every dispel attempt)
//   leadership       -> Stale Rations p.21 (-1 Leadership)
//   combatResult     -> Oxtail Soup p.21 (+1 Combat Resolution)
//   testDice         -> Irresistible Aroma p.21 (Cold-blooded on Rally; the engine does not ask for 'rally' yet), Standard of the Moot p.7
//   machineType      -> Fireworks Cart p.23 (rocket launcher, mapped as the rulebook default stone thrower by house rule, like the Helstorm)
//   turnStart        -> Spices, Herbs and Provisions end at the start of the owner's next turn
// Pure functions written and tested but NOT wired: see 'NEEDS HOOK' at the end of the file.
import { registerArmy } from './index.js'
import { d6 } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'
import { hostOf } from '../joining.js'
import { currentGame } from '../bretonnia.js'
import { deployZone } from '../game.js'
import { pointInConvex } from '../scenarios.js'
import { corners } from '../units.js'
import { WEAPON_TYPES } from '../warMachines.js'

const SLUG = 'halflings'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const isInfantry = u => (u?.troopType || []).includes('Infantry') && !u?.mount
const status = u => (u.status ||= {})
const mineIn = (g, u) => (g?.units || []).filter(c => c !== u && c.side === u.side && c.placed !== false && live(c))

// p.3 (Homesteaders): Stubborn so long as the unit is at least partially within its Deployment Zone.
let inHomesteadCheck = false
export function homesteadersStubborn (game, u) {
  if (!has(u, 'Homesteaders') || !u.placed || inHomesteadCheck) return false
  const g = game || currentGame(); if (!g?.units) return false
  inHomesteadCheck = true // the zone lookup may ask for the unit's rules: do not loop
  try { const z = deployZone(g, u.side, u); return !!z && corners(u).some(c => pointInConvex(c, z)) } catch { return false } finally { inHomesteadCheck = false }
}

// p.3 (Duck & Weave): enemies attacking Infantry models with it suffer -1 To Hit in close combat.
export const duckAndWeave = (u, shooting) => (!shooting && has(u, 'Duck & Weave') && isInfantry(u) ? -1 : 0)

// p.3 (Natural Resistance): +1 to all dispel attempts of a Halfling army.
export const naturalResistance = () => 1

// p.3 (Piggyback Riders): models with this upgrade gain Fight in Extra Ranks (1). The builder puts the option text in u.options.
export const hasPiggyback = u => (u?.options || []).some(o => /piggyback/i.test(String(o?.name ?? o)))

// p.3 (Trinkets): up to two Talismans and/or two Enchanted Items rather than one of each. Pure check on item counts.
export const trinketsAllow = (u, { talismans = 0, enchanted = 0 }) => { const lim = has(u, 'Trinkets') ? 2 : 1; return talismans <= lim && enchanted <= lim }

// ---- Spices (p.9 Master Chef), Herbs (p.10 Herbalist), Field Provisions (p.21 Chuck Wagon) ----
// Each unit can be affected by one Spice, one Herb and one Provision at a time; more have no effect. They last until the start of the
// unit's next turn: the turnStart hook clears them.
export const SPICES = { 'chili pepper': 'Chili Pepper', rosemary: 'Rosemary', coriander: 'Coriander', cumin: 'Cumin' }
export const HERBS = { 'heal-all': 'Heal-All', graveroot: 'Graveroot', spellwort: 'Spellwort', vigvort: 'Vigvort' }
export const PROVISIONS = { stale: 'Stale Rations', stew: 'Rich Stew', sweets: 'Sugary Sweets', chicken: 'Spicy Chicken', oxtail: 'Oxtail Soup' }
const SPICE_RULES = { rosemary: ['Immunity (Psychology)'] } // p.9
const HERB_RULES = { 'heal-all': ['Regeneration (6+)'], graveroot: ['Poisoned Attacks'], spellwort: ['Magic Resistance (2)'], vigvort: ['Always Strikes First'] } // p.10
const PROV_RULES = { stale: ['Hatred'], stew: ['Stubborn'], sweets: ['Frenzy'], chicken: ['Strength Bonus (1)'] } // p.21
const slot = (u, kind) => status(u).halflings?.[kind] || null
function put (game, u, kind, key, label, page) {
  const h = (status(u).halflings ||= {})
  if (h[kind]) { say(game, '', `${u.name}: already affected by ${h[kind]}; ${label} has no effect (WAP Halflings p.${page}).`); return false }
  h[kind] = key
  return true
}
const target = (game, chef) => hostOf(game, chef) || chef

// p.9 (Special Spices): unless fleeing, a Master Chef uses one Spice at the start of his turn on the unit he is with.
export function useSpice (game, chef, spice) {
  const key = String(spice).toLowerCase()
  if (!has(chef, 'Special Spices') || !live(chef) || !SPICES[key]) return null
  const t = target(game, chef)
  if (!put(game, t, 'spice', key, SPICES[key], 9)) return { applied: false }
  let moved = null
  if (key === 'chili pepper') { // p.9: immediately moves forward using Random Movement (2D6): the dice are rolled here, the move is the caller's (NEEDS HOOK)
    ;(t.status ||= {}).chiliMove = true // the move is rolled by the engine's Random Movement code (forcedMove / randomMove hooks below)
    say(game, 'roll', `${t.name}: Chili Pepper: it immediately moves forward by Random Movement (2D6) in Compulsory Moves (WAP Halflings p.9).`)
  } else say(game, 'good', `${t.name}: ${SPICES[key]} until the start of their next turn (WAP Halflings p.9).`)
  return { applied: true, unit: t, spice: key, moved }
}
// p.10 (Herbs): the same for a Herbalist.
export function useHerb (game, herbalist, herb) {
  const key = String(herb).toLowerCase()
  if (!has(herbalist, 'Herbs') || !live(herbalist) || !HERBS[key]) return null
  const t = target(game, herbalist)
  if (!put(game, t, 'herb', key, HERBS[key], 10)) return { applied: false }
  say(game, 'good', `${t.name}: ${HERBS[key]} until the start of their next turn (WAP Halflings p.10).`)
  return { applied: true, unit: t, herb: key }
}
// p.10 (Pacifist): a Herbalist may stand in the middle of the second rank if the front rank has at least 5 models.
export const pacifistMayHide = frontRankModels => frontRankModels >= 5

// p.21 (Field Provisions): at the start of any of your turns the wagon feeds one non-fleeing friendly Halfling or Ogre unit within 6".
// Roll a D6: 1 Stale Rations, 2 Rich Stew, 3 Sugary Sweets, 4 Spicy Chicken, 5 Oxtail Soup, 6 Chef's Special (you choose: pass `choose`).
const ROLL_TO_PROVISION = ['stale', 'stew', 'sweets', 'chicken', 'oxtail']
export function provideProvisions (game, wagon, unit, choose = 'oxtail') {
  if (!has(wagon, 'Field Provisions') || !live(wagon) || !live(unit) || wagon.side !== unit.side || distanceBetween(wagon, unit) > 6) return null
  if (!(unit.special?.has?.('Halfling') || (unit.troopType || []).some(t => /Halfling|Ogre/i.test(t)) || unit.army === SLUG)) return null
  const roll = d6(game.rng)
  const key = roll === 6 ? choose : ROLL_TO_PROVISION[roll - 1]
  if (!PROVISIONS[key]) return null
  say(game, 'roll', `${wagon.name}: Field Provisions for ${unit.name}, rolled ${roll}${roll === 6 ? " (Chef's Special, chosen)" : ''}: ${PROVISIONS[key]} (WAP Halflings p.21).`)
  if (!put(game, unit, 'provision', key, PROVISIONS[key], 21)) return { roll, applied: false }
  return { roll, applied: true, provision: key }
}
// p.21 (Rich Stew): -1 Movement. NEEDS HOOK: no movement hook exists; this is the number a movement hook would add.
export const provisionMovement = u => (slot(u, 'provision') === 'stew' ? -1 : 0)
// p.21 (Irresistible Aroma): friendly fleeing Halfling units within 12" of a Chuck Wagon are Cold-blooded on Rally tests.
export const irresistibleAroma = (game, u) => !!u.status?.fleeing && (game?.units || []).some(c => c !== u && c.side === u.side && c.placed !== false && !c.status?.removed && has(c, 'Irresistible Aroma') && distanceBetween(c, u) <= 12)
// p.9 (Cumin): +1 Toughness. NEEDS HOOK ('stat' is not called). Coriander (re-roll failed To Wound) needs a failed-wound re-roll hook.
export const spiceToughness = u => (slot(u, 'spice') === 'cumin' ? 1 : 0)
export const spiceRerollsWounds = u => slot(u, 'spice') === 'coriander'

// ---- Moot Ogres, p.22 (Ogre Charge) ----
// Impact Hits (1) (granted on the turn it charges, on foot); its Strength adds the current Rank Bonus (NEEDS HOOK: combat.js builds the
// Impact Hits Strength itself); one more rank counts for Steadfast in a turn it charges (NEEDS HOOK).
export const ogreChargeStrength = (baseS, rankBonus) => baseS + rankBonus
export const ogreChargeRanks = (u, ranks, charged) => (has(u, 'Ogre Charge') && charged ? ranks + 1 : ranks)

// ---- Master Thief, Clegg and Thieves, p.11 / p.18 (Light-fingered) ----
// In base contact with an enemy character (not a Monster) at the start of a close combat round: roll a D6 (Deft Hands +1 to the result).
export const LIGHT_FINGERED = { 1: 'caught and killed outright', 2: 'chased back, may not attack this round', 3: 'not noticed, steals nothing', 4: 'not noticed, steals nothing', 5: 'steals a random Talisman, Arcane Item or Enchanted Item', 6: 'steals one of their choice' }
export function lightFingered (game, thief, { lockpick = false } = {}) {
  if (!has(thief, 'Light-fingered')) return null
  const deft = has(thief, 'Deft Hands') ? 1 : 0
  const dice = [d6(game.rng)]
  if (lockpick) dice.push(d6(game.rng)) // Dimminu's Lockpick p.6: roll 2D6 and take the highest
  const roll = Math.max(...dice)
  const result = Math.min(6, roll + deft)
  const outcome = result >= 5 ? (result === 5 ? 'random' : 'chosen') : result === 1 ? 'killed' : result === 2 ? 'chased' : 'nothing'
  say(game, 'roll', `${thief.name}: Light-fingered, rolled ${dice.join(',')}${deft ? ' +1 Deft Hands' : ''} = ${result}: ${LIGHT_FINGERED[result]} (WAP Halflings p.11).`)
  return { dice, result, outcome, text: LIGHT_FINGERED[result] }
}
// p.11 (Snatch and Grab): leave combat before Break tests; flee but rally automatically and cannot be pursued (NEEDS HOOK: flee/rally/pursue control).

// ---- Treeman p.24 (Tree Whack), Gabbo p.27 (Mesh Net), Ogglethorpe p.28 (Fireroot Pepper) ----
// An Initiative test: D6, passed on 1 or on at most I, never on a 6 (WAP Rulebook p.8).
const initTest = (game, I) => { const r = d6(game.rng); return { r, passed: r === 1 || (r !== 6 && r <= I) } }
// Tree Whack: instead of the normal attacks: an enemy model in base contact fails an Initiative test and suffers D6 Wounds, no saves.
export function treeWhack (game, tree, victim) {
  if (!has(tree, 'Tree Whack')) return null
  const I = victim.profile?.I ?? 1
  const t = initTest(game, I)
  const wounds = t.passed ? 0 : d6(game.rng)
  say(game, 'roll', `${tree.name}: Tree Whack, Initiative test ${t.r} against I${I}: ${t.passed ? 'passed' : `FAILED, ${wounds} Wounds, Ignores Armour Saves`} (WAP Halflings p.24).`)
  return { roll: t.r, passed: t.passed, wounds }
}
// Mesh Net: the target model must pass an Initiative test or count as Weapon Skill 1 for the rest of the turn.
export function meshNet (game, gabbo, victim) {
  if (!has(gabbo, 'Mesh Net')) return null
  const I = victim.profile?.I ?? 1
  const t = initTest(game, I)
  say(game, 'roll', `${gabbo.name}: Mesh Net on ${victim.name || 'the model'}, Initiative test ${t.r} against I${I}: ${t.passed ? 'passed' : 'FAILED, Weapon Skill 1 for the turn'} (WAP Halflings p.27).`)
  return { roll: t.r, passed: t.passed, ws: t.passed ? null : 1 }
}
// Animal Traps p.27: Always Strikes First against War Beasts, Monstrous Infantry, Monstrous Cavalry and Monstrous Beasts.
export const animalTraps = foe => (foe?.troopType || []).some(t => /War Beasts?|Monstrous (Infantry|Cavalry|Beasts?)/i.test(t))
// Fireroot Pepper (p.28): instead of fighting, one special attack; if it Hits, Multiple Wounds (D3), no saves allowed; no effect on
// Animated Constructs, Daemons, Forest Spirits or Vampires.
export const fireRootImmune = foe => (foe?.troopType || []).some(t => /Animated Construct|Daemon|Forest Spirit|Vampire/i.test(t)) || [...(foe?.special || [])].some(r => /Daemonic|Animated Construct/i.test(r))
export function firerootPepper (game, chef, foe, hit) {
  if (!has(chef, 'Fireroot Pepper') || !hit) return { wounds: 0 }
  if (fireRootImmune(foe)) { say(game, '', `${foe.name} is immune to Fireroot Pepper (WAP Halflings p.28).`); return { wounds: 0, immune: true } }
  const r = Math.ceil(d6(game.rng) / 2)
  say(game, 'roll', `${chef.name}: Fireroot Pepper hits ${foe.name}: Multiple Wounds (D3) = ${r}, no saves (WAP Halflings p.28).`)
  return { wounds: r }
}

// p.7 (Standard of the Moot): the unit carrying it and all friendly units within 12" are Cold-blooded on Break tests.
export const mootStandard = (game, u) => mineIn(game, u).concat([u]).some(c => c.banner && /standard of the moot/i.test(String(c.banner?.name ?? c.banner)) && (c === u || distanceBetween(c, u) <= 12))

// Hot Pot p.23 is a stone thrower, 12-36", Strength 3(6), Ignores Armour Saves, Multiple Wounds (D3): warMachines.js reads that profile
// from the book text. Fireworks p.23: a rocket launcher, 12-48", Strength 3, Flaming Attacks; no template is printed, so the rulebook's
// default stone thrower (p.71) is used, house rule as with the Empire Helstorm.
export const fireworksSpec = () => ({ ...WEAPON_TYPES['stone thrower'], range: 48, S: 3, holeS: 3, mw: null, ap: 0, page: 23 })

registerArmy(SLUG, {
  rulesOf: (g, u) => {
    const out = []
    if (homesteadersStubborn(g, u)) out.push('Stubborn') // p.3
    if (hasPiggyback(u)) out.push('Fight in Extra Ranks (1)') // p.3
    if (has(u, 'Ogre Charge') && u.status?.charged && !u.mount) out.push('Impact Hits (1)') // p.22
    if (u.status?.animalTraps) out.push('Always Strikes First') // p.27
    const h = u.status?.halflings
    if (h) out.push(...(SPICE_RULES[h.spice] || []), ...(HERB_RULES[h.herb] || []), ...(PROV_RULES[h.provision] || [])) // p.9, p.10, p.21
    return out
  },
  toHitAgainst: (g, u, ctx) => duckAndWeave(u, ctx?.shooting),
  dispelModifier: () => naturalResistance(),
  leadership: (g, u) => (slot(u, 'provision') === 'stale' ? -1 : 0), // p.21 Stale Rations
  combatResult: (g, u) => (slot(u, 'provision') === 'oxtail' ? 1 : 0), // p.21 Oxtail Soup
  testDice: (g, u, ctx) => (ctx?.kind === 'rally' && irresistibleAroma(g, u)) || (ctx?.kind === 'break' && mootStandard(g, u)),
  machineType: (g, u) => (/^fireworks cart$/i.test(String(u?.name || '')) ? [{ type: 'fireworks', spec: fireworksSpec() }] : []),
  stat: (g, u, ctx) => (ctx?.stat === 'T' ? spiceToughness(u) : 0), // p.9 Cumin: +1 Toughness
  // p.27 Animal Traps: Gabbo and Greywing Always Strike First against War Beasts / Monstrous units; decided at the start of each combat
  combatStart: (g, u, ctx) => { if (has(u, 'Animal Traps')) status(u).animalTraps = (ctx?.units || []).some(c => c.side !== u.side && animalTraps(c)) },
  turnStart: g => { for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status?.halflings) c.status.halflings = null } // p.9, p.10, p.21 until the start of their next turn
})

// NEEDS HOOK (still missing; Cumin +1 T via 'stat' and Animal Traps via combatStart are now wired):
//  - Coriander re-roll of FAILED To Wound (spiceRerollsWounds): rerollWound only re-rolls natural 1s.
//  - Chili Pepper forward move and Rich Stew -1 Movement (provisionMovement): no movement-distance hook (moveBan only forbids).
//  - Irresistible Aroma (Cold-blooded on Rally): leadership.js only asks testDice for fear/panic/terror, not 'rally'; rallyReroll is a different rule.
//  - Ogre Charge Strength + Rank Bonus on the Impact Hits and +1 rank for Steadfast: combat.js builds both itself.
//  - Light-fingered theft (lightFingered) and Snatch and Grab: the thief chooses whether to steal and the item must move between units;
//    combatStart is synchronous with no player prompt or item-transfer API. Snatch and Grab: no flee/rally/pursuit-control hook.
//  - Tree Whack, Mesh Net (needs a chosen enemy model and a WS override), Fireroot Pepper: no replace-attacks hook.
//  - Chef on a Chuck Wagon adding Spices: no mixed-crew model. Spices/Herbs have no UI to pick them.
//  - Pacifist (pacifistMayHide) and Trinkets (trinketsAllow): listCheck exists now but needs per-item counts; not written.
//  - Magic items (p.4-7, p.25-28): src/data/wap/items.js applies per-army effect tables itself; a halItemEffects.js needs an items.js edit (shared file, not touched).

// WAP Halflings p.9 (Chili Pepper): the unit moves forward using Random Movement (2D6) (forcedMove + randomMove hooks).
registerArmy(SLUG, {
  forcedMove: (g, u) => !!u.status?.chiliMove,
  randomMove: (g, u) => (u.status?.chiliMove ? '2D6' : []),
  turnEnd: g => { for (const c of g.units || []) if (c.army === SLUG && c.status?.chiliMove) c.status.chiliMove = false }
})
