// Beastmen army rules (WAP Beastmen, sources/text/beastmen.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   fieldUnit   -> the engine's earlier-edition Primal Fury / Drunken (rules/beastmen.js) are renamed out of the way ('Beastmen Primal Fury',
//                  'Beastmen Drunken') so the WAP versions below are the only ones that fire; Mark of Plague +1 Toughness
//   phaseStart  -> Primal Fury (start of each combat round, p.3), Aura of Madness (p.34), Spirit-essence of Chaos (p.40)
//   turnStart   -> Drunken table (p.3), Curse of the Famine-fiend (p.43)
//   deployment  -> Mutants' Mutation (p.22), Moon Child's Unholy Zenith number (p.45)
//   rulesOf     -> Marks of Chaos (p.3), Tusker Charge (p.3), Primal Fury Hatred/Frenzy, Drunken result, Bloodgreed Frenzy, Consuming Hatred,
//                  Slaughterer's Call, Packmaster, Moon Child's Ward of Darkmoon, Mutations
//   wards       -> Mark of Change (6+), Future Sight (4+)
//   leadership  -> Packmaster (+1 Warhounds)
//   rerollHit   -> Ghostsight
//   autoHits    -> Troll Vomit
//   castModifier-> Moon Child's Unholy Zenith
//   ignoresPanicFrom -> Beastmen Breeds (Lesser Beasts)
// Engine-hooks round, also wired: restrain (Bloodgreed no Overrun), rallyReroll (Beast-Roar), enemyAura Ld (Constant Wailing, The Taint),
//   joinCheck (Beastmen Breeds, Marks of Chaos), rerollPanic (Favoured of Chaos, Panic tests only).
// NEEDS HOOK (pure functions written and tested, still unwired): Bloodgreed trigger (no hook after a combat is won with unsaved
//   Wounds), Unruly / Mark of Excess / Bagrar charge, flee and pursuit re-rolls (no re-roll-distance hook), Four-Horned Raider's Bruised and Bitter
//   outside Primal Fury, Bestial Cunning (Ambushers arrival), Soul-eater's miscast and Unholy Power's cumulative casting bonus
//   (no cast-result hook), Favoured of Chaos for Break and other Psychology tests (only rerollPanic exists), Wave of Insanity,
//   Despoilers and Consuming Hatred Combat Result (combatResult hook has no wounds/standards data), Swallow Whole, Strength from Flesh,
//   Storm Rage, Spurting Bile-blood, Regenerative Snacking, Brass Body, Petrifying Gaze (To Wound by Initiative), Fall Over,
//   Aura of Transmutation hits (combatStart has no per-model base-contact count), Flailing Appendages.
// NOT mechanical (logged text for the players): Giant Special Attacks, Hurl Attack, Storm Call, Scion of the Dark Gods, Leering Spirit,
//   Redmaw, The Hordes of Chaos Shaper's Warped Gors, the Lore of Beasts / Wild spells (data/wap/lores.js).
import { registerArmy } from './index.js'
import { say } from '../game.js'
import { rollDice, d3 } from '../dice.js'
import { distanceBetween, corners } from '../units.js'
import { terrainOf } from '../terrain.js'
import { leadershipTest } from '../leadership.js'
import { applyWounds } from '../damage.js'
import { spellHits } from '../spells.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r.toLowerCase() === n.toLowerCase() || r.toLowerCase().startsWith(n.toLowerCase() + ' ('))
const alive = u => !!u && !u.status?.removed && (u.models || []).some(m => m.wounds > 0)
const isBM = u => u?.army === 'beastmen'
const joinedAlive = u => (u?.joined || []).filter(alive)
const near = (g, a, b, r) => !!g && a.placed && b.placed && distanceBetween(a, b) <= r
const d6 = g => rollDice(g.rng, 1)[0]
const IMMUNE_PSY = 'Immunity (Psychology)'

// Which breed a unit is (p.3 Beastmen Breeds): Gors (incl. Great Beasts), Lesser Beasts, Centaur Beasts, Minotaurs.
export function breedOf (u) {
  const id = String(u?.entryId || u?.name || '').toLowerCase()
  if (/lesser[ -]beast|four-horned[ -]raider/.test(id)) return 'lesser-beast'
  if (/centaur[ -]beast|warhoof|centaur[ -]lord/.test(id)) return 'centaur-beast'
  if (/minotaur|doombull|gorebull|brass[ -]bull/.test(id)) return 'minotaur'
  if (/one-eyed/.test(id)) return null
  if (/gor|great[ -]boar|tusked|cyclops|dark[ -]omen|beast[ -]herd|beast[ -]raiders|great[ -]beast|beastlord|wargor|halfhorn|chieftain|herd-shaman|cruel[ -]beastlord/.test(id)) return 'gor'
  return null
}
// p.3 Beastmen Breeds: characters may only join units of their own breed.
export const canJoinBreed = (character, unit) => { const a = breedOf(character), b = breedOf(unit); return !a || !b || a === b }
// p.3 Beastmen Breeds: Lesser Beasts cause no Panic in the other breeds.
export const ungorNoPanic = (source, u) => breedOf(source) === 'lesser-beast' && !!breedOf(u) && breedOf(u) !== 'lesser-beast'
// p.3 Marks of Chaos: a character with a Mark cannot join a unit with a different Mark.
export const markOf = u => ['Wrath', 'Plague', 'Excess', 'Change'].find(m => has(u, `Mark of ${m}`)) || null
export const canJoinMark = (character, unit) => { const a = markOf(character); if (!a) return true; const others = [unit, ...(unit.joined || [])].map(markOf).filter(Boolean); return others.every(m => m === a) }

// ---------------------------------------------------------------------------------------------------------------------
// WAP Beastmen p.3 (Primal Fury): at the start of each round of close combat each engaged unit with it takes a Leadership test. Passed:
// Hatred until the end of the combat phase; passed with a double rolled: Frenzy as well. Father of Beasts (p.44): once Centaur Lord is dead, all
// Beastmen units have +1 Leadership for these tests. Bruised and Bitter (p.44): Four-Horned Raider's unit re-rolls a failed test against Humans/Beastmen.
const HUMAN_ARMIES = new Set(['empire', 'knightland', 'beastmen'])
export const primalFuryMod = (g, u) => ((g?.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'Father of Beasts') && !alive(c)) ? 1 : 0)
export function primalFuryResult (dice, passed) { return { hatred: !!passed, frenzy: !!passed && dice[0] === dice[1] } }
export function primalFury (g, u, foes = []) {
  const fourHornedRaider = [u, ...joinedAlive(u)].some(c => has(c, 'Bruised and Bitter')) && foes.some(f => HUMAN_ARMIES.has(f.army))
  const mod = primalFuryMod(g, u)
  let t = leadershipTest(g, u, { label: `${u.name} - Primal Fury (WAP Beastmen p.3)`, mod })
  say(g, 'roll', t.text)
  if (!t.passed && fourHornedRaider) { t = leadershipTest(g, u, { label: `${u.name} - Primal Fury re-roll, Bruised and Bitter (p.44)`, mod }); say(g, 'roll', t.text) }
  const r = primalFuryResult(t.dice || [], t.passed)
  u.status.wapFury = r.hatred ? r : null
  say(g, r.hatred ? 'good' : 'bad', r.hatred ? `${u.name} gains Hatred${r.frenzy ? ' and Frenzy (a double)' : ''} until the end of the combat phase.` : `${u.name}: no Primal Fury this round.`)
  return r
}
const furyUnit = u => isBM(u) && (has(u, 'Beastmen Primal Fury') || has(u, 'Primal Fury'))

