// Orcs & Goblins army rules, as the army book writes them (WAP Orcs & Goblins, sources/text/orcs-goblins.txt).
// Reaches the engine only through the registry (armies/index.js):
//   rulesOf      -> Wall-crawler, Tusker Charge, Surprise!, upgrades (River/Stone Trolls, Big 'Uns, Savage Orcs), Warbeats
//   subPhaseEnd  -> Animosity tests (end of the Declare Charges sub-phase)
//   combatResult -> War Cry! (Orc units +1, General's unit +D3); Fear Elves (registered under the Elf armies)
//   autoHits     -> Troll Vomit / Copious Troll Vomit / Massive Troll Vomit (new hook, combat.js attackGroups)
//   toHitAgainst -> Slimy Shanks, River Trolls' stench (new hook, combat.js to-hit)
//   rerollHit    -> Duff Up da Big Thing
//   castModifier -> Magic Mushrooms
//   turnStart    -> Warbeats (Warchanter), Mooncap Mushrooms are logged for the players
// Pure helpers (exported, tested): Animosity table, War Cry!, Cave Beasts Go Wild, Ker-splat!, Mangler/Pump Wagon rules.
// NOT mechanical yet (logged for the players): see the end of this file.

import { registerArmy } from './index.js'
import { WAP_ARMIES } from '../../data/wap/index.js'
import { d3, d6, rollDice } from '../dice.js'
import { say, unitsOf } from '../game.js'
import { spellHits, templateHits } from '../spells.js'
import { applyWounds, removeUnit } from '../damage.js'
import { leadershipTest, presenceRange } from '../leadership.js'
import { canDeclareCharge, declareCharge } from '../charge.js'
import { rankBonus } from '../combat.js'
import { distanceBetween, filesOf, modelCount, centre } from '../units.js'
import { unitStrength } from '../troops.js'
import { itemFlag } from '../items.js'

const SLUG = 'orcs-goblins'
const has = (u, name) => [...(u?.special || [])].some(r => r === name || r.startsWith(name + ' (') || r.startsWith(name))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const turnKey = game => `${game.round}:${game.active}`
const rng = game => game.rng
const optionText = u => [...(u?.special || []), ...(u?.options || []).map(o => (typeof o === 'string' ? o : o?.name || ''))].join(' | ')
// the race tags the book gives the unit's entry ('Common Orc', 'Night Goblin', ...)
export const tagsOf = u => WAP_ARMIES[u?.army]?.units?.find(e => e.id === u.entryId)?.troopTags || []
export const isOrc = u => tagsOf(u).some(t => /Orc/.test(t))
export const isGoblinoid = u => tagsOf(u).some(t => /Goblin|Tiny Goblin/.test(t))

// ---------------------------------------------------------------------------------------------
// WAR CRY! (WAP Orcs & Goblins p.4)
// ---------------------------------------------------------------------------------------------
// Once per game, a General with War Cry! that has declared a charge may call it (announced right after the charge
// declaration, before reactions). That turn: friendly Orc units within 12" of the General add +1 to combat resolution;
// the General and any unit he joined add +D3 instead; and every friendly unit within 12" adds its rank bonus to the
// Animosity table roll (to a maximum of 6).
export function callWaaagh (game, general) {
  if (!has(general, 'War Cry!')) return { ok: false, reason: 'it has no War Cry! special rule' }
  if (!general.isGeneral) return { ok: false, reason: 'only the Army General may call a War Cry! (p.4)' }
  if (!general.status.declaredCharge) return { ok: false, reason: 'the General must first declare a charge (p.4)' }
  game.waaaghUsed ||= {}
  if (game.waaaghUsed[general.side]) return { ok: false, reason: 'a War Cry! may be called once per game (p.4)' }
  game.waaaghUsed[general.side] = true
  game.warCry = { side: general.side, key: turnKey(game), generalId: general.id, d3: null }
  say(game, 'h', `${general.name} calls a WAR CRY!: friendly Orc units within 12" add +1 to combat resolution this turn, ${general.name} and his unit add +D3 (p.4).`)
  return { ok: true }
}
const waaaghActive = (game, side) => game?.warCry && game.warCry.side === side && game.warCry.key === turnKey(game) ? game.warCry : null
const generalOf = (game, w) => game.units.find(x => x.id === w.generalId)
const near12 = (a, b) => distanceBetween(a, b) <= 12
// The combat result points a unit gets from a War Cry! this turn.
export function waaaghBonus (game, u) {
  const w = waaaghActive(game, u.side); if (!w) return 0
  const g = generalOf(game, w); if (!g || !live(g)) return 0
  const withGeneral = u === g || (u.joined || []).includes(g) || g.status?.joinedTo === u.id
  if (withGeneral) { if (w.d3 == null) { w.d3 = d3(rng(game)); say(game, 'roll', `War Cry!: ${g.name}'s unit adds D3 = ${w.d3} to combat resolution (p.4).`) } return w.d3 }
  return isOrc(u) && near12(u, g) ? 1 : 0
}
// Rank bonus added to an Animosity roll while a War Cry! is on and the unit is within 12" of the General (p.4).
export function waaaghAnimosityBonus (game, u) {
  const w = waaaghActive(game, u.side); if (!w) return 0
  const g = generalOf(game, w)
  return g && live(g) && (u === g || near12(u, g)) ? rankBonus(game, u) : 0
}

