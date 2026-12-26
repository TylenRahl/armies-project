import { unitDeath } from './gearUnits.js'
import { useOneReroll, gearDeath } from './gearMore.js'
import { weaponProfile as itemWeaponById } from './itemEffects.js'
import { rebirth } from './gearMagic.js'
// What a unit is armed with, how well it is armoured, how hard it is to wound, and taking
// the casualties.
//
// Weapons come from src/data/weapons.js (every profile on the saved pages, each
// citing its page). A unit's kit is read from its army-list choices: the builder's names
// ("Hand weapons, Halberds", "Shields", "Heavy armour, Barding") are matched to profiles.
//
// tow: weapons-of-war__hand-weapon.md: every model has a hand weapon unless told otherwise.
// tow: weapons-of-war__armour-value.md: light 6+, heavy 5+, full plate 4+.
// tow: weapons-of-war__no-armour.md: no armour counts as 7+ for anything that improves it.
// tow: weapons-of-war__shield.md: a shield improves armour by 1 (not with a Requires Two Hands
//   weapon in combat — special-rules__requires-two-hands.md).
// tow: weapons-of-war__barding.md: a barded mount improves its rider's armour by 1.
// WAP Rulebook p.27: a save can never be better than 1+ (no per-troop-type 2+/3+ maximum any more).
// WAP Rulebook p.27: the To Wound chart (toWoundNeed below reproduces it; wapCharts.test.js checks
//   every cell against the page).
// tow: removing-casualties__removing-casualties-from-units.md / multiple-wound-models.md:
//   casualties come off the back rank; wounds go on one model until it dies, then the next.
// tow: special-rules__regeneration.md: a Regeneration save after the wound is lost.

import { armyHooks } from './armies/index.js'
import { magicResistanceWard, etherealWard, dodgeUsable } from './specialRules.js'
import { daemonWards } from './daemons.js'
import { cathayWards, defensiveStance } from './cathay.js'
import { lizardWards } from './lizardmen.js'
import { tooHorribleToDie } from './ratmen.js'
import { lightProtected } from './tombkings.js'
import { unboundSpirits } from './tombkings.js'
import { generalFalls, infested } from './vampires.js'
import { deWards } from './darkelves.js'
import { woodWards } from './woodelves.js'
import { elfWards, lionCloak, arrowsOfIsha, fromTheAshes, precisionStrikes } from './highelves.js'
import { inPrimalFury, beastWards } from './beastmen.js'
import { chaosWards, warpfireAura, ensorcelled, chainmaker, explosiveDemise } from './chaos.js'
import { spellHits as spellHitsLate } from './spells.js'
import { leadershipTest as leadershipTestLate } from './leadership.js'
import { bannersOf } from './items.js'
import { runesOf, runeWeapon, runeRanged } from './runes.js'
import { dwarfWards, gromrilArmour, gromrilWeapons } from './dwarfs.js'
import { troopType } from './troops.js'
import { friendDestroyed } from './shooting.js'
import { blessingWard, currentGame } from './knightland.js'
import { WEAPONS } from '../data/weapons.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { lookupWapWeapon, embeddedWeapons, weaponKey } from '../data/wap/weapons.js'
import { alive, hasRule, rulesOf, ruleValue, modelCount, isDead, arcOf, centre as centreOf, distanceBetween, itemAuras, modelSlots } from './units.js'
import { say } from './game.js'
import { rollDice as rollDiceFn } from './dice.js'
import { syncJoined } from './joining.js'
import { concealerGone } from './fanatics.js'
import { hiddenHostLost } from './hidden.js'
import { itemArmour, itemWeapon, itemRangedWeapons, itemName as itemNameOf, EFFECTS as ITEM_EFFECTS, itemFlag, itemWith, spendItem, itemLeft, oneUseItems, useOneUse } from './items.js'
import { armourSaveNeed, wardSaveNeed, armourPlusOf, shieldMissileBonus } from './saves.js'

export const isChariot = u => /Chariot/.test((u.troopType || []).join(' '))
// tow: special-rules__howdah.md: a behemoth with a howdah has a split profile and follows Split Profile
// (Chariots) and Firing Platform — its crew fight and shoot as a chariot's do
export const hasCrewPlatform = u => isChariot(u) || hasRule(u, 'Howdah')

const SINGULAR = {
  'hand weapons': 'hand weapon', halberds: 'halberd', 'thrusting spears': 'thrusting spear', 'throwing spears': 'throwing spear',
  'great weapons': 'great weapon', lances: 'lance', 'cavalry spears': 'cavalry spear', handguns: 'handgun', crossbows: 'crossbow',
  hellblades: 'hellblade', plagueswords: 'plaguesword', 'long spears': 'long spear', 'cathayan lances': 'cathayan lance', 'crane guns': 'crane gun', 'sky lantern crane guns': 'sky lantern crane gun', 'iron hail guns': 'iron hail gun', fireglaives: 'fireglaive', 'hailshot blunderbusses': 'hailshot blunderbuss', javelins: 'javelin', blowpipes: 'blowpipe', 'hex long rifles': 'hexlock long rifle', 'poisoned wind globe': 'poisoned wind globes', 'plague censers': 'plague censer', 'two hand weapons': 'additional hand weapon', 'repeater crossbows': 'repeater crossbow', 'repeater handbows': 'repeater handbow', 'dread halberds': 'dread halberd', 'city temple greatswords': 'city temple greatsword', 'wood elf longbows': 'wood elf longbow', 'wood elf spears': 'wood elf spear', 'blackbriar javelins': 'blackbriar javelin', "ranger's glaive": 'ranger’s glaive', "trickster's blades": 'trickster’s blades',
  longbows: 'longbow', shortbows: 'shortbow', bows: 'bow', warbows: 'warbow', 'additional hand weapons': 'additional hand weapon',
  'wolf hammers': 'wolf hammer', 'repeater handguns': 'repeater handgun', 'repeater pistols': 'repeater pistol', 'long rifles': 'long rifle', 'repeating rifles': 'repeating rifle', 'highland long rifles': 'highland long rifle', 'ogre pistols': 'ogre pistol', 'light cannons': 'light cannon', shields: 'shield', pistols: 'pistol', 'brace of pistols': 'brace of pistols', 'throwing weapons': 'throwing weapon', flails: 'flail',
  'great cannon': 'great cannon', mortar: 'mortar', 'stone thrower': 'stone thrower', 'bolt thrower': 'bolt thrower',
  'great hammers': 'great hammer', 'throwing axes': 'throwing axe', drakeguns: 'drakegun', 'brimstone guns': 'brimstone gun', clatterguns: 'clattergun', 'rivet guns': 'rivet gun', 'ogre gunner guns': 'ogre gunner gun', 'harpoon launchers': 'harpoon launcher', 'great throwing spear': 'great throwing spears', 'swords of wisdom': 'sword of wisdom', 'ceremonial halberds': 'ceremonial halberd', 'highwood great blades': 'highwood great blade', 'bows of evergrove': 'bow of evergrove', "handmaiden's spear": 'handmaiden’s spear'
}

// "Great weapons (Big 'Uns only)", "Polearm (on foot only)", "Shortbows +1 point/Crew": the weapon, without who may have
// it or what it costs
const bareWeapon = s => String(s || '').replace(/\s*\([^()]*\b(only|unless|if)\b[^()]*\)/gi, '').replace(/\s+\+\d+(\.\d+)? points?\/\w+/gi, '').trim()
function words (s) {
  return bareWeapon(s).toLowerCase().split(/,| and /).map(x => x.trim()).filter(Boolean).map(x => SINGULAR[x] || x)
}

export function profileFor (name) {
  return WEAPONS[name] || WEAPONS[`${name} ranged`] || null
}
function meleeProfile (name) {
  if (name === 'braystaff') return { ...(WEAPONS['great weapon'] || {}), name: 'Braystaff (as a great weapon)' }
  if (name === 'additional hand weapon') return WEAPONS['two hand weapons/additional hand weapon'] || null
  return WEAPONS[`${name} combat`] || WEAPONS[name] || null
}

const parseNum = s => { const m = String(s).match(/-?\d+/); return m ? Number(m[0]) : 0 }

// "S+1" for a melee weapon, "4" for a missile weapon; "4(8)" keeps the first number.
function strengthOf (w, userS) {
  const s = String(w.S || 'S')
  // ('S-1': the WAP Urumi Sword's -1 Strength, WAP Kingdoms of Ind p.16)
  if (/^S/.test(s)) return userS + (s.includes('+') ? parseNum(s.split('+')[1]) : /^S\s*-\s*\d/.test(s) ? -parseNum(s.slice(1).replace(/\s/g, '').slice(1)) : 0)
  return parseNum(s)
}
function apOf (w, charged) {
  const a = String(w.AP || '-')
  if (a === '-' || a === '') return 0
  // "-1(-2)": the bracket applies when the wielder charged (halberd) — the notes say which
  const m = a.match(/(-?\d+)\((-?\d+)\)/)
  if (m) return charged ? Number(m[2]) : Number(m[1])
  return parseNum(a)
}

// A breath attack the unit's own rule describes and the weapon table does not list, e.g. "This is a Strength 3 Breath
// Weapon with the Poisoned Attacks special rule" (the army books' wording; each unit's page). What a breath does
// besides its hits (a Panic test, a penalty afterwards) is not covered.
function printedBreath (u) {
  const book = WAP_ARMIES[u.army]?.units || []
  const entry = book.find(e => e.id === u.entryId)
  // (a rider breathes with his dragon: the mount's own entry counts too)
  const mount = u.mountChoice && book.find(e => e.name.toLowerCase() === String(u.mountChoice).toLowerCase())
  for (const r of [...(entry?.specialRules || []), ...(mount?.specialRules || [])]) {
    const t = String(r.text || '').replace(/\s+/g, ' ')
    if (!/Breath Weapon/i.test(t) || /Toughness test|table below|transform|follows the rules/i.test(t)) continue
    const S = t.match(/Strength (\d) Breath Weapon|Breath Weapon(?: Attack| attack)? with Strength (\d)|resolved at Strength (\d)|Breath Weapon with Strength (\d)/i)?.slice(1).find(Boolean)
    if (!S) continue
    const said = t.split(/(?<=\.)\s/)[/resolved at/i.test(t) ? 1 : 0] || t
    const rules = ['Flaming Attacks', 'Ice Attacks', 'Poisoned Attacks', 'Magical Attacks', 'Ignores Armour Saves', 'Multiple Wounds (2)'].filter(x => said.toLowerCase().includes(x.toLowerCase()))
    const ap = said.match(/Armour Piercing \((\d)\)/i)?.[1] || t.match(/Armour saves[^.]*suffer a -(\d) penalty/i)?.[1]
    return { key: 'printed breath', name: `${r.name} (Breath Weapon)`, S, AP: ap ? `-${ap}` : '-', rules: ['Breath Weapon', ...rules], notes: '', page: 'army book' }
  }
  return null
}
// The Natural Armour (X+) the unit has now, as a plus-value (0 for none, or when the book printed a total save).
function naturalArmourOf (u) {
  if (u.armourValue) return 0
  // (several sources add up, WAP Rulebook p.46; one marked "(... only)" belongs to part of a mixed unit)
  const rules = rulesOf(u)
  const values = rules.filter(r => !/only\)/i.test(r)).map(r => /^Natural Armour \((\d)\+\)/.exec(r)).filter(Boolean).map(m => 7 - Number(m[1]))
  // (a mixed unit lists one for the beast and one for its handler, each marked "only": the beast's is used, not both)
  if (rules.some(r => /^Natural Armour .*only\)/i.test(r))) return Math.max(0, ...values)
  return values.reduce((n, v) => n + v, 0)
}
// Which armour a unit wears, as names from the rulebook's armour list: { body, shield, buckler, barding, gut, natural }.
// Sources: the book's equipment line (the text up to the weapon descriptions, one line per rider/chariot),
// the armour chosen in the army list and the options bought. A piece marked "(... only)" belongs to some
// models of a mixed unit and is skipped. `body` is 'light' | 'medium' | 'heavy' (the best worn); `natural` is
// the plus-value of Natural Armour (X+) (WAP Rulebook p.79, combines as normal).
// WAP Rulebook p.58 (light, medium, heavy armour, shields), p.59 (buckler, barding).
export function armourWorn (u) {
  const lines = String(u.equipmentText || '').split('\n').map(l => l.split(' • ')[0])
  const chosen = [u.armour || '', ...(u.options || [])]
  const segs = [...lines.flatMap(l => l.split(',')), ...chosen.flatMap(c => String(c).split(','))].map(x => x.trim().toLowerCase()).filter(x => x && !/\bonly\b/.test(x) && !/\breplace\b/.test(x))
  const out = { body: null, shield: false, buckler: false, barding: false, gut: false, natural: 0 }
  const rank = ['light', 'medium', 'heavy']
  // an armour picked in the list replaces the one in the equipment line; options such as "May take a shield" add
  const pickedBody = rank.find(r => String(u.armour || '').toLowerCase().split(',').some(x => x.trim() === `${r} armour`))
  for (const x of segs) {
    const body = rank.find(r => new RegExp(`\\b${r} armour\\b`).test(x))
    if (body && !pickedBody && (!out.body || rank.indexOf(body) > rank.indexOf(out.body))) out.body = body
    if (/\bshields?\b/.test(x)) out.shield = true
    if (/\bbuckler/.test(x)) out.buckler = true
    if (/barding/.test(x)) out.barding = true
    if (/gut-?plate/.test(x)) out.gut = true
  }
  if (pickedBody) out.body = pickedBody
  // "May replace shields with great weapons": the shield or buckler goes, and one the choice brings comes in
  if (isWapUnit(u)) {
    const ch = weaponChanges(u)
    if (ch.remove.some(x => /shield/i.test(x))) out.shield = false
    if (ch.remove.some(x => /buckler/i.test(x))) out.buckler = false
    if (ch.add.some(x => /\bshield/i.test(x))) out.shield = true
    if (ch.add.some(x => /buckler/i.test(x))) out.buckler = true
  }
  // Natural Armour (X+): a plus-value that combines with the rest, unless the book printed a total save for the profile
  out.natural = naturalArmourOf(u)
  return out
}