// ---------------------------------------------------------------------------------------------------------------------
// WAP Beastmen p.3 (Drunken): at the start of each of the unit's turns, D6: 1-2 Stupidity, 3-4 Frenzy, 5-6 Stubborn, until its next turn.
export const drunkenResult = r => (r <= 2 ? 'Stupidity' : r <= 4 ? 'Frenzy' : 'Stubborn')
export function drunkenRoll (g, u) {
  const r = d6(g)
  const res = drunkenResult(r)
  u.status.wapDrunk = res
  say(g, 'roll', `${u.name} - Drunken (WAP Beastmen p.3): D6 = ${r}: Drunken ${res === 'Stupidity' ? 'Stupor, Stupidity' : res === 'Frenzy' ? 'Frenzy' : 'Bravado, Stubborn'} until its next turn.`)
  return res
}

// ---------------------------------------------------------------------------------------------------------------------
// WAP Beastmen p.3 (Bloodgreed): a model that wins a round of close combat having caused at least one unsaved Wound gains Frenzy until the
// end of the next combat phase, and may never Overrun. No effect against Animated Constructs, Daemons, Forest Spirits or Vampires.
export const bloodgreedImmune = foe => ['Animated Construct', 'Daemonic', 'Daemon', 'Forest Spirit', 'Vampire'].some(r => has(foe, r)) || /daemons|vampire/.test(foe?.army || '')
export const bloodgreedTriggers = (u, { won, unsavedWoundsCaused, foe }) => has(u, 'Bloodgreed') && !!won && unsavedWoundsCaused >= 1 && !bloodgreedImmune(foe)
export const mayOverrun = u => !has(u, 'Bloodgreed')
// Marks the unit: Frenzy for the rest of this phase and the whole of the next combat phase.
export function applyBloodgreed (g, u) { u.status.wapBloodgreed = { until: (g?.round ?? 0) + 1 }; return u.status.wapBloodgreed }

