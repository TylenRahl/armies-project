// Kingdoms of Ind army rules (WAP Kingdoms of Ind v3.1, sources/text/kingdoms-of-ind.txt). Reaches the engine only through the registry.
// Mechanical now (registered hooks):
//   rulesOf        -> Deva p.3 (Fear, Independent, Magical Attacks, Unbreakable, and the Instability test below); Tantric Discipline p.9
//                     (Cold-blooded + Disciplined for the Sadhu and the unit he is in); Prayers p.9 (Hatred); Beastmaster p.10 (Stubborn for
//                     beasts within 6"); Totem of the Devas p.31 (Unbreakable for a joined unit); Spike Chains p.14 / p.25 (Impact Hits (D3))
//   wards          -> Deva p.3 and Temple Chariot p.31 (Magical Ward 5+); Shield of Vishyana p.9 (6+)
//   instability    -> Deva p.3 (lost-round Instability test, one Wound with no saves per point failed)
//   rerollHit1 / rerollWound -> Good Karma p.3 (close combat half)
//   restrain       -> Good Karma p.3 (the unit that broke an enemy)
//   flee           -> Bad Karma p.3 (a unit that flees, from a break or a Panic test)
//   autoHits       -> Unstoppable Force p.31 (D6 Strength 6 hits at the start of each round)
//   magicPool      -> Totem of the Devas p.31 (+1 power die per Temple Chariot)
//   rerollPanic    -> Mahout Expert p.14 / p.25
//   stat           -> Spiked Tusks p.14 / p.25 (+1 Strength, the elephant's own attacks)
//   combatStart    -> Scare Horses p.19 / p.22 (Fear against Equines)
//   rallyReroll / rerollPanic -> Beastmaster p.10 (failed Rally / Panic tests only)
//   turnStart      -> Prayers p.9 end at the start of the owner's next turn
// Pure functions written and tested but NOT wired: see 'NEEDS HOOK' at the end.
import { registerArmy } from './index.js'
import { d3, d6, rollDice } from '../dice.js'
import { say } from '../game.js'
import { distanceBetween } from '../units.js'
import { hostOf } from '../joining.js'
import { currentGame } from '../knightland.js'
import { breakVerdict } from '../combat.js'
import { unitStrength } from '../troops.js'
import { leadershipTest } from '../leadership.js'

const SLUG = 'kingdoms-of-ind'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const live = c => !!c && !c.status?.removed && !c.status?.fleeing && (c.models || []).some(m => m.wounds > 0)
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const status = u => (u.status ||= {})
const tt = u => (u?.troopType || []).join(' ')
const optionText = u => (u?.options || []).map(o => String(o?.name ?? o)).join(' | ')
const bannerOf = u => String(u?.banner?.name ?? u?.banner ?? '')
const ldOf = u => Math.max(0, ...alive(u).map(m => m.profile.Ld ?? 0))

// ---- Karma, p.3 ----
// A unit with Karma is Good, Bad or neither. Good and Bad cancel each other out. status.karma = 'good' | 'bad' | null.
export const karmaOf = u => (has(u, 'Karma') ? status(u).karma || null : null)
// p.3 (Pennant of Enduring Karma, p.6): when the unit receives Bad Karma, roll a D6; on a 2+ it is ignored.
export function gainKarma (game, u, kind, why = '') {
  if (!has(u, 'Karma')) return null
  const s = status(u)
  if (kind === 'bad' && /pennant of enduring karma/i.test(bannerOf(u))) { // WAP Kingdoms of Ind p.6
    const r = d6(game.rng)
    say(game, 'roll', `${u.name}: Pennant of Enduring Karma, rolled ${r}, needs 2+: ${r >= 2 ? 'Bad Karma ignored' : 'Bad Karma stays'} (WAP Kingdoms of Ind p.6).`)
    if (r >= 2) return s.karma || null
  }
  s.karma = s.karma && s.karma !== kind ? null : kind // opposite karma cancels (p.3)
  say(game, kind === 'good' ? 'good' : 'bad', `${u.name}: ${kind === 'good' ? 'Good' : 'Bad'} Karma${why ? ` (${why})` : ''}; now ${s.karma ? s.karma + ' Karma' : 'no Karma'} (WAP Kingdoms of Ind p.3).`)
  return s.karma
}
// p.3: Good Karma re-rolls 1s To Hit and To Wound (close combat and missile). Bad Karma must re-roll 6s.
export const goodKarma = u => karmaOf(u) === 'good'
export const badKarma = u => karmaOf(u) === 'bad'
// p.3 (Bad Karma): a roll of 6 To Hit/To Wound must be re-rolled; the new roll stands. NEEDS HOOK to be called by the engine.
export function badKarmaReroll (game, u, dice) { return badKarma(u) ? dice.map(d => (d === 6 ? d6(game.rng) : d)) : dice }