// ---- WAP weapons: for a unit of a WAP army book the weapons come from data/wap/weapons.js (WAP Rulebook p.56-58 and the
// army books' own profiles), not from the known world table. Returns { melee, ranged } or null for a non-WAP unit. ----
const isWapUnit = u => !!u.army && Object.hasOwn(WAP_ARMIES, u.army)
// the words of an equipment line: "Crew: Hand weapons, cavalry spears and shortbows" -> three words; a word marked
// "(... only)" belongs to some models of a mixed unit and is skipped (as armourWorn does), as is "(counts as ...)"
const equipmentWords = text => String(text || '').split(' • ')[0].split('\n').map(l => l.replace(/^[^:,]*:\s*/, '')).flatMap(l => l.split(/,| and /)).map(x => x.trim()).filter(x => x && !/\bonly\b|counts as/i.test(x))
// WAP weapon choices: "May replace heavy lances with great weapons" (a single option), a "May replace X with one of the
// following:" header followed by the chosen sub-option, or a chosen equipment whose group header said what it replaces
// (`equipmentReplaces`, from data/wap/adapter.js). Returns the weapon words added and the ones taken away. Choices that
// only some models take ("One model may...") are left out (the unit as a whole keeps its weapons).
const splitWords = t => String(t || '').split(/,|&|\band\b/i).map(x => x.trim()).filter(x => x && !/one of the following|^none$/i.test(x))
const equipLen = u => equipmentWords(u.equipmentText).length
export function weaponChanges (u) {
  const add = []; const remove = []
  if (u.equipment && !/^as listed$/i.test(u.equipment)) {
    // "Replace shields with great weapons": the weapons after "with" are added, the ones after "Replace" are taken away
    const rep = bareWeapon(u.equipment).match(/^replace\s+(?:one |two |the )?(.+?)\s+with\s+(.+)$/i)
    if (rep) { add.push(...splitWords(rep[2].replace(/\s+free$/i, ''))); remove.push(...splitWords(rep[1])) } else {
      add.push(...equipmentWords(bareWeapon(u.equipment))) // (what was bought, not who may buy it)
      if (u.equipmentReplaces) remove.push(...splitWords(u.equipmentReplaces))
    }
  }
  for (const o of u.options || []) {
    if (/^Champion\b/.test(String(o))) continue // (the champion's own gun: not the unit's)
    const m = String(o).match(/replace\s+(?:one |two |the )?(.+?)\s+with\s+(.+)$/i)
    if (m) {
      if (/^(one|two) (model|\w+) may/i.test(o) || /^one model/i.test(o)) continue
      remove.push(...splitWords(m[1])); add.push(...splitWords(m[2].replace(/\s+free$/i, '')))
    } else if (!/\bmay\b/i.test(o)) add.push(...equipmentWords(bareWeapon(o))) // a chosen sub-option such as "Polearms"
    else {
      // "May take javelins", "May take a great weapon": a ticked purchase adds the weapon (not for "one model may ..." choices, and
      // not for what the book words as armour, a mount or a banner: those names are no weapon and are left unknown)
      const t = String(o).match(/^may (?:take|have|be armed with)\s+(?:an? |any |one |two )?(.+)$/i)
      if (t && !/\bonly\b/i.test(o)) add.push(...splitWords(bareWeapon(t[1]).replace(/\s*\([^()]*\)/g, '').replace(/\s+(for|at)\s+\+?\d.*$/i, '').replace(/\s+\+\d.*$/, '')))
    }
  }
  return { add, remove }
}
export function wapWeaponKit (u) {
  if (!isWapUnit(u) || /war machine/.test(u.category || '')) return null
  const emb = embeddedWeapons(u.equipmentText, u.army, u.source)
  const resolve = word => {
    const k = weaponKey(word)
    for (const c of [k, k.replace(/ies$/, 'y'), k.replace(/es$/, ''), k.replace(/s$/, '')]) if (emb[c]) return emb[c]
    return lookupWapWeapon(word, u.army)
  }
  const { add, remove } = weaponChanges(u)
  const words = [...equipmentWords(u.equipmentText), ...add]
  const melee = []; const ranged = []; const unknown = []
  // a chosen weapon that the book says REPLACES another takes the other away (it does not add to it)
  const gone = new Set(remove.map(r => resolve(r)?.key).filter(Boolean))
  for (const w of words) {
    const e = resolve(w)
    if (!e) { unknown.push(w); continue }
    const list = e.range === 'Combat' ? melee : /\d/.test(e.range) ? ranged : null
    if (gone.has(e.key) && words.indexOf(w) < equipLen(u)) continue // the book's own line, replaced by a choice
    // (WAP Ratmen p.3, Whip: carried by the Packmasters of a Mixed Unit (Giant Rats, Rat Ogres), never by the beasts themselves; the
    // Packmasters are not separate models in the game yet, so the beasts fight with their own weapons)
    if (e.whip && (/War Beast|Monster/i.test((u.troopType || []).join(' ')) || /packmaster/i.test(u.equipmentText || '') || hasRule(u, 'Mixed Unit'))) continue
    // (WAP Wood Elves p.4, Saearath: no extra Attack when used with a shield)
    const used = e.noAttacksWithShield && armourWorn(u).shield ? { ...e, attacks: 0, rules: e.rules.filter(r => r !== '+1 Attack*') } : { ...e }
    if (list && !list.some(x => x.key === e.key) && e.key !== 'hand weapon') list.push(used)
  }
  return { melee, ranged, unknown }
}

// A once-a-game Breath Weapon an item holds (flag oneUseBreath { S, rules }: Sun Prince's Sun Sword, WAP High Elves; Chief Warlock's
// Iron Frame hexfire projector, WAP Ratmen): used, the item is spent (specialShots.js breathe, combat.js breathCC)
function itemBreath (u) {
  const id = (u.items || []).find(x => ITEM_EFFECTS[x]?.flags?.oneUseBreath && itemLeft(u, x) > 0)
  if (!id) return null
  const b = ITEM_EFFECTS[id].flags.oneUseBreath
  const ap = (b.rules || []).find(r => /^Armour Piercing \(\d\)/.test(r))
  return { key: 'item breath', itemId: id, name: `${itemNameOf(id)} (once a game)`, S: String(b.S), AP: ap ? '-' + ap.match(/\d/)[0] : '-', rules: ['Breath Weapon', ...(b.rules || []).filter(r => r !== ap)], notes: '' }
}

