// Albion army rules (WAP Albion, sources/text/albion.txt). Reaches the engine only through the registry.
// Mechanical now (registered hooks):
//   chargeRange     -> Battle Cry p.3 (+D3" for units joined by a Battle Cry model); Warrior Queen p.30 (+D3" within 12" of Gwenlaen)
//   hates           -> War Fury p.3 (Hatred in a turn the unit charged)
//   rulesOf         -> Falian p.3 (Ambushers for Infantry); Ma Maegran p.33 Chooser of the Mighty (Killing Blow, Regeneration (6+))
//   testDice        -> Finian p.3 (Cold-blooded on Panic and Break tests)
//   save            -> Fir Domain p.3 (+1 armour save with a shield)
//   rerollWound     -> Sessair p.3 (re-roll 1s to wound in close combat)
//   rerollHit       -> Standard of Fionn mac Cumhaill p.6 is item data, not here
//   rerollPanic     -> Warrior Queen p.30 (Psychology re-roll within 12"); Lord of the Giants p.33 (Giants within 18")
//   rallyReroll     -> Lord of the Giants p.33 (Giants within 18")
//   wards           -> Magical Ward (6+) option (Warleaders, Hunters, ...); Fateful Destiny p.31 (Conor 3+); The Phantom Queen p.32 (Morrigan 4+)
//   extraAttacks    -> Born of Bloodmarsh p.17/22 (+1 Attack)
//   stat            -> Leechloam p.17/22 (+1 Strength in a turn Lore of Life was cast within 12", via status.albionLeechloam)
//   toHit           -> Omen of War p.32 (+1 To Hit in close combat for War Fury units within 8" of Morrigan)
//   castModifier    -> Druid Circle p.20 (+1 per 5 Druid Neophytes)
//   enemyAura       -> Fly-Infested Rotweed p.17/22 (-1 WS in base contact); Omen of War p.32 (-1 Leadership within 8")
// Pure functions written and tested but NOT wired: see 'NEEDS HOOK' at the end.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { distanceBetween } from '../units.js'
import { currentGame } from '../knightland.js'
import { applyWounds } from '../damage.js'
import { say } from '../game.js'
import { ARMIES } from '../../data/wap/adapter.js'

const SLUG = 'albion'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const live = c => !!c && c.placed !== false && !c.status?.removed && alive(c).length > 0
const optionText = u => (u?.options || []).map(o => String(o?.name ?? o)).join(' | ')
const near = (a, b, r) => { try { return distanceBetween(a, b) <= r } catch { return false } }
const friends = (g, u) => (g?.units || []).filter(c => c.side === u.side && c.army === SLUG && live(c))
const carriers = u => [u, ...(u.joined || [])]

// ---- Tribal Affiliation, p.3 ----
// The chosen Tribe is read from the unit's chosen options (a unit may take one, p.3). Gwenlaen lifts the one-Tribe army limit (p.30).
export const TRIBES = ['Falian', 'Finian', 'Fir Domain', 'Sessair']
export const tribeOf = u => TRIBES.find(t => new RegExp(`(^|[^a-z])${t}([^a-z]|$)`, 'i').test(optionText(u))) || TRIBES.find(t => has(u, t)) || null
const shielded = u => /shield/i.test(optionText(u) + ' ' + [u?.equipment].flat().join(' '))
// p.3 (Falian): +1 To Hit in close combat against an enemy's flank or rear. NEEDS HOOK (toHit has no facing); pure answer.
export const falianFlankBonus = (u, arc) => (tribeOf(u) === 'Falian' && (arc === 'flank' || arc === 'rear') ? 1 : 0)

// ---- Battle Cry / War Fury, p.3 ----
export const hasBattleCry = u => carriers(u).some(c => has(c, 'Battle Cry'))
// p.3 (War Fury): re-roll 1s on the charge distance. NEEDS HOOK (no charge-dice re-roll): pure helper, takes the dice and a roller.
export function warFuryChargeReroll (dice, roll) { return dice.map(d => (d === 1 ? roll() : d)) }
// War Hounds: only the Handler has War Fury (p.12), so the unit's 'War Fury (Handler only)' is not matched by the hates hook above.

