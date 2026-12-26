// Ratmen army rules (WAP Ratmen, sources/text/ratmen.txt). Reaches the engine only through the registry (armies/index.js).
// Mechanical here: Strength in Numbers (leadership), Scurry Away (flee), Altar of the Horned Rat / Plague Disciples (rulesOf Stubborn),
// The Death Frenzy (rulesOf Frenzy + leadership), Foster Competition, Attack-attack (re-rolls), Warp Fleas / Aura of Pestilence (toHitAgainst),
// Blessing of the Horned Rat (wards), Death Wheel/Doom-flayer helpers.
// Already in the engine from the known world file (ratmen.js, kept): Verminous Valour (combat.js), Weapon Team Ld, screened teams.
// Still manual (logged text for the players): see the end of this file.
import { registerArmy } from './index.js'
import { unitStrength } from '../troops.js'
import { distanceBetween } from '../units.js'
import { monsterHooks } from './skavenMonsters.js'
import { machineType, misfireHook, fireHook } from './skavenMachines.js'
import { say } from '../game.js'
import './skavenRules.js'

const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const near = (game, u, test, range) => (game?.units || []).filter(o => o !== u && o.placed && live(o) && o.side === u.side && test(o) && distanceBetween(o, u) <= range)
const enemiesNear = (game, u, test, range) => (game?.units || []).filter(o => o.side !== u.side && o.placed && live(o) && test(o) && distanceBetween(o, u) <= range)
const entry = u => u?.entryId || ''
const inArmy = u => u?.army === 'ratmen'
const isPestilens = u => /plague|pestilens|plague[ -]lord|plague[ -]prophet|blood[ -]plague/.test(entry(u)) || [...(u?.special || [])].includes('Clan Pestilens')

// WAP Ratmen p.3 (Strength in Numbers): +1 Leadership at Unit Strength 10+, +2 at 15+, +3 at 20+ (the engine caps at 10).
export const strengthInNumbers = u => {
  if (!has(u, 'Strength in Numbers')) return 0
  const us = unitStrength(u)
  return us >= 20 ? 3 : us >= 15 ? 2 : us >= 10 ? 1 : 0
}

// WAP Ratmen p.3 (Scurry Away): the Swiftstride rule when fleeing. Ratmen are Move 5-6 so that is the plain 2D6 flee; the engine's
// old earlier-edition +1 for scurrying units (charge.js, ratmen.js) is not in this book, so the flee hook takes it back off.
export const scurryAdjust = u => (withJoined(u).every(c => has(c, 'Scurry Away')) ? -1 : 0)

// WAP Ratmen p.51 (The Death Frenzy): friendly units within 12" of Machine Seer gain Frenzy; enemies within 12" suffer -1 Leadership.
const vizzikNear = (game, u, enemy) => (enemy ? enemiesNear(game, u, o => entry(o) === 'machine-seer', 12) : near(game, u, o => entry(o) === 'machine-seer', 12)).length > 0

// WAP Ratmen p.19 (Warlock Engineers): the Warlock Engineer's devices, bought as upgrades or carried as Chief Warlock's
// equipment (p.56): Warp-Blades +1 to cast Warp Lightning, a Supercharged Warp-Power Accumulator one more power die than
// allowed, an Upgraded Warp-Energy Condenser +1 to channel, Warlock Optics +1 Ballistic Skill and Sniper. Given as rules
// at fielding (fieldUnit below) so the hooks read them by name.
const DEVICES = ['Warp-Blades', 'Supercharged Warp-Power Accumulator', 'Upgraded Warp-Energy Condenser', 'Warlock Optics']
const carriesItem = (u, slug) => (u?.items || []).some(id => id.endsWith(':' + slug))