// Set u.kit: { melee, ranged, shield, buckler, barding, armourBase } from its choices.
export function equip (u) {
  u._kits = null // the Motley Crew kit twins are rebuilt from the new kit (kitTwin)
  // (a champion's own gun arms the champion, not every model: it is shot by hand)
  const all = [...words(u.equipment), ...u.options.filter(o => !/^Champion\b/.test(o)).flatMap(o => words(o)), ...words(u.armour)]
  const text = (u.equipmentText || '').toLowerCase()
  // The armour worn, read from the book's equipment line and the armour/options chosen in the army list.
  // WAP Rulebook p.58 (light +1, medium +2, heavy +3, shield +1) and p.59 (buckler, barding); Natural Armour (X+)
  // is a plus-value of its own that combines with other armour, WAP Rulebook p.79.
  const worn = armourWorn(u)
  const shield = worn.shield || (u.shieldCount || 0) > u.models.length / 2
  const barding = worn.barding
  const buckler = worn.buckler
  // the body armour (and Natural Armour) as an armour value: 7 minus its plus-value
  let armourBase = 7 - armourPlusOf(worn.body ? [worn.body] : []) - worn.natural
  if (u.armourValue && /^\d\+$/.test(u.armourValue) && !worn.body) armourBase = Number(u.armourValue[0]) // the profile's own printed save, e.g. a Steam Tank 2+
  // (weapons-of-war__braystaff.md: used offensively it counts as a great weapon — always so here, a guess at the choice)
  const meleeNames = ['bloodflail', 'lash of wrath', 'hellblade', 'plaguesword', 'bilesword', 'piercing claws', 'daemonic talons', 'cathayan lance', 'long spear', 'fireglaive', 'great horns', 'thunderous bludgeon', 'venomous talons', 'doom-flayer', 'warp grinder', 'things-catcher', 'plague censer', 'hexstone claws', 'paired great khopeshes', 'decapitating claws', 'city temple greatsword', 'dread halberd', 'lash & buckler', 'cavernous maw', 'serrated maws', 'ranger’s glaive', 'spear of trickster', 'spear of oakvale', 'trickster’s blades', 'hunting spear', 'wood elf spear', 'oaken fists', 'sword of wisdom', 'ceremonial halberd', 'highwood great blade', 'handmaiden’s spear', 'braystaff', 'furnace hammer', 'wolf hammer', 'great hammer', 'great weapon', 'halberd', 'lance', 'cavalry spear', 'thrusting spear', 'additional hand weapon', 'flail', 'morning star']
  const wapKit = wapWeaponKit(u)
  const melee = wapKit ? wapKit.melee : meleeNames.filter(n => all.includes(n)).map(n => ({ key: n, ...(meleeProfile(n) || { name: n, S: 'S', AP: '-', rules: [] }) }))
  const rangedNames = ['grand cannon', 'sky lantern crane gun', 'crane gun', 'iron hail gun', 'dragon fire pistol', 'dragon fire bombs', 'gunpowder bombs', 'dreadquake mortar', 'demolition rockets', 'steam cannonade', 'hailshot blunderbuss', 'naptha bombs', 'fireglaive', 'giant bow', 'giant blowpipes', 'razor barbs', 'fireleech bolas', 'blowpipe', 'javelin', 'warp lightning cannon', 'plague catapult', 'poisoned wind mortar', 'ratling gun', 'hexfire thrower', 'hexlock long rifle', 'hexlock musket', 'hexlock pistol', 'poisoned wind globes', 'screaming skull catapult', 'ravager harpoon', 'brace of repeater handbows', 'repeater handbow', 'repeater crossbow', 'petrifying gaze', 'wood elf longbow', 'blackbriar javelin', 'strangleroots', 'repeater bolt thrower', 'bow of evergrove', 'cannon of the sky-titans solid shot', 'scraplauncher catapult', 'harpoon launcher', 'blood vulture', 'great throwing spears', 'doomfire', 'hexfire blast', 'blasting charges', 'brace of drakefire pistols', 'fire thrower', 'goblin-hewer', 'drakegun', 'brimstone gun', 'clattergun', 'rivet gun', 'throwing axe', 'organ gun', 'bombard', 'field trebuchet', 'spidersilk lobber', 'steam cannon', 'storm rocket battery', 'grenade launching blunderbuss', 'blunderbuss', 'highland long rifle', 'long rifle', 'repeater handgun', 'repeating rifle', 'repeater pistol', 'ogre pistol', 'light cannon', 'handgun', 'crossbow', 'longbow', 'warbow', 'shortbow', 'bow', 'brace of pistols', 'pistol', 'throwing spear', 'throwing weapon', 'great cannon', 'cannon', 'mortar', 'stone thrower', 'bolt thrower', 'volley volley gun']
  // (a howdah's crew carry their own missile weapons: 'Goblin Crew: Hand weapons, cavalry spears and shortbows')
  const crewText = hasRule(u, 'Howdah') ? text.split('\n').filter(l => /crew/.test(l)).join(' ') : ''
  const ranged0 = rangedNames.filter(n => all.includes(n) || (n.includes(' ') && text.includes(n) && /war machine/.test(u.category)) || (crewText && words(crewText.replace(/^[^:]*:/, '')).includes(n)) || words(u.crewEquipment).includes(n))
  // (a war machine's 'repeater bolt thrower' is not also a plain 'bolt thrower': a name inside a longer one matched is dropped)
  const ranged = wapKit ? wapKit.ranged : ranged0.filter(n => !ranged0.some(o => o !== n && o.includes(n))).map(n => ({ key: n, ...(profileFor(n) || { name: n, range: '0', S: '3', AP: '-', rules: [] }) }))
  // magic armour replaces the mundane equivalent; a magic weapon is always used, and never
  // alongside an additional hand weapon (magic-items__magic-armour.md, magic-items__magic-weapons.md)
  const ia = itemArmour(u)
  if (ia.base) armourBase = ia.base - worn.natural
  if (ia.helmet) armourBase = Math.min(armourBase, ia.helmet) // WAP Rulebook p.96: a helmet gives a 6+ save
  const magicMelee = itemWeapon(u, 'combat')
  if (magicMelee) melee.unshift(magicMelee)
  // (a second magic weapon may be chosen instead, rules/weaponChoice.js: Rat Daemon King's Plaguereapers, WAP Ratmen)
  if (magicMelee && (u.items || []).some(id => ITEM_EFFECTS[id]?.flags?.secondWeapon)) for (const id of u.items.filter(id => ITEM_EFFECTS[id]?.weapon && id !== magicMelee.itemId)) { const w2 = itemWeaponById(id); if (w2) melee.splice(1, 0, w2) }
  // (a close combat weapon an upgrade gives is the one used: the Rat Daemons', Hulking Bodyguard's braziers)
  for (const w of u.upgradeMelee || []) melee.unshift({ ...w })
  // (in beast form it uses no weapon: the Pendant of Delmair)
  if (u.status?.beastForm) melee.length = 0
  // (a missile weapon an upgrade gives, with the book's profile: rules/upgrades.js)
  for (const w of u.upgradeRanged || []) if (!ranged.some(x => x.key === w.key)) ranged.push({ ...w })
  ranged.unshift(...itemRangedWeapons(u))
  // the Dwarfs' runic weapons: Weapon runes on the great weapon or hand weapon; Engineers' runes on a crossbow or handgun (runes.js)
  if (!magicMelee && runesOf(u, 'weapon-runes').length) {
    const gw = melee.find(w => w.key === 'great weapon' || /great hammer/.test(w.key))
    melee.unshift(runeWeapon(u, gw || { key: 'hand weapon', ...(WEAPONS['hand weapon'] || { name: 'Hand weapon', S: 'S', AP: '-', rules: [] }) }))
  }
  if (runesOf(u, 'ranged-weapon-runes').length) for (let i = 0; i < ranged.length; i++) ranged[i] = runeRanged(u, ranged[i])
  // tow: weapons-of-war__ogre-gunner-gun.md: two profiles, solid shot and scatter shot (the player picks one to shoot)
  if (all.includes('ogre gunner gun') || /ogre[ -]gunner gun/.test(text)) for (const k of ['ogre gunner gun solid shot', 'ogre gunner gun scatter shot']) if (WEAPONS[k] && !ranged.some(w => w.key === k)) ranged.push({ key: k, ...WEAPONS[k], name: WEAPONS[k].name })
  // tow: weapons-of-war__cannon-of-the-sky-titans.md: the Great Ogre Cannon's cannon, solid shot (Cannon Fire) — its scatter
  // shot is a Breath Weapon (below)
  if (/cannon of the sky-titans/.test(text) && !ranged.some(w => w.key === 'cannon of the sky-titans solid shot')) ranged.push({ key: 'cannon of the sky-titans solid shot', ...WEAPONS['cannon of the sky-titans solid shot'] })
  if (/scraplauncher catapult/.test(text) && !ranged.some(w => w.key === 'scraplauncher catapult')) ranged.push({ key: 'scraplauncher catapult', ...WEAPONS['scraplauncher catapult'] })
  // tow: magic-item__master-rune-of-flight.md: once a turn in the Shooting phase the runic hand weapon is thrown
  if ((u.items || []).includes('master-rune-of-flight')) ranged.push({ key: 'master rune of flight', name: 'Master Rune of Flight (thrown)', range: '12', S: 'S', AP: '-', rules: ['Magical Attacks', 'Move & Shoot', 'Quick Shot'], magic: true, page: 'magic-item__master-rune-of-flight.md' })
  // tow: special-rules__breath-weapon.md: a weapon with the Breath Weapon rule named in its equipment (not in
  // a "(counts as ...)" item — the Troll Hag's swamp breath is her armour); the army's own version first
  const plain = [text, (u.mountEquipment || '').toLowerCase()].join('\n').split(/\n|,| and /).filter(x => !/counts as/.test(x)).join(',')
  const army = { dwarfen: 'dwarfs' }[(u.army || '').split('-')[0]] || (u.army || '').split('-')[0]
  const breathKeys = Object.keys(WEAPONS).filter(k => (WEAPONS[k].rules || []).includes('Breath Weapon') && plain.includes(k.replace(/ \(.*\)$/, ''))).sort((a, b) => (b.includes(army) ? 1 : 0) - (a.includes(army) ? 1 : 0))
  if (/cannon of the sky-titans/.test(text) && WEAPONS['cannon of the sky-titans scatter shot'] && !breathKeys.includes('cannon of the sky-titans scatter shot')) breathKeys.push('cannon of the sky-titans scatter shot')
  // (one of each: 'steam gun (dwarfs)' and 'steam gun (empire)' are one weapon, the army's own kept)
  for (let i = breathKeys.length - 1; i > 0; i--) if (breathKeys.slice(0, i).some(k => k.replace(/ \(.*\)$/, '') === breathKeys[i].replace(/ \(.*\)$/, ''))) breathKeys.splice(i, 1)
  const breathKey = breathKeys[0]
  // (a weapon chosen in its place: a Rotor Craft's brimstone guns or clattergun instead of its steam gun — unit__rotor-craft.md)
  const breathSwapped = breathKey && !breathKey.startsWith('cannon of the sky-titans') && !(u.army === 'empire' && breathKey.startsWith('steam gun')) && u.equipment && ranged.length && !u.equipment.toLowerCase().includes(breathKey.replace(/ \(.*\)$/, ''))
  u.kit = { breaths: breathSwapped ? [] : breathKeys.map(k => ({ key: k, ...WEAPONS[k], name: WEAPONS[k].name.replace(/ \(.*\)$/, '') })), breath: breathKey && !breathSwapped ? { key: breathKey, ...WEAPONS[breathKey], name: WEAPONS[breathKey].name.replace(/ \(.*\)$/, '') } : (u.upgradeBreath || itemBreath(u) || printedBreath(u)), /* (a Breath Weapon from an upgrade: rules/upgrades.js; a once-a-game item's; or the one the unit's own rule describes) */ melee, ranged, shield: shield || !!ia.shield, buckler: buckler || !!ia.buckler, barding, wornBody: worn.body, natural: worn.natural, gutPlate: worn.gut, armourBase, armourBonus: ia.bonus || 0, fixedArmour: ia.fixed || null, hand: { key: 'hand weapon', ...(WEAPONS['hand weapon'] || { name: 'Hand weapon', S: 'S', AP: '-', rules: [] }) } }
  // (a Steam Tank that gave its steam gun up: Implacable and Von Zeppel, WAP Empire p.47)
  if (u.noSteamGun) { u.kit.breath = null; u.kit.breaths = [] }
  // (the fighting platform takes the Engineer Commander's place, and his pistol with him)
  if (u.upgradeFlags?.platformCrew) u.kit.ranged = u.kit.ranged.filter(w => !/pistol/i.test(w.name || w.key || ''))
  // WAP Rulebook p.95-96: a magic shield counts as a shield; Silvered Steel's save cannot be improved; Enchanted Shield +2
  if (ia.shield) u.kit.shield = true
  if (ia.fixed) u.kit.fixedArmour = ia.fixed
  if (ia.bonus) u.kit.armourBonus = (u.kit.armourBonus || 0) + ia.bonus
  u.ranged = ranged.length ? ranged[0] : null
  return u.kit
}

// The unit as its champion sees it: the champion's own magic items in place of the unit's (roster.js championMagic).
// Used for the champion's attacks and its saves in a challenge.
export function champView (u) {
  if (!u?.champItems?.length) return u
  if (!u._champ) { const v = Object.create(u); v.items = u.champItems; v.kit = null; equip(v); Object.defineProperty(u, '_champ', { value: v, enumerable: false }) }
  return u._champ
}

// A missile weapon as the shooting rules want it: range in inches, S, AP, special rules.
// the war machine weapons (warMachines.js), not shot as ordinary missile weapons
const MACHINE_KEYS = ['grand cannon', 'dreadquake mortar', 'demolition rockets', 'warp lightning cannon', 'plague catapult', 'poisoned wind mortar', 'ratling gun', 'hexfire thrower', 'screaming skull catapult', 'repeater bolt thrower', 'cannon of the sky-titans solid shot', 'scraplauncher catapult', 'doomfire', 'hexfire blast', 'fire thrower', 'goblin-hewer', 'organ gun', 'bombard', 'field trebuchet', 'spidersilk lobber', 'great cannon', 'cannon', 'mortar', 'stone thrower', 'bolt thrower', 'volley volley gun', 'steam cannon', 'storm rocket battery']
export function rangedWeaponsOf (u) {
  if (!u.kit) equip(u)
  // (special-rules__arrows-of-earthmother.md: bows AP -1 and Armour Bane (1) — highelves.js)
  // tow: weapons-of-war__enchanted-arrows.md: an Wood Elf longbow with Arcane Bodkins AP -2; Hagbane Tips Poisoned
  // Attacks; Moonfire Shot Flaming and Magical Attacks; Swiftshiver Shards Multiple Shots (2); Trueflight Arrows Ignores
  // Cover and Quick Shot
  const arrows = (u.options || []).join(' ').toLowerCase()
  const enchant = w => {
    if (w.key !== 'wood elf longbow' && !/^magic:(bow-of-elderwood|asyendis-bane)$/.test(w.key)) return w
    const add = [/hagbane tips/.test(arrows) && 'Poisoned Attacks', /moonfire shot/.test(arrows) && 'Flaming Attacks', /moonfire shot/.test(arrows) && 'Magical Attacks', /swiftshiver shards/.test(arrows) && 'Multiple Shots (2)', /trueflight arrows/.test(arrows) && 'Ignores Cover', /trueflight arrows/.test(arrows) && 'Quick Shot'].filter(Boolean)
    return { ...w, ...(/arcane bodkins/.test(arrows) ? { AP: '-2' } : {}), rules: [...new Set([...(w.rules || []), ...add])] }
  }
  // (flag byWounds: Strength and number of shots equal to the Wounds the shooter has left — a War Hydra's Spit Fire)
  const left = Math.max(1, Math.min(10, alive(u)[0]?.wounds ?? 1))
  const byWounds = w => w.flags?.byWounds ? { ...w, S: String(left), rules: [...w.rules.filter(r => !r.startsWith('Multiple Shots')), `Multiple Shots (${left})`] } : w
  // (a spell giving one more shot to anything but artillery and magic weapons: Arrow Storm, Sunlord's Incantation)
  const oneMore = w => { if (!u.status?.extraShot || w.magic) return w; const had = Number((w.rules || []).map(r => r.match(/^Multiple Shots \((\d+)\)/)?.[1]).find(Boolean) || 1); return { ...w, rules: [...(w.rules || []).filter(r => !r.startsWith('Multiple Shots')), `Multiple Shots (${had + 1})`] } }
  return u.kit.ranged.filter(w => !MACHINE_KEYS.includes(w.key)).map(byWounds).map(oneMore).map(enchant).map(w => arrowsOfIsha(u, w) ? { ...w, AP: '-1', rules: [...new Set([...(w.rules || []), 'Armour Bane (1)'])] } : w).map(w => ({
    // a chariot's crew shoot with their own Strength (troop-types-in-detail__split-profile-chariots.md)
    // (magic-item__chalice-of-dark-rain.md: an enemy's Chalice halves every missile range, rounding up)
    name: w.name, key: w.key, range: currentGame()?.darkRain && currentGame().darkRain.side !== u.side ? Math.ceil(parseNum(w.range) / 2) : parseNum(w.range), S: strengthOf(w, (hasCrewPlatform(u) ? u.crew?.[0]?.profile.S : alive(u)[0]?.profile.S) ?? 3), AP: apOf(w, false) - (precisionStrikes(u) ? 1 : 0), rules: [...new Set([...(w.rules || []), ...(u.status?.tempShootRules || []), ...(u.upgradeRangedRules || []).filter(x => new RegExp(x.match, 'i').test(w.name || w.key || '')).flatMap(x => x.rules)])], page: w.page, magic: !!w.magic, flags: u.upgradeShootFlags || w.flags ? { ...(u.upgradeShootFlags || {}), ...(w.flags || {}) } : null, notes: w.notes || '', itemId: w.itemId || null // (a hand-written upgrade's missile rules and flags: the Braziers' Flaming longbows, data/wap/upgradeEffects.js)
  }))
}