// ---- Deva, p.3 ----
export const isDeva = u => has(u, 'Deva')
export const DEVA_RULES = ['Fear', 'Independent', 'Magical Attacks', 'Unbreakable']
// p.3 (Deva): the Instability test is a Break test (2D6 against Leadership less the points lost by; a Stubborn/Steadfast unit tests on its
// unmodified Leadership); each point failed by is one Wound, no saves. Pure: points failed by.
export const instabilityWounds = (total, ld, lostBy) => Math.max(0, total + lostBy - ld)
export function devaInstability (game, u, ctx) {
  const diff = ctx.diff || 0
  const foes = (game.units || []).filter(x => x.side !== u.side && u.engagedWith?.[x.id])
  const enemyUS = Math.max(0, ...foes.map(x => unitStrength(x)))
  const own = ldOf(u)
  const v = breakVerdict(game, u, { ld: own, diff: 0, enemyUS }) // is the unit Steadfast/Stubborn?
  const eff = v.steadfast ? own : own - 0 // Leadership used for the test, before the lost-by cut
  const lostBy = v.steadfast ? 0 : diff
  const d = rollDice(game.rng, 2)
  const wounds = instabilityWounds(d[0] + d[1], eff, lostBy)
  say(game, wounds ? 'bad' : 'roll', `${u.name} - Deva Instability (WAP Kingdoms of Ind p.3): ${d.join('+')}${lostBy ? ` + ${lostBy} (lost by)` : ''} against Leadership ${eff}${v.steadfast ? ' (unmodified, Stubborn/Steadfast)' : ''}: ${wounds} Wound${wounds === 1 ? '' : 's'}, no saves.`)
  if (wounds) ctx.applyWounds(game, u, wounds, 'Deva Instability')
  return true
}

// ---- Sadhu, p.9 ----
const PRAYERS = { wrath: 'Wrath of Shidra', shield: 'Shield of Vishyana', creation: 'Creation of Brahambhu' }
const onUnit = (game, sadhu) => hostOf(game, sadhu) || sadhu
// p.9 (Prayers of the Deva): unless fleeing, at the start of your turn the Sadhu takes a Leadership test on his own unmodified Leadership
// (Prayer Beads p.6: +1). If passed the prayer is answered; a unit is under one Prayer at a time. Wrath: Hatred; Shield: Magical Ward (6+);
// Creation: D3 Wounds worth of slain models return (NEEDS HOOK: no summon-models call; the D3 is rolled and returned).
export function usePrayer (game, sadhu, prayer) {
  if (!has(sadhu, 'Prayers of the Deva') || !live(sadhu) || !(typeof prayer === 'string' && Object.hasOwn(PRAYERS, prayer))) return null // (own prayers only, not "constructor")
  const beads = /prayer beads/i.test(optionText(sadhu) + ' ' + (sadhu.items || []).map(i => i?.name ?? i).join(' ')) ? 1 : 0
  const d = rollDice(game.rng, 2), total = d[0] + d[1], need = ldOf(sadhu) + beads
  const passed = total <= need
  say(game, passed ? 'good' : 'bad', `${sadhu.name}: Prayer, ${PRAYERS[prayer]}: ${d.join('+')}=${total} against Leadership ${need}${beads ? ' (Prayer Beads +1)' : ''}: ${passed ? 'answered' : 'unanswered'} (WAP Kingdoms of Ind p.9).`)
  if (!passed) return { passed, prayer, dice: d }
  const t = onUnit(game, sadhu)
  if (status(t).indPrayer && prayer !== 'creation') { say(game, '', `${t.name} is already under a Prayer; no effect (WAP Kingdoms of Ind p.9).`); return { passed, prayer, dice: d, applied: false } }
  if (prayer === 'creation') { const w = d3(game.rng); say(game, 'good', `${t.name}: Creation of Brahambhu returns ${w} Wounds worth of slain models (WAP Kingdoms of Ind p.9).`); return { passed, prayer, dice: d, applied: true, wounds: w } }
  status(t).indPrayer = prayer
  return { passed, prayer, dice: d, applied: true, unit: t }
}
// p.9 (Pacifist): the Sadhu may stand in the second rank. Pure rule answer for the formation code.
export const pacifistMayHide = () => true