// ---- Giants, p.23 (Fall Over, Giant Special Attacks) ----
export const isGiant = u => /Giant|Brood|Maegran/i.test(u?.name || '') && /Monster/.test(String(u?.troopType)) && !/Half/i.test(u?.name || '')
// p.23: D6, on a 1 the Giant falls over. Returns { roll, falls }.
export function fallOverTest (game) { const roll = d6(game.rng); return { roll, falls: roll === 1 } }
// p.23 Man-sized things chart: 1 Yell and Bawl, 2 Jump Up and Down, 3 Pick Up and..., 4-6 Swing with Club.
export const manSizedChart = d => (d === 1 ? 'Yell and Bawl' : d === 2 ? 'Jump Up and Down' : d === 3 ? 'Pick Up and...' : 'Swing with Club')
// p.23 Big things chart: 1 Yell and Bawl, 2-4 Thump with Club, 5-6 'Eadbutt.
export const bigThingsChart = d => (d === 1 ? 'Yell and Bawl' : d <= 4 ? 'Thump with Club' : "'Eadbutt")
// p.23: a falling Giant hits a model with Strength 6 and Multiple Wounds (D3).
export const FALLING_GIANT = { s: 6, multipleWounds: 'D3' }

// ---- Wizards ----
// p.20 (Druid Circle): +1 casting bonus for every 5 models in the unit. Miscast: D3 Wounds, no saves (NEEDS HOOK, see end).
export const druidCircleBonus = u => (has(u, 'Druid Circle') ? Math.floor(alive(u).length / 5) : 0)
export const druidCircleMiscast = game => d3(game.rng)

// ---- Pixie Swarms p.18: Befuddling Glamour (NEEDS HOOK) ----
// Enemy units within 12" with line of sight at the start of their turn take a Psychology test; failed = move straight toward the Pixies.
export const befuddled = (game, enemy) => (game?.units || []).some(c => c.side !== enemy.side && c.army === SLUG && live(c) && has(c, 'Befuddling Glamour') && near(c, enemy, 12))

// ---- Fenbeast / Fenhulk, p.17 and p.22 ----
const upgradeText = u => optionText(u) + ' ' + (u?.upgrades || []).map(x => String(x?.name ?? x)).join(' ')
export const hasUpgrade = (u, n) => new RegExp(n, 'i').test(upgradeText(u))
// p.17/22 (Lifebloom Silt): may re-roll failed Regeneration results of 1. NEEDS HOOK (rerollSave takes only failed saves; a 1 is a failed save).
export const lifebloomRerolls = u => hasUpgrade(u, 'Lifebloom Silt')
// p.22 (Conduit of Power): friendly Wizards within 6" of a Fenhulk get +1 to channelling rolls. NEEDS HOOK (channel adds dice, not a roll modifier).
export const conduitBonus = (game, wiz) => (friends(game, wiz).some(c => has(c, 'Conduit of Power') && near(c, wiz, 6)) ? 1 : 0)
// p.22 (Embodiment of Albion): everything in base contact tests as if in Marsh at the start of round one. NEEDS HOOK.
export const embodimentApplies = (round) => round === 1