// The weapon a model fights with this turn: the first special weapon that can be used, else
// the hand weapon. `charged`: the wielder charged this turn (lances, cavalry spears).
export function meleeWeaponOf (u, { charged = false, pick } = {}) {
  if (!u.kit) equip(u)
  // tow: weapons-of-war__more-than-one-combat-weapon.md (rulebook p.213): the weapon its player chose at Step 1.1
  // of this Choose & Fight sub-phase (rules/weaponChoice.js records it); `pick` forces one (to read its profile).
  // 'hand weapon' skips the special weapons; no choice recorded = the old default (the first special weapon).
  const chosen = pick ?? recordedWeapon(u)
  for (const w of u.kit.melee) {
    if (chosen) { if (chosen === 'hand weapon') break; if (w.key !== chosen) continue }
    // (magic-item__flail-of-wrecks.md, porkos-pigstikka.md: some of the weapon's profile only in a turn it charged)
    // (magic-item__heartwood-lance.md: only in a turn it charged; otherwise its hand weapon)
    if (w.magic && w.flags?.chargeOnlyWeapon && !charged) continue
    if (w.magic) return { ...w, rules: w.chargeOnlyBane && !charged ? (w.rules || []).filter(r => !r.startsWith('Armour Bane')) : w.rules, ap: w.chargeOnlyAP && !charged ? 0 : apOf(w, charged), twoHanded: (w.rules || []).includes('Requires Two Hands') }
    if (w.key === 'lance' && !charged && !isWapWeapon(w)) continue // only on the charge (weapons-of-war__lance.md); the WAP lance's charge-only bonuses are in weaponEffects.js
    // tow: weapons-of-war__cavalry-spear.md: its S and AP only in a turn the wielder charged.
    // tow: weapons-of-war__flail.md: its S and Armour Bane (1) only against models it charged (AP always).
    let ap = apOf(w, charged)
    let rules = w.rules || []
    if (w.key === 'cavalry spear' && !charged && !isWapWeapon(w)) ap = 0
    if (w.key === 'flail' && !charged && !isWapWeapon(w)) rules = rules.filter(r => !r.startsWith('Armour Bane'))
    return { ...w, rules, ap, twoHanded: (w.rules || []).includes('Requires Two Hands') }
  }
  // tow: special-rules__foe-render.md: in Primal Fury, a single hand weapon AP -2 (beastmen.js)
  if (hasRule(u, 'Foe Render') && inPrimalFury(currentGame() || {}, u)) return { ...u.kit.hand, name: 'hand weapon (Foe Render)', ap: Math.min(-2, apOf(u.kit.hand, false)), rules: [...(u.kit.hand.rules || []), ...(ensorcelled(u) ? ['Magical Attacks'] : [])], twoHanded: false }
  // tow: special-rules__ensorcelled-weapons.md: a single non-magical hand weapon, Magical Attacks and AP -1 (chaos.js)
  if (ensorcelled(u)) return { ...u.kit.hand, name: 'Ensorcelled hand weapon', ap: Math.min(-1, apOf(u.kit.hand, false)), rules: [...(u.kit.hand.rules || []), 'Magical Attacks'], twoHanded: false }
  // tow: special-rules__starmetal-weapons.md: a single ordinary hand weapon, AP -1 (dwarfs.js)
  if (gromrilWeapons(u)) return { ...u.kit.hand, name: 'Starmetal hand weapon', ap: Math.min(-1, apOf(u.kit.hand, false)), twoHanded: false }
  return { ...u.kit.hand, ap: apOf(u.kit.hand, false), twoHanded: false }
}
// a weapon from the WAP table (data/wap/weapons.js); its Strength Bonus and charge conditions are in weaponEffects.js
export const isWapWeapon = w => /^WAP/.test(w?.page || '')
export const meleeStrength = (w, userS, charged) => {
  if (isWapWeapon(w)) return strengthOf(w, userS) // WAP Rulebook p.56: a modifier (+1) or 'as user'; bonuses come from weaponEffects
  // cavalry spear: S and AP only on the charge (weapons-of-war__cavalry-spear.md)
  if ((w.key === 'cavalry spear' || w.key === 'flail') && !charged) return userS
  // magic-item__da-akrit-axe.md: its Strength modifier only against models it charged this turn
  if ((w.key === 'magic:da-akrit-axe' || w.chargeOnlyS) && !charged) return userS
  return strengthOf(w, userS)
}

// The To Wound chart, row = the weapon's Strength (S, not the firer's), column = the target's
// Toughness (T), both 1 to 10. Every cell is a score on a D6 (2+ to 6+): nothing is too tough to
// wound, because a natural 6 always wounds and a natural 1 always fails.
// WAP Rulebook p.27 (Roll To Wound, S\T chart; S1-S3 rows are at the foot of the page)
export const TO_WOUND = [
  null,
  [null, 4, 5, 6, 6, 6, 6, 6, 6, 6, 6], // S1
  [null, 3, 4, 5, 6, 6, 6, 6, 6, 6, 6], // S2
  [null, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6], // S3
  [null, 2, 2, 3, 4, 5, 6, 6, 6, 6, 6], // S4
  [null, 2, 2, 2, 3, 4, 5, 6, 6, 6, 6], // S5
  [null, 2, 2, 2, 2, 3, 4, 5, 6, 6, 6], // S6
  [null, 2, 2, 2, 2, 2, 3, 4, 5, 6, 6], // S7
  [null, 2, 2, 2, 2, 2, 2, 3, 4, 5, 6], // S8
  [null, 2, 2, 2, 2, 2, 2, 2, 3, 4, 5], // S9
  [null, 2, 2, 2, 2, 2, 2, 2, 2, 3, 4] // S10
]
// Values off the chart keep to its edges (S or T above 10 reads as 10, below 1 as 1).
export function toWoundNeed (S, T) {
  return TO_WOUND[Math.min(10, Math.max(1, Math.round(S)))][Math.min(10, Math.max(1, Math.round(T)))]
}

// ---- spell modifiers (recorded by spellEffects.js as game.effects {kind:'mod'}; WAP Rulebook p.90-94) ----
// The sum of a recorded spell modifier ('toHit', 'toWound', 'armourSave', 'toHitAgainst') on a unit and any character
// joined to it. A positive number helps the unit; for 'toHitAgainst' it helps those attacking the unit.
export function spellMod (game, u, mod) {
  const ids = new Set([u.id, ...(u.joined || []).map(c => c.id)])
  return (game?.effects || []).filter(e => e.kind === 'mod' && ids.has(e.unitId) && e.mod === mod).reduce((a, e) => a + (e.delta || 0), 0)
}
// Spell re-rolls on this unit's own rolls of `what` ('toHit' | 'toWound' | 'armourSave'). Returns [{ test(die, passed), why }]
// (Harmonic Convergence p.92: re-roll 1s; Curse of the Midnight Wind p.92: re-roll 6s; others: all failed/successful rolls).
export function spellRerolls (game, u, what) {
  const ids = new Set([u.id, ...(u.joined || []).map(c => c.id)])
  const out = []
  for (const e of game?.effects || []) {
    if (e.kind !== 'mod' || e.mod !== 'reroll' || !ids.has(e.unitId)) continue
    const faces = e.rerolls?.[what]
    if (faces) out.push({ test: d => faces.includes(d), why: `natural ${faces.join('/')}s, ${e.spellId || 'spell'}` })
    else if (e.what === what) out.push({ test: (d, ok) => e.which === 'successful' ? ok : e.which === 'failed' ? !ok : true, why: `${e.which || 'all'}, ${e.spellId || 'spell'}` })
  }
  return out
}

const BIG = /chariot|monster|monstrous creature|war machine|behemoth/i

// the magic armour's name, when the bearer wears magic armour that replaces its own
const itemArmourName = u => { const id = (u.items || []).find(id => ITEM_EFFECTS[id]?.armour?.base); return id ? itemNameOf(id) : null }

