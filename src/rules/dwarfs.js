// The Dwarfen Mountain Holds' own rules (Forces of Fantasy, Dwarfen Mountain Holds; special-rules__*.md).

import { slashingAttack } from './daemons.js'
import { dropRocks } from './lizardmen.js'
import { say } from './game.js'
import { hasRule, distanceBetween, isDead, alive, corners, centre } from './units.js'
import { rollDice, scatterDie } from './dice.js'
import { polysOverlap } from './geometry.js'
import { spellHits, templateHits } from './spells.js'
import { applyWounds } from './damage.js'

const live = c => !c.status?.removed && !isDead(c)

// tow: special-rules__resolute.md — -1 to a Flee or Pursuit roll (to a minimum of 1)
// WAP Dwarfs p.4 (Resolute): in the 9th-edition book it affects Break tests only, never Flee/Pursuit, so the known world flee reduction is off.
export const resolute = (u, total) => total

// Ward saves (damage.js saveFor):
// tow: special-rules__runes-of-protection.md — 6+ against non-magical attacks
// tow: special-rules__runes-of-warding.md — 5+ against Flaming Attacks
// tow: special-rules__ancestral-shield.md — the Rune Anvil and its Anvil Guard, 5+ against any wounds
export function dwarfWards (u) {
  const out = []
  if (hasRule(u, 'Runes of Protection')) out.push({ value: 6, nonMagical: true, source: 'Runes of Protection' })
  if (hasRule(u, 'Runes of Warding')) out.push({ value: 7, flaming: 5, source: 'Runes of Warding' })
  if (hasRule(u, 'Ancestral Shield')) out.push({ value: 5, source: 'Ancestral Shield' })
  return out
}

// Rules a character gives the unit it joins (units.js rulesOf):
// tow: special-rules__ancestral-grudge.md — Hatred (enemy characters), to Longbeards or Hammerers it joins
// tow: special-rules__forgefire.md — Armour Bane (2) and Flaming Attacks to any unit it joins
// tow: special-rules__king-of-the-slayer-hold.md — Hammerers joined by Slayer King: Immune to Psychology, Unbreakable
export function dwarfJoinedRules (u, joined = []) {
  const out = []
  const js = joined.filter(live)
  if (u.special?.has('Ancestral Grudge')) out.push('Hatred (enemy characters)')
  // tow: special-rules__the-grudgestone.md, grudgelore.md: once set, High King and his unit are Unbreakable, and
  // their Hatred (Orcs & Goblins) becomes Hatred (all enemies)
  if ([u, ...js].some(c => c.status?.grudgestone)) out.push('Unbreakable', 'Hatred (all enemies)')
  if (/^(long-beards|hammerers)/.test(u.entryId || '') && js.some(c => c.special.has('Ancestral Grudge'))) out.push('Hatred (enemy characters)')
  if (js.some(c => c.special.has('Forgefire'))) out.push('Armour Bane (2)', 'Flaming Attacks')
  // tow: magic-item__rune-of-passage.md: any unit joined by the bearer has Move Through Cover
  if (js.some(c => (c.items || []).includes('rune-of-passage'))) out.push('Move Through Cover')
  if (/^hammerers/.test(u.entryId || '') && js.some(c => c.special.has('King of the Slayer Hold'))) out.push('Immune to Psychology', 'Unbreakable')
  return out
}

// tow: special-rules__starmetal-armour.md — re-roll natural 1s on an Armour Save roll (damage.js itemSaveRerolls)
// WAP Dwarfs p.4: Starmetal Armour is +1 to armour saves (armies/dwarfs.js save hook), not the known world re-roll of 1s.
export const gromrilArmour = u => false
// tow: special-rules__starmetal-weapons.md — a single ordinary hand weapon has AP -1 (not two hand weapons, any other
// weapon, or a runic one) (damage.js meleeWeaponOf)
export const gromrilWeapons = u => hasRule(u, 'Starmetal Weapons')

// tow: special-rules__dwarf-crafted.md — no -1 To Hit when it Stands & Shoots (shooting.js)
export const dwarfCrafted = u => hasRule(u, 'Dwarf Crafted')

