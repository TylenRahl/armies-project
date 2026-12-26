// Lizardmen army rules (WAP Lizardmen, sources/text/lizardmen.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf       -> Mage-Priest Palanquin (Inspiring Presence (6), Strider) p.11; Palanquin of Constellations (Strider) p.41;
//                    Sacred Duty p.23; Eternity Guardians p.35; Ultimate Bodyguard p.37; Master of Snakes p.39; Resilient p.38 (Immunity (Killing Blow));
//                    Thunderous Charge p.31 (Mighty Blow (1) when charging); Blood Frenzy (Frenzy while it lasts)
//   castModifier / dispelModifier -> Arcane Might +1 (p.11)
//   wards         -> Sacred Spawning of Vine City p.36, Magical Ward (5+) (Carnivore Rider)
//   hates         -> Toad Rage p.27 (Hatred against a unit with a blot toad marker)
//   testDice      -> Cold-blooded (3D6, drop the highest)
//   restrain      -> Predatory Fighter restraint penalty p.3 (engine-hooks round)
//   testDice      -> Cold-blooded for fear/panic/leadership (leadership.js reads this hook, not the old 'Cold Blooded' name)
// (Predatory Fighter's extra Attack on each 6 To Hit: wired in combat.js strikeInner.) NEEDS HOOK (pure functions written and tested, still unwired):
//   (predatoryExtraAttacks; extraAttacks adds a flat number and cannot see the dice), Blood Frenzy trigger (triggerBloodFrenzy;
//   no hook after unsaved wounds), (Primeval Roar threshold: read in combat.js), (Chameleon / Magical Storm are wired through toHitShotAgainst)
//   Sacred Spawning retaliation (sacredSpawningHit; no hook after a failed ward in combat), Master Predator line of sight,
//   Tide of Serpents (an extra WS 2 attack group, not automatic hits, so autoHits does not fit), Resilient re-roll (rerollWound
//   is only for the attacker's 1s; nothing forces a re-roll of a successful wound on the defender), Herald of Cosmic Events,
//   Mage-Lord of Sun City (one more power die per cast, not a pool die).
// Still manual: Telepathic Confabulation, Arcane Vassal, Skirmish Screen, Guardians placement, Drop Rocks (earlier-edition code still runs),
//   Toad Rage's extra Frenzy level, Salamander / Spineback weapons and handler loss, Mage-Lord of Sun City extra power die,
//   First Generation Spawning, Jungle Spirit, Master of Skies, Prophet of Snakelord, Eternity Warden's challenge re-rolls.
import { registerArmy } from './index.js'
import { spellHits } from '../spells.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r.toLowerCase() === n.toLowerCase() || r.toLowerCase().startsWith(n.toLowerCase() + ' ('))
const alive = u => !u?.status?.removed && (u?.models || []).some(m => m.wounds > 0)
const joinedAlive = u => (u?.joined || []).filter(alive)
// (counts player turns in the order they happen, whichever side went first)
const turnIndex = g => (g?.round ?? 0) * 2 + ((g?.active ?? 0) === (g?.first ?? 0) ? 0 : 1)

// Toad: the three Toad entries of the book.
const TOAD = ['toad-mage-priest', 'sun-mage-lord', 'ancient-mage-lord']
export const isSlann = u => TOAD.includes(u?.entryId) || has(u, 'Mage-Priest Palanquin') || has(u, 'Arcane Might')

// WAP Lizardmen p.3 (Predatory Fighter): a natural 6 to hit in close combat gives one more Attack (to hit and wound as normal);
// those extra attacks never make further ones. `threshold` is 6, or 5 under a Primeval Roar. Returns how many extra attacks.
export const predatoryExtraAttacks = (hitDice, threshold = 6) => hitDice.filter(d => d >= threshold).length
// WAP Lizardmen p.3 (Predatory Fighter): a unit with it restraining pursuit suffers a Leadership modifier equal to the margin it
// won the combat by, like a Frenzied unit.
export const predatoryRestraintMod = (u, wonBy) => (has(u, 'Predatory Fighter') || joinedAlive(u).some(c => has(c, 'Predatory Fighter')) ? -Math.abs(wonBy) : 0)

// WAP Lizardmen p.3 (Blood Frenzy): after inflicting one or more unsaved Wounds the unit is Frenzied until the end of the next turn.
// Stored as the last turn index it applies to (a turn index counts player turns).
export function triggerBloodFrenzy (game, u, unsavedWounds) {
  if (!has(u, 'Blood Frenzy') || !(unsavedWounds > 0)) return false
  u.status = u.status || {}; u.status.bloodFrenzyUntil = turnIndex(game) + 1
  return true
}
export const bloodFrenzied = (game, u) => (u.status?.bloodFrenzyUntil ?? -1) >= turnIndex(game)

// WAP Lizardmen p.3 (Chameleon) and p.33 (Feathered Serpent, Magical Storm): -1 to hit for models shooting at the unit. Returns the dice modifier.
export const missileHitPenaltyAgainst = u => (has(u, 'Chameleon') || has(u, 'Magical Storm') ? -1 : 0)
// (wired through the toHitShotAgainst hook, run for the target's army)

// WAP Lizardmen p.32 (Cave Drake, Primeval Roar): once per battle, at the start of a friendly Close Combat phase, friendly units within
// 12" with Predatory Fighter gain the extra Attack on 5+ until the end of the phase.
export function primevalRoar (game, u, distanceBetween) {
  if (!has(u, 'Primeval Roar') || u.status?.roared || u.status?.fleeing || !alive(u)) return []
  u.status = u.status || {}; u.status.roared = true
  const hit = (game.units || []).filter(f => f.side === u.side && alive(f) && f.placed && (f === u || distanceBetween(u, f) <= 12))
  for (const f of hit) { f.status = f.status || {}; f.status.roarPhase = `${game.round}:${game.active}` }
  return hit
}
export const canRoar = (game, u) => has(u, 'Primeval Roar') && alive(u) && u.side === game.active && !u.status?.roared && !u.status?.fleeing
export const predatoryThreshold = (game, u) => (u.status?.roarPhase === `${game?.round}:${game?.active}` ? 5 : 6)

// WAP Lizardmen p.36 (Carnivore Rider, Sacred Spawning of Vine City): wounded in close combat and the Magical Ward failed -> whoever struck the
// blow suffers an automatic Strength 5 hit. Returns the hit to apply, or null.
export const sacredSpawningHit = (u, wardPassed) => (has(u, 'Sacred Spawning of Vine City') && !wardPassed ? { s: 5, ap: 0, auto: true } : null)

// WAP Lizardmen p.42 (Lone Stalker, Master Predator): if he stood still last Movement phase, enemies beyond 6" cannot draw line of sight to him.
export const hiddenFrom = (u, dist) => has(u, 'Master Predator') && !!u.status?.stationary && dist > 6

// WAP Lizardmen p.39 (Serpent Prophet, Tide of Serpents): an extra D6 attacks at Initiative 1, WS 2, S 2, Poisoned Attacks.
export const tideOfSerpents = d6 => ({ label: 'Tide of Serpents', attacks: d6, n: 1, init: 1, ws: 2, s: 2, rules: ['Poisoned Attacks'] })

// WAP Lizardmen p.38 (Albino Champion, Resilient): every successful To Wound roll against him must be re-rolled.
export const mustRerollWound = u => has(u, 'Resilient')

// WAP Lizardmen p.41 (Star Seer, Herald of Cosmic Events): D6 at the start of the Magic phase; 2-6 = friendly Wizards within 12" re-roll
// power dice showing 1; 1 = they re-roll power dice showing 6.
export const cosmicEvent = d6 => (d6 >= 2 ? { reroll: 1 } : { reroll: 6 })

const isSwarm = u => has(u, 'Unstable') || /swarm/i.test(u?.name || '')
const hasGuardians = u => has(u, 'Guardians') || has(u, 'Sacred Duty')

export function lizardRulesOf (u, joined) {
  const out = []
  const j = (joined || []).filter(alive)
  const all = [u, ...j]
  if (has(u, 'Mage-Priest Palanquin')) out.push('Inspiring Presence (6)', 'Strider') // p.11
  if (has(u, 'Palanquin of Constellations') || has(u, 'The Palanquin of Constellations')) out.push('Strider')
  // p.23 Sacred Duty: Temple Guard in a unit joined by a Toad have Immunity (Psychology)
  if (has(u, 'Sacred Duty') && j.some(isSlann)) out.push('Immunity (Psychology)')
  // Eternity Guardians (Ancient Mage-Lord joins Temple Guard): the whole unit gains Unbreakable
  if (hasGuardians(u) && j.some(c => has(c, 'Eternity Guardians'))) out.push('Unbreakable')
  // Ultimate Bodyguard: Eternity Warden in a unit with both a Toad and Temple Guard: all models Unbreakable
  if (all.some(c => has(c, 'Ultimate Bodyguard')) && all.some(isSlann) && all.some(hasGuardians)) out.push('Unbreakable')
  // Master of Snakes: Serpent Prophet leading a Jungle Swarm: Unbreakable
  if (isSwarm(u) && j.some(c => has(c, 'Master of Snakes'))) out.push('Unbreakable')
  if (has(u, 'Resilient')) out.push('Immunity (Killing Blow)')
  if (has(u, 'Thunderous Charge') && u.status?.charged) out.push('Mighty Blow (1)')
  if (u.status && bloodFrenzied(null, u) && !has(u, 'Frenzy')) out.push('Frenzy')
  return out
}

// Cold-blooded (named in WAP Lizardmen p.11 etc.; its text is the core rulebook's, not in the army book): Fear / Panic / Terror / Leadership tests roll 3D6 and drop the highest; the whole unit including its characters must have it.
export const coldBlooded = u => [u, ...joinedAlive(u)].every(c => has(c, 'Cold-blooded'))

registerArmy('lizardmen', {
  rulesOf: (g, u, ctx) => lizardRulesOf(u, ctx.joined || u.joined),
  toHitShotAgainst: (g, u) => missileHitPenaltyAgainst(u), // p.3 Chameleon, p.33 Magical Storm: -1 to be hit by missiles, whoever shoots
  castModifier: (g, u) => (has(u, 'Arcane Might') ? 1 : 0), // p.11 Arcane Might
  dispelModifier: (g, u) => (has(u, 'Arcane Might') ? 1 : 0),
  testDice: (g, u) => coldBlooded(u),
  // p.3 Predatory Fighter: restraining pursuit costs a Leadership modifier equal to the margin won by, like Frenzy. The engine
  // already applies that for a unit that has Frenzy (incl. Blood Frenzy), so only add it when the unit is not Frenzied.
  restrain: (g, u, ctx) => (ctx.stage === 'restrain' && !has(u, 'Frenzy') && !bloodFrenzied(g, u)
    ? [{ ld: predatoryRestraintMod(u, Math.abs(ctx.diff || 0)) }] : []),
  hates: (g, u, ctx) => has(u, 'Toad Rage') && !!ctx.foe?.status?.blotToad, // Toad Rage
  wards: (g, u) => (has(u, 'Sacred Spawning of Vine City') || u.entryId === 'carnivore-rider'
    ? [{ value: 5, source: 'Sacred Spawning of Vine City, Magical Ward (5+) (WAP Lizardmen p.36)' }] : [])
})

// WAP Lizardmen p.36 (Sacred Spawning of Vine City) via the woundTaken hook: a wound that got past the Magical Ward in close combat
// makes whoever struck it suffer an automatic Strength 5 hit (one per wound lost).
registerArmy('lizardmen', {
  woundTaken: (g, u, ctx) => {
    if (!(has(u, 'Sacred Spawning of Vine City') || u.entryId === 'carnivore-rider') || ctx?.phase !== 'combat' || !ctx.attacker || ctx.attacker.status?.removed) return
    const hit = sacredSpawningHit(u, false)
    spellHits(g, ctx.attacker, ctx.n, hit.s, hit.ap, { label: 'Sacred Spawning of Vine City (WAP Lizardmen p.36): ', nonMagical: true })
  }
})