// ---------------------------------------------------------------------------------------------
// ANIMOSITY (p.3), Quell Animosity (p.3), Get on Wiv it! (Crowned Warboss, p.77)
// ---------------------------------------------------------------------------------------------
// Tested in the Charge sub-phase after all normal charges are declared. Not tested: fewer than 5 models, declared a charge
// this turn, engaged, garrisoning, fleeing or off the battlefield.
export function animosityEligible (game, u) {
  return has(u, 'Animosity') && live(u) && u.placed !== false && modelCount(u) >= 5 && !u.status.declaredCharge && !u.status.charged &&
    !u.status.engaged && !u.status.garrison && !u.status.fleeing
}
// The strength most of the unit's models have (Get 'Em hits are at that Strength).
export function majorityStrength (u) {
  const n = {}
  for (const m of u.models) if (m.wounds > 0) n[m.profile.S] = (n[m.profile.S] || 0) + 1
  return Number(Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 3)
}
// Which table row a die gives (p.3): 1 Get 'Em, 2-4 Squabble, 5-6 We'll Show 'Em.
export const animosityRow = r => r <= 1 ? 'getem' : r <= 4 ? 'squabble' : 'showem'
// A General with Get on Wiv it! (Crowned Warboss, who must be the General) re-rolls a failed test within his Inspiring Presence.
const azhagNear = (game, u) => game.units.find(c => c.side === u.side && c.isGeneral && live(c) && !c.status.fleeing && has(c, 'Get on Wiv it') && (c === u || distanceBetween(c, u) <= presenceRange(c)))

export function animosityTest (game, u) {
  const g = rng(game)
  let roll = d6(g)
  const out = { unit: u, roll, passed: roll >= 2, result: null }
  say(game, 'roll', `${u.name} Animosity test: D6 = ${roll}, needs 2+.`)
  const az = roll < 2 ? azhagNear(game, u) : null
  if (az) { roll = d6(g); out.rerolled = roll; out.roll = roll; out.passed = roll >= 2; say(game, 'roll', `Get on Wiv it! (${az.name}): ${u.name} must re-roll the failed test: D6 = ${roll}.`) }
  // WAP O&G p.18 Evil Sun Banner (the unit may re-roll a failed test) and p.16 Crown of Brawn (friendly units within 12" of the bearer may)
  if (!out.passed && !az) {
    const crown = game.units.find(c => c.side === u.side && live(c) && c.placed !== false && (c.items || []).includes('orcs-goblins:the-crown-of-brawn') && (c === u || c.status?.joinedTo === u.id || distanceBetween(c, u) <= 12))
    const why = itemFlag(u, 'rerollAnimosity') ? 'Evil Sun Banner' : crown ? `Crown of Brawn (${crown.name})` : null
    if (why) { roll = d6(g); out.rerolled = roll; out.roll = roll; out.passed = roll >= 2; say(game, 'roll', `${why}: ${u.name} re-rolls the failed Animosity test: D6 = ${roll}.`) }
  }
  // WAP O&G p.18 Bashin' Flag of Bork: ignores its first failed Animosity roll of the game
  if (!out.passed && itemFlag(u, 'ignoreFirstAnimosity') && !u.status.bashinUsed) { u.status.bashinUsed = true; out.passed = true; say(game, 'roll', `Bashin' Flag of Bork: ${u.name} ignores its first failed Animosity roll and passes.`) }
  if (out.passed) return out
  // Quell Animosity (p.3): D6 hits at the model's base Strength on its own unit, then the test counts as passed
  const quell = withJoined(u).find(c => has(c, 'Quell Animosity'))
  if (quell) {
    const n = d6(g); const S = quell.models.find(m => m.wounds > 0)?.profile?.S ?? 4
    say(game, 'roll', `Quell Animosity (${quell.name}): D6 = ${n} Strength ${S} hits on ${u.name}; the Animosity test is treated as passed (p.3).`)
    spellHits(game, u, n, S, 0, { label: 'Quell Animosity: ', nonMagical: true })
    out.passed = true; out.quelled = n
    return out
  }
  const bonus = waaaghAnimosityBonus(game, u)
  let tr = d6(g)
  // WAP O&G p.12 Sword of Bork: a unit joined by the bearer rolls 2D6 on the table and discards the lowest
  if (withJoined(u).some(c => (c.items || []).includes('orcs-goblins:sword-of-bork'))) { const b = d6(g); say(game, 'roll', `Sword of Bork: second table die ${b} (first ${tr}); the lowest is discarded.`); tr = Math.max(tr, b) }
  const row = Math.min(6, tr + bonus)
  out.table = tr; out.bonus = bonus; out.row = row; out.result = animosityRow(row)
  say(game, 'bad', `${u.name} fails Animosity: table D6 = ${tr}${bonus ? ` + rank bonus ${bonus} (War Cry!) = ${row}` : ''} -> ${{ getem: "Get 'Em", squabble: 'Squabble', showem: "We'll Show 'Em" }[out.result]}.`)
  const key = turnKey(game)
  if (out.result === 'getem') {
    // p.3: per complete rank D3 hits at the majority Strength; may not voluntarily move or shoot; no Panic from these wounds
    const ranks = Math.floor(modelCount(u) / Math.max(1, filesOf(u)))
    let hits = 0; for (let i = 0; i < ranks; i++) hits += d3(g)
    const S = majorityStrength(u)
    say(game, 'roll', `Get 'Em: ${ranks} complete rank${ranks === 1 ? '' : 's'}, ${hits} Strength ${S} hit${hits === 1 ? '' : 's'} on ${u.name}.`)
    spellHits(game, u, hits, S, 0, { label: "Get 'Em: ", nonMagical: true })
    out.hits = hits; out.strength = S
    u.status.animosityHold = key; u.status.noPanicFrom = key
  } else if (out.result === 'squabble') {
    // p.3: must declare a charge against the closest viable enemy unit; if it cannot, no moving or shooting this turn
    const foes = unitsOf(game, 1 - u.side).filter(f => f.placed !== false && !f.status.joinedTo).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))
    const t = foes.find(f => canDeclareCharge(game, u, f).ok)
    if (t) { declareCharge(game, u, t); out.charged = t.id } else { u.status.animosityHold = key; say(game, 'bad', `${u.name} cannot charge anything: it may not move in the Movement phase or shoot this turn (Squabble, p.3).`) }
  } else {
    // p.3: pivot to face the nearest visible enemy, a full move straight at it, then charge the closest visible enemy if possible.
    // The pivot and the move are the players' to make on the table (not mechanical yet); the status marks it.
    u.status.animosityAdvance = key
    say(game, 'bad', `${u.name}: We'll Show 'Em - pivot to face the nearest visible enemy and make a full normal move straight at it, then declare a charge against the closest visible enemy if possible (p.3). Move it by hand.`)
  }
  return out
}
// Run the Animosity tests for the side whose Declare Charges sub-phase is ending.
export function animosityPhase (game) {
  return unitsOf(game, game.active).filter(u => u.army === SLUG && animosityEligible(game, u)).map(u => animosityTest(game, u))
}

