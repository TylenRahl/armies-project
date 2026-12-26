// The Dwarf RUNIC ITEM system (WAP Dwarfs pp.5-11, sources/text/dwarfs.txt). Pure: no engine imports except the item table.
//
// How it reaches the engine: every printed rune is an item in data/wap/items.js (id `dwarfs:<slug>`, category 'rune').
// A selection lists runes in sel.items, a rune repeated as many times as the player buys it ("Rune of Fire" x2).
// Runes of one kind (weapon, armour, talisman, banner, engineering, tattoo) form ONE runic item, up to three runes
// (p.5 rule 1). `groupRunes` turns the runes of a selection into one synthetic item per kind: an ordinary magic item
// (category weapon / armour / talisman / standard) that itemEffects.js reads like any other (p.5: "a runic item is no
// different from a magic item").
//
// Prices (p.5 rule 4): "5/10/20" gives the price of the first, second and third rune of that kind: the Nth copy costs the
// Nth number. The tiers are in the item table (pointsTiers).

import { ITEMS, slug } from '../data/wap/items.js'

// ---- the rune table -------------------------------------------------------------------------------------------------
// slot: weapon | armour | talisman | banner | engineering | tattoo.  master: a Master Rune.
// fx(n) -> the effect parts for n runes of this kind (n = 1 for a rune that cannot be repeated). Parts are the kinds
// itemEffects.js knows; { kind: 'manual' } parts are the ones the engine does not run yet (logged for the players).
// only: who may carry it (checked in runeWhy).
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
const flag = f => ({ kind: 'flag', flag: f })
const weaponRule = r => ({ kind: 'weapon', rules: [r] })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const manual = text => ({ kind: 'manual', text })
const R = (name, slot, o) => ({ id: 'dwarfs:' + slug(name), name, slot, ...o })