// ---- Characters ----
// p.30 Warrior Queen: Gwenlaen and friendly units within 12" re-roll failed Psychology tests, auto-pass Rally tests, +D3" charge.
const queenNear = (g, u) => friends(g, u).some(c => has(c, 'Warrior Queen') && (c === u || near(c, u, 12)))
export const warriorQueenNear = queenNear
// p.30: rally tests auto-passed. NEEDS HOOK (no auto-pass hook): pure answer.
export const autoRally = queenNear
// p.31 Hero of Albion: +1 combat resolution per unsaved Wound by Cormac, up to +3. Pure.
export const heroOfAlbionBonus = unsavedWounds => Math.min(3, Math.max(0, unsavedWounds))
// p.31 Seal of Chath: enemies -1 To Wound against Cormac. NEEDS HOOK (toWound registers under the attacker's army only).
export const sealOfChathModifier = -1
// p.31 Conor: he always issues and accepts challenges; Heroic Killing Blow in a challenge; +100 VP if he slays his nominee. NEEDS HOOK.
export const conorVictoryPoints = slainNominee => (slainNominee ? 100 : 0)
// p.32 Amanthas, Master of the Hunt: deploys within 6" of the enemy instead of 12". NEEDS HOOK (deployment distance).
export const amanthasDeployGap = 6
// p.33 Dural Durak, High Druid: re-roll all Power Dice once per turn if not a Magic Missile... NEEDS HOOK (casting dice re-roll).
export const highDruidMayReroll = (spell, usedThisTurn) => !usedThisTurn && !!spell
// p.33 Ma Maegran: choose a friendly Giant within 12" at the start of the game; it gains Killing Blow and Regeneration (6+).
export function chooseOfTheMighty (game, maegran) {
  const target = friends(game, maegran).filter(c => c !== maegran && isGiant(c) && near(c, maegran, 12))[0]
  if (target) (target.status ||= {}).albionChosen = true
  return target || null
}

// p.30-33 (Morrigan, King Brodd, Ma Maegran NOTES): "may never be the Army General". Reads the list's chosen command options.
export function noGeneralProblems (list) {
  const out = []
  for (const lu of list?.units || []) {
    const e = ARMIES[list.army || SLUG]?.units.find(x => x.id === lu.entryId)
    if (!e || !/^(morrigan|king brodd|ma maegran)$/i.test(e.name)) continue
    if ((lu.command || []).some(i => /^general$/i.test(e.command?.[i]?.name || ''))) out.push(`${e.name} may never be the army's General (WAP Albion p.${/morrigan/i.test(e.name) ? 32 : 33})`)
  }
  return out
}

registerArmy(SLUG, {
  chargeRange: (g, u, ctx) => {
    let n = 0
    if (hasBattleCry(u)) n += ctx.d3() // p.3
    if (queenNear(g || currentGame(), u)) n += ctx.d3() // p.30
    return n
  },
  hates: (g, u) => has(u, 'War Fury') && !!u.status?.charged, // p.3 (charge; pursuit needs a hook)
  rulesOf: (g, u) => {
    const out = []
    if (tribeOf(u) === 'Falian' && /Infantry/.test(String(u.troopType))) out.push('Ambushers') // p.3
    if (u.status?.albionChosen) out.push('Killing Blow', 'Regeneration (6+)') // p.33
    return out
  },
  testDice: (g, u, ctx) => tribeOf(u) === 'Finian' && (ctx?.kind === 'panic' || ctx?.kind === 'break'), // p.3
  save: (g, u, ctx) => (ctx?.kind === 'armour' && tribeOf(u) === 'Fir Domain' && shielded(u) ? 1 : 0), // p.3
  rerollWound: (g, u, ctx) => tribeOf(u) === 'Sessair' && ctx?.shooting !== true, // p.3
  rerollPanic: (g, u) => {
    const gm = g || currentGame()
    if (queenNear(gm, u)) return true // p.30
    return isGiant(u) && friends(gm, u).some(c => has(c, 'Lord of the Giants') && near(c, u, 18)) // p.33
  },
  rallyReroll: (g, u) => isGiant(u) && friends(g || currentGame(), u).some(c => has(c, 'Lord of the Giants') && near(c, u, 18)), // p.33
  wards: (g, u) => {
    const out = []
    const m = optionText(u).match(/Magical Ward \((\d)\+\)/i)
    // (not when the unit has the rule itself: damage.js reads that, and wards combine, WAP Rulebook p.28)
    if (m && !has(u, 'Magical Ward')) out.push({ value: Number(m[1]), source: `Magical Ward (${m[1]}+) option (WAP Albion p.7-20)` })
    if (has(u, 'Fateful Destiny')) out.push({ value: 3, source: 'Fateful Destiny (WAP Albion p.31); not against a successful Killing Blow' })
    if (has(u, 'The Phantom Queen')) out.push({ value: 4, source: 'The Phantom Queen (WAP Albion p.32)' })
    return out
  },
  extraAttacks: (g, u) => (hasUpgrade(u, 'Born of Bloodmarsh') ? 1 : 0), // p.17/22
  stat: (g, u, ctx) => (ctx?.stat === 'S' && hasUpgrade(u, 'Leechloam') && u.status?.albionLeechloam ? 1 : 0), // p.17/22
  toHit: (g, u, ctx) => {
    if (ctx?.shooting) return 0
    // p.3 Falian: +1 To Hit in close combat against an enemy's flank or rear (u stands there as the foe sees it: combat.js engagedWith)
    const fa = tribeOf(u) === 'Falian' && /Infantry/.test(String(u.troopType)) ? falianFlankBonus(u, ['left', 'right', 'rear'].includes(ctx?.foe?.engagedWith?.[u.id]) ? 'flank' : 'front') : 0
    if (!has(u, 'War Fury')) return fa
    return fa + (friends(g || currentGame(), u).some(c => has(c, 'Omen of War') && near(c, u, 8)) ? 1 : 0) // p.32
  },
  castModifier: (g, u) => druidCircleBonus(u), // p.20
  // p.20 Druid Circle: a miscast skips the Miscast table; the unit suffers D3 Wounds, no saves of any kind
  miscast: (g, u) => {
    if (!has(u, 'Druid Circle')) return false
    const n = druidCircleMiscast(g)
    say(g, 'bad', `${u.name} miscasts: the Druid Circle suffers ${n} Wound${n === 1 ? '' : 's'}, no saves of any kind (WAP Albion p.20).`)
    applyWounds(g, u, n, 'Druid Circle miscast')
    return true
  },
  // p.30 / p.32 / p.33: Morrigan, King Brodd and Ma Maegran may never be the army's General
  listCheck: (g, u, ctx) => noGeneralProblems(ctx?.list),
  enemyAura: (g, u) => {
    const out = []
    for (const c of g?.units || []) {
      if (c.side === u.side || c.army !== SLUG || !live(c)) continue
      if (hasUpgrade(c, 'Fly-Infested Rotweed') && u.engagedWith?.[c.id]) out.push({ what: 'WS', mod: -1, source: 'Fly-Infested Rotweed (WAP Albion p.17/22)' })
      if (has(c, 'Omen of War') && near(c, u, 8)) out.push({ what: 'Ld', mod: -1, source: 'Omen of War (WAP Albion p.32)' })
    }
    return out
  }
})