// ---------------------------------------------------------------------------------------------
// Rules granted to a unit (rulesOf)
// ---------------------------------------------------------------------------------------------
export function orcsGrants (u, joined = []) {
  const out = []
  // p.4 Wall-crawler: Forest Strider and Obstacle Strider (and ungarrisoned buildings are open ground: logged, not mechanical)
  if (has(u, 'Wall-crawler')) out.push('Forest Strider', 'Obstacle Strider')
  // p.3 Tusker Charge: Mighty Blow (1) in any turn the model charges (qualified "(War Boar only)" keeps its qualifier)
  const tcs = [...(u?.special || [])].filter(r => r.startsWith('Tusker Charge')); const tc = tcs.find(r => /only\)/.test(r)) || tcs[0]
  if (tc && u.status?.charged) out.push(/only\)/.test(tc) ? 'Mighty Blow (1) (' + tc.match(/\(([^)]*) only\)/)?.[1] + ' only)' : 'Mighty Blow (1)')
  // p.42 Nasty Skulkers, Surprise!: Always Strikes First and Armour Piercing (1) in a turn they charge successfully into flank or rear
  if (has(u, 'Surprise!') && u.status?.charged && ['flank', 'rear'].includes(u.status.declaredCharge?.arc)) out.push('Always Strikes First', 'Armour Piercing (1)')
  const opts = optionText(u)
  // p.49 Trolls (upgrades): River Trolls, Stone Trolls
  if (/River Trolls?/.test(opts)) out.push('Marsh Strider', 'River Strider')
  if (/Stone Trolls?/.test(opts)) out.push('Magic Resistance (2)', 'Natural Armour (5+)')
  // p.30 Orc Warriors (upgrades): Big 'Uns (+1 WS: stat hook not fired yet) get Mighty Blow (1); Savage Orcs Frenzy and Magical Ward (6+)
  if (/Big 'Uns/.test(opts) && !/^Brutes|Brute/.test(u.name || '')) out.push('Mighty Blow (1)')
  if (/Savage Orcs?/.test(opts)) out.push('Frenzy', 'Magical Ward (6+)')
  // p.25 Warchanter, Warbeats: the unit under a beat gains its rule until the Warchanter's next turn
  const beat = u.status?.warbeat
  if (beat === 'fixin') out.push('Regeneration (6+)')
  if (beat === 'getem') out.push('Swiftstride')
  // p.25 Violent Fury: a Warchanter-joined Orc unit may re-roll 1s to wound (marker; rerollWound is not fired by the engine yet)
  return out
}