// ---- Beastmaster p.10 / Mhogli p.36 ----
export const isBeast = u => /War Beast|Monstrous Beast|Monstrous Cavalry|Monster/.test(tt(u)) && !isDeva(u)
const beastmasterNear = (game, u) => !!game?.units && isBeast(u) && game.units.some(c => c.side === u.side && c.placed !== false && live(c) && has(c, 'Beastmaster') && distanceBetween(c, u) <= 6)
// p.10: such a beast may re-roll failed Leadership tests (NEEDS HOOK: no generic Leadership re-roll hook) and has Stubborn (granted in rulesOf).
export const beastmasterReroll = beastmasterNear

// ---- Vishkanya p.10 (Poisoned Blood) ----
// Roll a D6 whenever the Vishkanya loses a Wound in close combat. On a 6 the model that inflicted it suffers a Wound. NEEDS HOOK (no wound-lost event).
export function poisonedBlood (game, vish, wounds = 1) {
  if (!has(vish, 'Poisoned Blood') && !has(vish, 'Vishkanya')) return { hits: 0 }
  let hits = 0; const dice = []
  for (let i = 0; i < wounds; i++) { const r = d6(game.rng); dice.push(r); if (r === 6) hits++ }
  say(game, hits ? 'good' : 'roll', `${vish.name}: Poisoned Blood, rolled ${dice.join(',')}: ${hits} Wound${hits === 1 ? '' : 's'} back on the attacker (WAP Kingdoms of Ind p.10).`)
  return { hits, dice }
}

// ---- Scare Horses p.19 / p.22 ----
// Fear when fighting Equines. NEEDS HOOK: rulesOf cannot see the foe.
export const scareHorses = (u, foe) => has(u, 'Scare Horses') && /Equine/i.test((foe?.troopTags || foe?.troopType || []).join(' ') + ' ' + (foe?.mount?.name || '') + ' ' + (foe?.mountType || ''))

// ---- Snake Swarms p.20 ----
// One Snake Charmer per 3 Swarms, each controls 3. If a Charmer is killed his Swarms are removed once out of combat. Pure arithmetic.
export const charmersNeeded = swarms => Math.ceil(swarms / 3)
export const swarmsLostWithCharmers = (swarms, charmersLeft) => Math.max(0, swarms - 3 * charmersLeft)