export const RUNES = [
  // ---- Weapon Runes, p.6-7 ----
  R('Master Rune of Smiting', 'weapon', { master: true, fx: () => [weaponRule('Multiple Wounds (D6)')] }), // p.6
  R('Master Rune of Death', 'weapon', { master: true, fx: () => [rule('Heroic Killing Blow')] }), // p.6
  R('Master Rune of Dragon Slaying', 'weapon', { master: true, fx: () => [flag('dragonSlaying'), manual('Against Dragons and Drakes it always wounds on 2+ and has Multiple Wounds (2) (Dwarfs p.6).')] }),
  R('Master Rune of the Mad Smith', 'weapon', { master: true, fx: () => [weaponRule('Ignores Armour saves')] }), // p.6
  R('Master Rune of Breaking', 'weapon', { master: true, fx: () => [flag('runeBreaking'), manual('One or more hits on a model: its weapon or armour is destroyed on a D6 of 2+ (Dwarfs p.6).')] }),
  R('Master Rune of Old King', 'weapon', { master: true, fx: () => [flag('alwaysHits2'), manual('Always hits on a To Hit roll of 2+ (Dwarfs p.6).')] }),
  R('Master Rune of Swiftness', 'weapon', { master: true, fx: () => [rule('Always Strikes First')] }), // p.6
  R('Master Rune of Banishment', 'weapon', { master: true, fx: () => [flag('banishment'), manual('May re-roll failed To Wound against Ethereal, Undead or Vampiric models (Dwarfs p.6).')] }),
  R('Master Rune of Flight', 'weapon', { master: true, fx: () => [flag('runeFlight'), manual('May be thrown 12", hitting on 2+, then returns (Dwarfs p.6).')] }),
  R('Master Rune of Black Hammer', 'weapon', { master: true, fx: () => [{ kind: 'wound-on', need: 2 }, { kind: 'flag', flag: 'skalf', value: true } /* combat.js: 3+ against magic armour (Dwarfs p.6) */] }),
  R('Master Rune of the Grim Smith', 'weapon', { master: true, onlyGreatWeapon: true, fx: () => [flag('kragg')] }), // p.6: lets the great weapon carry runes
  R('Rune of Daemon Slaying', 'weapon', { fx: n => [flag('daemonSlaying'), manual(`Against Daemonic models: ${['+1 To Hit and To Wound', '+1 To Hit and To Wound, Multiple Wounds (D3)', 'hits and wounds on 2+, Multiple Wounds (D3), no Magical Ward saves'][n - 1]} (Dwarfs p.6).`)] }),
  R('Rune of Fire', 'weapon', { fx: n => [weaponRule('Flaming Attacks'), ...(n >= 2 ? [manual(`Strength 4 Breath Weapon with Flaming Attacks${n === 3 ? ' and Multiple Wounds (D3)' : ''} (Dwarfs p.6).`)] : [])] }),
  R('Rune of Fury', 'weapon', { fx: n => [stat('A', 1), ...(n >= 2 ? [rule('Frenzy')] : []), ...(n >= 3 ? [flag('furyExtraAttack'), manual('Each successful To Hit and To Wound grants another Attack (Dwarfs p.6).')] : [])] }),
  R('Rune of Striking', 'weapon', { fx: n => n === 3 ? [{ kind: 'stat', stat: 'WS', set: 10 }, { kind: 'reroll', what: 'toHit' }] : [stat('WS', 1), ...(n === 2 ? [{ kind: 'reroll', what: 'toHit' }] : [])] }), // p.7
  R('Rune of Cleaving', 'weapon', { fx: n => [weaponRule('Armour Piercing (1)'), ...(n >= 2 ? [{ kind: 'weapon', S: 'S+1' }] : []), ...(n >= 3 ? [rule('Killing Blow')] : [])] }), // p.7
  R('Rune of Might', 'weapon', { fx: n => [flag('runeMight'), manual(`Doubles Strength against foes of Toughness 5+${n >= 2 ? ' and has Multiple Wounds (D3) against them' : ''} (Dwarfs p.7).`)] }),
  R('Rune of Dismay', 'weapon', { fx: n => [rule(n >= 2 ? 'Terror' : 'Fear')] }), // p.7
  R('Rune of Parrying', 'weapon', { fx: () => [{ kind: 'enemy-hit-penalty', delta: -1, phase: 'combat' }] }), // p.7
  // (Dwarfs p.7: nominate an enemy character or monster at the start of the game: +1 To Hit and re-roll failed To Wound
  // against it — the nomination: actions.js beginBattle; the bonus: combat.js)
  R('Grudge Rune', 'weapon', { fx: () => [flag('grudgeRune')] }),
  R('Rune of Speed', 'weapon', { fx: () => [stat('I', 1)] }), // p.7
  // ---- Armour Runes, p.7 ----
  R('Master Rune of Adamant', 'armour', { master: true, fx: () => [flag('adamant'), manual('Can only be wounded on a natural 6 To Wound (Dwarfs p.7).')] }),
  R('Master Rune of Starmetal', 'armour', { master: true, exclusiveArmour: true, fx: () => [flag('gromrilRune') /* damage.js saveFor: its armour save is never modified (Dwarfs p.7); no other armour runes: exclusiveArmour */] }),
  R('Master Rune of Steel', 'armour', { master: true, fx: () => [{ kind: 'reroll', what: 'successfulWoundsAgainst' }] }), // p.7
  R('Rune of Fortitude', 'armour', { fx: n => [stat('T', 1), ...(n >= 2 ? [ward(5)] : []), ...(n >= 3 ? [rule('Immunity (Multiple Wounds)')] : [])] }), // p.7
  R('Rune of Iron', 'armour', { fx: n => [stat('W', 1), ...(n >= 2 ? [stat('T', 1)] : []), ...(n >= 3 ? [rule('Regeneration (5+)')] : [])] }), // p.7 (stat parts merge below)
  R('Rune of Resistance', 'armour', { fx: () => [{ kind: 'reroll', what: 'armour', failed: true }] }), // p.7
  R('Rune of Impact', 'armour', { fx: () => [rule('Impact Hits (1)'), rule('Mighty Blow (1)')] }), // p.7
  R('Rune of Shielding', 'armour', { fx: () => [ward(2, { vs: 'missile' })] }), // p.7
  R('Rune of Preservation', 'armour', { fx: () => [rule('Immunity (Killing Blow)')] }), // p.7
  R('Rune of Stone', 'armour', { fx: () => [flag('armourPlus1')] }), // p.7: +1 to the armour save, applied by the dwarfs.js save hook
  // ---- Talismanic Runes, p.8 ----
  R('Master Rune of Balance', 'talisman', { master: true, only: 'runesmith', fx: () => [flag('runeBalance'), manual('In the enemy Magic phase move one power dice from their pool to your dispel pool (Dwarfs p.8).')] }),
  R('Master Rune of Kingship', 'talisman', { master: true, only: 'king', fx: () => [rule('Stubborn', 'with-unit'), rule('Immunity (Fear)', 'with-unit'), rule('Immunity (Terror)', 'with-unit')] }), // p.8
  R('Master Rune of Spite', 'talisman', { master: true, fx: () => [flag('runeSpite'), manual('Each time the bearer is hit in close combat the model that struck suffers a Strength 4 hit (Dwarfs p.8).')] }),
  R('Master Rune of Passage', 'talisman', { master: true, fx: () => [rule('Strider', 'with-unit')] }), // p.8
  R('Master Rune of Spellbinding', 'talisman', { master: true, fx: () => [{ kind: 'channel-bonus', delta: 1 }] }), // p.8
  R('Master Rune of Challenge', 'talisman', { master: true, fx: () => [flag('runeChallenge'), manual('One use only: nominate an enemy unit within 12" before charges; it must charge the bearer or flee (Dwarfs p.8).')] }),
  R('Rune of Warding', 'talisman', { fx: n => [ward(7 - n)] }), // p.8: one rune 6+, two 5+, three 4+
  R('Rune of Spellbreaking', 'talisman', { only: 'runesmith', fx: n => [flag('runeSpellbreaking'), manual(`One use only: 6 free dispel dice against a cast spell${n >= 2 ? '; on a D6 of 4+ the spell is lost to its caster for the game' : ''} (Dwarfs p.8).`)] }),
  R('Rune of Fate', 'talisman', { fx: () => [flag('runeFate'), manual('One use only: Magical Ward (2+) against the first unsaved Wound (Dwarfs p.8).')] }),
  R('Rune of Brotherhood', 'talisman', { fx: () => [flag('runeBrotherhood'), manual('May deploy with Rangers (Scouts) or join Miners (Ambushers) (Dwarfs p.8).')] }),
  R('Rune of the Furnace', 'talisman', { fx: () => [rule('Immunity (Flaming Attacks)')] }), // p.8
  R('Rune of Luck', 'talisman', { fx: () => [flag('runeLuck'), manual('One use only: re-roll one To Hit, To Wound, armour save, ward save or characteristic test (Dwarfs p.8).')] }),
  // ---- Banner Runes, p.9 (effects are the unit's: scope 'unit') ----
  R('Master Rune of the One-Eyed', 'banner', { master: true, fx: () => [rule('Stubborn', 'unit'), flag('grothAura'), manual('Friendly Dwarf units within 12" are Stubborn too (Dwarfs p.9).')] }),
  R('Master Rune of the Redbeard', 'banner', { master: true, fx: () => [{ kind: 'combat-result', delta: 1 }, flag('redbeardAura')] }), // p.9 (aura to Dwarf units within 12" is in dwarfs.js combatResult)
  R('Master Rune of Minefather', 'banner', { master: true, fx: () => [ward(5, { vs: 'missile', scope: 'unit' }), flag('grungniAura')] }), // p.9
  R('Master Rune of Warfather', 'banner', { master: true, only: 'slayers', fx: () => [flag('grimnirAura'), manual('Friendly Slayer units within 12" gain Magical Ward (5+) against missile attacks (Dwarfs p.9).')] }),
  R('Master Rune of Hearthmother', 'banner', { master: true, fx: () => [{ kind: 'dispel-bonus', delta: 1 }, flag('hearthmother'), manual('Remains in Play spells are dispelled on a D6 of 3+ at the start of each friendly Magic phase (Dwarfs p.9).')] }),
  R('Master Rune of Fear', 'banner', { master: true, fx: () => [rule('Fear', 'unit')] }), // p.9
  R('Rune of Battle', 'banner', { fx: n => [{ kind: 'combat-result', delta: n === 1 ? 1 : 2 }, ...(n >= 3 ? [rule('Fight in Extra Ranks (1)', 'unit')] : [])] }), // p.9
  R('Rune of Slowness', 'banner', { fx: n => [flag('runeSlowness'), manual(`Foes charging the unit subtract ${n >= 2 ? '2D3 (highest)' : 'D3'}"${n >= 3 ? ' and strike last in the first round' : ''} (Dwarfs p.9).`)] }),
  R('Rune of Stoicism', 'banner', { fx: () => [rule('Stubborn', 'unit')] }), // p.9
  R('Rune of Guarding', 'banner', { only: 'bsb', fx: () => [ward(5)] }), // p.9
  R('Rune of Courage', 'banner', { fx: () => [rule('Immunity (Psychology)', 'unit')] }), // p.9
  R('Rune of Slayer Hold', 'banner', { fx: () => [flag('slayer-hold')] }), // p.9 (re-roll To Wound of 1: dwarfs.js rerollWound hook)
  R('Rune of Sanctuary', 'banner', { fx: n => [rule(`Magic Resistance (${n + 1})`, 'unit')] }), // p.9
  R('Rune of Determination', 'banner', { fx: () => [flag('determination'), manual('One use only: a Break test on a single D6 (Dwarfs p.9).')] }),
  R("March Rune", 'banner', { fx: () => [rule('Vanguard', 'unit')] }), // p.9
  R('Ancestor Rune', 'banner', { fx: () => [flag('ancestorRune'), manual('One use only: when the unit must take a Break test it tests as Stubborn (Dwarfs p.9).')] }),
  // ---- Engineering Runes, p.10 ----
  R('Master Rune of Bursting Flame', 'engineering', { master: true, only: 'Grudge Thrower', fx: () => [manual('Uses the large round template (Dwarfs p.10).')] }),
  R('Master Rune of Immolation', 'engineering', { master: true, fx: () => [manual('One use only: the machine explodes, 2D6 Strength 4 flaming hits on each enemy unit in combat with it (Dwarfs p.10).')] }),
  R('Master Rune of Defence', 'engineering', { master: true, fx: () => [ward(3, { vs: 'missile' })] }), // p.10
  R('Master Rune of Slaying', 'engineering', { master: true, fx: () => [flag('machineSlaying'), manual('Always wounds on 3+ against Monstrous Creatures and Monsters (Dwarfs p.10).')] }),
  R('Master Rune of Skewering', 'engineering', { master: true, only: 'Bolt Thrower', fx: () => [manual('Always hits on a 3+, no modifiers (Dwarfs p.10).')] }),
  R('Master Rune of Disguise', 'engineering', { master: true, fx: () => [manual('Always counts as being in hard cover (Dwarfs p.10).')] }),
  R('Rune of Penetrating', 'engineering', { fx: n => [manual(`+1 Strength to its shots${n >= 2 ? ' and re-roll failed To Wound' : ''} (Dwarfs p.10).`)] }),
  R('Rune of Rapid Fire', 'engineering', { only: 'Bolt Thrower', fx: () => [manual('Multiple Shots (2) (Dwarfs p.10).')] }),
  R('Rune of Forging', 'engineering', { fx: () => [manual('Re-roll the artillery dice on a misfire (Dwarfs p.10).')] }),
  R('Rune of Accuracy', 'engineering', { fx: () => [manual('Re-roll 1s To Hit, or the scatter dice (Dwarfs p.10).')] }),
  R('Rune of Reloading', 'engineering', { fx: () => [manual('May shoot every turn even after moving or a misfire (Dwarfs p.10).')] }),
  R("Rune of Seeking", 'engineering', { only: 'Bolt Thrower', fx: () => [manual('+1 To Hit against units with Fly (Dwarfs p.10).')] }),
  R('Rune of Concussive Force', 'engineering', { only: ['Bolt Thrower', 'Grudge Thrower', 'Cannon'], fx: () => [manual('A unit directly hit gains Stupidity until your next Shooting phase (Dwarfs p.10).')] }),
  R('Rune of Fortune', 'engineering', { fx: () => [manual('Re-roll the result on the Misfire chart (Dwarfs p.10).')] }),
  R('Stalwart Rune', 'engineering', { fx: n => [{ kind: 'combat-result', delta: 1 }, ...(n >= 2 ? [rule('Stubborn')] : [])] }), // p.10
  R('Rune of Burning', 'engineering', { fx: () => [manual('Its shooting attacks have Flaming Attacks (Dwarfs p.10).')] }),
  R('Enchanted Rune', 'engineering', { fx: () => [manual('Its shooting attacks have Magical Attacks (Dwarfs p.10).')] }),
  // ---- Runic Tattoos, p.11 (Slayers only, p.5) ----
  R('Rune of the Dishonoured', 'tattoo', { fx: () => [flag('dishonoured'), manual('On its last Wound: Magical Ward (3+); slain it is worth no Victory Points, alive the enemy gains 100% of its cost (Dwarfs p.11).')] }),
  R('Rune of Endless Battle', 'tattoo', { fx: () => [manual('In a turn it charged, each unsaved Wound it causes gives one extra Attack (Dwarfs p.11).')] }),
  R('Rune of Grit', 'tattoo', { fx: () => [stat('T', 1)] }), // p.11
  R('Rune of the Reckless', 'tattoo', { fx: () => [{ kind: 'hit-bonus', delta: 1, phase: 'combat' }, rule('Frenzy'), manual('Enemy models targeting it in close combat also gain +1 To Hit (Dwarfs p.11).')] }),
  R('Rune of the Hateful', 'tattoo', { fx: () => [rule('Hatred')] }), // p.11
  R('Rune of Wrath', 'tattoo', { fx: () => [stat('A', 1)] }), // p.11
  R('Rune of the Dauntless', 'tattoo', { fx: () => [manual('Must issue and accept challenges; re-rolls failed To Hit in a challenge (Dwarfs p.11).')] }),
  R("Warrior's Rune", 'tattoo', { fx: () => [stat('WS', 1)] }), // p.11
  R('Rune of Blazing Fury', 'tattoo', { fx: () => [rule('Flaming Attacks')] }) // p.11
]
export const RUNE = Object.fromEntries(RUNES.map(r => [r.id, r]))
export const isRune = id => id in RUNE && !!ITEMS[id]
export const SLOT_CATEGORY = { weapon: 'weapon', armour: 'armour', talisman: 'talisman', banner: 'standard', engineering: 'rune', tattoo: 'rune' }
export const SLOT_NAME = { weapon: 'Runic Weapon', armour: 'Runic Armour', talisman: 'Runic Talisman', banner: 'Runic Standard', engineering: 'Engineering Runes', tattoo: 'Runic Tattoos' }
// WAP Dwarfs p.5 rule 1: no more than three runes on one item.
export const MAX_RUNES = 3
// WAP Dwarfs pp.29-30, 36: the war machines that may take "engineering runes up to 50 points".
export const ENGINEERING_BUDGET = { 'bolt-thrower': 50, 'grudge-thrower': 50, cannon: 50, 'organ-gun': 50, 'flame-cannon': 50 }
const MACHINE_NAME = { 'bolt-thrower': 'Bolt Thrower', 'grudge-thrower': 'Grudge Thrower', cannon: 'Cannon', 'organ-gun': 'Organ Gun', 'flame-cannon': 'Flame Cannon' }

