// WAP weapon table. Every weapon on WAP Rulebook p.56-58, plus every weapon an army book prints with a
// Range / Strength / Special Rules profile (its armyRules, and the profiles inside a unit's equipment text).
//
// Entry shape (the same fields the old earlier-edition table had, so damage.js can use either):
//   key      lower-case name         name   display name
//   range    '24"' (the longest range), 'Combat' for a close combat weapon, or 'n/a'
//   short    the first number of a 'short/long' range such as 9/18" (the army books print two numbers)
//   S        'S' (as user), 'S+1' (a modifier) or '4' (a fixed Strength)
//   AP       '-1' etc., from Armour Piercing (n); '-' for none
//   rules    the special rules exactly as printed
//   page     the citation   assumed  true when the mapping to the page is an inference (see ALIASES)
// All distances are in inches.

import { WAP_ARMIES } from './index.js'
import { WEAPONS as OLD_WORLD } from '../weapons.js'

// ---------- parsing a printed profile ----------

// Split "Armour Piercing (1), Multiple Shots (2)*, Volley Fire" at the commas outside brackets.
export function splitRules (text) {
  const out = []; let depth = 0; let cur = ''
  for (const ch of String(text || '')) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out.map(r => r.replace(/\*+/g, '').replace(/\s+/g, ' ').trim()).filter(r => r && r !== '-')
}

const apFromRules = rules => {
  const r = rules.find(x => /^Armour Piercing \(\d+\)/.test(x))
  return r ? '-' + r.match(/\((\d+)\)/)[1] : '-'
}