// tow: special-rules__venerable.md — friendly units within 6" of a not-fleeing Longbeards unit re-roll a failed Panic
// test (leadership.js)
export const venerableNear = (game, u) => game.units.some(v => v.side === u.side && v !== u && v.placed && live(v) && !v.status.fleeing && hasRule(v, 'Venerable') && distanceBetween(v, u) <= 6)

// tow: special-rules__stoic-defenders.md — in a turn it was charged, +1 Initiative and +1 Attacks (combat.js)
export const stoicDefender = (game, u) => hasRule(u, 'Stoic Defenders') && u.status.wasCharged === `${game.round}:${game.active}`

// tow: special-rules__slayer-of-daemons.md, slayer-of-dragons.md, whirlwind-of-death.md — a roll To Wound of 4+
// always succeeds; the Slayers' unsaved wounds have Multiple Wounds (D3) against behemoths (and Warp-spawned, the
// Daemon Slayer's)
// (and special-rules__slayer.md: the Slayers, Slayer King)
// WAP Dwarfs p.3 (Slayer): Slayers always wound on 4+ in close combat; Giant Slayer: Multiple Wounds (D3) against Monstrous
// Infantry/Beasts/Cavalry; Dragon Slayer adds Monstrous Creatures and Monsters; Daemon Slayer includes Dragon Slayer.
const forms = u => ({ daemon: hasRule(u, 'Daemon Slayer') && !/dragon-slayer/.test(u.entryId || ''), dragon: hasRule(u, 'Dragon Slayer') || (/daemon-slayer/.test(u.entryId || '')), giant: hasRule(u, 'Giant Slayer') })
export const woundsOnFour = u => hasRule(u, 'Slayer') || hasRule(u, 'Giant Slayer') || hasRule(u, 'Dragon Slayer') || hasRule(u, 'Daemon Slayer')
export function slayerMultiple (a, b) {
  const f = forms(a); const t = (b.troopType || []).join(' ')
  if ((f.giant || f.dragon || f.daemon) && /Monstrous (Infantry|Beast|Cavalry)/.test(t)) return true
  return (f.dragon || f.daemon) && /Monstrous Creature|Monster/.test(t)
}
// WAP Dwarfs p.3 (Deathblow): one Attack back, made by the armies/dwarfs.js deathblow hook; the known world S3 hits are off.
export const deathblows = () => 0

// tow: special-rules__fight-me.md — issues and accepts challenges as a character
// tow: special-rules__royal-guard.md — so do Hammerers joined by a King or Thane
// ('"Fight Me!" (Giant Slayers only)': a unit of Slayers with Giant Slayers among it)
export const fightsLikeCharacter = u => ([...(u.special || [])].some(r => /Fight Me!/.test(r)) && ((u.options || []).some(o => /Giant Slayer/.test(o)) || u.models.some(m => /Giant Slayer/.test(m.name)))) || (/^hammerers/.test(u.entryId || '') && (u.joined || []).some(c => live(c) && /^(king|thane|high[ -]king-ullekson|slayer-king)$/.test(c.entryId || '')))

// tow: special-rules__stand-back-chief.md — not a target for enemy shooting or spells within 3" of a friendly war machine
export const standsBack = (game, c) => (hasRule(c, 'Stand Back Chief') || hasRule(c, '"Stand Back Chief"')) && !c.status.joinedTo && game.units.some(m => m.side === c.side && m !== c && m.placed && live(m) && /war machine/i.test((m.troopType || []).join(' ') + ' ' + m.category) && distanceBetween(m, c) <= 3)

// tow: special-rules__first-to-the-fray.md — maximum charge range +3", and +D3 to the Charge roll
export const firstToTheFray = u => hasRule(u, 'First to the Fray')

// tow: special-rules__doomseeker.md — slain, worth no Victory Points; alive at the end, its foe wins its points again
export const isDoomseeker = u => hasRule(u, 'Doomseeker')