// The armour and ward a model of the unit saves with. `inCombat` with a two-handed weapon loses the shield.
// `phase`: 'shooting' for a ward that works only then; `flaming`: the attack has Flaming Attacks.
export function saveFor (u, { twoHanded = false, magical = false, phase = null, flaming = false, strength = null, fearsome = false, template = false, missile = false, front = true, spell = false, attacker = null, attackInit = null, arc = null, autoHit = false } = {}) {
  if (!u.kit) equip(u)
  let av = u.kit.armourBase
  const bits = []
  if (u.kit.fixedArmour) {
    // magic-item__armour-of-silvered-steel.md: an armour value that cannot be improved in any way
    av = u.kit.fixedArmour; bits.push(`magic armour ${av}+, cannot be improved`)
  } else {
    // body armour, then shield / buckler / barding as plus-values; WAP Rulebook p.58-59 (see saves.js ARMOUR_PLUS)
    if (av < 7) bits.push(itemArmourName(u) || (u.kit.wornBody ? `${u.kit.wornBody} armour` : u.armourValue && !u.kit.wornBody ? `armour value ${u.armourValue} from its profile` : u.armour.split(',')[0]))
    const infantry = /Infantry/.test((u.troopType || []).join(' '))
    // (magic-item__levitating-shield.md: used alongside a weapon that Requires Two Hands)
    if (u.kit.shield && (!twoHanded || itemFlag(u, 'levitating', { personal: true }))) {
      // WAP Rulebook p.58: infantry with a shield get +1 more against missiles from the front; no shield save at all
      // against missiles from the rear
      const p = missile ? (front ? armourPlusOf(['shield'], 'missile') + shieldMissileBonus({ infantry, front }) : 0) : armourPlusOf(['shield'], 'combat')
      if (p) { av -= p; bits.push(p > 1 ? `shield +${p}` : 'shield') }
    }
    // WAP Rulebook p.59: a buckler gives no save against missile attacks
    if (u.kit.buckler && !u.kit.shield) { const p = armourPlusOf(['buckler'], missile ? 'missile' : 'combat'); if (p) { av -= p; bits.push('buckler') } }
    if (u.kit.barding) { av -= armourPlusOf(['barding'], missile ? 'missile' : 'combat'); bits.push('barding') }
    // a gut-plate: a 6+ armour save against attacks to the front (Cathay / Dogs of War books)
    if (u.kit.gutPlate && front) { av -= 1; bits.push('gut-plate') }
    // the mount's own armour save combines with the rider's, WAP Rulebook p.52
    if (u.mountPlus) { av -= u.mountPlus; bits.push('its mount\'s armour') }
    if (u.kit.armourBonus) { av -= u.kit.armourBonus; bits.push(`+${u.kit.armourBonus} magic item`) }
  }
  // Natural Armour gained during the battle (a spell, an item used): the kit holds what the unit started with
  const gained = u.kit.fixedArmour ? 0 : naturalArmourOf(u) - (u.kit.natural || 0)
  if (gained) { av -= gained; bits.push(`Natural Armour ${gained > 0 ? `gained (+${gained})` : `lost (${gained})`}`) }
  // (not over magic armour whose value 'cannot be improved in any way': magic-item__armour-of-silvered-steel.md)
  if (u.mountArmour && u.mountArmour < av && !u.kit.fixedArmour) { av = u.mountArmour; bits.splice(0, bits.length, `its ${u.chariotMount ? 'chariot' : 'mount'} (${u.mountArmour}+), better than its own armour`) }
  const armoured = u.kit.fixedArmour ? 0 : hasRule(u, 'Armoured Hide') ? Number(ruleValue(u, 'Armoured Hide')) || 1 : 0
  if (armoured) { av -= armoured; bits.push(`Armoured Hide (${armoured})`) }
  // a Hex such as Plague of Rust makes armour worse (spells.js)
  // (magic-item__armour-of-meteoric-iron.md: an armour value that cannot be reduced either)
  // (flag gromrilRune: the Master Rune of Starmetal, WAP Dwarfs p.7 — negative modifiers to the armour save are ignored, as apImmune)
  const apImmune = !!itemFlag(u, 'apImmune', { personal: true }) || !!itemFlag(u, 'gromrilRune', { personal: true })
  if (u.armourMod && !apImmune) { av += u.armourMod; bits.push(`${u.armourMod} from a spell`) }
  // a recorded spell modifier to the armour save (Plague of Rust, WAP Rulebook p.91): a negative number makes the save worse
  const spellSave = av < 7 && !apImmune ? spellMod(currentGame(), u, 'armourSave') : 0
  if (spellSave) { av -= spellSave; bits.push(`${spellSave > 0 ? '+' : ''}${spellSave} from a spell`) }
  // (WAP has no floor of 2+/3+ on armour: the total only caps at 1+ when the save is rolled, WAP Rulebook p.27 —
  // see armourNeed below, so bonuses past 1+ can still cancel Strength modifiers)
  // tow: special-rules__flammable.md: a Flammable model makes no Regeneration save against a Flaming attack
  // (special-rules__regeneration.md itself has no such limit)
  // Regeneration is a ward save, usable except against Flaming Attacks (WAP Rulebook p.45); the Killing Blow and
  // Unstable exceptions are handled by the callers through `wardNoRegen`
  const regen = hasRule(u, 'Regeneration') && !flaming ? Number((ruleValue(u, 'Regeneration') || '').replace('+', '')) || null : null
  // a Ward save from a spell or rule in effect (status.ward, e.g. Oaken Shield, spells.js)
  // the best Ward save in effect (u.wards, e.g. Oaken Shield, spells.js); they do not combine
  // (a ward 'against non-magical attacks' does not stop spells)
  // tow: special-rules__feel-no-pain.md: 6+ Ward against non-magical attacks, 5+ against those of Strength 5 or more
  const fnp = hasRule(u, 'Feel No Pain') && !magical ? [{ value: (strength ?? 0) >= 5 ? 5 : 6, item: null, fnp: true }] : []
  // tow: special-rules__blessings-of-wolffather.md: a 6+ Ward against Flaming Attacks
  if (hasRule(u, 'Blessings of Wolffather')) fnp.push({ value: 7, flaming: 6, prayer: 'Blessings of Wolffather' })
  // WAP Rulebook p.48 (Ethereal): a 2+ Ward save against non-magical attacks, 5+ against Magical Attacks
  if (hasRule(u, 'Ethereal')) fnp.push({ value: etherealWard(magical), source: 'Ethereal' })
  // WAP Rulebook p.43 (Magic Resistance): a (7-X)+ Ward save against damage from spells (a joined character's rule covers the whole unit)
  if (spell) { const mr = magicResistanceWard([u, ...(u.joined || []).filter(c => !c.status?.removed)].flatMap(c => rulesOf(c))); if (mr) fnp.push({ value: mr, source: 'Magic Resistance (WAP Rulebook p.43)' }) }
  // WAP Rulebook p.45 (Magical Ward): a model with the Magical Ward (X+) special rule (an upgrade, an item, its entry) has
  // that Ward save. This is the ONE reader of the printed rule: wards from different sources combine (wardSaveNeed, p.28),
  // so an army file must never read the same rule again (the Dark Elf, Empire and Wood Elf copies were removed)
  if (hasRule(u, 'Magical Ward')) { const v = Number((ruleValue(u, 'Magical Ward') || '').replace('+', '')); if (v >= 2 && v <= 6) fnp.push({ value: v, source: 'Magical Ward' }) }
  // the Dwarfs' runes and the Rune Anvil (dwarfs.js); Chaos Armour and the like (chaos.js)
  // (flag wardByStrength: a Ward save equal to the Strength of the attack, never worse than 6+, and 6+ against an attack with
  // no Strength — the Cloak of the Beastlord, WAP Beastmen p.38)
  if (itemFlag(u, 'wardByStrength', { personal: true })) fnp.push({ value: strength ? Math.max(2, Math.min(6, strength)) : 6, source: itemNameOf(itemWith(u, 'wardByStrength')) })
  fnp.push(...dwarfWards(u))
  fnp.push(...chaosWards(u, { magical, flaming, category: currentGame()?.spellCategory }))
  fnp.push(...beastWards(u))
  fnp.push(...elfWards(u))
  fnp.push(...woodWards(currentGame(), u))
  fnp.push(...deWards(u, strength))
  fnp.push(...lizardWards(u))
  fnp.push(...cathayWards(u))
  fnp.push(...armyHooks.wards(currentGame(), u, { strength, magical, flaming, phase, template, spell, attacker, attackInit })) // per-army Ward saves (armies/index.js)
  // WAP Rulebook, Dodge (X+): a Ward save against attacks in the front arc, several Dodges adding up; not against
  // spells, not against an attacker that Always Strikes First, not while Always Striking Last, not when mounted
  if (dodgeUsable({ arc: arc || (front ? 'front' : 'flank'), magicalAutoHit: spell || autoHit, attackerAlwaysStrikesFirst: !!attacker && hasRule(attacker, 'Always Strikes First'), selfAlwaysStrikesLast: hasRule(u, 'Always Strikes Last'), mounted: !!u.mount || /Cavalry/.test((u.troopType || []).join(' ')) })) {
    for (const r of rulesOf(u)) { const d = /^Dodge \((\d)\+\)$/.exec(r); if (d) fnp.push({ value: Number(d[1]), dodge: true, source: r }) }
  }
  fnp.push(...daemonWards(u))
  // tow: special-rules__vortex-of-souls.md, Light of Protection: a 6+ Ward (tombkings.js)
  if (lightProtected(currentGame(), u, distanceBetween)) fnp.push({ value: 6, source: 'the Light of Protection' })
  // tow: magic-item__master-rune-of-minefather.md: its unit 5+; friendly units within 6" of it 6+ in the Shooting phase
  if (bannersOf(u).includes('master-rune-of-minefather')) fnp.push({ value: 5, source: 'the Master Rune of Minefather' })
  else if (phase === 'shooting' && currentGame()?.units.some(c => c.side === u.side && c.placed && !c.status.removed && bannersOf(c).includes('master-rune-of-minefather') && distanceBetween(c, u) <= 6)) fnp.push({ value: 6, source: 'the Master Rune of Minefather' })
  // tow: magic-item__rune-of-the-dishonoured.md: on its last Wound, a 3+ Ward
  if (itemFlag(u, 'dishonoured', { personal: true }) && (u.models[0]?.wounds ?? 0) === 1) fnp.push({ value: 3, source: 'the Rune of the Dishonoured' })
  // tow: special-rules__blessed-knight.md: Spirit Knight, 5+ Ward against any wounds
  if (hasRule(u, 'Blessed Knight')) fnp.push({ value: 5, source: 'Blessed Knight' })
  // tow: special-rules__blessings-of-the-lady.md (knightland.js)
  const blessing = blessingWard(currentGame(), u, strength)
  if (blessing) fnp.push(blessing)
  // magic-item__shroud-of-iron.md: the bearer and its unit, 6+ against wounds from a non-magical template
  if (template && !magical && [u, ...(u.joined || []).filter(c => !c.status?.removed)].some(c => itemFlag(c, 'shroudOfIron', { personal: true }))) fnp.push({ value: 6, source: 'the Shroud of Iron' })
  // (an item aura's ward: friendly units within its range, units.js itemAuras — the Crown of Claws, WAP Frostland: 5+ against missiles)
  for (const a of itemAuras(currentGame(), u)) if (a.ward) fnp.push({ value: a.ward, shootingOnly: a.vs === 'missile', source: itemNameOf(a.item) })
  // ("after his first Wound ... for the rest of the battle": once any Wound has been lost, healed or not)
  const hurt = (u.status?.woundsTaken || 0) > 0 || u.models.some(m => m.wounds > 0 && m.wounds < (m.startW || m.profile?.W || 1))
  const wards = [...(u.wards || []), ...fnp].filter(w => !(magical && w.nonMagical) && !(w.magicalOnly && !magical) && !(w.shootingOnly && phase !== 'shooting' && !missile) && !(w.afterWound && !hurt)).map(w => ({ ...w, value: Math.min(flaming && w.flaming ? Math.min(w.value, w.flaming) : w.value, fearsome && w.vsFear ? w.vsFear : 7) })).filter(w => w.value <= 6)
  // Ward saves from several sources combine but never past 4+; a single listed ward is kept as it is.
  // Regeneration counts as one more ward source. WAP Rulebook p.28 (Ward Saves) and p.45 (Regeneration)
  const wardNoRegenNeed = wardSaveNeed(wards.map(w => w.value)).need
  const allWards = wardSaveNeed([...wards.map(w => w.value), ...(regen ? [regen] : [])])
  // (a ward object with dodge:true is a Dodge: saveFor's result carries dodge so the 'rerollSave' hook can tell it from other Wards)
  const best = wards.length ? wards.reduce((a, w) => w.value < a.value ? w : a) : null
  // tow: special-rules__hexfire-aura.md: no Ward save within 3" of a Hexfire Dragon (chaos.js)
  const aura = warpfireAura(currentGame(), u)
  // per-army change to the Ward save (registry 'save' hook, kind 'ward'): +1 makes it one easier, never better than 2+
  const wardAdj = (best || regen) && !aura && allWards.need ? armyHooks.save(currentGame(), u, { kind: 'ward', foe: attacker, missile, arc: arc || (front ? 'front' : 'flank') }) : 0
  const ward = (best || regen) && !aura ? (wardAdj && allWards.need ? Math.max(2, allWards.need - wardAdj) : allWards.need) : null
  const wardNoRegen = best && !aura ? (wardAdj && wardNoRegenNeed ? Math.max(2, wardNoRegenNeed - wardAdj) : wardNoRegenNeed) : null
  { const ah = armyHooks.save(currentGame(), u, { kind: 'armour', foe: attacker, missile, arc: arc || (front ? 'front' : 'flank') }); if (ah && av < 7) { av = Math.max(1, av - ah); bits.push(`army rule +${ah}`) } }
  // per-army GRANTED save (registry 'grantSave' hook): used when it beats the armour score the unit has (Shield of Victory)
  for (const g of armyHooks.grantSave(currentGame(), u, { strength, missile, arc: arc || (front ? 'front' : 'flank'), phase })) if (g && g.kind === 'armour' && g.value < av) { av = g.value; bits.push(g.source || 'army rule (granted save)') } // per-army armour save bonus (registry), e.g. WAP Dwarfs p.4 Starmetal Armour
  // (spell__rune-of-oath-and-steel.md: the armour value improved by 1; WAP Rulebook p.27 allows no floor above 1+)
  if (u.status?.oathSteel?.plus && av > 1 && !u.kit.fixedArmour) { av -= 1; bits.push('Rune of Oath & Steel') }
  // tow: special-rules__lion-cloak.md: +1 against non-magical shooting (to 2+)
  // (WAP High Elves p.3, Lion Cloak: Natural Armour (6+) against missile attacks, magical ones too)
  const shotAt = missile || phase === 'shooting'
  if (shotAt && (!magical || isWapUnit(u)) && lionCloak(u) && av > 1) { av -= 1; bits.push('Lion Cloak') }
  // WAP Dark Elves p.3 (Sea Dragon Cloak): Natural Armour (5+) against missile attacks; WAP Northland p.3 (Fur Cloak):
  // Natural Armour (6+) against missile attacks. Natural Armour combines with other armour (WAP Rulebook p.79).
  if (shotAt && isWapUnit(u) && !u.kit.fixedArmour) {
    // (the book's equipment line, or bought in the list: "May take a Sea Dragon Cloak", "May take fur cloaks")
    const g = `${u.equipmentText || ''} ${u.equipment || ''} ${(u.options || []).join(' ')}`.toLowerCase()
    if (/sea dragon cloak/.test(g) && av > 1) { av = Math.max(1, av - 2); bits.push('Sea Dragon Cloak (Natural Armour 5+ against missiles)') }
    // (flag missileArmourPlus: an item's armour bonus against missiles only — the Pelt of Charandis, WAP High Elves, +2
    // with its Natural Armour (6+) counted elsewhere: +1 more; the Cape of Feathers, WAP Wood Elves, Natural Armour (4+): +3)
    { const mp = Number(itemFlag(u, 'missileArmourPlus', { personal: true })) || 0; if (mp && av > 1) { av = Math.max(1, av - mp); bits.push(`${itemNameOf(itemWith(u, 'missileArmourPlus'))} +${mp} against missiles`) } }
    if ((/fur cloak/.test(g) || itemFlag(u, 'furCloak', { personal: true })) && av > 1) { av -= 1; bits.push('fur cloak (Natural Armour 6+ against missiles)') }
    // WAP Ratmen p.29 (Hex Long Rifles, Pavise; the Dogs of War pavise is armour of its own, dogs-of-war.js PAVISE): a 4+ armour save against missile attacks to the front
    if (u.army === 'ratmen' && /\bpavise\b/.test(g) && front && av > 4) { av = 4; bits.push('pavise (4+ against missiles to the front)') }
  }
  // (flag armourSet: an armour save of that value for a while, if better — the Leystone's Glyph of Chamon, itemTables.js)
  { const as = Number(itemFlag(u, 'armourSet', { personal: true })) || 0; if (as && av > as) { av = as; bits.push(`${itemNameOf(itemWith(u, 'armourSet'))} (${as}+)`) } }
  // (flag armourPerWoundLost: +1 to the armour save for each Wound the wearer has suffered this game — the Armour of the Forge,
  // WAP Chaos Dwarfs p.41)
  if (itemFlag(u, 'armourPerWoundLost', { personal: true }) && av > 1) { const m = u.models?.find(m => m.wounds > 0); const lost = m ? Math.max(0, (m.startW || m.profile?.W || 1) - m.wounds) : 0; if (lost) { av = Math.max(1, av - lost); bits.push(`${itemNameOf(itemWith(u, 'armourPerWoundLost'))} +${lost}`) } }
  // tow: magic-item__the-fur-of-sharggu.md: +2 against non-magical shooting (to 2+)
  if (phase === 'shooting' && !magical && itemFlag(u, 'sharggu', { personal: true }) && av > 1) { av = Math.max(1, av - 2); bits.push('the Fur of Sharggu') }
  // tow: magic-item__totem-of-rust.md: every model within 6" of its carrier -1 to its Armour Save rolls
  if (currentGame()?.units.some(c => c.placed && !c.status.removed && bannersOf(c).includes('totem-of-rust') && distanceBetween(c, u) <= 6)) { av += 1; bits.push('Totem of Rust -1') }
  const wardText = (best ? (best.item ? itemNameOf(best.item) : best.fnp ? 'Feel No Pain' : best.prayer || best.source || 'a spell') : '') + (regen ? `${best ? ' + ' : ''}Regeneration ${regen}+` : '') + (allWards.combined ? ' (combined, max 4+)' : '')
  // `regen` is folded into `ward` (it is a ward save in WAP), so callers see regen: null
  return { apImmune, armour: av, armourText: bits.join(' + ') || 'no armour', ward, wardNoRegen, dodge: !!(best && best.dodge && !regen), noWards: aura, wardText, regen: null, regenValue: regen }
}