// The price of the nth rune (1-based) of one kind: p.5 rule 4 ("5/10/20": the higher numbers are the second and third).
export function runePrice (id, n) {
  const it = ITEMS[id]
  const tiers = it?.tiers?.length ? it.tiers : [it?.points || 0]
  return tiers[Math.min(n, tiers.length) - 1] ?? tiers[tiers.length - 1]
}
// The most copies a rune may be bought in: the length of its price list (a master rune or a single-price rune: one).
export const maxCopies = id => RUNE[id]?.master ? 1 : Math.min(MAX_RUNES, ITEMS[id]?.tiers?.length || 1)

// Split a list of rune ids into runic items: { slot: [ids in order] }.
export function bySlot (ids) {
  const out = {}
  for (const id of ids || []) if (isRune(id)) (out[RUNE[id].slot] = out[RUNE[id].slot] || []).push(id)
  return out
}
// What a selection's runes cost in all, line by line: [{ what, points }]. Counts toward the character's allowance
// (p.12: "Magic Items and/or Runic Items up to a total of").
export function runeLines (ids) {
  const lines = []
  for (const [slot, list] of Object.entries(bySlot(ids))) {
    const seen = {}
    for (const id of list) { seen[id] = (seen[id] || 0) + 1; lines.push({ what: `${ITEMS[id].name}${seen[id] > 1 ? ` (${['', 'second', 'third'][seen[id] - 1]})` : ''} (${SLOT_NAME[slot]})`, points: runePrice(id, seen[id]) }) }
  }
  return lines
}
export const runePoints = ids => runeLines(ids).reduce((a, l) => a + l.points, 0)