// tow: special-rules__artillery-master.md, range-finding-optics.md — once a turn in the Shooting phase, not fleeing or
// engaged: a friendly Quarrellers, Thunderers or Dwarf war machine within Command range re-rolls natural 1s To Hit or a
// single Artillery dice (warMachines.js, shooting.js). Returns the character, or null.
export function artilleryMaster (game, u, commandRange) {
  if (!/^(quarrellers|thunderers)/.test(u.entryId || '') && !/war machine/i.test((u.troopType || []).join(' ') + ' ' + u.category)) return null
  const key = `${game.round}:${game.active}`
  return game.units.find(e => e.side === u.side && e.placed && live(e) && (hasRule(e, 'Artillery Master') || hasRule(e, 'Range Finding Optics')) && !e.status.fleeing && !e.status.engaged && e.status.artilleryMasterTurn !== key && distanceBetween(e, u) <= commandRange(e)) || null
}
export const useArtilleryMaster = (game, e) => { e.status.artilleryMasterTurn = `${game.round}:${game.active}` }
// (Range-finding Optics: Guild Engineer and his unit, no -1 for Long Range)
export const opticsLongRange = u => hasRule(u, 'Range Finding Optics') || (u.joined || []).some(c => live(c) && hasRule(c, 'Range Finding Optics'))

// tow: special-rules__entrenchment.md, prepared-positions.md — at deployment, a war machine for each Engineer (and
// Guild Engineer's: one war machine and one unit of Quarrellers or Thunderers) is Entrenched: partial cover and defending a
// low linear obstacle, until it moves. (The game entrenches the first ones deployed: a guess at the player's choice.)
export function entrench (game, side) {
  const us = game.units.filter(u => u.side === side && u.placed && live(u))
  const machines = us.filter(u => /war machine/i.test((u.troopType || []).join(' ')) && !(u.troopType || []).includes('Character'))
  const shooters = us.filter(u => /^(quarrellers|thunderers)/.test(u.entryId || ''))
  let m = us.filter(c => hasRule(c, 'Entrenchment') || hasRule(c, 'Prepared Positions')).length
  let s = us.filter(c => hasRule(c, 'Prepared Positions')).length
  for (const u of machines) if (m > 0 && !u.status.entrenched) { u.status.entrenched = true; m--; say(game, '', `${u.name} is Entrenched: partial cover, and it defends a low linear obstacle until it moves.`) }
  for (const u of shooters) if (s > 0 && !u.status.entrenched) { u.status.entrenched = true; s--; say(game, '', `${u.name} is Entrenched (Prepared Positions): partial cover, and it defends a low linear obstacle until it moves.`) }
}