// Also wired in the hooks sweep: Falian flank/rear To Hit p.3 (toHit via foe.engagedWith), Druid Circle miscast p.20 (miscast),
// Morrigan / King Brodd / Ma Maegran never General p.32-33 (listCheck).
// NEEDS HOOK (still missing, why):
//  - War Fury: re-roll of 1s on charge dice (warFuryChargeReroll) - chargeRange only adds inches; Hatred on a pursuit (hates has no pursuit flag).
//  - Befuddling Glamour (p.18): no start-of-enemy-turn Psychology/forced-move point for a unit of the other side.
//  - Leechloam trigger (nothing says "a Life spell was cast within 12\""; the stat is read once status.albionLeechloam is set), Conduit of Power
//    (channel adds dice, no roll modifier), Embodiment of Albion (no Dangerous Terrain-in-combat-start step), Lifebloom Silt (rerollSave re-rolls
//    every failed die, the rule is only results of 1).
//  - Giant Fall Over and Special Attacks p.23 (fallOverTest, charts): no beaten-in-combat / obstacle / flee triggers or ground state.
//  - Seal of Chath p.31 (toWound runs for the attacker's army only), Hero of Albion p.31 (no unsaved-wound count reaches combatResult),
//    Warrior Queen auto-Rally p.30 (rallyReroll cannot auto-pass), Conor's challenges p.31, Amanthas p.32 deployment gap (deployment runs after
//    placing), Dural Durak p.33 power-dice re-roll.
//  - Tribal Affiliation army-wide one-Tribe limit p.3: the army data has the option ("May take one Tribal Affiliation") but no list of Tribes, so a list cannot name one.
//  - Item wiring (items.js, not touched): Standard of Fionn mac Cumhaill p.6 and the other Albion item entries.