// The score needed on an armour save die against an attack of Strength S carrying Armour Piercing (X),
// from a saveFor result: its armour value is turned into a plus-value, the Strength modifier and AP are
// taken off, and 7 comes back when no save is possible. A natural 1 still always fails (the caller's job).
// WAP Rulebook p.27-28 (Saving Throws, Negative Save Modifiers), p.46 (Armour Piercing)
export function armourNeed (sv, S = 0, apX = 0) {
  if (sv.armour >= 7) return 7
  const r = armourSaveNeed({ plus: 7 - sv.armour, S: sv.apImmune ? 0 : S, ap: sv.apImmune ? 0 : apX })
  return r.need ?? 7
}

// Save dice re-rolled by the bearer's magic items. `kind`: 'armour', 'ward' or 'regen'; `ok(d, i)`
// says whether a die passes. Natural 1s: Dawnstone (armour), Necklace of Blessed Teef (all
// three); a single failed armour save once a game: Luckstone, Witch Hunter's Ward.
export function itemSaveRerolls (game, t, kind, dice, ok, extra = {}) {
  const notes = []
  // general-principles__re-rolls.md: no single dice is re-rolled more than once
  const done = dice.map(() => false)
  // tow: spell__cunnings-curse.md: the cursed unit must re-roll any Armour Save roll of a natural 6
  if (kind === 'armour' && t.status?.morksCurse && dice.includes(6)) {
    const again = rollDiceFn(game.rng, dice.filter(d => d === 6).length)
    let j = 0
    dice = dice.map((d, i) => { if (d !== 6) return d; done[i] = true; return again[j++] })
    notes.push(`Cunning's Curse: ${again.length} natural 6${again.length === 1 ? '' : 's'} re-rolled [${again.join(' ')}]`)
  }
  // spell re-rolls of armour saves (WAP Rulebook p.92, Harmonic Convergence / Curse of the Midnight Wind)
  if (kind === 'armour') for (const rr of spellRerolls(game, t, 'armourSave')) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && rr.test(dice[i], ok(dice[i], i)))
    if (!idx.length) continue
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} Armour Save${idx.length === 1 ? '' : 's'} re-rolled (${rr.why}): [${again.join(' ')}]`)
  }
  // tow: magic-item__blasted-standard.md: in the Shooting phase, natural 1s on Armour Saves re-rolled
  if (kind === 'armour' && game.phase === 'shooting' && itemFlag(t, 'blasted') && dice.some((d, i) => d === 1 && !done[i])) {
    const idx = dice.map((d, i) => i).filter(i => dice[i] === 1 && !done[i])
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} natural 1${idx.length === 1 ? '' : 's'} re-rolled (Blasted Standard): [${again.join(' ')}]`)
  }
  // (flag luckyChariot: failed armour and Ward saves re-rolled while its bearer rides a chariot — the Lucky Banner, WAP O&G)
  if ((kind === 'armour' || kind === 'ward') && itemFlag(t, 'luckyChariot', { personal: true }) && /chariot/i.test(`${(t.troopType || []).join(' ')} ${t.mountChoice || ''} ${t.mount?.name || ''}`)) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) { const again = rollDiceFn(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true }); notes.push(`${idx.length} failed re-rolled (the Lucky Banner): [${again.join(' ')}]`) }
  }
  // (one dice of the bearer's choice re-rolled: gearMore.js useOneReroll)
  if (kind === 'armour' || kind === 'ward') { const one = useOneReroll(game, t, dice, (d, i) => done[i] || ok(d, i)); if (one) notes.push(one) }
  // (Curse of the Ancient Witch: successful armour saves are rolled again)
  if (kind === 'armour' && t.status?.mustRerollSaves) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && ok(dice[i], i))
    if (idx.length) { const again = rollDiceFn(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true }); notes.push(`${idx.length} saved re-rolled (the Ancient Witch's curse): [${again.join(' ')}]`) }
  }
  // (Rapid Regeneration on what already regenerates well: failed Ward saves re-rolled)
  if (kind === 'ward' && t.status?.rerollRegen) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) { const again = rollDiceFn(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true }); notes.push(`${idx.length} failed re-rolled (Rapid Regeneration): [${again.join(' ')}]`) }
  }
  // (items re-rolling natural 1s on one kind of save)
  if (((kind === 'armour' && itemFlag(t, 'rerollArmour1', { personal: true })) || (kind === 'ward' && itemFlag(t, 'rerollWard1', { personal: true }))) && dice.some((d, i) => d === 1 && !done[i])) {
    const idx = dice.map((d, i) => i).filter(i => dice[i] === 1 && !done[i])
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} natural 1${idx.length === 1 ? '' : 's'} re-rolled (its item): [${again.join(' ')}]`)
  }
  // (the caller's re-roll of natural 1s: the Purifying Salt in a challenge, WAP Nippon p.42)
  if (extra.rerollOnes && dice.some((d, i) => d === 1 && !done[i])) {
    const idx = dice.map((d, i) => i).filter(i => dice[i] === 1 && !done[i])
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} natural 1${idx.length === 1 ? '' : 's'} re-rolled (${extra.rerollOnes}): [${again.join(' ')}]`)
  }
  // tow: spell__rune-of-oath-and-steel.md: failed Armour Saves re-rolled
  if (kind === 'armour' && t.status?.oathSteel && dice.some((d, i) => !ok(d, i) && !done[i])) {
    const idx = dice.map((d, i) => i).filter(i => !ok(dice[i], i) && !done[i])
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} failed re-rolled (Rune of Oath & Steel): [${again.join(' ')}]`)
  }
  // tow: special-rules__starmetal-armour.md: natural 1s on an Armour Save roll re-rolled (dwarfs.js)
  // (special-rules__defensive-stance.md: Jade Warriors the same in combat, unless they charged — cathay.js)
  if (kind === 'armour' && (gromrilArmour(t) || defensiveStance(game, t)) && dice.some((d, i) => d === 1 && !done[i])) {
    const k = dice.filter((d, i) => d === 1 && !done[i]).length
    const again = rollDiceFn(game.rng, k)
    let j = 0
    dice = dice.map((d, i) => { if (d !== 1 || done[i]) return d; done[i] = true; return again[j++] })
    notes.push(`${k} natural 1${k === 1 ? '' : 's'} re-rolled (${gromrilArmour(t) ? 'Starmetal Armour' : 'Defensive Stance'}): [${again.join(' ')}]`)
  }
  // per-army re-roll of failed saves (registry 'rerollSave' hook): every failed die once, never one already re-rolled
  if (armyHooks.rerollSave(game, t, { kind, dodge: !!extra.dodge, foe: game?.combatAttacker || null })) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) {
      const again = rollDiceFn(game.rng, idx.length)
      idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
      notes.push(`${idx.length} failed ${kind} save${idx.length === 1 ? '' : 's'} re-rolled (army rule): [${again.join(' ')}]`)
    }
  }
  // per-army re-roll of natural 1s on armour saves (registry 'rerollArmour1s' hook), e.g. Founder's Hammer
  if (kind === 'armour' && dice.some((d, i) => d === 1 && !done[i]) && armyHooks.rerollArmour1s(game, t, { foe: game?.combatAttacker || null })) {
    const idx = dice.map((d, i) => i).filter(i => dice[i] === 1 && !done[i])
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} natural 1${idx.length === 1 ? '' : 's'} re-rolled (army rule): [${again.join(' ')}]`)
  }
  const flag = { armour: 'rerollArmour1', ward: 'rerollWard1', regen: 'rerollRegen1' }[kind]
  const ones = itemWith(t, flag)
  if (ones && itemFlag(t, flag, { personal: true }) && dice.some((d, i) => d === 1 && !done[i])) {
    const k = dice.filter((d, i) => d === 1 && !done[i]).length
    const again = rollDiceFn(game.rng, k)
    let j = 0
    dice = dice.map((d, i) => { if (d !== 1 || done[i]) return d; done[i] = true; return again[j++] })
    notes.push(`${k} natural 1${k === 1 ? '' : 's'} re-rolled (${itemNameOf(ones)}): [${again.join(' ')}]`)
  }
  // magic-item__armour-of-dark-faith.md: failed armour saves re-rolled, until the wearer has lost a Wound
  if (kind === 'armour' && itemFlag(t, 'darkFaith', { personal: true }) && !t.models.some(m => m.wounds < (m.startW || 1))) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) {
      const again = rollDiceFn(game.rng, idx.length)
      idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
      notes.push(`${idx.length} failed re-rolled (Armour of Dark Faith): [${again.join(' ')}]`)
    }
  }
  // an item re-rolling its bearer's failed Ward saves (flag rerollWardFailed: the Mantle of Leaves, WAP Wood Elves; the
  // Brooch of Stoutheart, WAP Halflings), each die once
  if (kind === 'ward' && !extra.dodge && itemFlag(t, 'rerollWardFailed', { personal: true })) { // (Magical Ward saves, not a Dodge)
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) {
      const again = rollDiceFn(game.rng, idx.length)
      idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
      notes.push(`${idx.length} failed Ward save${idx.length === 1 ? '' : 's'} re-rolled (${itemNameOf(itemWith(t, 'rerollWardFailed'))}): [${again.join(' ')}]`)
    }
  }
  // (flag rerollRegen1: failed Regeneration results of 1 re-rolled — Lifebloom Silt, WAP Albion p.17, p.22; read
  // as the unit's Ward save when Regeneration is its only one, as for a Fenbeast)
  if (kind === 'ward' && itemFlag(t, 'rerollRegen1', { personal: true }) && hasRule(t, 'Regeneration')) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && dice[i] === 1)
    if (idx.length) { const again = rollDiceFn(game.rng, idx.length); idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true }); notes.push(`${idx.length} Regeneration roll${idx.length === 1 ? '' : 's'} of 1 re-rolled (${itemNameOf(itemWith(t, 'rerollRegen1'))}): [${again.join(' ')}]`) }
  }
  // WAP Rulebook p.96 (Dawnstone): the bearer re-rolls failed armour saves (each die once)
  if (kind === 'armour' && itemFlag(t, 'rerollArmourFailed', { personal: true })) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && !ok(dice[i], i))
    if (idx.length) {
      const again = rollDiceFn(game.rng, idx.length)
      idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
      notes.push(`${idx.length} failed re-rolled (${itemNameOf(itemWith(t, 'rerollArmourFailed'))}): [${again.join(' ')}]`)
    }
  }
  // WAP Rulebook p.96 (Lucky Trinket, one use only): re-roll a single failed armour or Ward save
  if (kind === 'armour' || kind === 'ward') {
    const trinket = oneUseItems(t, 'failed-save', 'reroll')[0]
    const i = trinket ? dice.findIndex((d, k) => !done[k] && !ok(d, k)) : -1
    if (i >= 0) {
      const r = rollDiceFn(game.rng, 1)[0]
      useOneUse(game, t, trinket, `re-rolls a failed ${kind} save ${dice[i]}: rolled ${r}`)
      dice = dice.map((d, k) => k === i ? r : d); done[i] = true
    }
  }
  const once = kind === 'armour' && itemFlag(t, 'armourRerollOnce', { personal: true }) && itemWith(t, 'armourRerollOnce')
  if (once) {
    // a failed save not already re-rolled, and one a 6 could still pass (no point spending it on a hopeless save)
    const i = dice.findIndex((d, k) => !done[k] && !ok(d, k) && ok(6, k))
    if (i >= 0) {
      const r = rollDiceFn(game.rng, 1)[0]
      notes.push(`${itemNameOf(once)} re-rolls a failed ${dice[i]}: ${r} (once a game)`)
      dice = dice.map((d, k) => k === i ? r : d)
      spendItem(t, once)
    }
  }
  // per-army FORCED re-roll of a successful save (registry 'rerollSuccess' hook): the new roll stands, even if worse
  if (dice.some((d, i) => !done[i] && ok(d, i)) && armyHooks.rerollSuccess(game, t, { kind, foe: game?.combatAttacker || null })) {
    const idx = dice.map((d, i) => i).filter(i => !done[i] && ok(dice[i], i))
    const again = rollDiceFn(game.rng, idx.length)
    idx.forEach((i, k) => { dice[i] = again[k]; done[i] = true })
    notes.push(`${idx.length} successful ${kind} save${idx.length === 1 ? '' : 's'} re-rolled (army rule, the new roll stands): [${again.join(' ')}]`)
  }
  return { dice, done, note: notes.length ? ' — ' + notes.join('; ') : '' } // (done: the dice already re-rolled, none re-rolled twice)
}