// ---- Elephants: Stampede p.14 / p.25, Impact Hits p.14, upgrades ----
export const isElephant = u => /Elephant/i.test(u?.name || '') && has(u, 'Stampede')
const upgrade = (u, re) => re.test(optionText(u)) || (u?.upgrades || []).some(x => re.test(String(x?.name ?? x)))
// p.14 / p.25 (Spike Chain): Impact Hits (D3); Spiked Tusks: +1 Strength; Mahout Expert: re-roll failed Panic (Royal) / Stampede (War) tests.
export const hasSpikeChain = u => upgrade(u, /spike chain/i)
export const hasSpikedTusks = u => upgrade(u, /spiked tusks/i)
export const hasMahout = u => upgrade(u, /mahout expert/i)
// p.14 (Stampede): when the elephant suffers a Wound from a missile attack it takes a Panic test at once; a failed Panic or Break test makes it
// flee in a random direction (the Scatter dice) and any unit it flees through takes D3 Strength 5 hits. NEEDS HOOK: no missile-wound event.
export function stampedeTest (game, u) {
  if (!isElephant(u)) return null
  const t = leadershipTest(game, u, { kind: 'panic', label: `${u.name}: Stampede Panic test (WAP Kingdoms of Ind p.14)` })
  return { passed: t.passed, flee: t.passed ? null : { angle: Math.floor(game.rng() * 8) * 45 } }
}
export const stampedeHits = game => d3(game.rng) // p.14: D3 Strength 5 hits on each unit fled through
export const STAMPEDE_HIT_STRENGTH = 5
// p.4 (Elephant Breastplate): Impact Hits (D3), Natural Armour (5+), re-roll failed To Wound with them; p.6 Blessed Ankusha: Cold-blooded on Stampede tests.
export const ELEPHANT_BREASTPLATE_RULES = ['Impact Hits (D3)', 'Natural Armour (5+)']

// ---- Temple Chariot p.31 ----
const temples = (game, side) => (game?.units || []).filter(c => c.side === side && c.placed !== false && !c.status?.removed && has(c, 'Totem of the Devas') && (c.models || []).some(m => m.wounds > 0))
export const totemDice = (game, side) => temples(game, side).length

// ---- Parashuruma p.36 (Head-taker) ----
// +1 Combat Resolution for each model slain by a Killing Blow. NEEDS HOOK: combat does not report Killing Blow kills to a per-army hook.
export const headTaker = killingBlowKills => Math.max(0, killingBlowKills)

// ---- Sudarshana, Kodandam, Brahmastra, Pinaka, Gandvia: special weapons p.34-36 (data only; no weapon-profile hook) ----
export const SPECIAL_WEAPONS = {
  Kodandam: { range: [24, 36], S: 4 + 1, rules: ['Flaming Attacks', 'Multiple Shots (4)'], page: 34 },
  Brahmastra: { S: 6, rules: ['Magical Attacks', 'Multiple Wounds (D3)'], page: 34 },
  Sudarshana: { range: [12, 18], S: 3, rules: ['Armour Piercing (1)', 'Quick Shot'], page: 35 },
  Gandvia: { range: [24, 36], S: 4, rules: ['Flaming Attacks', 'Killing Blow'], page: 35 }
}