// ---------------------------------------------------------------------------------------------
// Warchanter, Warbeats (p.25): at the start of its turn, a Leadership test on its own unmodified Leadership.
// ---------------------------------------------------------------------------------------------
export const WARBEATS = { fixin: "Fixin' Beat (Regeneration 6+)", getem: "Get 'Em Beat (Swiftstride)", killa: "Killa Beat (re-roll 1s to hit in close combat)" }
export function useWarbeat (game, chanter, beat, host = null) {
  if (!has(chanter, 'Warbeats')) return { ok: false, reason: 'no Warbeats' }
  if (chanter.status.fleeing) return { ok: false, reason: 'a fleeing Warchanter cannot use a Warbeat (p.25)' }
  if (!WARBEATS[beat]) return { ok: false, reason: 'unknown Warbeat' }
  const lt = leadershipTest(game, chanter, { label: `${chanter.name} - Warbeat (${WARBEATS[beat]}) on unmodified Leadership` })
  say(game, 'roll', lt.text)
  if (!lt.passed) return { ok: false, test: lt }
  const target = host || (game.units.find(x => (x.joined || []).includes(chanter)) || chanter)
  // a friendly unit can only be under one Warbeat at a time (p.25)
  target.status.warbeat = beat; target.status.warbeatUntil = `${game.round}:${chanter.side}`
  return { ok: true, test: lt, target }
}

// ---------------------------------------------------------------------------------------------
// Troll Vomit (p.49), Copious Troll Vomit (p.58 Cave Troll, p.26 Trollboss), Massive Troll Vomit (p.78 Troll King)
// ---------------------------------------------------------------------------------------------
// After the normal Attacks: one automatic S4 hit per Troll (ignores armour); D3 automatic S5 hits (copious); D6 automatic S6 hits
// (massive). Not with supporting attacks, so only models in base contact use it.
const NO_ARMOUR = -7
export function vomitGroups (game, u, inContact) {
  const out = []
  const g = rng(game)
  if (has(u, 'Massive Troll Vomit')) { const n = d6(g); out.push({ label: 'Massive Troll Vomit', weapon: 'Massive Troll Vomit', models: n, s: 6, ap: NO_ARMOUR }) } else if (has(u, 'Copious Troll Vomit')) {
    let n = 0; for (let i = 0; i < Math.max(1, inContact); i++) n += d3(g)
    out.push({ label: 'Copious Troll Vomit', weapon: 'Copious Troll Vomit', models: n, s: 5, ap: NO_ARMOUR })
  } else if (has(u, 'Troll Vomit')) out.push({ label: 'Troll Vomit', weapon: 'Troll Vomit', models: inContact, s: 4, ap: NO_ARMOUR })
  return out
}

// ---------------------------------------------------------------------------------------------
// Cave Beast and machine rules as pure functions (the engine does not move Random Movement units into contact with these yet)
// ---------------------------------------------------------------------------------------------
// p.46 Cave Beasts Go Wild: a Cave Beast Herd that would flee, or has only Cave Beasts left, hits every unit within 2D6" (friend and foe)
// with D6 Strength 5 hits, +1 hit for every 5 Cave Cave Beasts remaining; then the herd is removed.
export function squigsGoWild (game, herd, caveBeasts) {
  const g = rng(game); const dice = rollDice(g, 2); const range = dice[0] + dice[1]
  const base = d6(g); const hits = base + Math.floor(caveBeasts / 5)
  const victims = game.units.filter(v => v !== herd && live(v) && v.placed !== false && distanceBetween(herd, v) <= range)
  say(game, 'roll', `Cave Beasts Go Wild! 2D6 = ${range}": every unit within takes D6 = ${base} + ${Math.floor(caveBeasts / 5)} = ${hits} Strength 5 hits (p.46).`)
  for (const v of victims) spellHits(game, v, hits, 5, 0, { label: 'Cave Beasts Go Wild: ', nonMagical: true })
  return { range, hits, victims }
}
// p.54 Ker-splat!: 2D6 Strength 6 hits on the unit contacted; if destroyed the Mangler Cave Beasts continue, otherwise are removed.
export function kerSplat (game, target) {
  const g = rng(game); const d = rollDice(g, 2); const n = d[0] + d[1]
  say(game, 'roll', `Ker-splat!: 2D6 = ${n} Strength 6 hits on ${target.name} (p.54).`)
  spellHits(game, target, n, 6, 0, { label: 'Ker-splat!: ', nonMagical: true })
  return { hits: n, destroyed: !live(target) }
}
// p.54 Completely Out of Control: Mangler Cave Beasts that have Gone Crazy and roll a triple for movement are removed.
export const manglerTriple = dice => dice.length >= 3 && dice[0] === dice[1] && dice[1] === dice[2]
// p.57 Too Pumped Up: two or more 1s on the Random Movement dice means a re-roll in a random direction; two or more 1s again, removed.
export const pumpWagonOnes = dice => dice.filter(x => x === 1).length >= 2
// p.57 Pump Harder Ladz!: pumping harder means 3D6 for random movement (the engine's Random Movement is 2D6).
export const pumpDice = pumping => pumping ? 3 : 2
// p.55 Dinner's Dinner!: Colossal Cave Beast contacting a friendly unit hits it with D6 hits at its base Strength.
export const colossalHits = game => d6(rng(game))
// p.55 Falls Apart: every model in base contact suffers one automatic Strength 3 hit when a Colossal Cave Beast is slain.
export const FALLS_APART = { hitsPerModel: 1, S: 3 }
// p.35 Fanatics (WAP): Splat! D6 Strength 5 hits with Armour Piercing (1); removed on terrain, another Fanatic, table edge,
// a double (not on its first move), or any unit moving into it (that unit takes the hits first). Release at 8".
// (src/rules/fanatics.js is still the known world version: Strength 5 AP -3, any double removes it, no 8" trigger.)
export const FANATIC = { S: 5, AP: 1, releaseRange: 8, doubleRemovesFirstMove: false }
export const fanaticSplat = game => d6(rng(game))