// The order casualties are taken in. A Motley Crew loses them spread over its kinds of model (the most
// numerous kind first: special-rules__motley-crew.md, Casualty Removal); otherwise rank and file from
// the back.
function casualtyOrder (u) {
  const rank = alive(u).filter(m => m.role === 'rank')
  // (special-rules__grail-reliquae.md: the Reliquae loses no Wounds while any Battle Pilgrim remains: it goes last)
  if (!u.motley) return rank.reverse()
  const kind = m => `${m.type || ''}|${m.kit || ''}`
  const left = new Map()
  for (const m of [...rank].reverse()) { const k = kind(m); if (!left.has(k)) left.set(k, []); left.get(k).push(m) }
  const out = []
  while ([...left.values()].some(a => a.length)) {
    const k = [...left.entries()].filter(([, a]) => a.length).sort((x, y) => y[1].length - x[1].length)[0][0]
    out.push(left.get(k).shift())
  }
  return out
}
// The weapon key recorded for this unit (or, for a Motley Crew kit twin, for that kit) in the current turn's
// Choose & Fight sub-phase (rules/weaponChoice.js chooseCombatWeapon), or null.
function recordedWeapon (u) {
  const c = u.status?.weaponChoice
  if (!c) return null
  const g = currentGame()
  // no game in progress: nothing says which turn the choice was for, so it is not honoured
  if (!g || c.turn !== `${g.round}:${g.active}`) return null
  return u._kitName ? (c.kits?.[u._kitName] ?? null) : (c.unit ?? null)
}
// A Motley Crew model's own combat weapon (its per-model option), as meleeWeaponOf gives it.
// The unit as one kit of a Motley Crew's models sees it (special-rules__motley-crew.md, p.174): a twin of the
// unit with that kit's option added. Cached in u._kits, which equip() clears when the kit is rebuilt.
export function kitTwin (u, kit) {
  u._kits = u._kits || {}
  if (!u._kits[kit]) { const twin = { ...u, options: [...u.options, kit], kit: null, motley: false, _kitName: kit, _kits: null }; equip(twin); u._kits[kit] = twin }
  return u._kits[kit]
}
export function meleeWeaponOfKit (u, kit, opts = {}) {
  if (!kit) return meleeWeaponOf(u, opts)
  return meleeWeaponOf(kitTwin(u, kit), opts)
}

// Take `n` wounds off the unit: rank and file from the back first, the command group last,
// a many-Wound model losing all of its Wounds before the next. Returns the Wounds taken.
// Which enemy unit is dealing the wounds being resolved now (null if unknown): the unit whose blows combat.js is resolving, or the last shooter.
function killerOf (game, u) {
  const k = game.combatKiller != null && game.combatKillerUnit && game.combatKillerUnit.side !== u.side ? game.combatKillerUnit : game.phase === 'shooting' && game.lastShooter && game.lastShooter.side !== u.side ? game.lastShooter : null
  return k
}
// (a Grail Reliquae bought as an upgrade is struck as soon as the plain Pilgrims are gone, before the command group,
// WAP Knightland p.26)
const specialOrder = u => u.upgradeFlags?.alwaysBlessed ? ['reliquae', 'musician', 'standard', 'monk', 'champion'] : ['musician', 'standard', 'monk', 'champion', 'reliquae', 'cart']
export function applyWounds (game, u, n, source = '') {
  if (n <= 0) return 0
  if (u.status?.entombed && !/Crevasse|Pit of the Underworld/i.test(source)) return 0 // (Entomb: only the Lore of Geomancy harms it)
  // tow: special-rules__monster-handlers.md: each unsaved wound on the monster, a D6 — 5+ a handler is removed instead
  if (u.handlers?.some(h => h.count > 0) && !/misfire|malfunction|its own|Furnace|Caged/i.test(source)) {
    const d = rollDiceFn(game.rng, n)
    let k = 0
    for (const x of d) { const h = u.handlers.find(h => h.count > 0); if (x >= 5 && h) { h.count--; k++ } }
    if (k) say(game, 'roll', `${u.name}'s handlers: [${d.join(' ')}] — ${k} handler${k === 1 ? '' : 's'} removed instead of the monster losing a Wound.`)
    n -= k
    if (n <= 0) return 0
  }
  const fell0 = fallenSnapshot(u)
  const order = [...casualtyOrder(u), ...specialOrder(u).map(r => alive(u).find(m => m.role === r)).filter(Boolean)]
  let left = n
  let killed = 0
  let taken = 0
  for (const m of order) {
    if (!left) break
    // magic-item__grail-pendant.md: single use — losing its last Wound, a D6: 2+ and that Wound is not lost
    if (m.wounds === 1 && left >= 1 && grailPendant(game, u)) { left--; continue }
    // (flag deathSave: Wounds that would kill the bearer, a D6 — 2+ and the killing Wound is negated, the item destroyed — the
    // Heart of Evergrove, WAP High Elves p.35; he is left on his last Wound)
    // (only the killing Wound is negated: the rest of the batch is still applied, the item now gone)
    if (m.wounds <= left && heartSave(game, u)) left -= 1
    // (an army rule that keeps a model on its last Wound: rules/armyWiring.js)
    // (the model keeps one Wound and the rest of what would have killed it is lost with it)
    if (m.wounds <= left && !/Killing Blow|no saves|slain/i.test(source) && armyHooks.deathSave(game, u, { model: m })) { say(game, 'good', `${u.name} stays on its last Wound.`); taken += m.wounds - 1; m.wounds = 1; left = 0; continue }
    const t = Math.min(left, m.wounds)
    m.wounds -= t
    left -= t
    taken += t
    if (m.wounds <= 0) killed++
  }
  u.status.woundsTaken = (u.status.woundsTaken || 0) + taken
  // (the Daemonhead Helmet: the unit that caused its bearer's first Wound, for combat.js)
  if (taken && !u.status.helmetFoe && itemFlag(u, 'doubleSvsWounder', { personal: true })) { const k = killerOf(game, u); if (k) u.status.helmetFoe = k.id }
  if (taken) armyHooks.woundTaken(currentGame() || game, u, { n: taken, attacker: killerOf(game, u), how: source, phase: game?.phase }) // registry 'woundTaken' hook
  if (killed) armyHooks.modelsSlain(currentGame() || game, u, { slain: killed, killer: killerOf(game, u), how: source }) // registry 'modelsSlain' hook
  reportFallen(game, u, fell0)
  const lostCmd = ['champion', 'standard', 'musician'].filter(r => u.models.some(m => m.role === r && m.wounds <= 0) && !u.status[`lost_${r}`])
  for (const r of lostCmd) u.status[`lost_${r}`] = true
  say(game, killed ? 'bad' : '', `${u.name} loses ${taken} Wound${taken === 1 ? '' : 's'}${source ? ` (${source})` : ''}: ${killed} model${killed === 1 ? '' : 's'} removed, ${modelCount(u)} left.${lostCmd.length ? ' Its ' + lostCmd.join(' and ') + ' fell.' : ''}`)
  if (isDead(u) && !rebirth(game, u)) removeUnit(game, u, 'wiped out') // (the Verse of Rebirth: gearMagic.js)
  return taken
}