// Merge the stat parts of one item so two runes that both add +1 Toughness (Fortitude 2 + Iron 2) stack.
function merged (parts) {
  const out = []
  for (const p of parts) {
    const same = p.kind === 'stat' && p.delta != null && out.find(q => q.kind === 'stat' && q.stat === p.stat && q.delta != null)
    if (same) same.delta += p.delta; else out.push({ ...p })
  }
  return out
}
// The effect parts of all the runes of one kind on one item (p.5 rule 4: multiples as the rune's own text says).
export function runicParts (ids) {
  const counts = {}
  for (const id of ids) counts[id] = (counts[id] || 0) + 1
  return merged(Object.entries(counts).flatMap(([id, n]) => RUNE[id].fx(Math.min(n, 3))))
}

const runicId = (slot, ids) => `dwarfs:runic:${slot}:${ids.map(i => i.replace('dwarfs:', '')).sort().join('+')}`
// The synthetic item for one runic item, made on first use and kept in the item table (so itemEffects.js sees it).
export function runicItem (slot, ids) {
  const id = runicId(slot, ids)
  if (ITEMS[id]) return ITEMS[id]
  const names = [...new Set(ids)].map(i => { const n = ids.filter(x => x === i).length; return (n > 1 ? `${n} x ` : '') + ITEMS[i].name })
  const parts = runicParts(ids)
  ITEMS[id] = {
    id, name: `${SLOT_NAME[slot]} (${names.join(', ')})`, points: runePoints(ids), category: SLOT_CATEGORY[slot],
    type: slot === 'banner' ? 'banner' : slot === 'engineering' ? 'engineering-runes' : slot === 'weapon' ? 'weapon' : slot === 'armour' ? 'armor' : slot === 'talisman' ? 'talisman' : 'rune',
    army: 'dwarfs', runic: true, runes: [...ids], slot, page: 5, source: 'WAP Dwarfs pp.5-11', text: names.join(', '), oneUse: false, restrictions: {},
    effect: parts.length === 1 ? parts[0] : { kind: 'combo', parts }
  }
  return ITEMS[id]
}
// The ids a unit is fielded with: its rune ids replaced by one runic item per kind (other items unchanged).
export function groupRunes (items) {
  const rest = (items || []).filter(id => !isRune(id))
  const out = [...rest]
  for (const [slot, ids] of Object.entries(bySlot(items))) out.push(runicItem(slot, ids.slice(0, MAX_RUNES)).id)
  return out
}