// ---------------------------------------------------------------------------------------------
// Magic Mushrooms (p.3): before casting, once per Magic phase, +D6 to the casting result (not a power dice). A 1 means a further
// D6: 4+ nothing more, 1-3 the Wizard suffers a Wound ignoring armour and the spell fails automatically.
// ---------------------------------------------------------------------------------------------
export function eatMushroom (game, wiz) {
  const g = rng(game); const key = `${game.round}:${game.active}:${game.phase}`
  if (wiz.status.mushroomKey === key) return { ate: false }
  wiz.status.mushroomKey = key
  const die = d6(g); const out = { ate: true, die, further: null, fail: false }
  if (die === 1) { out.further = d6(g); if (out.further <= 3) out.fail = true }
  say(game, 'roll', `${wiz.name} eats a Magic Mushroom: D6 = ${die}${out.further ? `, further D6 = ${out.further}` : ''}${out.fail ? ' - a Wound with no saves, and the spell fails (p.3).' : '.'}`)
  return out
}

// ---------------------------------------------------------------------------------------------
// Fear Elves (p.3): Elves cause Fear against models with this rule. Fear is +1 combat result (+2 at double Unit Strength) unless
// the afraid unit is Immune (Psychology or Fear) (WAP Rulebook p.41). Registered under the Elf armies' combatResult.
// ---------------------------------------------------------------------------------------------
export function fearElvesBonus (game, u, foe) {
  if (!foe || !withJoined(foe).some(c => has(c, 'Fear Elves'))) return 0
  if (has(u, 'Fear') || has(u, 'Terror') || has(foe, 'Immunity (Fear)') || has(foe, 'Immunity (Psychology)')) return 0
  if (!(u.engagedWith?.[foe.id] || foe.engagedWith?.[u.id])) return 0
  return unitStrength(u) >= 2 * unitStrength(foe) ? 2 : 1
}
// p.46 Spear Chukka Slipshod: an unmodified To Hit 1 is a misfire (Stone Thrower Misfire table).
export const slipshodMisfire = roll => roll === 1

// Registration: the only link between this file and the engine.
registerArmy(SLUG, {
  rulesOf: (game, u, ctx) => orcsGrants(u, ctx?.joined || u?.joined || []),
  subPhaseEnd: (game, unit, ctx) => { if (ctx.phase === 'movement' && ctx.sub === 'charges') animosityPhase(game) },
  combatResult: (game, u) => waaaghBonus(game, u),
  autoHits: (game, u, ctx) => vomitGroups(game, u, ctx.inContact),
  toHitAgainst: (game, u) => (has(u, 'Slimy Shanks') || /River Trolls?/.test(optionText(u))) ? -1 : 0, // p.23 Slimy Shanks, p.49 River Trolls
  rerollHit: (game, u, ctx) => has(u, 'Duff Up da Big Thing') && !ctx.shooting && /Monstrous|Monster/.test([...(ctx.foe?.troopType || []), ctx.foe?.category || ''].join(' ')), // p.39
  castModifier: () => 0
})
// Fear Elves: registered under the Elf armies so that THEIR units get the Fear combat result against Fear-Elves models
for (const elf of ['high-elves', 'wood-elves', 'dark-elves']) registerArmy(elf, { combatResult: (game, u, ctx) => fearElvesBonus(game, u, ctx.foe) })

// Left (logged for the players, not mechanical): We'll Show 'Em movement, Greenskin Races (list check), Armed to da Teef weapon
// choice, Size Matters (Expendable), Spider Venom, War Cry! Miscast table, Violent Fury / Killa Beat (need rerollWound/hit-1s hooks),
// Mycophile's Pouch, Mooncap Mushrooms, Netters, Troll Hag / Giant special attack tables, Fall Over, Tiny Goblin Mimic, Hidden Fanatics release.