registerArmy('ratmen', {
  fieldUnit: (game, u) => {
    const words = `${u.equipmentText || ''} | ${(u.options || []).join(' | ')}`.toLowerCase()
    for (const d of DEVICES) if (words.includes(d.toLowerCase())) u.special.add(d)
    // p.3 (Tail Weapon): +1 Attack, which gains none of the rules of the model's other weapons (Craven Chief p.49;
    // bought as an option too). A unit rule, read by combat.js through darkelves.js ownExtraAttacks.
    if (/tail weapon/.test(words) && !has(u, 'Extra Attacks')) u.special.add('Extra Attacks (+1)')
  },
  castModifier: (game, u, ctx) => (has(u, 'Warp-Blades') && /^Warp Lightning$/i.test(ctx.spell?.name || '') ? 1 : 0),
  castDiceMax: (game, u) => (has(u, 'Supercharged Warp-Power Accumulator') ? 1 : 0),
  channelRoll: (game, u) => (has(u, 'Upgraded Warp-Energy Condenser') ? 1 : 0),
  stat: (game, u, ctx) => (ctx.stat === 'BS' && has(u, 'Warlock Optics') ? 1 : 0),

  // WAP Ratmen p.45 Death Wheel, p.36 Doom-flayer (skavenMonsters.js)
  ...monsterHooks,
  // WAP Ratmen pp.31, 32, 40, 42-44: machines and weapon teams with their own charts (skavenMachines.js)
  machineType: (game, u) => machineType(game, u),
  machineMisfire: (game, u, ctx) => misfireHook(game, u, ctx),
  machineFire: (game, u, ctx) => fireHook(game, u, ctx),
  // WAP Ratmen p.3
  leadership: (game, u) => strengthInNumbers(u) + (vizzikNear(game, u, true) ? -1 : 0), // p.51 Death Frenzy: enemy units within 12" -1 Ld
  flee: (game, u) => scurryAdjust(u),
  rulesOf: (game, u) => {
    const out = []
    if (has(u, 'Warlock Optics')) out.push('Sniper') // p.19
    if (!game) return out
    // WAP Ratmen p.21 (Altar of the Horned Rat): the Plague Furnace and any unit it joins have Stubborn.
    if (withJoined(u).some(c => has(c, 'Altar of the Horned Rat'))) out.push('Stubborn')
    // WAP Ratmen p.29 (Plague Disciples): Censer Bearers within 6" of a Plague Furnace are Stubborn.
    if (has(u, 'Plague Disciples') && near(game, u, o => has(o, 'Altar of the Horned Rat'), 6).length) out.push('Stubborn')
    // WAP Ratmen p.51 (The Death Frenzy): Frenzy for friends within 12" of Machine Seer.
    if (inArmy(u) && entry(u) !== 'machine-seer' && vizzikNear(game, u, false)) out.push('Frenzy')
    return out
  },
  // WAP Ratmen p.48 (Foster Competition): Elite Ratmen within 12" of Foul Blade Chief re-roll 1s to hit in close combat.
  rerollHit1: (game, u) => entry(u) === 'elite-ratmen' && near(game, u, o => entry(o) === 'foul-blade-chief', 12).length > 0,
  // WAP Ratmen p.49 (Attack-attack): a unit joined by Spiked Tail Chief re-rolls 1s to wound in close combat.
  rerollWound: (game, u) => withJoined(u).some(c => entry(c) === 'spiked-tail-chief'),
  // WAP Ratmen p.51 (Hexstone Fumes, Brood Terror): missile fire at a Brood Terror or any unit within 6" of it suffers -1 To Hit
  toHitShotAgainst: (game, u) => (has(u, 'Hexstone Fumes') || (game && near(game, u, o => has(o, 'Hexstone Fumes'), 6).length) ? -1 : 0),
  // WAP Ratmen p.55 (Warp Fleas) and Plague Prophet's Aura of Pestilence (non-Pestilens only): -1 to hit against the unit.
  toHitAgainst: (game, u, ctx) => {
    let n = 0
    if (withJoined(u).some(c => entry(c) === 'blood-plague')) n -= 1
    if (withJoined(u).some(c => entry(c) === 'plague-prophet') && !isPestilens(ctx.foe)) n -= 1
    return n
  }
})

// NOT mechanical yet (logged for the players): Life is Cheap (shooting.js targeting), Rat Hound Bodyguard, Unstable
// Ammunition, Smoke Bombs, Cornered Rats, Foul Ichor, Hexstone Fumes, Tolling the Bell, Hell Pit Abomination charts, Death Wheel,
// Doom-flayer, Plague Furnace charts, Warp Lightning Cannon / Plague / Hexblaster misfire charts.