// WAP Beastmen p.3 (Unruly): Berserk Rage as Frenzy; when a failed Berserk Rage test forces a charge, failed charge distances may be re-rolled.
export const unrulyMayRerollCharge = (u, forcedByBerserk) => has(u, 'Unruly') && !!forcedByBerserk
// WAP Beastmen p.40 (The Hordes of Chaos Shaper): an army with Chaos Shaper re-rolls every SUCCESSFUL Unruly test.
export const morghurRerollsUnruly = (g, u) => (g?.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'The Hordes of Chaos Shaper') && alive(c))
// WAP Beastmen p.3 (Mark of Excess): re-roll the lowest die of charge and pursuit distances.
export const slaaneshRerollLowest = u => has(u, 'Mark of Excess')

// WAP Beastmen p.22 (Mutants): Mutations & Traits, D6 at the start of the game.
export const MUTATIONS = ['Pincer Hand', 'Scales', 'Animalistic Legs', 'Tentacle-like Arms', 'Hulking', 'Grossly Fat']
export function mutate (g, u, roll = d6(g)) {
  const name = MUTATIONS[roll - 1]
  u.status.mutation = name
  if (roll === 1) u.special.add('Armour Piercing (1)')
  if (roll === 2) u.special.add('Natural Armour (6+)')
  const stat = { 3: 'M', 4: 'A', 5: 'S', 6: 'T' }[roll]
  if (stat) for (const m of u.models) m.profile = { ...m.profile, [stat]: (m.profile[stat] ?? 0) + 1 }
  say(g, 'roll', `${u.name} - Mutations & Traits (WAP Beastmen p.22): D6 = ${roll}: ${name}.`)
  return name
}