registerArmy(SLUG, {
  rulesOf: (g, u) => {
    const out = []
    if (isDeva(u)) out.push(...DEVA_RULES, 'Daemonic Instability') // p.3 (the instability hook below replaces the Daemonic version)
    const carriers = [u, ...(u.joined || [])]
    if (carriers.some(c => has(c, 'Tantric Discipline'))) out.push('Cold-blooded', 'Disciplined') // p.9
    if (carriers.some(c => has(c, 'Totem of the Devas')) && !has(u, 'Totem of the Devas')) out.push('Unbreakable') // p.31
    if (has(u, 'Totem of the Devas')) { /* the chariot itself: no extra rule */ }
    const prayer = status(u).indPrayer
    if (prayer === 'wrath') out.push('Hatred') // p.9
    if (hasSpikeChain(u) && isElephant(u)) out.push('Impact Hits (D3)') // p.14 / p.25
    if (beastmasterNear(g || currentGame(), u)) out.push('Stubborn') // p.10
    if (status(u).scareHorses) out.push('Fear') // p.19 / p.22
    return out
  },
  wards: (g, u) => {
    const out = []
    if (isDeva(u) || has(u, 'Totem of the Devas')) out.push({ value: 5, source: 'Magical Ward (5+) (WAP Kingdoms of Ind p.3 / p.31)' })
    if (status(u).indPrayer === 'shield') out.push({ value: 6, source: 'Shield of Vishyana, Magical Ward (6+) (WAP Kingdoms of Ind p.9)' })
    return out
  },
  instability: (g, u, ctx) => devaInstability(g, u, ctx),
  rerollHit1: (g, u) => goodKarma(u), // p.3
  rerollWound: (g, u) => goodKarma(u), // p.3
  restrain: (g, w, ctx) => { if (ctx?.stage === 'restrain' && ctx.fleeing) gainKarma(g, w, 'good', `broke ${ctx.fleeing.name}`) /* p.3 */; return [] },
  flee: (g, u) => { // p.3: Bad Karma on fleeing (once per flee)
    const key = `${g?.round}:${g?.active}`
    if (has(u, 'Karma') && status(u).indFleeKey !== key) { status(u).indFleeKey = key; gainKarma(g, u, 'bad', 'flees') }
    return 0
  },
  autoHits: (g, u, ctx) => {
    if (!has(u, 'Unstoppable Force') || !ctx?.inContact) return []
    const n = d6(g.rng)
    say(g, 'roll', `${u.name}: Unstoppable Force, D6 = ${n} Strength 6 hits (WAP Kingdoms of Ind p.31).`)
    return [{ label: 'Unstoppable Force', weapon: 'Unstoppable Force', models: n, s: 6, ap: 0, rules: [] }]
  },
  magicPool: (g, u, ctx) => (ctx?.kind === 'power' ? totemDice(g, ctx.side) : 0), // p.31
  rerollPanic: (g, u) => (isElephant(u) && hasMahout(u)) || beastmasterReroll(g || currentGame(), u), // p.14 / p.25
  stat: (g, u, ctx) => (ctx?.stat === 'S' && isElephant(u) && hasSpikedTusks(u) ? 1 : 0), // p.14 / p.25
  // p.19 / p.22 Scare Horses: Fear against Equines; decided at the start of each combat, granted in rulesOf
  combatStart: (g, u, ctx) => { if (has(u, 'Scare Horses')) status(u).scareHorses = (ctx?.units || []).some(c => c.side !== u.side && scareHorses(u, c)) },
  // p.10 Beastmaster: nearby beasts re-roll failed Leadership tests; only the Panic and Rally tests have a re-roll hook
  rallyReroll: (g, u) => beastmasterReroll(g, u),
  turnStart: g => { for (const c of g.units || []) if (c.army === SLUG && c.side === g.active && c.status?.indPrayer) c.status.indPrayer = null } // p.9
})

// NEEDS HOOK (pure functions above, no engine call point yet):
//  - Bad Karma re-roll of 6s To Hit/To Wound (badKarmaReroll), and Good Karma 1s re-roll with MISSILES: shooting.js has no rerollHit1/rerollWound call.
//  - Good Karma on destroying or Panicking an enemy: only a combat break (restrain) and fleeing (flee) fire; kills and Panic have no per-army event.
//  - Starting Karma from Srivatsa Shield (Good) and Ashwathama's Gem (Bad), and all other p.4-6 items: src/data/wap/items.js owns items.
//  - Poisoned Blood (poisonedBlood), Head-taker (headTaker), Stampede (stampedeTest): no wound-lost, Killing Blow or missile-wound events.
//  - Beastmaster re-roll of failed Fear, Terror and Break tests (Panic and Rally are wired): no generic Leadership re-roll hook.
//  - Scare Horses is only judged at the start of a combat (fear tests on a charge happen before it).
//  - Prayers are not rolled automatically at the start of the turn: the player picks the prayer, so usePrayer waits for a UI call.
//  - Snake Swarm removal when the Charmer dies (swarmsLostWithCharmers); Creation of Brahambhu (needs the summon-models call).
//  - Giant Bow and Jingal weapon profiles, Kodandam/Sudarshana/Gandvia/Pinaka profiles (SPECIAL_WEAPONS): no weapon hook.
//  - Magic items (p.4-7, p.31-36): src/data/wap/items.js applies per-army effect tables itself; an indItemEffects.js needs an items.js edit (shared file, not touched).