// Take a unit off the table for good, and out of every combat it was in. The ONE way a unit
// leaves play: wiped out by wounds, run down, fled off the table, misfired, abandoned.
export function disengageAll (game, u) {
  // every unit that lists it, not only those it lists (the two records can differ after a
  // pursuit or a fall)
  for (const o of game.units) {
    if (o === u || !o.engagedWith?.[u.id]) continue
    delete o.engagedWith[u.id]
    if (!Object.keys(o.engagedWith).length) o.status.engaged = false
  }
  u.engagedWith = {}
  u.status.engaged = false
}
export function removeUnit (game, u, how) {
  if (u.status.removed) return
  if (!/fled|escaped|off the table|reserve/i.test(how || '')) { unitDeath(game, u); gearDeath(game, u) } // (the Heart of Woe: gearMore.js)
  // tow: special-rules__aura-of-the-fay.md: slain, Spirit Knight leaves the battle but may be awakened again, each
  // time at -1 to the roll and -1 Wounds (minimum 1); the enemy wins Victory Points only the first time (victory.js)
  if (hasRule(u, 'Aura of the Fay') && /wiped out|Killing Blow|slain|attacks|hits|Wound/i.test(how)) {
    u.status.faySlain = (u.status.faySlain || 0) + 1
    disengageAll(game, u)
    u.placed = false; u.reserve = true; u.status.arriving = false
    for (const m of u.models) { m.wounds = Math.max(1, (m.startW || 1) - u.status.faySlain); m.profile = { ...m.profile, W: m.wounds } }
    say(game, 'bad', `${u.name} is struck down — and fades from the battlefield. He may yet awaken again (-${u.status.faySlain} to the roll).`)
    syncJoined(game)
    return
  }
  // magic__escapology.md (Sorcerous Ruse): the first time the Wizard falls, a D6 — 4+ it recovers a Wound
  if (/wiped out/.test(how) && u.wizard?.ruse === 'escapology' && !u.wizard.ruseUsed) {
    u.wizard.ruseUsed = true
    const r = rollDiceFn(game.rng, 1)[0]
    say(game, r >= 4 ? 'good' : 'roll', `${u.name} uses its Sorcerous Ruse, Escapology: D6 = ${r} — ${r >= 4 ? 'it thwarts death and recovers a Wound!' : 'it must face its fate.'}`)
    if (r >= 4) { const m = u.models[0]; m.wounds = 1; u.status.woundsTaken = Math.max(0, (u.status.woundsTaken || 0) - 1); return }
  }
  // tow: special-rules__too-horrible-to-die.md: a Hell Pit Abomination may rise again — before anything counts it gone (ratmen.js)
  if (/wiped out/.test(how) && tooHorribleToDie(game, u)) return
  concealerGone(game, u)
  hiddenHostLost(game, u) // WAP Rulebook p.42: models hidden in it are lost
  // (the Unit Strength it had: its models' as they stood at the start of the battle)
  const usBefore = u.models.length * (troopType(u).us === 'wounds' ? 1 : (troopType(u).us || 1))
  u._panicFrom = usBefore
  // tow: command-groups__trophies-of-war-command-groups.md: a unit run down while fleeing, or destroyed in combat by an
  // enemy unit, gives up its standard as a trophy (not one destroyed by shooting, spells or the like)
  // (in combat: only while an enemy unit's blows are being resolved — combat.js sets game.combatKiller)
  const inCombat = game.phase === 'combat' && game.combatKiller != null && game.combatKiller !== u.side
  // (special-rules__peasantry.md: a Peasantry unit's standard cannot be counted as a trophy of war)
  // WAP Rulebook p.86 (Seized Standards): 25 VP per standard bearer removed by a successful pursuit or slain in combat; the Battle
  // Standard Bearer instead 100. Not for shooting, spells or anything outside combat.
  if ((/run down/i.test(how) || inCombat) && !hasRule(u, 'Peasantry') && (u.isBSB || u.models.some(m => m.role === 'standard')) && !u.status.lost_standard && !u.status.trophyTaken) {
    u.status.trophyTaken = true
    game.trophies = game.trophies || [[], []]
    // magic-item__conquerors-tapestry.md: a standard captured by its unit is worth 100
    const by = game.combatKillerUnit && game.combatKillerUnit.side !== u.side ? game.combatKillerUnit : null
    game.trophies[1 - u.side].push({ name: u.name, value: u.isBSB ? 100 : (by && (itemFlag(by, 'tapestry') || chainmaker(by)) ? 100 : 25), bsb: !!u.isBSB })
    say(game, 'good', `${game.sides[1 - u.side].name} claims the standard of ${u.name} as a TROPHY OF WAR.`)
  }
  // the Vampire Counts: the Death of a General; a Terrorgheist's Infested (vampires.js)
  if (/wiped out/.test(how)) { generalFalls(game, u); infested(game, u, spellHitsLate, distanceBetween) }
  // the Desert Dead: the Curse of the Necropolis; a Casket of Souls' Unbound Spirits (tombkings.js)
  // (the known world Unbound Spirits is replaced by the WAP Unleashed Souls through the 'unitDestroyed' hook: WAP Desert Dead p.27)
  if (/wiped out/.test(how)) armyHooks.unitDestroyed(game, u, { how, killer: killerOf(game, u) }) // registry 'unitDestroyed' hook
  // tow: special-rules__explosive-demise.md (chaos.js)
  if (/wiped out/.test(how)) explosiveDemise(game, u, spellHitsLate)
  // tow: special-rules__from-the-ashes.md: a Fire Phoenix may be reborn (highelves.js)
  if (/wiped out/.test(how) && !u.status.ashesTried) { u.status.ashesTried = true; if (fromTheAshes(game, u, spellHitsLate)) { u.status.ashesTried = false; return } }
  // tow: special-rules__timmm-berrr.md: a falling behemoth — the winner of a roll-off picks an arc;
  // units there in base contact suffer D6 hits at its Strength, AP -1 (here: the arc is rolled)
  if (/wiped out/.test(how) && hasRule(u, 'Timmm-berrr!') && Object.keys(u.engagedWith || {}).length && !u.status.falling) {
    u.status.falling = true // it falls once, whatever its fall does to others
    const S = u.models[0]?.profile.S ?? 6
    // the arc it falls into: rolled (front, flank or rear), standing in for the roll-off winner's choice
    const fall = ['front', 'flank', 'rear'][Math.floor(game.rng() * 3)]
    say(game, 'roll', `${u.name} topples into its ${fall} arc.`)
    for (const id of Object.keys(u.engagedWith)) {
      const o = game.units.find(x => x.id === id)
      if (!o || o.status.removed || o.status.falling || isDead(o)) continue
      const arc = arcOf(u, centreOf(o))
      if (fall === 'flank' ? !(arc === 'left' || arc === 'right') : arc !== fall) continue
      const n = rollDiceFn(game.rng, 1)[0]
      const T = (alive(o).find(m => m.role === 'rank') || alive(o)[0])?.profile.T ?? 3
      const need = toWoundNeed(S, T)
      const d = rollDiceFn(game.rng, n)
      const w = need == null ? 0 : d.filter(x => x !== 1 && x >= need).length
      const sv = saveFor(o, { strength: S, fearsome: hasRule(u, 'Fear') || hasRule(u, 'Terror') })
      const needF = armourNeed(sv, S, 1) // WAP Rulebook p.27-28; the old extra -1 kept as Armour Piercing (1)
      const okF = x => x !== 1 && needF <= 6 && x >= needF
      const sd = itemSaveRerolls(game, o, 'armour', rollDiceFn(game.rng, w), okF).dice
      let un = sd.filter(x => !okF(x)).length
      if (un && sv.ward) un -= rollDiceFn(game.rng, un).filter(x => x >= sv.ward).length
      say(game, 'roll', `TIMMM-BERRR! ${u.name} falls on ${o.name}: D6 = ${n} Strength ${S} hits, AP -1: wounds [${d.join(' ')}] need ${need}+ — ${w}; saves [${sd.join(' ')}] — ${un} unsaved.`)
      if (un) applyWounds(game, o, un, `the falling ${u.name}`)
    }
  }
  // a unit cut down around its characters: they are still in base contact, and fight on
  const survivor = /wiped out/.test(how) && (u.joined || []).find(c => !c.status.removed && c.models.some(m => m.wounds > 0))
  if (survivor && Object.keys(u.engagedWith || {}).length) {
    survivor.engagedWith = {}
    survivor.status.engaged = true
    // (only both ways round: an enemy with no arc for the unit would get an undefined one — 2026-10-07)
    for (const [id, arc] of Object.entries(u.engagedWith)) {
      const o = game.units.find(x => x.id === id)
      if (!arc || !o?.engagedWith?.[u.id]) continue
      survivor.engagedWith[id] = arc
      o.engagedWith[survivor.id] = o.engagedWith[u.id]
    }
    if (!Object.keys(survivor.engagedWith).length) survivor.status.engaged = false
    survivor.status.keepEngaged = true
  }
  disengageAll(game, u)
  u.status.removed = true
  u.status.destroyed = how
  say(game, 'bad', `${u.name} is destroyed (${how}).`)
  syncJoined(game)
  // tow: the-psychology-of-war__common-causes-of-panic.md: friends within 6" of it test for Panic (shooting.js)
  if (!u.status.fanatic) friendDestroyed(game, u, usBefore)
}

// Multiple Wounds: each unsaved wound is multiplied, but on ONE model only — excess Wounds do
// not spill over onto the next (tow: special-rules__multiple-wounds.md). `each` is the list of
// Wounds each unsaved wound causes.
function heartSave (game, u) {
  const id = itemFlag(u, 'deathSave', { personal: true }) ? itemWith(u, 'deathSave') : null
  if (!id || !ITEM_EFFECTS[id]) return false
  const r = rollDiceFn(game.rng, 1)[0]
  say(game, 'roll', `${u.name} would be slain — ${itemNameOf(id)}: D6 ${r}, ${r >= 2 ? 'the Wound is negated and the item destroyed' : 'he falls'}.`)
  if (r >= 2) spendItem(u, id)
  return r >= 2
}
function grailPendant (game, u) {
  if (!itemFlag(u, 'grailPendant', { personal: true }) || itemLeft(u, 'grail-pendant') <= 0) return false
  spendItem(u, 'grail-pendant')
  const r = rollDiceFn(game.rng, 1)[0]
  say(game, 'roll', `${u.name} would lose its last Wound — the Grail Pendant (single use): ${r}, ${r >= 2 ? 'the Wound is not lost' : 'it falls'}.`)
  return r >= 2
}
// magic-item__charmed-shield.md: once a game, a 5+ Ward against a single wound — rolled at a Ward save, on the first
// unsaved wound, when the bearer has no better Ward and Ward saves are allowed; after that an ordinary shield.
// Returns the wounds it saved (0 or 1).
export function charmedWard (game, u, n, sv) {
  // WAP Rulebook p.96: Opal Amulet (a Ward save 2+ against the first unsaved wound) and Charmed Shield (the first hit is
  // ignored on a 2+). Both are one use only and are used up whether or not the roll works. The engine takes both at the
  // first unsaved wound, since the hit-by-hit flow has already passed (a Charmed Shield's hit would be one of these wounds).
  // Each item stops one wound at most. Read from the item's own effect record (itemEffects.js oneUse).
  let warded = 0
  const ids = [...oneUseItems(u, 'first-unsaved-wound', 'ward'), ...oneUseItems(u, 'first-hit', 'ignore-hit')]
  for (const id of ids) {
    if (n - warded <= 0) break
    const does = ITEM_EFFECTS[id].oneUse.does
    if (does.kind === 'ward' && sv?.noWards) continue // (no Ward save allowed at all)
    const need = does.save ?? does.roll
    const r = rollDiceFn(game.rng, 1)[0]
    useOneUse(game, u, id, `${does.kind === 'ward' ? `Ward save ${need}+ against a single wound` : `the hit is ignored on a ${need}+`}: rolled ${r}, ${r >= need ? 'saved' : 'not saved'}.`)
    if (r >= need) warded++
  }
  return warded
}
// WHERE THE MODELS STOOD, taken before wounds are dealt, so the table can flash those that fell twice before they go (view/board.js
// flashFallen; TylenRahl, 2026-12-07: "flash twice the models that will be removed then remove them"). The game state is already
// final when this is reported; nothing here changes a rule, and nothing runs where no table is listening (the tests).
function fallenSnapshot (u) {
  try { return new Map(modelSlots(u).map(s => [s.model, s.at])) } catch { return null }
}
function reportFallen (game, u, before) {
  const g = currentGame() || game
  if (!before || !g?.onFallen) return
  const spots = []
  for (const [m, at] of before) if (m.wounds <= 0) spots.push({ x: at.x, y: at.y })
  if (spots.length) g.onFallen({ unit: u, spots, w: u.base?.w || 1, d: u.base?.d || 1, facing: u.facing || 0 })
}
export function applyMultipleWounds (game, u, each, source = '') {
  // magic-item__icon-of-fortitude.md: immune to Multiple Wounds (X): each such wound is a single wound
  // (a Killing Blow or Monster Slaying Blow is not Multiple Wounds)
  // (magic-item__anointed-armour.md: so too while the wearer has the Blessings of the Lady)
  if ((itemFlag(u, 'mwImmune', { personal: true }) || (itemFlag(u, 'anointed', { personal: true }) && blessingWard(currentGame(), u, 0))) && !/Killing Blow|Monster/.test(source) && each.some(w => w > 1)) { say(game, '', `${u.name}'s ${itemFlag(u, 'mwImmune', { personal: true }) ? 'magic item' : 'Anointed Armour'}: immune to Multiple Wounds, each wound is a single wound.`); each = each.map(() => 1) }
  // tow: special-rules__stone-skeleton.md: each Multiple Wounds wound one fewer (to 1)
  // registry 'halveMultipleWounds' hook: each Multiple Wounds wound is halved, rounding up (Stone Skeleton, WAP Ogre Clans p.34)
  if (each.some(w => w > 1) && armyHooks.halveMultipleWounds(currentGame() || game, u, { source })) { each = each.map(w => Math.ceil(w / 2)); say(game, '', `${u.name}: Multiple Wounds halved, rounding up (army rule).`) }
  // tow: special-rules__monster-handlers.md: one D6 for each unsaved wound — 5+ a handler is removed instead of it
  if (u.handlers?.some(h => h.count > 0)) {
    const d = rollDiceFn(game.rng, each.length)
    const keep = []
    each.forEach((w, i) => { const h = u.handlers.find(h => h.count > 0); if (d[i] >= 5 && h) h.count--; else keep.push(w) })
    if (keep.length < each.length) say(game, 'roll', `${u.name}'s handlers: [${d.join(' ')}] — ${each.length - keep.length} handler${each.length - keep.length === 1 ? '' : 's'} removed instead.`)
    each = keep
  }
  let taken = 0
  const fell0 = fallenSnapshot(u)
  const slainBefore = u.models.filter(m => m.wounds <= 0).length
  for (const w of each) {
    const order = [...casualtyOrder(u), ...specialOrder(u).map(r => alive(u).find(m => m.role === r)).filter(Boolean)]
    const m = order[0]
    if (!m) break
    if (m.wounds <= w && (grailPendant(game, u) || heartSave(game, u))) { const keep = m.wounds - 1; taken += keep; m.wounds = 1; continue }
    const t = Math.min(w, m.wounds)
    m.wounds -= t
    taken += t
  }
  u.status.woundsTaken = (u.status.woundsTaken || 0) + taken
  reportFallen(game, u, fell0)
  { const slain = u.models.filter(m => m.wounds <= 0).length - slainBefore; if (slain > 0) armyHooks.modelsSlain(currentGame() || game, u, { slain, killer: killerOf(game, u), how: source }) } // registry 'modelsSlain' hook
  for (const r of ['champion', 'standard', 'musician']) if (u.models.some(m => m.role === r && m.wounds <= 0)) u.status[`lost_${r}`] = true
  say(game, 'bad', `${u.name} loses ${taken} Wound${taken === 1 ? '' : 's'}${source ? ` (${source})` : ''} — ${each.length} unsaved wound${each.length === 1 ? '' : 's'} of ${each.join(', ')} each; ${modelCount(u)} model${modelCount(u) === 1 ? '' : 's'} left.`)
  if (isDead(u) && !rebirth(game, u)) removeUnit(game, u, 'wiped out') // (the Verse of Rebirth: gearMagic.js)
  return taken
}
