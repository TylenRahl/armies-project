// The High Elf Realms' own rules (Forces of Fantasy and the Arcane Journal, High Elf Realms; special-rules__*.md).

import { say } from './game.js'
import { hasRule, alive, isDead } from './units.js'
import { rollDice } from './dice.js'

const live = c => !c.status?.removed && !isDead(c)

// Ward saves (damage.js saveFor):
// tow: special-rules__blessings-of-sunfather.md 5+ against Flaming Attacks; deflect-shots.md 6+ against non-magical
// shooting; dragon-armour.md 6+; witness-to-destiny.md 6+ against non-magical attacks
export function elfWards (u) {
  const out = []
  if (hasRule(u, 'Blessings of Sunfather')) out.push({ value: 7, flaming: 5, source: 'the Blessings of Sunfather' })
  if (hasRule(u, 'Deflect Shots')) out.push({ value: 6, nonMagical: true, shootingOnly: true, source: 'Deflect Shots' })
  if (hasRule(u, 'Dragon Armour')) out.push({ value: 6, source: 'Dragon Armour' })
  if (hasRule(u, 'Witness to Destiny')) out.push({ value: 6, nonMagical: true, source: 'Witness to Destiny' })
  return out
}
// (dragon-armour.md, silversteel-armour-silversteel-barding.md: a Wizard with it may wear armour without penalty — magic.js)
export const elfWizardArmour = u => hasRule(u, 'Dragon Armour') || hasRule(u, 'Silversteel Armour')

// tow: special-rules__elven-reflexes.md — +1 Initiative (not its mount) in the first round of any combat (combat.js)
export const elvenReflexes = u => hasRule(u, 'Elven Reflexes')
// tow: special-rules__martial-prowess.md — +1 Weapon Skill in the first round of combat (its supporting attacks to the
// flank and rear are not in the game yet)
export const martialProwess = u => hasRule(u, 'Martial Prowess')
// tow: special-rules__silversteel-weapons.md — fighting with a single non-magical hand weapon, natural 1s To Hit re-rolled
export const ithilmarWeapons = u => hasRule(u, 'Silversteel Weapons')
// tow: special-rules__blizzard-aura.md — enemies in base contact Strike Last; enfeebling-cold.md — -1 Strength (to 1)
export const blizzard = b => [b, ...(b.joined || [])].some(x => live(x) && hasRule(x, 'Blizzard Aura'))
export const enfeebling = b => [b, ...(b.joined || [])].some(x => live(x) && hasRule(x, 'Enfeebling Cold'))
// tow: special-rules__lion-cloak.md — +1 armour value against non-magical shooting (to 2+) (damage.js)
export const lionCloak = u => hasRule(u, 'Lion Cloak')
// tow: special-rules__abyssal-cloak.md — shooting at it at long range -2 rather than -1 (shooting.js)
export const abyssal = t => hasRule(t, 'Abyssal Cloak')
// tow: special-rules__arrows-of-earthmother.md — a bow (long-, short-, warbow, Bow of Evergrove) AP -1 and Armour Bane (1)
export const arrowsOfIsha = (u, w) => hasRule(u, 'Arrows of Earthmother') && /bow/i.test(w.key || '') && !/crossbow/i.test(w.key || '')
// tow: special-rules__mighty-constitution.md — Lion Captain +1 Strength in a turn he charged 3"+; immune to Poisoned Attacks
export const mightyConstitution = u => hasRule(u, 'Mighty Constitution')
// tow: special-rules__valour-of-ages.md — a failed Panic test for heavy casualties or being fled through re-rolled
export const valourOfAges = (u, why) => hasRule(u, 'Valour of Ages') && /casualties|lost \d+ of the|fled through|flees through|fell back through/i.test(why || '')
// tow: special-rules__precision-strikes.md — Sea Guard joined by Sea Captain: weapons' AP improved by 1
export const precisionStrikes = a => /^sea-guard/.test(a.entryId || '') && (a.joined || []).some(c => live(c) && hasRule(c, 'Precision Strikes'))
// tow: special-rules__commanding-voice.md — Command range +3" (leadership.js)
export const commandingVoice = u => hasRule(u, 'Commanding Voice') ? 3 : 0
// tow: special-rules__kings-guard.md — White Lions joined by the General fight challenges as characters (combat.js)
export const kingsGuard = u => /^white-lions/.test(u.entryId || '') && (u.joined || []).some(c => live(c) && c.isGeneral)

// Joining (joining.js): tow: special-rules__highwood-warriors.md (General or Highwood Hunter), sons-of-dragonpeaks.md (General
// or Blood of Dragonpeaks), warriors-of-shadowland.md (Shadow Stalker), warriors-of-the-white-tower.md (a High Elf Mage, or
// Warden of Magehold or Loremaster) — the Elven Honours are the characters' items
export function elfJoinProblem (c, host) {
  const honour = id => (c.items || []).includes(id)
  if (hasRule(host, 'Highwood Warriors') && !c.isGeneral && !honour('highwood-hunter')) return `${host.name} are Highwood Warriors: only the General or a Highwood Hunter may join them`
  if (hasRule(host, 'Sons of Dragonpeaks') && !c.isGeneral && !honour('blood-of-dragonpeaks')) return `${host.name} are Sons of Dragonpeaks: only the General or a character with the Blood of Dragonpeaks may join them`
  if (hasRule(host, 'Warriors of Shadowland') && !honour('shadow-stalker')) return `${host.name} are Warriors of Shadowland: only a Shadow Stalker may join them`
  if (hasRule(host, 'Warriors of the White Tower') && !/^(archmage|mage)$/.test(c.entryId || '') && !honour('warden-of-magehold') && !honour('loremaster')) return `${host.name} are Warriors of the White Tower: only a Mage, a Warden of Magehold or a Loremaster may join them`
  return null
}

// tow: special-rules__from-the-ashes.md — a Fire Phoenix losing its last Wound, a D6: 1-2 gone; 3-5 it explodes,
// every enemy unit in base contact D6 S3 AP -1 Flaming hits, then gone; 6 reborn with D3 Wounds (damage.js removeUnit).
// Returns true if it is reborn.
export function fromTheAshes (game, u, spellHits) {
  if (!hasRule(u, 'From the Ashes')) return false
  const r = rollDice(game.rng, 1)[0]
  if (r === 6) {
    const w = Math.ceil(rollDice(game.rng, 1)[0] / 2)
    const m = u.models[0]
    m.wounds = Math.min(m.startW || w, w)
    say(game, 'good', `${u.name} — From the Ashes: D6 = 6 — consumed in flame and REBORN with ${m.wounds} Wound${m.wounds === 1 ? '' : 's'}.`)
    return true
  }
  if (r >= 3) {
    say(game, 'roll', `${u.name} — From the Ashes: D6 = ${r} — it explodes into flame.`)
    for (const id of Object.keys(u.engagedWith || {})) { const o = game.units.find(x => x.id === id); if (o && live(o) && o.side !== u.side) { const n = rollDice(game.rng, 1)[0]; spellHits(game, o, n, 3, -1, { flaming: true, nonMagical: true, label: `From the Ashes (${n} hits): ` }) } }
  } else say(game, 'roll', `${u.name} — From the Ashes: D6 = ${r} — it crumbles into cold ashes.`)
  return false
}

// tow: special-rules__wake-of-fire.md — flying over an enemy unit not engaged in the Remaining Moves sub-phase: D6 S4
// AP -1 Flaming hits on it (the first unit flown over — a guess at the player's choice) (movement.js, dwarfs.js bombsAway)
export const wakeOfFire = u => hasRule(u, 'Wake of Fire')
