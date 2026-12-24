// The Winds of Magic, casting, dispelling and miscasts: pure functions with no game state and no log.
// Every die goes through the seeded rng passed in (never Math.random). Each function returns what was rolled
// and what was needed, so the caller can print it. Page numbers are the WAP Rulebook (sources/text/rulebook.txt).
import { rollDice } from './dice.js'

const sum = a => a.reduce((x, y) => x + y, 0)

// ---- the Winds of Magic (WAP Rulebook p.20) ----

// p.20: 2D6 at 2000 points, plus 2D6 for each further 2000 points (4000 pts = 4D6, 6000 pts = 6D6).
export const windsDiceCount = points => 2 * (1 + Math.max(0, Math.floor((points - 2000) / 2000)))

// p.20 (Roll for the Winds of Magic, The Power Pool, The Dispel Pool): power pool = the total rolled; dispel pool =
// the top half of the dice (2D6: the highest one; 4D6 showing 2,3,5,6: 5+6 = 11).
export function rollWinds (rng, points = 2000) {
  const n = windsDiceCount(points)
  const dice = rollDice(rng, n)
  const top = [...dice].sort((a, b) => b - a).slice(0, n / 2)
  return { dice, power: sum(dice), dispel: sum(top) }
}

// p.20 (Channeling Power Dice): a D6 per Wizard level; each 5 or 6 adds one power die to the pool.
// Fleeing and absent Wizards do not channel (the caller passes only those that can).
export function channelPower (rng, levels) {
  const dice = rollDice(rng, levels)
  return { dice, extra: dice.filter(d => d >= 5).length }
}

// p.20 (Channeling Dispel Dice): a D6 per Wizard level; each 6 adds one dispel die.
export function channelDispel (rng, levels) {
  const dice = rollDice(rng, levels)
  return { dice, extra: dice.filter(d => d === 6).length }
}

// ---- Wizard levels and bonuses ----

// p.21 (Choose Number of Power Dice): a Wizard uses at most Wizard level + 2 dice on a spell (at least 1).
export const maxCastDice = level => level + 2

// p.22 (Casting Bonuses) and p.23 (Dispel Bonuses): the Wizard's own bonus is half its level, rounded up
// (levels 1-2 give +1, levels 3-4 give +2). No attempt may have more than +5 in total.
export const levelBonus = level => Math.ceil(level / 2)
export const BONUS_CAP = 5
export const cappedBonus = (level, others = 0) => Math.min(BONUS_CAP, levelBonus(level) + others)

// p.19 (Choosing Spells table): Wizard level 1 chooses from spell levels 1-3, level 2 from 1-4, level 3 from 1-5,
// level 4 from 1-6. p.19 (Spells): a Wizard knows a number of spells equal to its level.
export const maxSpellLevel = level => Math.min(6, level + 2)
// p.20 (Signature Spells): the signature spell is known on top of the chosen spells.
export const spellsKnownCount = level => level

// ---- Casting (WAP Rulebook p.21-22) ----

// Roll `n` power dice (p.22: the chosen dice are rolled and added together). Ultimate Power (p.22): every natural 6
// among the dice you chose adds one free die (the free dice are not taken from the pool and their 6s add nothing).
// Miscast (p.22): two or more unmodified 1s on ANY of the dice rolled, free dice included.
// Not Enough Power (p.22): the natural total of the dice chosen being 1 or 2 is always a failure and breaks the
// Wizard's concentration (no more casting this phase).
// `bonus` is the casting bonus, capped at +5 here. `need` is the casting value to equal or beat.
export function castRoll (rng, { n, bonus = 0, need, ultimate = true }) {
  const dice = rollDice(rng, n)
  const free = ultimate ? rollDice(rng, dice.filter(d => d === 6).length) : []
  const all = [...dice, ...free]
  const natural = sum(dice)
  const b = Math.min(BONUS_CAP, bonus)
  const total = sum(all) + b
  const ones = all.filter(d => d === 1).length
  const notEnough = natural < 3
  return {
    dice, free, total, bonus: b, need, natural,
    diceUsed: all.length, // p.22 (miscast table): free dice count as dice used
    notEnough, brokenConcentration: notEnough,
    miscast: ones >= 2,
    success: !notEnough && total >= need
  }
}

// ---- Dispelling (WAP Rulebook p.23) ----

// p.23: a dispel needs the dispel total (dice + dispel bonus, capped at +5) to equal or beat the casting result.
// Not Enough Power and Ultimate Power work as for casting; a failed dispel with a natural total of 1 or 2 stops
// that Wizard dispelling for the rest of the phase (the army still can). No upper limit on dispel dice.
export function dispelRoll (rng, { n, bonus = 0, need }) {
  const dice = rollDice(rng, n)
  const free = rollDice(rng, dice.filter(d => d === 6).length)
  const natural = sum(dice)
  const b = Math.min(BONUS_CAP, bonus)
  const total = sum([...dice, ...free]) + b
  const notEnough = natural < 3
  return { dice, free, total, bonus: b, need, natural, notEnough, brokenConcentration: notEnough, success: !notEnough && total >= need }
}