// ---------------------------------------------------------------------------------------------
// Pass B additions
// ---------------------------------------------------------------------------------------------
// p.25 Violent Fury: an Orc unit joined by a Warchanter re-rolls 1s To Wound in close combat (rerollWound hook, combat.js).
// p.25 Killa Beat: the unit under that beat re-rolls 1s To Hit in close combat (rerollHit1 hook, combat.js).
// p.34 Fanatics: "May include one Fanatic for every 10 models" (Night Goblins): hidden in the mob (fanatics.js releases them).
export const fanaticCount = (u, sel, entry) => {
  const idx = (sel?.options || []).find(i => /Fanatic/.test(entry?.options?.[i]?.name || ''))
  return idx == null ? 0 : Math.floor(modelCount(u) / 10)
}
registerArmy(SLUG, {
  rerollWound: (game, u) => isOrc(u) && withJoined(u).some(c => has(c, 'Violent Fury') && c !== u || (c === u && has(u, 'Violent Fury'))),
  rerollHit1: (game, u) => u.status?.warbeat === 'killa',
  fieldUnit: (game, u, ctx) => { const n = fanaticCount(u, ctx?.sel, ctx?.entry); if (n) u.fanaticsHidden = n }
})

// ---------------------------------------------------------------------------------------------
// Pass C: spells, War Cry! Miscast, items
// ---------------------------------------------------------------------------------------------
// p.5 Power of da War Cry! (Big and Savage lores): +1 to cast per friendly Orc unit within 24" that is in close combat and has
// Unit Strength 10+, -1 per such unit that is fleeing. (Unit Strength of 10 or more, p.5.)
export function powerOfWaaagh (game, caster, spell) {
  if (!/^orcs-goblins-(big|savage)-war[ -]cry/.test(spell?.lore || spell?.id || '')) return 0
  const host = game.units.find(u => u === caster || u.joined?.includes?.(caster)) || caster
  let n = 0
  for (const o of unitsOf(game, caster.side)) {
    if (!isOrc(o) || o.status?.removed || !live(o)) continue
    if (distanceBetween(host, o) > 24 || unitStrength(o) < 10) continue
    if (o.status?.fleeing) n--
    else if (Object.keys(o.engagedWith || {}).length) n++
  }
  return n
}
// p.5 'Ere We Go!: +D6" to the charge distance of an Orc unit under the aura (the engine adds it to the charge roll).
export function ereWeGoCharge (game, u, ctx) {
  if (!isOrc(u) || !(game.effects || []).some(e => e.kind === 'flag' && e.flag === 'ere-we-go' && e.unitId === u.id)) return 0
  const r = d6(rng(game)); say(game, 'roll', `${u.name}: 'Ere We Go! adds D6 = ${r}" to the charge distance (p.5).`); return r
}