// ---- who may carry what ---------------------------------------------------------------------------------------------
const isSlayerEntry = entry => (entry.specialRules || []).some(r => /^(Slayer|Daemon Slayer|Dragon Slayer|Giant Slayer)\b/.test(r?.name ?? r)) || /slayer|doomseeker/i.test(entry.name)
const isKing = entry => /^king$/i.test(entry.name)
const isRunesmith = entry => /^rune(lord|smith)$/i.test(entry.name) || /^master[ -]runesmith/i.test(entry.name)
export const isDwarfBook = armyId => armyId === 'dwarfs'
// The reason a rune is not open to this selection, or null. `kind` of the entry: character, bsb, standard unit, machine.
export function runeWhy (entry, sel, id, { hasArmour = true, bsb = false, standardBearer = false } = {}) {
  const r = RUNE[id]
  const character = entry.category === 'lords' || entry.category === 'heroes'
  const mine = (sel.items || []).filter(isRune)
  const same = mine.filter(x => x === id).length
  const slotRunes = mine.filter(x => RUNE[x].slot === r.slot)
  const cur = bySlot(mine)[r.slot] || []
  if (r.slot === 'engineering') {
    if (!ENGINEERING_BUDGET[entry.id]) return 'only Dwarf war machines take engineering runes'
    const only = [].concat(r.only || [])
    if (only.length && !only.includes(MACHINE_NAME[entry.id])) return `${only.join(' / ')} only`
  } else if (r.slot === 'banner') {
    if (character) { if (!bsb) return 'needs the Battle Standard' } else if (!entry.wapStandardPoints) return 'this unit has no Magic Standard'
    else if (!standardBearer) return 'needs a standard bearer'
    if (r.only === 'bsb' && !bsb) return 'Battle Standard Bearer only'
    if (r.only === 'slayers' && !isSlayerEntry(entry)) return 'Slayers only'
  } else {
    if (!character || !entry.wapMagicPoints) return 'only characters with a magic item allowance take runic items'
    if (r.slot === 'tattoo' && !isSlayerEntry(entry)) return 'Runic Tattoos: characters with the Slayer special rule only (p.5)'
    if (r.slot === 'armour' && !hasArmour) return 'needs armour to engrave'
    if (r.only === 'runesmith' && !isRunesmith(entry)) return 'Runesmiths/Runelords only'
    if (r.only === 'king' && !isKing(entry)) return 'Dwarf Lord (King) only'
    if (r.onlyGreatWeapon && !/great weapon/i.test((sel.optionText || '') + JSON.stringify(sel.options || []) + (entry.options || []).filter((o, i) => (sel.options || []).includes(i)).map(o => o.name).join('|'))) return 'great weapons only'
  }
  if (!same) {
    // p.5 rule 1 and 3
    if (slotRunes.length >= MAX_RUNES) return 'an item carries at most three runes'
    if (r.master && cur.some(x => RUNE[x].master)) return 'only one master rune on an item'
  } else {
    if (r.master) return 'a master rune only once'
    if (same >= maxCopies(id)) return `at most ${maxCopies(id)} of this rune on an item`
    if (slotRunes.length >= MAX_RUNES) return 'an item carries at most three runes'
  }
  if (cur.some(x => RUNE[x].exclusiveArmour) || (r.exclusiveArmour && cur.length)) return 'cannot be combined with any other armour rune (p.7)'
  return null
}