// p.24 (Remains In Play Spells): a later dispel needs the spell's basic (unboosted) casting value, not the old result.
export const remainsInPlayDispelNeed = spell => spell.castingValue

// ---- Bound spells (WAP Rulebook p.24) ----

// p.24 (Casting Bound Spells): cast with power pool dice (the model need not be a Wizard); the casting value is the
// bound spell's power level; no casting bonuses (not even the Wizard's own). From a magic item (not innate) one free
// die is added; at least one pool die, at most three dice including the free one.
export function boundDiceLimits (fromItem) { return { min: 1, maxPool: fromItem ? 2 : 3, free: fromItem ? 1 : 0 } }
export function boundRoll (rng, { n, fromItem = false, powerLevel }) {
  const lim = boundDiceLimits(fromItem)
  const poolDice = Math.max(lim.min, Math.min(n, lim.maxPool))
  const r = castRoll(rng, { n: poolDice + lim.free, bonus: 0, need: powerLevel })
  // p.24: failing a bound spell does not break concentration
  return { ...r, poolDice, brokenConcentration: false }
}
// p.24 (Miscasts, bound spells): an item crumbles to dust (no Miscast table); an innate one just cannot cast more
// bound spells this phase.
export const boundMiscast = fromItem => fromItem ? { item: 'destroyed' } : { noMoreBound: true }

// ---- Miscast table (WAP Rulebook p.22-23) ----

// p.22-23: roll a D6 and add the number of dice used to cast (free dice included). The extracted page text puts
// the table's result bodies out of order; the reading used here:
//   2-3  Loss of Power  (body "cannot attempt to cast further spells this phase" follows the "2-3" label)
//   4    Power Drain, 5 Magical Feedback, 6 Lost Concentration (the three bodies that follow in that order)
//   7 Detonation, 8 Amnesia, 9 Calamitous Detonation, 10 Daemonic Possession, 11 Dimensional Cascade, 12+ Damned By Chaos
export function miscastResult (d6, diceUsed) {
  const t = d6 + diceUsed
  const rows = [
    [3, 'loss-of-power', 'Loss of Power: the Wizard cannot attempt to cast further spells this phase.'],
    [4, 'power-drain', 'Power Drain: the casting player loses D3 dice from the power pool.'],
    [5, 'magical-feedback', 'Magical Feedback: the Wizard and every friendly model within 12" that can channel or dispel suffer a Strength 4 hit; the Wizard cannot cast further spells this phase.'],
    [6, 'lost-concentration', 'Lost Concentration: the opponent may cast one of their spells of the same casting value or less, automatically cast, which you may dispel with power dice.'],
    [7, 'detonation', 'Detonation: the Wizard and all models in base contact with it suffer a Strength 10 hit.'],
    [8, 'amnesia', 'Amnesia: the Wizard forgets the spell and cannot cast it again this battle.'],
    [9, 'calamitous-detonation', 'Calamitous Detonation: small round template over the Wizard, every model under it suffers a Strength 10 hit (no Look Out, Sir!).'],
    [10, 'daemonic-possession', 'Daemonic Possession: the Wizard suffers a Strength 10 hit and loses a Wizard level and its highest-level spell.'],
    [11, 'dimensional-cascade', 'Dimensional Cascade: large round template over the Wizard, every model under it suffers a Strength 10 hit (no Look Out, Sir!).']
  ]
  const row = rows.find(r => t <= r[0])
  return row ? { total: t, kind: row[1], text: row[2] } : { total: t, kind: 'damned-by-chaos', text: 'Damned By Chaos: the Wizard is annihilated and removed as a casualty, whatever protection it has.' }
}

// ---- Spell types and their targeting rules (WAP Rulebook p.21-22) ----
// Each type: who may be targeted, whether the target must lie in the Wizard's forward arc, whether line of sight is
// needed, whether an engaged unit may be targeted, and whether a Wizard in close combat may cast it.
export const SPELL_TYPES = {
  'direct damage': { target: 'enemy', arc: true, los: false, engagedTarget: false, casterEngaged: true },
  'magic missile': { target: 'enemy', arc: true, los: true, engagedTarget: false, casterEngaged: false, autoHit: true },
  augment: { target: 'friend', arc: false, los: false, engagedTarget: true, casterEngaged: true },
  hex: { target: 'enemy', arc: false, los: false, engagedTarget: true, casterEngaged: true },
  // vortex: no target; placed in the caster's front arc, touching the caster, nothing friendly or engaged under it
  'magical vortex': { target: null, arc: true, los: false, engagedTarget: false, casterEngaged: true, remainsInPlay: true }
}
// p.21: "Wizards cannot cast magic missiles if they are engaged in close combat" is the only casterEngaged limit stated;
// the others carry no such restriction on the page.
export function typeRules (type) { return SPELL_TYPES[String(type || '').toLowerCase()] || null }