// p.4 WAR CRY! MISCAST: replaces the normal Miscast table for a Wizard in this book. The table is rolled as the engine rolls the
// normal one: a D6 plus the power dice used (WAP Rulebook p.22-23). Great Shaman's Cunning's Favourite (p.60 of his entry) re-rolls the result.
export function waaaghMiscastRow (total) { return total <= 3 ? 'fzzzzzap' : total <= 5 ? 'yuuurgh' : total <= 7 ? 'forgot' : total <= 9 ? 'eadhurts' : total <= 11 ? 'gonna' : 'eadbang' }
const orcsOrGoblins = u => isOrc(u) || isGoblinoid(u)
const hitNoSave = (game, u, n, S, label) => spellHits(game, u, n, S, 0, { noArmour: true, label })
function loseDice (game, label) {
  const x = d3(rng(game)); const m = game.magic
  if (m) m.power = Math.max(0, m.power - x)
  say(game, 'roll', `${label}: D3 = ${x} dice are lost from the power pool${m ? ` (now ${m.power})` : ''}.`)
}
export function waaaghMiscast (game, u, { diceUsed = 2, spell = null, bonus = 0 } = {}) {
  let d = d6(rng(game)); let total = d + diceUsed + bonus
  if (has(u, "Cunning's Favourite")) { const d2 = d6(rng(game)); say(game, 'roll', `War Cry! Miscast: ${u.name} re-rolls D6 ${d} to ${d2} (Cunning's Favourite).`); d = d2; total = d + diceUsed + bonus }
  const row = waaaghMiscastRow(total); const w = u.wizard
  const host = game.units.find(x => x === u || x.joined?.includes?.(u)) || u
  const c = centre(host)
  say(game, 'bad', `WAR CRY! MISCAST (WAP O&G p.4): D6 ${d} + ${diceUsed} dice used${bonus ? ` + ${bonus}` : ''} = ${total}.`)
  const near = [...game.units].filter(o => o.placed && !o.status?.removed && live(o) && orcsOrGoblins(o) && (o === host || distanceBetween(host, o) <= 12))
  if (row === 'fzzzzzap') {
    // 1-3: as if the Wizard had cast Gaze of Cunning (S5 hit on each model under a 30" line from the base, front arc), then D3 dice lost
    say(game, 'bad', 'FZZZZZZAP! The effects of Gaze of Cunning (Strength 5, 30" line from the Wizard, front arc, 1" wide).')
    const f = host.facing; const nx = -Math.sin(f) * 0.5; const ny = Math.cos(f) * 0.5
    const e = { x: c.x + Math.cos(f) * 30, y: c.y + Math.sin(f) * 30 }
    templateHits(game, c, 0, 5, 0, { poly: [{ x: c.x + nx, y: c.y + ny }, { x: e.x + nx, y: e.y + ny }, { x: e.x - nx, y: e.y - ny }, { x: c.x - nx, y: c.y - ny }], exceptAll: [host], label: 'FZZZZZZAP: ' })
    loseDice(game, 'FZZZZZZAP!')
  } else if (row === 'yuuurgh') {
    say(game, 'bad', '"Yuuurgh!" Frenzy and Stupidity for the rest of the game (the Frenzy can never be lost); no more spells this turn.')
    for (const r of ['Frenzy', 'Stupidity']) u.special.add(r)
    u.status.neverLoseFrenzy = true
    if (w) w.noMoreThisTurn = true
  } else if (row === 'forgot') {
    say(game, 'bad', `"I've Forgot!" ${u.name} permanently loses a Wizard Level and casts no more spells this phase.`)
    if (w) {
      w.level = Math.max(0, w.level - 1)
      u.special = new Set([...u.special].filter(x => !/^Level \d Wizard$/.test(x))); if (w.level) u.special.add(`Level ${w.level} Wizard`)
      w.noMoreThisTurn = true
    }
  } else if (row === 'eadhurts') {
    say(game, 'bad', '"Me \'Ead \'Urts!" every Orc or Goblin Wizard within 12" (friend or foe) takes a Strength 4 hit, ignoring armour.')
    for (const o of near.filter(o => o.wizard)) hitNoSave(game, o, 1, 4, `${o.name}: `)
    loseDice(game, "'Ead 'Urts")
  } else if (row === 'gonna') {
    say(game, 'bad', '"I Fink I\'m Gonna..." the Wizard takes a Strength 10 hit; every Orc and Goblin unit within 12" (friend or foe) takes D6 Strength 5 hits, ignoring armour.')
    spellHits(game, u, 1, 10, 0, { label: `${u.name}: ` })
    for (const o of near.filter(o => o !== host)) { const n = d6(rng(game)); say(game, 'roll', `${o.name}: D6 = ${n} Strength 5 hits.`); hitNoSave(game, o, n, 5, `${o.name}: `) }
    loseDice(game, "I Fink I'm Gonna")
  } else {
    say(game, 'bad', "'EADBANG! A large round template (5\" across) over the Wizard: every model under it passes a Toughness test or dies (no saves); then the Wizard is removed.")
    templateHits(game, c, 2.5, 0, 0, { label: "'EADBANG: ", onHit: (g, o, n) => {
      const T = o.models?.[0]?.profile?.T ?? 3; const dice = rollDice(rng(g), n); const fail = dice.filter(x => x === 6 || x > T).length
      say(g, 'roll', `'EADBANG: ${n} models of ${o.name} test Toughness ${T}: [${dice.join(' ')}] — ${fail} killed.`)
      if (fail) applyWounds(g, o, fail * 10, "'EADBANG")
      return fail
    } })
    if (!u.status.removed) applyWounds(game, u, 999, "'EADBANG")
    loseDice(game, "'EADBANG")
  }
  return { row, total }
}
registerArmy(SLUG, {
  castModifier: (game, u, ctx) => powerOfWaaagh(game, u, ctx.spell),
  chargeRange: (game, u, ctx) => ereWeGoCharge(game, u, ctx),
  miscast: (game, u, ctx) => { waaaghMiscast(game, u, { diceUsed: ctx.diceUsed, spell: ctx.spell, bonus: miscastBonus(game, u, ctx.spell) }); return true }
})
// p.? Staff of Baduum: +1 on the War Cry! Miscast table when the chosen spell miscasts (items pass)
export const miscastBonus = (game, u, spell) => (has(u, 'Staff of Baduum') && u.status?.baduumSpell && spell?.id === u.status.baduumSpell) ? 1 : 0

// ---------------------------------------------------------------------------------------------
// Sweep: hooks added after the first pass
// ---------------------------------------------------------------------------------------------
// p.4 Size Matters: the model treats Goblins and Tiny Goblins of all types as Expendable. WAP Rulebook p.48 (Expendable): their
// casualties cause no Panic in friends that are not Expendable (ignoresPanicFrom hook; shooting.js panicFromFriend).
export const sizeMattersIgnores = (u, source) => has(u, 'Size Matters') && !has(u, 'Expendable') && isGoblinoid(source) && !has(source, 'Size Matters')

// p.46 Cave Beasts Go Wild: also when only Cave Beasts are left alive (no Herders). The 'would flee' case is the flee hook (charge.js
// calls it just before a flee move); the herd then goes wild and is removed in its entirety.
export const onlySquigsLeft = u => has(u, 'Cave Beasts Go Wild') && u.models.some(m => m.wounds > 0) && u.models.filter(m => m.wounds > 0).every(m => /Cave Beast/.test(m.name || ''))
export function goWild (game, herd, how) {
  if (herd.status.removed || herd.status.wentWild) return false
  herd.status.wentWild = true
  const caveBeasts = herd.models.filter(m => m.wounds > 0 && /Cave Beast/.test(m.name || '')).length
  say(game, 'bad', `${herd.name}: Cave Beasts Go Wild (${how}) (p.46).`)
  squigsGoWild(game, herd, caveBeasts)
  for (const m of herd.models) m.wounds = 0
  removeUnit(game, herd, 'Cave Beasts Go Wild: the herd is removed')
  return true
}