// The first "Range: Strength: Special Rules: <range> <S> <rules>" in a piece of text, or null.
// Handles '24"', '9/18"', '12-72"', '72"', 'Combat', 'n/a'; Strength 'As user', '+1', '4', '5(10)', 'n/a', 'Artillery'.
export function parseProfile (text, from = 0) {
  const re = /Range:\s*Strength:\s*Special Rules:\s*(Combat|n\/a|\d+(?:\s*[/-]\s*\d+)?\s*["”]?)\s+(As user(?: [+-]\d)?|[+-]\d|\d+(?:\(\d+\))?|n\/a|Artillery)\s*((?:[^\n]*,[ \t]*\n)*[^\n]*)/g
  re.lastIndex = from
  const m = re.exec(String(text || ''))
  if (!m) return null
  const rangeRaw = m[1].replace(/\s+/g, '').replace('”', '"')
  let range = rangeRaw; let short = null
  const two = rangeRaw.match(/^(\d+)[/-](\d+)/)
  if (two) { range = `${two[2]}"`; short = two[1] === two[2] ? null : Number(two[1]) } else if (/^\d+$/.test(rangeRaw)) range = rangeRaw + '"'
  const sRaw = m[2]
  // 'As user' / '+1' / '4' / '5(10)' (the bracket is a template's Strength; the first number is kept)
  let S = '0'
  if (/^As user/i.test(sRaw)) S = /[+-]\d/.test(sRaw) ? 'S' + sRaw.match(/[+-]\d/)[0] : 'S'
  else if (/^[+-]\d/.test(sRaw)) S = 'S' + sRaw
  else if (/^\d/.test(sRaw)) S = sRaw.match(/^\d+/)[0]
  const flat = m[3].replace(/\n/g, ' ')
  const headAt = flat.search(/\s[A-Z][A-Z' -]{3,}[A-Z]\s+[A-Z][a-z]/) // the next weapon's heading run on
  const rules = splitRules(headAt >= 0 ? flat.slice(0, headAt) : flat)
  return { range, short, S, AP: apFromRules(rules), rules, end: headAt >= 0 ? re.lastIndex - (flat.length - headAt) : re.lastIndex }
}

// ---------- WAP Rulebook p.56-58: the main rulebook's weapons ----------
const P = 'WAP Rulebook p.'
const wp = (name, range, S, rules, page, extra = {}) => {
  const key = name.toLowerCase()
  return [key, { key, name, range, S, AP: apFromRules(rules), rules, notes: '', page: P + page, ...extra }]
}

export const RULEBOOK_WEAPONS = Object.fromEntries([
  // --- close combat weapons ---
  // p.56: Hand weapon: no special rules (an unclear item in an equipment list counts as one)
  wp('Hand weapon', 'Combat', 'S', [], 56),
  // p.56: Polearm (some books call it a halberd): +1 Strength, Requires Two Hands
  wp('Polearm', 'Combat', 'S+1', ['Requires Two Hands'], 56),
  // p.56: Great weapon: +1 Strength, -2 Initiative, Requires Two Hands, Strength Bonus (1)
  // (the page's note: +2 Strength in the first round of a combat, +1 in the rounds after)
  wp('Great weapon', 'Combat', 'S+1', ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'], 56, { initiative: -2, strengthBonus: 1 }),
  // p.56: Flail: as user, Requires Two Hands, Strength Bonus (2)
  wp('Flail', 'Combat', 'S', ['Requires Two Hands', 'Strength Bonus (2)'], 56, { strengthBonus: 2 }),
  // p.56-57: Spear: as user, +1 Initiative and Fight in Extra Ranks (1) only in turns the model is charged to its
  // front; Strength Bonus (1) only against WB, Ca, MI, MB, MC, Ch and Mo
  wp('Spear', 'Combat', 'S', ['+1 Initiative*', 'Fight in Extra Ranks (1)', 'Strength Bonus (1)*'], 56, { initiative: 1, initiativeWhen: 'charged to the front', extraRanks: 1, strengthBonus: 1, strengthBonusVs: ['WB', 'Ca', 'MI', 'MB', 'MC', 'Ch', 'Mo'] }),
  // p.57: Pike: as user, +3 Initiative and Strength Bonus (1) only in turns it has not moved (not as a charge reaction),
  // Fight in Extra Ranks (3), Requires Two Hands
  wp('Pike', 'Combat', 'S', ['+3 Initiative*', 'Fight in Extra Ranks (3)', 'Requires Two Hands', 'Strength Bonus (1)*'], 57, { initiative: 3, initiativeWhen: 'has not moved', extraRanks: 3, strengthBonus: 1 }),
  // p.57: Cavalry spear (headed "Spears", riders): as user, +1 Initiative and Strength Bonus (1) only in a turn the model
  // charges, and only against the unit it charged
  wp('Cavalry spear', 'Combat', 'S', ['+1 Initiative*', 'Strength Bonus (1)*'], 57, { initiative: 1, initiativeWhen: 'charging', strengthBonus: 1 }),
  // p.57: Lance: as user, +2 Initiative and Strength Bonus (2) only in a turn the model charges, only against the unit charged
  wp('Lance', 'Combat', 'S', ['+2 Initiative*', 'Strength Bonus (2)*'], 57, { initiative: 2, initiativeWhen: 'charging', strengthBonus: 2 }),
  // p.57: Two / additional hand weapons: as user, +1 Attack, Parry (6+), Requires Two Hands
  wp('Additional hand weapon', 'Combat', 'S', ['+1 Attack', 'Parry (6+)', 'Requires Two Hands'], 57, { attacks: 1 }),
  // --- missile weapons (the page's order scrambles the columns; the headings give the order shortbow 18, bow 24, longbow 30) ---
  // p.57: Shortbow 18" S3 Multiple Shots (2)*, Volley Fire (* only in turns the model has not moved; not as a charge reaction)
  wp('Shortbow', '18"', '3', ['Multiple Shots (2)', 'Volley Fire'], 57),
  // p.57: Bow 24" S3, same rules
  wp('Bow', '24"', '3', ['Multiple Shots (2)', 'Volley Fire'], 57),
  // p.57: Longbow 30" S3, same rules
  wp('Longbow', '30"', '3', ['Multiple Shots (2)', 'Volley Fire'], 57),
  // p.57: Crossbow 30" S4 Move or Fire
  wp('Crossbow', '30"', '4', ['Move or Fire'], 57),
  // p.57: Blowpipe 12" S1 Multiple Shots (2), Quick to Fire, Poisoned Attacks
  wp('Blowpipe', '12"', '1', ['Multiple Shots (2)', 'Quick to Fire', 'Poisoned Attacks'], 57),
  // p.57: Handgun 24" S4 Armour Piercing (1), Move or Fire
  wp('Handgun', '24"', '4', ['Armour Piercing (1)', 'Move or Fire'], 57),
  // p.58: Pistol 12" S4 +1 Attack* and Requires Two Hands* (if combined with a hand weapon), Armour Piercing (1), Quick to Fire
  wp('Pistol', '12"', '4', ['+1 Attack', 'Armour Piercing (1)', 'Quick to Fire', 'Requires Two Hands'], 58),
  // p.58: Brace of pistols 12" S4 +1 Attack, Armour Piercing (1), Multiple Shots (2), Quick to Fire, Requires Two Hands
  wp('Brace of pistols', '12"', '4', ['+1 Attack', 'Armour Piercing (1)', 'Multiple Shots (2)', 'Quick to Fire', 'Requires Two Hands'], 58, { attacks: 1 }),
  // p.58: Javelin 12" as user, Armour Piercing (1), Quick to Fire, Volley Fire
  wp('Javelin', '12"', 'S', ['Armour Piercing (1)', 'Quick to Fire', 'Volley Fire'], 58),
  // p.58: Throwing weapons 8" as user, Multiple Shots (2), Quick to Fire
  wp('Throwing weapon', '8"', 'S', ['Multiple Shots (2)', 'Quick to Fire'], 58),
  // p.58: Throwing axes 6" as user +1, Quick to Fire
  wp('Throwing axe', '6"', 'S+1', ['Quick to Fire'], 58),
  // p.58: Sling 18" S3 Armour Piercing (1), Multiple Shots (2)* (only in turns the model has not moved; cannot Stand and Shoot)
  wp('Sling', '18"', '3', ['Armour Piercing (1)', 'Multiple Shots (2)'], 58)
])

// Names an army book uses for a p.56-58 weapon. `assumed` marks a mapping the rulebook does not itself state.
export const ALIASES = {
  halberd: 'polearm', // p.56 note: in some army books polearms go under the name "halberd"
  'two hand weapons': 'additional hand weapon', // p.57 heading "Two/Additional Hand Weapons"
  'additional hand weapons': 'additional hand weapon',
  'hand weapons': 'hand weapon',
  'great hammer': 'great weapon', // p.56: "This includes great hammers, great axes, two-handed swords"
  'great axe': 'great weapon',
  'two-handed sword': 'great weapon',
  'thrusting spear': 'spear',
  'long bow': 'longbow',
  'short bow': 'shortbow',
  'pistols': 'pistol',
  'throwing knives': 'throwing weapon',
  'throwing stars': 'throwing weapon',
  'throwing spear': 'javelin', // p.58: javelins are "short throwing spears" (assumed)
  'throwing spears': 'javelin',
  // LANCE MAPPING (game-maker decision, not the rulebook's): the books say "light lance" and "heavy lance" but WAP Rulebook
  // p.57 only defines Spears (mounted: +1 Initiative, Strength Bonus (1) on the charge) and the Lance (+2 Initiative,
  // Strength Bonus (2) on the charge). Light lance = the mounted spear; heavy lance = the lance. Both are assumed.
  'light lance/spear': 'cavalry spear', // Grim Warden's book line; either is the mounted spear
  // nippon.txt p.? War Fan: "used as an additional hand weapon" (Crimson Finale dance) - the other use is a buckler (not modelled)
  'war fan': 'additional hand weapon',
  'light lance': 'cavalry spear',
  'heavy lance': 'lance'
}
export const ASSUMED = new Set(['throwing spear', 'throwing spears', 'heavy lance', 'light lance', 'light lance/spear', 'war fan'])

// ---------- the army books' own weapons ----------

const clean = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()
const titleCase = s => String(s).toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase())

// Rules in armyRules that merely mention a "Range:" (spells, rules about a weapon) and are not weapons.
const NOT_WEAPONS = /^(strength in numbers|the war altar of wolffather|blessings of the ancients)$/i

export const ARMY_WEAPONS = {}
function addArmyWeapon (armyId, name, prof, page) {
  const key = clean(name).replace(/\s*\((?!shooting).*$/, '')
  const w = { key, name: titleCase(key), range: prof.range, short: prof.short, S: prof.S, AP: prof.AP, rules: prof.rules, notes: '', page: `WAP ${armyId} p.${page}`, army: armyId }
  // a name two armies share (the Dwarfen crossbow) keeps both: the table lists them by 'key' then 'key (army)'
  if (!ARMY_WEAPONS[key]) ARMY_WEAPONS[key] = w
  ARMY_WEAPONS[`${key} (${armyId})`] = w
}
for (const [armyId, book] of Object.entries(WAP_ARMIES)) {
  for (const r of book.armyRules || []) {
    const text = r.text || ''
    if (!/Range:\s*Strength:/.test(text)) continue
    if (NOT_WEAPONS.test(r.name) && !/ELVEN SHORTBOW/.test(text)) continue
    // a rule can print more than one profile (Fireglaive, Deathrain crossbow + Repeater handbow, Blessings + Elven shortbow)
    let from = 0; let n = 0
    for (;;) {
      const prof = parseProfile(text, from)
      if (!prof) break
      // the name of this profile: the rule's own for the first, else the CAPITAL heading just before the profile
      const before = text.slice(from, text.indexOf('Range:', from))
      const heading = (before.match(/([A-Z][A-Z' -]{3,}[A-Z])\s+[A-Z][a-z]/) || [])[1]
      let nm = n === 0 && !/BLESSINGS|STRENGTH/.test(r.name) ? r.name : (heading || r.name)
      // a second profile of the same name is the weapon fired (Fireglaive: combat then 9/18")
      if (n > 0 && clean(nm) === clean(r.name)) nm = `${r.name} (shooting)`
      addArmyWeapon(armyId, nm, prof, r.page)
      from = prof.end; n++
    }
  }
}

// ---------- weapons an army book describes in words, not with a Range/Strength profile ----------
// Each is the rulebook weapon it names ("Spear.", "Flail.", "Polearm.", "Hand weapon.") with what the book adds.
// `base` is the rulebook weapon whose own rules (weaponEffects.js) it keeps; `attacks` extra Attacks;
// `noAttacksWithShield` the extra Attack is lost when the model also has a shield (rules/damage.js wapWeaponKit).
const described = (armyId, name, base, extra, page) => {
  const b = RULEBOOK_WEAPONS[base]
  const w = { ...b, ...extra, key: name, name: titleCase(name), base, rules: [...b.rules, ...(extra.rules || [])], page: `WAP ${armyId} p.${page}`, army: armyId }
  ARMY_WEAPONS[`${name} (${armyId})`] = w
  if (!ARMY_WEAPONS[name]) ARMY_WEAPONS[name] = w
}
// WAP Ratmen p.3 (Whip): +1 Attack and Fight in Extra Ranks (2), supporting attacks equal to its Attacks (combat.js)
described('ratmen', 'whip', 'hand weapon', { rules: ['+1 Attack', 'Fight in Extra Ranks (2)'], attacks: 1, extraRanks: 2, whip: true }, 3)
// WAP Ratmen p.3 (Plague Censer): "Flail." The Toughness tests at the start of each round: rules/armies/ratmen.js plagueCenserTests
described('ratmen', 'plague censer', 'flail', { censer: true }, 3)
// WAP Wood Elves p.4 (Saearath): "Spear." +1 Attack unless used with a shield (the Mighty Blow mode is not printed)
described('wood-elves', 'saearath', 'spear', { rules: ['+1 Attack*'], attacks: 1, noAttacksWithShield: true }, 4)
// WAP Dark Elves p.29, Serpent Elves entry (Heartshard Glaive): "Polearm. All attacks ... Magical Attacks and Killing Blow"
described('dark-elves', 'heartshard glaive', 'polearm', { rules: ['Magical Attacks', 'Killing Blow'] }, 29)
// WAP Kingdoms of Ind p.16, Urumi Swordsmen entry (Urumi Sword): "Hand weapon. ... +2 Attacks but suffer -1 to their Strength"
described('kingdoms-of-ind', 'urumi sword', 'hand weapon', { S: 'S-1', rules: ['+2 Attacks', '-1 Strength'], attacks: 2 }, 16)

// EARLIER EDITION FALLBACK (TylenRahl, 2026-12-06: "use the old world blunderbuss"): no WAP book prints a profile for a plain
// blunderbuss (Razers, Iron Hail Gunners, War Wagon crew, Estalian Grenadiers), so the known world one is used:
// 12", S3, AP -1, Multiple Shots (D3), Volley Fire, no long range / Multiple Shots / Stand & Shoot penalties
// (weapons-of-war__blunderbuss.md; shooting.js reads its key). Not WAP: `oldWorld` marks it on the unit card.
export const OLD_WORLD_FALLBACK = {
  blunderbuss: { ...OLD_WORLD.blunderbuss, key: 'blunderbuss', name: 'Blunderbuss (earlier-edition profile)', oldWorld: true, notes: `earlier-edition profile: no WAP book prints one. ${OLD_WORLD.blunderbuss.notes}`, page: `earlier-edition (no WAP profile): ${OLD_WORLD.blunderbuss.page}` }
}

// HOUSE RULES (TylenRahl, 2026-12-06: "yes but make it clear it's a house rule"): weapons a WAP book names but no book, WAP
// or earlier-edition, gives a profile. Grenades (Cathay and Estalian Grenadiers): the Dwarf Miners' Blasting Charges
// (WAP Dwarfs, Miners entry: 6/9", S4, Armour Piercing (1), Flaming Attacks, Quick Shot, one use only) thrown every turn
// and without the fire. 6/9" means 6" here (WAP Rulebook p.26 has no long range, as the Grudge-raker).
export const HOUSE_RULES = {
  grenades: { key: 'grenades', name: 'Grenades (house rule)', range: '6"', short: null, S: '4', AP: '-1', rules: ['Armour Piercing (1)', 'Quick Shot'], houseRule: true, notes: 'HOUSE RULE: no WAP book prints grenades. Modelled on the Dwarf Miners\' Blasting Charges (6/9", S4, Armour Piercing (1)), thrown every turn and not flaming.', page: 'WAP house rule (modelled on WAP Dwarfs, Blasting Charges)' }
}

// ---------- looking a name up ----------

// Normalise an equipment word: lower case, no leading count or article, no brackets, plural folded.
export function weaponKey (name) {
  let k = clean(name).replace(/^(a|an|the|\d+x?)\s+/, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[.:]+$/, '').trim()
  return k
}
const singulars = k => [k, k.replace(/ies$/, 'y'), k.replace(/es$/, ''), k.replace(/s$/, ''), k.replace(/^braces of/, 'brace of')]

// The table entry for an equipment word, for a unit of `armyId` (its own army's weapon wins over another army's
// of the same name). Returns null when the word is not a weapon in the table.
export function lookupWapWeapon (name, armyId = null) {
  const k0 = weaponKey(name)
  for (const k of singulars(k0)) {
    if (armyId && ARMY_WEAPONS[`${k} (${armyId})`]) return ARMY_WEAPONS[`${k} (${armyId})`]
    if (ARMY_WEAPONS[k] && (!armyId || ARMY_WEAPONS[k].army === armyId)) return ARMY_WEAPONS[k]
    if (RULEBOOK_WEAPONS[k]) return RULEBOOK_WEAPONS[k]
    const a = ALIASES[k]
    if (a) return { ...RULEBOOK_WEAPONS[a], key: a, assumed: ASSUMED.has(k) || undefined }
  }
  for (const k of singulars(k0)) if (ARMY_WEAPONS[k]) return ARMY_WEAPONS[k] // another army's, e.g. an Empire unit with a Dwarfen crossbow
  for (const k of singulars(k0)) if (OLD_WORLD_FALLBACK[k]) return OLD_WORLD_FALLBACK[k]
  for (const k of [k0, ...singulars(k0)]) if (HOUSE_RULES[k]) return HOUSE_RULES[k]
  return null
}

// Weapons a unit's equipment text prints a profile for: "• Ogre Pistol: Ogre pistols use the following profile: Range: ..."
// Returns { key: entry } for the unit. Cached by text.
const embeddedCache = new Map()
export function embeddedWeapons (equipmentText, armyId, page = '') {
  const t = String(equipmentText || '')
  const ck = armyId + '|' + t
  if (embeddedCache.has(ck)) return embeddedCache.get(ck)
  const out = {}
  for (const seg of t.split(/\s•\s+/).slice(1)) {
    const name = (seg.match(/^([^:]+):/) || [])[1]
    if (!name || !/Range:/.test(seg)) continue
    const prof = parseProfile(seg)
    if (!prof) continue
    const key = clean(name).replace(/\s*\(.*$/, '')
    out[key] = { key, name: name.replace(/\s*\(.*$/, '').trim(), range: prof.range, short: prof.short, S: prof.S, AP: prof.AP, rules: prof.rules, notes: '', page: page || `WAP ${armyId} (unit entry)`, army: armyId }
  }
  embeddedCache.set(ck, out)
  return out
}

// A combined table for tests and tools: the rulebook's weapons then each army's.
export const WAP_WEAPONS = { ...ARMY_WEAPONS, ...RULEBOOK_WEAPONS }