// Problems of a whole list (p.5 rules 1-3, the allowance of p.12) for checkList. `entries`: [{ entry, sel }].
export function runicProblems (entries) {
  const out = []
  const masters = {}
  const combos = {}
  for (const { entry, sel } of entries) {
    const mine = (sel.items || []).filter(isRune)
    if (!mine.length) continue
    for (const [slot, ids] of Object.entries(bySlot(mine))) {
      if (ids.length > MAX_RUNES) out.push(`${entry.name}: ${SLOT_NAME[slot]} has more than three runes`)
      if (ids.filter(i => RUNE[i].master).length > 1) out.push(`${entry.name}: ${SLOT_NAME[slot]} has more than one master rune`)
      for (const i of ids.filter(x => RUNE[x].master)) { if (masters[i]) out.push(`${ITEMS[i].name}: a master rune may be used only once per army (p.5)`); masters[i] = true }
      const key = ids.slice().sort().join('+')
      if (combos[key]) out.push(`${SLOT_NAME[slot]} with the runes ${ids.map(i => ITEMS[i].name).join(', ')}: no more than one item may carry the same combination (p.5)`)
      combos[key] = true
      for (const id of ids) {
        const why = runeWhy(entry, { ...sel, items: mine.filter(x => x !== id || false) }, id, { hasArmour: true, bsb: true, standardBearer: true })
        if (why && !/at most|only one|more than|master rune only once|carries at most/.test(why)) out.push(`${entry.name}: ${ITEMS[id].name} - ${why}`)
      }
      if (slot === 'engineering') { const p = runePoints(ids); if (p > (ENGINEERING_BUDGET[entry.id] || 0)) out.push(`${entry.name}: ${p} points of engineering runes, over its ${ENGINEERING_BUDGET[entry.id] || 0}-point limit (p.30)`) }
    }
  }
  return [...new Set(out)]
}