// p.34 Netters: at the start of each round of close combat a D6 per Netter; 4+ entangles an enemy model (-1 Attacks, not mounts)
// until the end of the round, a natural 1 entangles one of their own. Netters are counted in u.status.netters (the rule
// itself is a Night Goblin Warriors note; the list builder has no Netters option yet, so the count is set by the view).
export function netterRolls (dice) { return { enemy: dice.filter(d => d >= 4).length, own: dice.filter(d => d === 1).length } }
export function netEntangle (game, u, foes) {
  const n = u.status?.netters || 0; if (!n || !has(u, 'Netters')) return null
  const dice = rollDice(rng(game), n); const r = netterRolls(dice)
  const pick = (unit, k) => { const c = unit.models.filter(m => m.wounds > 0 && !m.mount && !m.entangled); for (let i = 0; i < k && c.length; i++) { const m = c.splice(Math.floor(rng(game)() * c.length), 1)[0]; m.entangled = true } }
  const foe = foes[0]
  if (foe) pick(foe, r.enemy)
  pick(u, r.own)
  say(game, 'roll', `${u.name} Netters (${n}): D6 ${dice.join(',')} -> ${r.enemy} enemy model(s) entangled, ${r.own} of their own (p.34).`)
  return r
}

// p.59 Giant, Fall Over: a D6, a 1 means the Giant falls over; a slain Giant falls automatically (the falling Giant hits models
// under the small template with a Strength 6 Hit with Multiple Wounds (D3), p.59). Wired: a Giant fleeing at the start of the
// Movement phase tests, and a Giant slain falls. Beaten in combat / crossing an obstacle / Jump Up and Down have no hook.
export const fallsOver = d => d === 1
const isGiant = u => has(u, 'Fall Over')
export function fallOverTest (game, giant, why) {
  const d = d6(rng(game)); const fell = fallsOver(d)
  say(game, 'roll', `${giant.name} Fall Over test (${why}): D6 = ${d}${fell ? ' - falls over!' : ', stays up.'} (p.59)`)
  if (fell) giantFalls(game, giant)
  return { roll: d, fell }
}
export function giantFalls (game, giant) {
  giant.status.onGround = true
  const foes = game.units.filter(o => o !== giant && live(o) && o.placed !== false && distanceBetween(giant, o) <= 3)
  say(game, 'bad', `${giant.name} crashes down: ${foes.length} unit(s) within 3" take a Strength 6 Hit, Multiple Wounds (D3) (p.59).`)
  for (const o of foes) spellHits(game, o, 1, 6, 0, { label: 'Falling Giant: ', nonMagical: true, multipleWounds: 'D3' })
}
// p.59: a Giant on the ground may not attack; it gets up in its next Movement phase and may not move that phase.
export const giantGetsUp = g => { if (g.status.onGround) { g.status.onGround = false; g.status.gotUpTurn = true; return true } return false }

registerArmy(SLUG, {
  ignoresPanicFrom: (game, u, ctx) => sizeMattersIgnores(u, ctx.source),
  modelsSlain: (game, u) => { if (onlySquigsLeft(u)) goWild(game, u, 'only Cave Beasts are left alive') },
  flee: (game, u) => { if (has(u, 'Cave Beasts Go Wild') && goWild(game, u, 'the unit would flee')) return 0; return 0 },
  // (the Netters roll at the start of each round in rules/gearUnits.js membersRoundStart)
  stat: (game, u, ctx) => ctx.stat === 'A' && ctx.model?.entangled ? -1 : 0,
  subPhaseStart: (game, u, ctx) => {
    if (ctx.phase !== 'movement' || ctx.sub !== 'start') return
    for (const g of game.units) if (g.side === game.active && g.army === SLUG && isGiant(g) && live(g) && g.placed !== false) {
      if (g.status.fleeing && !g.status.onGround) fallOverTest(game, g, 'fleeing at the start of the Movement phase')
      else if (g.status.onGround) { if (g.status.fleeing) { say(game, 'bad', `${g.name} is fleeing on the ground and is slain (p.59).`); removeUnit(game, g, 'slain') } else giantGetsUp(g) && say(game, '', `${g.name} stands up and may not move this phase (p.59).`) }
    }
  },
  unitDestroyed: (game, u) => { if (isGiant(u)) giantFalls(game, u) }, // p.59: a slain Giant falls over automatically
  turnEnd: (game) => { for (const m of game.units.flatMap(x => x.models || [])) m.entangled = false } // p.34: until the end of the round
})

// WAP Orcs & Goblins, Spider Venom: a Wizard with it may re-roll one dice per Magic phase when casting (castReroll hook; the engine
// re-rolls the lowest die of a failed cast, at most once per Magic phase per Wizard).
registerArmy(SLUG, {
  castReroll: (g, u) => {
    if (!has(u, 'Spider Venom')) return false
    const key = `${g?.round}:${g?.active}`
    if (u.status?.spiderVenomUsed === key) return false
    ;(u.status ||= {}).spiderVenomUsed = key
    return true
  }
})