// tow: special-rules__dive-bomb.md — once a game, Rotor Craft flying over an enemy unit not engaged in combat in the
// Remaining Moves sub-phase: D6 Strength 3 hits, AP -1, for each model that flew over it; each natural 1 rolled for
// the hits is a misfire, and the Rotor Craft lose a single Wound instead.
// tow: special-rules__bombing-run.md — a Rotor Bomber over such a unit: a roll on the Bombing Run table.
// (Made against the first enemy unit flown over, every model counted: a guess at the player's choice.)
export function bombsAway (game, u, path) {
  if (game.sub !== 'remaining' || u.status.removed) return
  const dive = hasRule(u, 'Dive Bomb') && !u.status.diveBombed
  const run = hasRule(u, 'Bombing Run')
  // tow: special-rules__wake-of-fire.md (a Fire Phoenix): D6 S4 AP -1 Flaming hits on the unit flown over
  const wake = hasRule(u, 'Wake of Fire')
  // tow: special-rules__spectral-reapers.md: Hexwraiths flying over an enemy unit not engaged (vampires.js)
  const reap = hasRule(u, 'Spectral Reapers')
  // (special-rules__drop-rocks.md: Glider Riders, once a game — lizardmen.js)
  const rocks = hasRule(u, 'Drop Rocks') && !u.status.rocksDropped
  // (special-rules__slashing-attack.md: Screamers — daemons.js)
  const slash = hasRule(u, 'Slashing Attack')
  if (!dive && !run && !wake && !reap && !rocks && !slash) return
  const under = game.units.find(o => o.side !== u.side && o.placed && live(o) && !o.status.engaged && !o.status.fleeing && path.some(snap => { const was = { pos: u.pos, facing: u.facing }; u.pos = snap.pos; u.facing = snap.facing; const hit = polysOverlap(corners(u), corners(o), 0); Object.assign(u, was); return hit }))
  if (!under) return
  if (rocks && dropRocks(game, u, under, spellHits)) return
  if (slash) { slashingAttack(game, u, under, spellHits); return }
  if (reap) { const n = u.models.filter(m => m.wounds > 0).length; say(game, 'roll', `${u.name} sweep over ${under.name} — SPECTRAL REAPERS: ${n} Strength 4 hit${n === 1 ? '' : 's'}, no armour save, Flaming and Magical (each model that moved over it).`); spellHits(game, under, n, 4, 0, { flaming: true, noArmour: true, label: 'Spectral Reapers: ' }); return }
  if (wake) { const n = rollDice(game.rng, 1)[0]; say(game, 'roll', `${u.name} trails a WAKE OF FIRE over ${under.name}: D6 = ${n} Strength 4 hits, AP -1, Flaming.`); spellHits(game, under, n, 4, -1, { flaming: true, nonMagical: true, label: 'Wake of Fire: ' }); return }
  if (dive) {
    u.status.diveBombed = true
    const n = alive(u).length
    const dice = rollDice(game.rng, n)
    const ones = dice.filter(d => d === 1).length
    const hits = dice.filter(d => d !== 1).reduce((a, b) => a + b, 0)
    say(game, 'roll', `${u.name} DIVE BOMBS ${under.name} (once a game): D6 for each of ${n} Rotor Craft${n === 1 ? '' : 's'} [${dice.join(' ')}] — ${hits} Strength 3 hits, AP -1${ones ? `; ${ones} misfire${ones === 1 ? '' : 's'}: ${u.name} loses ${ones} Wound${ones === 1 ? '' : 's'}` : ''}.`)
    if (hits) spellHits(game, under, hits, 3, -1, { label: 'Dive Bomb: ', nonMagical: true })
    if (ones) applyWounds(game, u, ones, 'its own bombs')
    return
  }
  const r = rollDice(game.rng, 1)[0]
  if (r === 1) { say(game, 'roll', `${u.name}'s Bombing Run over ${under.name}: ${r} — PREMATURE DETONATION, it loses a single Wound.`); applyWounds(game, u, 1, 'a premature detonation'); return }
  if (r === 2) { say(game, 'roll', `${u.name}'s Bombing Run over ${under.name}: ${r} — a DUD lands on a head: ${under.name} loses a single Wound.`); applyWounds(game, under, 1, 'a dud bomb'); return }
  const templates = r <= 4 ? [2.5] : [1.5, 1.5]
  say(game, 'roll', `${u.name}'s Bombing Run over ${under.name}: ${r} — ${r <= 4 ? 'DIRECT HIT: a 5" template' : 'BOMBS AWAY: two 3" templates'} over its centre, each scattering D6".`)
  for (const rad of templates) {
    const s = scatterDie(game.rng)
    const d = rollDice(game.rng, 1)[0]
    const c = centre(under)
    const a = s.hit ? null : (s.angle - 90) * Math.PI / 180
    const at = a == null ? c : { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }
    say(game, 'roll', `Scatter: ${s.hit ? 'HIT — it stays over the centre' : `arrow ${s.angle}°, ${d}"`}.`)
    templateHits(game, at, rad, 4, -1, { label: 'Bombing Run: ', nonMagical: true })
  }
}

// tow: special-rules__the-grudgestone.md — in any Start of Turn sub-phase High King may set the Grudgestone: from then
// on he and his unit are Unbreakable and pass Panic tests, cannot Flee as a charge reaction, and move only to Give
// Ground, follow up or reform (movement.js, charge.js, shooting.js)
export const canSetGrudgestone = (game, c) => game.sub === 'start' && c.side === game.active && c.placed && live(c) && hasRule(c, 'Grudgelore') && !c.status.grudgestone
export function setGrudgestone (game, c) {
  c.status.grudgestone = true
  say(game, 'good', `${c.name} sets the GRUDGESTONE: he and his unit are Unbreakable, pass their Panic tests and hate all enemies — and will not move from this spot.`)
}
export const grudgeBound = u => [u, ...(u.joined || []).filter(live)].some(c => c.status?.grudgestone)
