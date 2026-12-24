// Daemons of Chaos army rules (WAP Daemons of Chaos, sources/text/daemons-of-chaos.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   fieldUnit   -> the Old World Daemon code (rules/daemons.js) keys on 'Daemonic', 'Daemon of X', 'Soporific Musk' and 'Slashing Attack' and gives
//                  rules this book does not (Immune to Psychology, Warp-spawned, +1 charge for Slaanesh, +1 Strength for Khorne, Nurgle 6s...).
//                  Those rule names are renamed on the unit ('Daemonic Nature', 'Alignment of Khorne', 'WAP Soporific Musk', 'WAP Slashing
//                  Attack') so only the versions below fire.
//   rulesOf     -> Daemonic (p.3: Fear, Magical Attacks, Unbreakable, Daemonic Instability), the four Alignments (p.3), Summoned from Beyond (p.4)
//                  Ambushers, Totem of Endless Bloodletting / Pleasure (p.28, p.48), In Death There is Life (p.58)
//   wards       -> Daemonic Magical Ward (5+) (p.3), Tzeentch (6+) (p.3), Daemonic Aura (p.65), Swallow Energy (p.49), Oracle of Eternity (p.64),
//                  Shadow Form (p.51)
//   hates       -> each god's Hatred of its rival's Daemons (p.3)
//   leadership  -> Daemonic Animosity (p.3)
//   toHitAgainst-> Mesmerising Lepidoptera (p.62), close combat only
//   rerollHit1  -> Regal Authority (p.61)
//   castModifier-> Whirling Destroyers (p.36)
//   magicPool   -> Gift of Power (p.49)
//   turnStart   -> Reign of Chaos: Rot, Glorious Rot and The Dark Prince Thirsts (p.4); the template ones are logged for the players
//   phaseStart  -> Streams of Brackish Filth (p.57)
//   The Daemonic Instability test is still the Old World one in rules/daemons.js (it is called by combat.js on the rule name 'Daemonic Instability').
// Engine-hooks round, also wired: enemyAura (Soporific Musk p.43, Willing Prey p.25, Aura of Slaanesh p.60, The Dark Master p.58 area),
//   castPenalty (Infernal Iron), rerollSave (Dark Halo, Harmonic Alignment), joinCheck (unaligned Daemons), 
//   instability (WAP test, was already registered).
// NEEDS HOOK (pure functions written and tested, still unwired): Slaanesh extra Attacks per unsaved Wound and Gorefeast, Life Eater,
//   Blubber and Bile (no hook after wounds are caused/saved), Chaos Armour (no armour-save floor hook), Tzeentch channel 1s,
//   Slashing Attack, Undying Hate (no on-slain hook), Joyous Battle Fury (extraAttacks has no rounds-in-combat counter), Horrible
//   Fascination (moveBan has no enemy-side form), Daemon of Nurgle WS -1 (p.3, same enemy-contact form as Willing Prey but unit
//   scope unverified), Lord of Torment, Redolence of Violence, Call of the Skull Throne (charge re-roll), Shadow Form's -2 missile to hit, Rage Embodied (hates only runs for the unit's own army, so enemies cannot get Hatred).
// NOT mechanical (logged text for the players): Khorne's Wrath and Storm of Fire templates, Summoned from Beyond arrival (marker + scatter), the Sloppity
//   Bilepiper / Spoilpox Scrivener / Masque of Slaanesh choices, Epidemius's Tally, Formless Horror, Hand of Destiny, Subvert, Spell Syphon, challenges
//   (Skulltaker, Beasts of Nurgle), Karanak's prey, the host upgrades (Hellforged Host, Hounds of the Blood Hunt, Festering Stooges, Bringers of
//   Beguilement, Blazing Squealers), the Daemonic Gifts and magic items, the army lores.
import { WEAPON_TYPES } from '../warMachines.js'
import { registerArmy } from './index.js'
import { say } from '../game.js'
import { rollDice } from '../dice.js'
import { distanceBetween } from '../units.js'
import { leadershipFor } from '../leadership.js'
import { applyWounds } from '../damage.js'
import { spellHits } from '../spells.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r.toLowerCase() === n.toLowerCase() || r.toLowerCase().startsWith(n.toLowerCase() + ' ('))
const alive = u => !!u && !u.status?.removed && (u.models || []).some(m => m.wounds > 0)
const isDC = u => u?.army === 'daemons-of-chaos'
const near = (g, a, b, r) => !!g && a.placed && b.placed && distanceBetween(a, b) <= r
const d6 = g => rollDice(g.rng, 1)[0]

export const GODS = ['Khorne', 'Nurgle', 'Slaanesh', 'Tzeentch']
// WAP Daemons p.3 (Daemonic Alignment): the rival each god's Daemons hate.
export const RIVAL = { Khorne: 'Slaanesh', Nurgle: 'Tzeentch', Slaanesh: 'Khorne', Tzeentch: 'Nurgle' }
// WAP Daemons p.3 (Daemonic Animosity): these pairs are Desperate Allies and take -2 instead of -1.
const DESPERATE = new Set(['Khorne|Slaanesh', 'Slaanesh|Khorne', 'Nurgle|Tzeentch', 'Tzeentch|Nurgle'])

// The god a unit serves (after fieldUnit's rename), or null for an unaligned Daemon.
export const alignOf = u => GODS.find(g => has(u, `Alignment of ${g}`) || has(u, `Daemon of ${g}`)) || null
// p.3 (Daemonic): a unit with the rule, and every aligned Daemon (the Alignment is "in addition to the rules above").
export const isDaemonic = u => has(u, 'Daemonic Nature') || has(u, 'Daemonic') || !!alignOf(u)

// ---------------------------------------------------------------------------------------------------------------------
// Pure rules
// WAP Daemons p.3 (Daemonic Animosity): Daemonic units of different gods within 6" of each other: -1 Leadership, -2 for Desperate Allies.
export function animosityMod (g, u) {
  const mine = alignOf(u)
  if (!g || !mine || !u.placed) return 0
  let worst = 0
  for (const o of g.units || []) {
    if (o === u || o.side !== u.side || !alive(o) || !o.placed || !isDaemonic(o)) continue
    const theirs = alignOf(o)
    if (!theirs || theirs === mine || !near(g, u, o, 6)) continue
    worst = Math.min(worst, DESPERATE.has(`${mine}|${theirs}`) ? -2 : -1)
  }
  return worst
}
// p.3 (Daemonic Alignment): an unaligned Daemon may only join a unit that is also unaligned.
export const unalignedMayJoin = (character, unit) => !(isDaemonic(character) && !alignOf(character)) || !alignOf(unit)
// p.3 (Daemonic Instability): Wounds go first to the unit (up to its current Wounds), the rest divided as equally as possible among the characters.
export function instabilityAllocate (n, unitWounds, characters) {
  const toUnit = Math.min(n, unitWounds)
  let rest = n - toUnit
  const chars = characters.map(() => 0)
  for (let i = 0; rest > 0 && chars.length; i = (i + 1) % chars.length, rest--) chars[i]++
  return { unit: toUnit, chars }
}
// p.3 (Daemonic Instability): the test is a Break test (2D6 against Leadership less the points lost by); each point failed is one Wound, no saves.
export const instabilityWounds = (total, ld, lostBy) => Math.max(0, total + lostBy - ld)
// p.19 (Chaos Armour): an armour save of N+ cannot be made worse than 6+ by non-magical Attacks.
export const chaosArmour = (need, magical) => (magical || need > 6 || need == null ? need : Math.min(need, 6))
// p.49 (Swallow Energy): Magical Ward (5+) improved by one for every point of Strength above 3 of the attack.
export const swallowEnergyWard = strength => 5 - Math.max(0, (strength ?? 3) - 3)
// p.65 (Daemonic Aura): +1 to Magical Ward against non-magical attacks, to a maximum of 3+.
export const daemonicAuraWard = base => Math.max(3, base - 1)
// p.62 (Joyous Battle Fury): +1 Attack for each round of close combat after the first, to a maximum of 10 Attacks.
export const joyousFuryAttacks = (base, roundsInCombat) => Math.min(10, base + Math.max(0, roundsInCombat - 1))
// p.37 (Slashing Attack, Screamers): one Strength 4 hit per Screamer; p.50 (Burning Chariot): two Strength 4 hits.
export const slashingHits = (screamers, chariot = false) => (chariot ? 2 : screamers)
// p.43 (Soporific Musk): units in base contact with a Fiend suffer -1 Weapon Skill and Initiative; no effect on Daemons of Slaanesh.
export const muskPenalty = target => (alignOf(target) === 'Slaanesh' ? { WS: 0, I: 0 } : { WS: -1, I: -1 })
// p.3 (Daemon of Nurgle) and p.25 (Willing Prey): enemy models in base contact suffer -1 Weapon Skill.
export const nurgleWS = foe => (alignOf(foe) === 'Nurgle' ? 0 : -1)
// p.3 (Daemon of Slaanesh): every close combat Attack that causes an unsaved Wound gives one more Attack; the extras make no further ones.
export const slaaneshExtraAttacks = unsavedWounds => Math.max(0, unsavedWounds)
// p.28 (Gorefeast): one D6 per Wound caused by the Impact Hits; each 4+ regains a lost Wound.
export function gorefeast (g, wounds, roll = () => d6(g)) { let n = 0; for (let i = 0; i < wounds; i++) if (roll() >= 4) n++; return n }
// p.55 (Life Eater): one D6 per Wound inflicted in close combat; each 6 restores a Wound.
export function lifeEater (g, wounds, roll = () => d6(g)) { let n = 0; for (let i = 0; i < wounds; i++) if (roll() === 6) n++; return n }
// p.55 (Undying Hate): slain, every model in base contact takes a Strength 5 hit that ignores armour.
export function undyingHate (g, skaarac, foes) { for (const f of foes) spellHits(g, f, 1, 5, 0, { noArmour: true, label: 'Undying Hate: ' }) }
// p.57 (Blubber and Bile): each successful Regeneration save in close combat, a Strength 4 hit on the model that caused the Wound.
export const blubberHits = regenSaves => Math.max(0, regenSaves)
// p.49 (Gift of Power): one extra power die per friendly Contorted Epitome at the start of your Magic phase.
export const giftOfPower = (g, side) => (g?.units || []).filter(u => u.side === side && isDC(u) && has(u, 'Gift of Power') && alive(u)).length
// p.36 (Whirling Destroyers): +1 casting per five Pink Horrors, to a maximum of +3.
export const whirlingBonus = horrors => Math.min(3, Math.floor(horrors / 5))
// ---------------------------------------------------------------------------------------------------------------------
// Reign of Chaos (WAP Daemons p.4): bonus from the Army General's alignment. At the start of each of your turns, a D6 for each enemy unit (and each
// unit with the rival god's Daemons or Mark) within 12" of the General that is not in close combat; a 6 triggers the effect.
const generalOf = (g, side) => (g.units || []).find(u => u.side === side && isDC(u) && alive(u) && u.placed && (u.isGeneral || (u.joined || []).some(c => c.isGeneral)) && alignOf(u))
export function reignOfChaos (g, side) {
  const gen = generalOf(g, side)
  if (!gen) return
  const god = alignOf(gen)
  const rival = RIVAL[god]
  const targets = (g.units || []).filter(t => t !== gen && alive(t) && t.placed && !t.status.engaged && near(g, gen, t, 12) &&
    (t.side !== side || alignOf(t) === rival || has(t, `Mark of ${rival}`)))
  for (const t of targets) {
    const r = d6(g)
    const tag = { Khorne: "Khorne's Wrath", Nurgle: 'Rot, Glorious Rot', Slaanesh: 'The Dark Prince Thirsts', Tzeentch: 'Storm of Fire' }[god]
    say(g, 'roll', `${gen.name} - ${tag} (WAP Daemons p.4): ${t.name} D6 = ${r}${r === 6 ? '' : ': nothing'}.`)
    if (r !== 6) continue
    if (god === 'Nurgle') {
      const n = d6(g) + 3
      say(g, 'bad', `${t.name}: ${n} Strength 3 hits, Ignores Armour Saves, Magical Attacks.`)
      spellHits(g, t, n, 3, 0, { noArmour: true, label: 'Rot, Glorious Rot: ' })
    } else if (god === 'Slaanesh') {
      const dice = rollDice(g.rng, 3); const total = dice[0] + dice[1] + dice[2]
      const ld = leadershipFor(g, t, { kind: 'leadership' }).value
      const lost = Math.max(0, total - ld)
      say(g, lost ? 'bad' : 'good', `${t.name}: Leadership test on 3D6 = ${dice.join('+')} = ${total} against ${ld}: ${lost ? `${lost} Wound${lost === 1 ? '' : 's'}, Ignores Armour Saves` : 'passed'}.`)
      if (lost) applyWounds(g, t, lost, 'The Dark Prince Thirsts')
    } else {
      say(g, 'bad', `${t.name}: ${god === 'Khorne' ? "Khorne's Wrath - small template over the unit, scatters D6\", Strength 8 (Multiple Wounds D6) on the model under the centre, Strength 4 on the rest, Magical Attacks (resolve as a stone thrower, p.4)" : 'Storm of Fire - small template over the unit, scatters D3", Strength 4 Flaming and Magical hit on each model under it (p.4)'}. Resolve by hand.`)
    }
  }
}
// p.57 (Rotigus, Streams of Brackish Filth): start of each of your Shooting phases, every enemy unit within 6" suffers D3 Strength 4 hits.
function streams (g, side) {
  for (const r of (g.units || []).filter(u => u.side === side && isDC(u) && has(u, 'Streams of Brackish Filth') && alive(u) && u.placed)) {
    for (const e of (g.units || []).filter(u => u.side !== side && alive(u) && u.placed && near(g, r, u, 6))) {
      const n = Math.ceil(d6(g) / 2)
      say(g, 'roll', `${r.name} - Streams of Brackish Filth (WAP Daemons p.57): ${e.name} suffers ${n} Strength 4 hits.`)
      spellHits(g, e, n, 4, 0, { label: 'Streams of Brackish Filth: ' })
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
const RENAME = { 'Soporific Musk': 'WAP Soporific Musk', 'Slashing Attack': 'WAP Slashing Attack', Daemonic: 'Daemonic Nature' }

registerArmy('daemons-of-chaos', {
  // Rename the rules the Old World engine would act on (see the head of this file).
  fieldUnit: (g, u) => {
    for (const r of [...(u.special || [])]) {
      const n = norm(r)
      const god = GODS.find(x => n === `Daemon of ${x}` || n === `Daemons of ${x}`)
      const to = god ? `Alignment of ${god}` : RENAME[n]
      if (to) { u.special.delete(r); u.special.add(to) }
    }
  },
  rulesOf: (g, u) => {
    const out = []
    const god = alignOf(u)
    // p.3 Daemonic
    if (isDaemonic(u)) out.push('Fear', 'Magical Attacks', 'Unbreakable', 'Daemonic Instability')
    // p.3 Daemonic Alignment (a rule the unit already lists, e.g. Bloodthirster's Magic Resistance (1), is not given twice)
    const give = (rule, base) => { if (!names(u).some(r => r === base || r.startsWith(base + ' ('))) out.push(rule) }
    if (god === 'Khorne') { give('Magic Resistance (1)', 'Magic Resistance'); give('Mighty Blow (1)', 'Mighty Blow') }
    if (god === 'Nurgle') give('Poisoned Attacks', 'Poisoned Attacks')
    if (god === 'Slaanesh') give('Armour Piercing (1)', 'Armour Piercing')
    // p.4 Summoned from Beyond
    if (has(u, 'Summoned from Beyond')) out.push('Ambushers')
    if (g && u.placed) {
      const friends = (g.units || []).filter(c => c !== u && c.side === u.side && isDC(c) && alive(c) && c.placed && near(g, u, c, 6))
      // p.28 Totem of Endless Bloodletting: Daemons of Khorne within 6" of a Blood Throne with a Bloodmaster: Frenzy
      if (god === 'Khorne' && friends.some(c => has(c, 'Totem of Endless Bloodletting'))) out.push('Frenzy')
      // p.48 Totem of Endless Pleasure: Daemons of Slaanesh within 6" of an Exalted Chariot: Always Strikes First
      if (god === 'Slaanesh' && friends.some(c => has(c, 'Totem of Endless Pleasure'))) out.push('Always Strikes First')
      // p.58 In Death There is Life: friendly units within 6" of Horticulous Slimux: Regeneration (6+)
      if (friends.some(c => has(c, 'In Death There is Life')) && !has(u, 'Regeneration')) out.push('Regeneration (6+)')
    }
    return out
  },
  wards: (g, u, ctx = {}) => {
    const out = []
    // p.3 Daemonic: Magical Ward (5+); Daemon of Tzeentch: Magical Ward (6+) (the 5+ is better, both listed as the book does)
    if (isDaemonic(u)) out.push({ value: 5, source: 'Daemonic, Magical Ward (5+) (WAP Daemons p.3)' })
    if (alignOf(u) === 'Tzeentch') out.push({ value: 6, source: 'Daemon of Tzeentch, Magical Ward (6+) (WAP Daemons p.3)' })
    // p.65 Daemonic Aura: Amon 'Chakai and friendly units within 6": Magical Ward +1 (max 3+) against non-magical Attacks
    if (g && isDaemonic(u) && (g.units || []).some(c => c.side === u.side && isDC(c) && has(c, 'Daemonic Aura') && alive(c) && (c === u || near(g, c, u, 6)))) {
      out.push({ value: daemonicAuraWard(5), nonMagical: true, source: "Daemonic Aura, Magical Ward +1 (WAP Daemons p.65)" })
    }
    // p.49 Swallow Energy
    if (has(u, 'Swallow Energy') && (ctx.strength ?? 0) > 3) out.push({ value: swallowEnergyWard(ctx.strength), source: 'Swallow Energy (WAP Daemons p.49)' })
    // p.64 Oracle of Eternity: 6+ invulnerable save; p.51 Shadow Form: Magical Ward (6+)
    if (has(u, 'Oracle of Eternity')) out.push({ value: 6, source: 'Oracle of Eternity, 6+ invulnerable (WAP Daemons p.64)' })
    if (has(u, 'Shadow Form')) out.push({ value: 6, source: 'Shadow Form, Magical Ward (6+) (WAP Daemons p.51)' })
    return out
  },
  // p.3 Daemonic Alignment: Hatred of the rival god's Daemons (first round of combat, as Hatred is)
  hates: (g, u, ctx) => { const god = alignOf(u); return !!god && alignOf(ctx.foe) === RIVAL[god] },
  // p.3 Daemonic Animosity
  leadership: (g, u) => animosityMod(g, u),
  // p.62 Mesmerising Lepidoptera: -1 To Hit for attacks against Dexcessa / Synessa (close combat; the shooting part needs a hook)
  toHitAgainst: (g, u) => (has(u, 'Mesmerising Lepidoptera') ? -1 : 0),
  // p.61 Regal Authority: friendly Daemons of Slaanesh within 18" of Syll'Esske re-roll 1s To Hit in close combat
  rerollHit1: (g, u) => !!g && alignOf(u) === 'Slaanesh' && (g.units || []).some(c => c.side === u.side && isDC(c) && has(c, 'Regal Authority') && alive(c) && (c === u || near(g, c, u, 18))),
  // p.36 Whirling Destroyers
  castModifier: (g, u) => (has(u, 'Whirling Destroyers') ? whirlingBonus((u.models || []).filter(m => m.wounds > 0 && /pink horror/i.test(m.name || '')).length) : 0),
  // p.49 Gift of Power
  magicPool: (g, u, ctx) => (ctx.kind === 'power' ? giftOfPower(g, ctx.side) : 0),
  turnStart: g => reignOfChaos(g, g.active),
  phaseStart: (g, u, ctx) => { if (ctx.phase === 'shooting') streams(g, g.active) }
})

// WAP Daemons p.3 (Daemonic Instability), called by combat.js through the 'instability' hook when a Daemonic unit loses a combat:
// a Break-style test (2D6 + points lost by against Leadership); each point failed is one Wound with no saves, to the unit first, then
// shared among joined characters. No double-6 wipe in WAP. Exported so another Daemonic army (Chaos Dwarfs) can register it too.
export function instabilityTest (game, u, ctx) {
  const chars = (u.joined || []).filter(alive)
  const ld = Math.max(0, ...(u.models || []).filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0))
  const d = rollDice(game.rng, 2)
  const wounds = instabilityWounds(d[0] + d[1], ld, ctx.diff || 0)
  say(game, wounds ? 'bad' : 'roll', `${u.name} - Daemonic Instability (WAP Daemons p.3): ${d.join('+')} + ${ctx.diff || 0} (lost by) against Leadership ${ld}: ${wounds} Wound${wounds === 1 ? '' : 's'}.`)
  if (wounds) {
    const unitW = (u.models || []).reduce((a, m) => a + Math.max(0, m.wounds), 0)
    const al = instabilityAllocate(wounds, unitW, chars)
    if (al.unit) applyWounds(game, u, al.unit, 'Daemonic Instability')
    chars.forEach((c, i) => { if (al.chars[i]) applyWounds(game, c, al.chars[i], 'Daemonic Instability') })
  }
  return true
}
const contact = (g, a, b) => !!g && alive(a) && a.placed && b.placed && near(g, a, b, 1.5)
const srcs = (g, u, rule, test) => (g?.units || []).filter(c => c.side !== u.side && isDC(c) && has(c, rule) && alive(c) && test(c))
registerArmy('daemons-of-chaos', {
  instability: instabilityTest,
  // p.43 Soporific Musk (-1 WS and I in base contact, not Slaanesh Daemons), p.25 Willing Prey (-1 WS), p.60 Aura of Slaanesh (-1 Ld in
  // base contact), Be'lakor's The Dark Master (-1 Ld within 12")
  enemyAura: (g, u) => {
    const out = []
    if (srcs(g, u, 'WAP Soporific Musk', c => contact(g, c, u)).length) { const m = muskPenalty(u); if (m.WS) out.push({ what: 'WS', mod: m.WS, source: 'Soporific Musk (WAP Daemons p.43)' }, { what: 'I', mod: m.I, source: 'Soporific Musk (WAP Daemons p.43)' }) }
    if (srcs(g, u, 'Willing Prey', c => contact(g, c, u)).length) { const m = nurgleWS(u); if (m) out.push({ what: 'WS', mod: m, source: 'Willing Prey (WAP Daemons p.25)' }) }
    if (srcs(g, u, 'Aura of Slaanesh', c => contact(g, c, u)).length) out.push({ what: 'Ld', mod: -1, source: 'Aura of Slaanesh (WAP Daemons)' })
    if (srcs(g, u, 'The Dark Master', c => c.placed && u.placed && near(g, c, u, 12)).length) out.push({ what: 'Ld', mod: -1, source: 'The Dark Master (WAP Daemons)' })
    return out
  },
  // Infernal Iron: Wizards within 12" of Skaarac -1 to cast (negative = hurts the caster)
  castPenalty: (g, u) => (g && u?.placed && (g.units || []).some(c => c.side !== u.side && isDC(c) && has(c, 'Infernal Iron') && alive(c) && c.placed && near(g, c, u, 12)) ? -1 : 0),
  // Dark Halo (Azazel) / Harmonic Alignment (Slaanesh Daemons within 6" of an Infernal Enrapturess): re-roll failed Magical Ward saves
  rerollSave: (g, u, ctx) => ctx?.kind === 'ward' && (has(u, 'Dark Halo') || (alignOf(u) === 'Slaanesh' && !!g && (g.units || []).some(c => c.side === u.side && isDC(c) && has(c, 'Harmonic Alignment') && alive(c) && (c === u || near(g, c, u, 6))))),
  // p.3 unaligned Daemons join only unaligned units
  joinCheck: (g, u, ctx) => (isDC(ctx.character) && isDC(ctx.host) && !unalignedMayJoin(ctx.character, ctx.host) ? ['Daemonic Alignment (WAP Daemons p.3): an unaligned Daemon may only join an unaligned unit.'] : [])
})

// WAP Daemons p.46 (Skull Cannon): "Skull cannons are cannons with the following profile: 12-48", Strength 10, Cumbersome,
// Flaming Attacks, Multiple Wounds (D6/D3)". Fired as the rulebook cannon (WAP Rulebook p.69-71), whose 12-48", S10, D6 then D3 match the print;
// Flaming Attacks set here (the profile is in the entry's rules, not its equipment line). A chariot, not a war machine, so it may move and fire (mobile), as the Steam Tank.
// WAP Daemons p.45 (Soul Grinder, Harvester Cannon): "allows the Soulgrinder to fire grapeshot (see Cannons)"; a misfire
// is a Wound with no saves instead of the chart. Grapeshot only (grapeOnly); not when an upgrade replaced the cannon.
const CANNON = { kind: 'cannon', min: 12, range: 48, S: 10, ap: 0, mw: 'D6', bounceMw: 'D3', misfireTable: 'powder', page: 69 }
registerArmy('daemons-of-chaos', {
  machineType: (g, u) => {
    if (u.army !== 'daemons-of-chaos') return []
    if (u.entryId === 'skull-cannon') return [{ type: 'skull cannon', spec: { ...CANNON, mobile: true, flaming: true, label: 'skull cannon', page: 'WAP Daemons p.46' } }]
    const replaced = (u.options || []).some(o => /warp gaze|baleful torrent|phlegm bombardment/i.test(String(o)))
    if (u.entryId === 'soul-grinder' && !replaced) return [{ type: 'harvester cannon', spec: { ...CANNON, mobile: true, grapeOnly: true, misfireWound: true, label: 'harvester cannon', page: 'WAP Daemons p.45' } }]
    // WAP Daemons p.45, the upgrades that replace it: Warp Gaze "follows the rules for bolt throwers"; Baleful Torrent "follows the
    // rules for fire throwers", a misfire a Wound with no saves; Phlegm Bombardment "a stone thrower with the profile below ...
    // 12-36", Strength 3, Cumbersome", a misfire a Wound with no saves (one Strength: no separate centre hit)
    if (u.entryId === 'soul-grinder' && replaced) {
      const o = (u.options || []).map(String).join(' ').toLowerCase()
      if (/warp gaze/.test(o)) return [{ type: 'warp gaze', spec: { ...WEAPON_TYPES['bolt thrower'], mobile: true, label: 'Warp Gaze', page: 'WAP Daemons p.45' } }]
      if (/baleful torrent/.test(o)) return [{ type: 'baleful torrent', spec: { ...WEAPON_TYPES['fire thrower'], mobile: true, misfireWound: true, label: 'Baleful Torrent', page: 'WAP Daemons p.45' } }]
      if (/phlegm bombardment/.test(o)) return [{ type: 'phlegm bombardment', spec: { ...WEAPON_TYPES['stone thrower'], range: 36, S: 3, holeS: 3, mw: null, cumbersome: true, mobile: true, misfireWound: true, label: 'Phlegm Bombardment', page: 'WAP Daemons p.45' } }]
    }
    return []
  }
})