// ---------------------------------------------------------------------------------------------------------------------
// Characters' and monsters' pure rules
// WAP Beastmen p.33 (Ghostsight): the Cyclops re-rolls failed To Hit against Undead, Wizards, models with Magical Attacks, Magical Ward
// saves or any magic item.
export function ghostsightApplies (foe) {
  if (!foe) return false
  const isWiz = [...(foe.special || [])].some(r => /Wizard/.test(r)) || (foe.models || []).some(m => /wizard|shaman|priest|mage/i.test(m.name || ''))
  return has(foe, 'Undead') || isWiz || has(foe, 'Magical Attacks') || names(foe).some(r => /^Magical Ward/.test(r)) || (foe.items || []).length > 0
}
// p.34 (Spurting Bile-blood): each unsaved Wound on a Bog Horror in close combat gives the attacking unit one Strength 5 hit.
export const bileBloodHits = unsavedWounds => Math.max(0, unsavedWounds)
// p.34 (Regenerative Snacking): per model killed by a Hag Tree, D6, 4+ regains one lost Wound.
export function snackingRegain (g, kills, roll = () => d6(g)) { let n = 0; for (let i = 0; i < kills; i++) if (roll() >= 4) n++; return n }
// p.33 (Swallow Whole): an extra attack at Initiative 1; a To Wound of 4+ is a Killing Blow. (Strength from Flesh): each Killing Blow heals 1 Wound.
export const swallowWholeKills = woundRoll => woundRoll >= 4
export const strengthFromFlesh = killingBlows => killingBlows
// p.32 (Storm Rage): Dragon Ogres are immune to Lightning Attacks but gain Frenzy when hit by one.
export const stormRage = u => ({ immune: has(u, 'Storm Rage') || has(u, 'Dragon Ogres'), frenzy: has(u, 'Storm Rage') })
// p.43 (Brass Body): slain outright if an unsaved Wound came from a natural 6 To Hit and a natural 6 To Wound.
export const brassBodySlain = (hitRoll, woundRoll) => hitRoll === 6 && woundRoll === 6
// p.30 (Cockatrice, Petrifying Gaze): To Wound uses the target's Initiative instead of its Toughness.
export const gazeToughness = target => target.I ?? target.profile?.I
// p.36 (Giant, Fall Over): D6, a 1 falls; a slain Giant falls automatically.
export const giantFalls = (roll, slain = false) => slain || roll === 1
// p.41 (Unholy Power): each of Dark Omen Shaman's spells not dispelled gives +1 cumulative to later casting in the same Magic phase.
export const unholyPower = successes => Math.max(0, successes)
// p.24 (Despoilers): each enemy standard bearer removed by Great Beasts in a pursuit or in combat adds +1 to future Combat Resolution; lost if the unit flees.
export const despoilersBonus = (bearersTaken, fled) => (fled ? 0 : Math.max(0, bearersTaken))
// p.30 (Consuming Hatred): wounds the Winged Stag suffers in combat count for both sides' Combat Result.
export const consumingHatredBonus = woundsSuffered => Math.max(0, woundsSuffered)
// p.34 (Constant Wailing): -1 Leadership to enemy units within 6", unless Immunity (Psychology). p.40 (The Taint): -1 to enemies in a forest within 12" of Chaos Shaper.
export const constantWailing = (g, u) => (g?.units || []).some(c => c.side !== u.side && isBM(c) && has(c, 'Constant Wailing') && alive(c) && near(g, c, u, 6)) && !has(u, IMMUNE_PSY) ? -1 : 0
export const taintMod = (g, u, inForest) => inForest && (g?.units || []).some(c => c.side !== u.side && isBM(c) && has(c, 'The Taint') && alive(c) && near(g, c, u, 12)) ? -1 : 0
// p.33 (Soul-eater): enemy Wizards within 24" of a Cyclops test Leadership at the start of the Magic phase; failed, any spell they fail to cast miscasts.
export function soulEater (g, side) {
  const out = []
  for (const w of (g.units || []).filter(u => u.side !== side && alive(u) && u.placed && [...u.special].some(r => /Wizard/.test(r)))) {
    if (!(g.units || []).some(c => c.side === side && isBM(c) && has(c, 'Soul-eater') && alive(c) && near(g, c, w, 24))) continue
    const t = leadershipTest(g, w, { label: `${w.name} - Soul-eater (WAP Beastmen p.33)` }); say(g, 'roll', t.text)
    if (!t.passed) { w.status.soulEaten = true; out.push(w) }
  }
  return out
}
// p.40 (Beast-Roar): friendly Beastmen within 12" of Chaos Shaper may re-roll failed Rally tests. p.39 (Bestial Cunning): Ambushers re-roll arrival.
export const beastRoarApplies = (g, u) => (g?.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'The Beast-Roar') && alive(c) && near(g, c, u, 12))
export const bestialCunningApplies = (g, u) => has(u, 'Ambushers') && (g?.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'Bestial Cunning') && alive(c))
// p.38 (The Favoured of Chaos): Cruel Beastlord and his unit re-roll failed Psychology and Break tests. (Bagrar): re-roll Charge, Flee, Pursuit distances.
export const favouredOfChaos = u => [u, ...joinedAlive(u)].some(c => has(c, 'The Favoured of Chaos'))
export const bagrarRerolls = u => [u, ...joinedAlive(u)].some(c => has(c, 'Bagrar the Tamer'))
// p.40 (Aura of Transmutation): S3 hits, no armour save, on every enemy model in base contact at the start of each round of combat.
export function transmutationHits (g, chaosShaper, foe, models) { return spellHits(g, foe, models, 3, 0, { noArmour: true, label: 'Aura of Transmutation: ' }) }

// ---------------------------------------------------------------------------------------------------------------------
// Rules with game access that run on phase / turn hooks
// p.34 (Bog Horror, Aura of Madness): at the start of the Beastmen Magic phase each enemy unit within 12" tests Leadership; each point
// of failure is a Wound with no armour saves. Immunity (Psychology) is unaffected.
function auraOfMadness (g, side) {
  for (const j of (g.units || []).filter(u => u.side === side && isBM(u) && has(u, 'Aura of Madness') && alive(u) && u.placed)) {
    for (const e of (g.units || []).filter(u => u.side !== side && alive(u) && u.placed && !has(u, IMMUNE_PSY) && near(g, j, u, 12))) {
      const t = leadershipTest(g, e, { label: `${e.name} - Aura of Madness (WAP Beastmen p.34)` }); say(g, 'roll', t.text)
      if (t.passed) continue
      const n = Math.max(1, (t.total ?? 0) - (t.need ?? 0))
      say(g, 'bad', `${e.name} fails by ${n}: ${n} Wound${n === 1 ? '' : 's'}, no armour saves.`)
      applyWounds(g, e, n, 'Aura of Madness')
    }
  }
}
// p.40 (Chaos Shaper, Spirit-essence of Chaos): at the start of his side's Magic phase units within 8" pass Leadership or take D6 S4 hits, no armour saves.
function spiritEssence (g, side) {
  for (const m of (g.units || []).filter(u => u.side === side && isBM(u) && has(u, 'Spirit-essence of Chaos') && alive(u) && u.placed)) {
    for (const e of (g.units || []).filter(u => u !== m && alive(u) && u.placed && near(g, m, u, 8) && !(m.joined || []).includes(u))) {
      const t = leadershipTest(g, e, { label: `${e.name} - Spirit-essence of Chaos (WAP Beastmen p.40)` }); say(g, 'roll', t.text)
      if (!t.passed) { const n = d6(g); say(g, 'bad', `${e.name}: ${n} Strength 4 hits, no armour saves.`); spellHits(g, e, n, 4, 0, { noArmour: true, label: 'Spirit-essence of Chaos: ' }) }
    }
  }
}
// p.43 (Molokh, Curse of the Famine-fiend): at the start of his turn enemy units within 18" pass D3 Toughness tests; each failed is a Wound, no armour saves.
// (A Toughness test: D6 at or under the Toughness passes; the unit's highest Toughness is used.)
export function famineFiend (g, side, roll = () => d6(g)) {
  for (const m of (g.units || []).filter(u => u.side === side && isBM(u) && has(u, 'Curse of the Famine-fiend') && alive(u) && u.placed)) {
    for (const e of (g.units || []).filter(u => u.side !== side && alive(u) && u.placed && near(g, m, u, 18))) {
      const T = Math.max(...e.models.filter(x => x.wounds > 0).map(x => x.profile.T ?? 3))
      const tests = d3(g.rng)
      let fails = 0
      const rolls = []
      for (let i = 0; i < tests; i++) { const r = roll(); rolls.push(r); if (r > T) fails++ }
      say(g, 'roll', `${e.name} - Curse of the Famine-fiend (WAP Beastmen p.43): ${tests} Toughness test${tests === 1 ? '' : 's'} (T${T}): ${rolls.join(', ')}: ${fails} failed.`)
      if (fails) applyWounds(g, e, fails, 'Curse of the Famine-fiend')
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// p.40 The Taint: "even partially within" a forest; a unit corner or its centre inside a wood polygon.
const pIn = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > p.y) !== (poly[j].y > p.y) && p.x < (poly[j].x - poly[i].x) * (p.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c; return c }
export const inForest = (g, u) => !!g && !!u?.pos && terrainOf(g).filter(f => f.kind === 'wood').some(f => pIn(u.pos, f.poly) || corners(u).some(p => pIn(p, f.poly)))
const OLD_NAMES = { 'Primal Fury': 'Beastmen Primal Fury', Drunken: 'Beastmen Drunken' }

registerArmy('beastmen', {
  // The engine's earlier-edition Primal Fury (natural 1s) and Drunken (random movement) key on the rule names 'Primal Fury' and 'Drunken':
  // rename them so only the WAP versions in this file apply. p.3 Mark of Plague: +1 Toughness.
  fieldUnit: (g, u) => {
    for (const r of [...(u.special || [])]) {
      const m = /^(Primal Fury|Drunken)(?: \(.*\))?$/.exec(norm(r))
      if (m) { u.special.delete(r); u.special.add(OLD_NAMES[m[1]]) }
    }
    if (u.special.has('Mark of Plague') && !u.status.nurgleT) {
      u.status.nurgleT = true
      for (const m of u.models) m.profile = { ...m.profile, T: (m.profile.T ?? 0) + 1 }
    }
  },
  rulesOf: (g, u, ctx) => {
    const out = []
    const joined = ctx?.joined || u.joined || []
    // p.3 Marks of Chaos
    if (has(u, 'Mark of Wrath')) out.push('Frenzy')
    if (has(u, 'Mark of Excess')) out.push(IMMUNE_PSY)
    if (has(u, 'Mark of Change')) out.push('Magic Resistance (1)')
    // p.3 Tusker Charge: Mighty Blow (1) in any turn it charges (the Tusked Chariot's mount is handled by the engine's own Tusker Charge)
    if (names(u).includes('Tusker Charge') && u.status?.charged) out.push('Mighty Blow (1)')
    // p.3 Primal Fury result for this combat phase
    if (u.status?.wapFury?.hatred) out.push('Hatred')
    if (u.status?.wapFury?.frenzy) out.push('Frenzy')
    // p.3 Drunken result until the unit's next turn
    if (u.status?.wapDrunk) out.push(u.status.wapDrunk)
    // p.3 Bloodgreed
    if (u.status?.wapBloodgreed) out.push('Frenzy')
    // p.30 Consuming Hatred
    if (has(u, 'Consuming Hatred')) out.push('Hatred')
    // p.43 Slaughterer's Call: Minotaurs joined by Brass Bull gain Frenzy
    if (joined.some(c => alive(c) && has(c, "Slaughterer's Call")) && breedOf(u) === 'minotaur') out.push('Frenzy')
    // p.39 Packmaster: Warhounds in an army led by One-Eyed Chieftain have Ambushers
    if (g && /warhound/i.test(u.entryId || '') && (g.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'Packmaster') && alive(c))) out.push('Ambushers')
    // p.45 Ward of Darkmoon: Magic Resistance (2) (the Magical Ward is in the wards hook)
    if (has(u, 'Ward of Darkmoon')) out.push('Magic Resistance (2)')
    return out
  },
  // p.3 Bloodgreed: may never Overrun
  restrain: (g, u, ctx) => (ctx.stage === 'overrun' && !mayOverrun(u) ? [{ noOverrun: true }] : []),
  // p.40 The Beast-Roar: failed Rally tests within 12" of Chaos Shaper may be re-rolled
  rallyReroll: (g, u) => beastRoarApplies(g, u),
  // p.38 The Favoured of Chaos: failed Psychology tests (here Panic; no hook for Fear/Terror/Break) re-rolled
  rerollPanic: (g, u) => favouredOfChaos(u),
  // p.34 Constant Wailing (-1 Ld, enemies within 6"), p.40 The Taint (-1 Ld, enemies in a forest within 12" of Chaos Shaper)
  enemyAura: (g, u) => {
    const out = []
    const w = constantWailing(g, u); if (w) out.push({ what: 'Ld', mod: w, source: 'Constant Wailing (WAP Beastmen p.34)' })
    const t = taintMod(g, u, inForest(g, u)); if (t) out.push({ what: 'Ld', mod: t, source: 'The Taint (WAP Beastmen p.40)' })
    return out
  },
  // p.3 Beastmen Breeds / Marks of Chaos: a character joins only its own breed and Mark
  joinCheck: (g, u, ctx) => {
    const c = ctx.character, h = ctx.host, out = []
    if (!isBM(c) || !isBM(h)) return out
    if (!canJoinBreed(c, h)) out.push('Beastmen Breeds (WAP Beastmen p.3): a character may only join a unit of its own breed.')
    if (!canJoinMark(c, h)) out.push('Marks of Chaos (WAP Beastmen p.3): a character cannot join a unit with a different Mark.')
    return out
  },
  // p.3 Mark of Change: Magical Ward (6+). p.42 Future Sight: 4+ invulnerable save. p.45 Ward of Darkmoon: Magical Ward (5+).
  wards: (g, u) => {
    const out = []
    if (has(u, 'Mark of Change')) out.push({ value: 6, source: 'Mark of Change, Magical Ward (6+) (WAP Beastmen p.3)' })
    if (has(u, 'Future Sight')) out.push({ value: 4, source: 'Future Sight, 4+ invulnerable save (WAP Beastmen p.42)' })
    if (has(u, 'Ward of Darkmoon')) out.push({ value: 5, source: 'Ward of Darkmoon, Magical Ward (5+) (WAP Beastmen p.45)' })
    return out
  },
  // p.39 Packmaster: Warhounds in an army led by One-Eyed Chieftain have +1 Leadership
  leadership: (g, u) => (g && /warhound/i.test(u.entryId || '') && (g.units || []).some(c => c.side === u.side && isBM(c) && has(c, 'Packmaster') && alive(c)) ? 1 : 0),
  // p.33 Ghostsight
  rerollHit: (g, u, ctx) => has(u, 'Ghostsight') && ghostsightApplies(ctx.foe),
  // p.28 Troll Vomit: one automatic S4 hit per model in base contact, no armour saves, after the normal attacks
  autoHits: (g, u, ctx) => (has(u, 'Troll Vomit') && ctx.inContact ? [{ label: 'Troll Vomit', weapon: 'Troll Vomit', models: ctx.inContact, s: 4, ap: -10, rules: ['Ignores Armour Saves'] }] : []),
  // p.45 Unholy Zenith: +2 to cast in the secretly chosen turn
  castModifier: (g, u) => (has(u, 'Unholy Zenith') && g && u.status?.zenith === g.round ? 2 : 0),
  // p.3 Beastmen Breeds
  ignoresPanicFrom: (g, u, ctx) => isBM(u) && isBM(ctx.source) && ungorNoPanic(ctx.source, u),
  // p.22 Mutants; p.45 Moon Child's secret turn
  deployment: (g, u) => {
    if (has(u, 'Mutations & Traits') && !u.status.mutation) mutate(g, u)
    if (has(u, 'Unholy Zenith') && u.status.zenith == null) u.status.zenith = d3(g.rng)
  },
  phaseStart: (g, u, ctx) => {
    // p.3 Primal Fury: each engaged unit, both sides' turns, at the start of the round
    if (ctx.phase === 'combat') {
      for (const f of (g.units || []).filter(x => isBM(x) && furyUnit(x) && alive(x) && x.placed && x.status.engaged)) {
        const foes = (g.units || []).filter(o => o.side !== f.side && alive(o) && o.status.engaged && o.placed && near(g, f, o, 1.5))
        primalFury(g, f, foes)
      }
    }
    if (ctx.phase === 'magic') { auraOfMadness(g, g.active); spiritEssence(g, g.active) }
  },
  phaseEnd: (g, u, ctx) => {
    // p.3 Primal Fury lasts to the end of the combat phase; Bloodgreed to the end of the next one
    if (ctx.phase === 'combat') for (const x of g.units || []) {
      if (!isBM(x)) continue
      x.status.wapFury = null
      if (x.status.wapBloodgreed && g.round >= x.status.wapBloodgreed.until) x.status.wapBloodgreed = null
    }
  },
  turnStart: g => {
    // p.3 Drunken
    for (const x of (g.units || []).filter(x => x.side === g.active && isBM(x) && has(x, 'Beastmen Drunken') && alive(x) && x.placed)) drunkenRoll(g, x)
    famineFiend(g, g.active)
  }
})
