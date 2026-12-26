// Units on the table: a block of models in ranks and files, its footprint, its facing and
// its arcs. Everything in inches (geometry.js).
//
// A unit's position is the CENTRE OF ITS FRONT EDGE, `pos`, and the way its front faces,
// `facing` (radians, geometry.js). Its models stand in `files` columns, front rank first; an
// incomplete last rank is allowed and stands centred behind the rank in front of it.

import { choiceRules } from '../data/wap/choiceLists.js'
import { applyUpgrades, applyMountUpgrades, rawUnitOf } from './upgrades.js'
import { terrainRules } from './terrainFeatures.js'
import { DAEMONIC_RULES, godOf, RIVAL } from './daemons.js'
import { slaughterersCall, tingle, dtp, beastmenOptions, crownedHost } from './beastmen.js'
import { chaosOptions, mutationRules, chaosItemsAtFielding } from './chaos.js'
import { dwarfJoinedRules } from './dwarfs.js'
import { bretonnianRules, reliquaeRules, currentGame } from './knightland.js'
import { ITEMS, FIXED_ITEMS } from '../data/wap/items.js'
const UNIQUE = {}
import { applyItemsToUnit, bannersOf, EFFECTS } from './items.js'
import { findEntry, chosenNames, unitCost, newUnit, FANATIC_POINTS } from './roster.js'
import { mountFor, isBearers, isPlayableMount, isRiddenMonster, chariotMountEntry, isShieldbearers } from './mounts.js'
import './armies/load.js'
import { armyHooks } from './armies/index.js'
import { renegadeOptions, stoicHost } from './renegade.js'
import { ruleNamesFor } from './specialRules.js'
import { mmToIn, add, mul, dirOf, rightOf, sub, dot, polyDist, dist } from './geometry.js'

const num = v => (v === '-' || v == null || v === '' ? null : (Number.isNaN(+v) ? v : +v))
const toProfile = row => Object.fromEntries(['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'].map(k => [k, num(row[k])]))

// Unit ids. A unit in a battle takes the next number from its game (`game.nextUnitId`, set in createGame), so the
// same battle numbers its units the same way in every copy of the game (online play replays the same moves on both
// sides). A unit made outside a battle (the army builder's stat preview, ui/unitStats.js) takes a page-wide number.
let previewId = 1

// The crew rows of a unit. A chariot's crew are every row under its own that is not a beast, however the book names them
// ("Gor", "Charioteer", "Farmer"), as many as its CREW line says ("1 Gor & 1 Great Beast", "2 Charioteers", "6 (Human)").
function crewOf (entry, rows, mountRow, isMountRow) {
  const named = r => Number((r.Name.match(/\(x(\d+)\)/) || [])[1] || 0)
  const row = (r, count) => ({ name: r.Name, profile: toProfile(r), count })
  const chariot = /Chariot/.test((entry.troopType || []).join(' ')) && !(entry.troopType || []).includes('Character')
  if (!chariot) return rows.filter(r => /crew/i.test(r.Name)).map(r => row(r, named(r) || 1))
  const found = rows.slice(1).filter(r => r !== mountRow && !isMountRow(r) && !/^(Great Boar|Tusked)$/.test(r.Name))
  const text = String(entry.crewText || '')
  return found.map(r => row(r, named(r) || Number(text.match(new RegExp(`(\\d+)\\s+${r.Name.replace(/[^A-Za-z ]/g, '')}`, 'i'))?.[1] || (found.length === 1 && text.match(/^\s*(\d+)/)?.[1]) || 1)))
}

// A unit from an army list, ready for the table. `side` is 0 or 1. `game`: the battle it joins (for its id).
export function fieldUnit (armyId, sel, side, entryOverride = null, game = null) {
  const entry = entryOverride || findEntry(armyId, sel.entryId)
  if (!entry?.profile) throw new Error(`${sel.entryId} has no stat line`)
  const names = chosenNames(entry, sel)
  const special = new Set([
    // (a page's footnote marker — Hunt King's 'Open Order*' — is not part of the rule's name)
    // (rule names are cleaned and given their old spellings in one place: specialRules.js ruleNamesFor)
    ...(entry.specialRules || []).flatMap(r => ruleNamesFor(r.name)),
    ...names.options.flatMap(o => o.split(',').map(s => s.trim())),
    // the builder files Frenzy among the 'armour' choices for some Orcs
    ...(names.armor && /^frenzy$/i.test(names.armor.trim()) ? ['Frenzy'] : [])
  ])
  // the page's base size: one size, or a war machine's, or the first of several ('two wolves' / 'three wolves')
  const baseMm = entry.base?.model || entry.base?.['war machine'] || entry.base?.max || entry.base?.min || (entry.base && Object.values(entry.base)[0]) || [25, 25]
  const crewMm = entry.base?.crew || null
  // a Named Character is a character (armies__named-characters.md)
  const category = (entry.unitCategory?.[0] || 'Infantry').toLowerCase().replace(/^named character$/, 'character')
  const troopType = (entry.troopType || []).map(t => t === 'Named Character' ? 'Character' : t)
  // (some pages give the troop type alone, 'Regular Infantry', with Character as the unit category: unit__renegade-prince.md)
  if (category === 'character' && !troopType.includes('Character')) troopType.push('Character')

  // which profile row is the rank and file, which the champion, which the mount
  const rows = entry.profile
  // (a WAP row is flagged `mount` by data/wap/adapter.js; the old rows are told by their dashes)
  const isMountRow = r => r.mount === true || (r.M != null && r.WS != null && r.Ld === '-' && r.T === '-')
  // (rows named by a per-model option are extra models — the Cave Beast Herd's herders — not the rank and file)
  const extraRows = (names.counts || []).map(c => c.name)
  const rider = rows.find(r => !isMountRow(r) && !extraRows.includes(r.Name)) || rows[0]
  // (a unit choosing between its mount rows: unit__freeblade-knights.md 'Replace Warhorses with Barded Warhorses')
  const rowFor = n => n && rows.find(r => isMountRow(r) && (r.Name === n || r.Name + 's' === n))
  const mountRow = rowFor(names.mount) || rows.find(isMountRow) || null
  const champRow = rows.find((r, i) => i > 0 && r !== mountRow && !isMountRow(r) && r !== rider && !extraRows.includes(r.Name) && !/crew/i.test(r.Name) && !/^(Grail Reliquae|Miner's Cart|Draft Pony)$/.test(r.Name)) || null // (a shrine or its pony is no champion)

  const command = names.command
  const has = re => command.some(c => re.test(c))
  const models = []
  for (let i = 0; i < sel.count; i++) {
    models.push({ name: rider.Name, profile: toProfile(rider), wounds: num(rider.W) || 1, startW: num(rider.W) || 1, role: 'rank' })
  }
  // champion, standard, musician are bought FROM the unit (they replace rank-and-file models)
  // tow: command-groups__*.md — "Command Groups"
  const promote = (role, name, row) => {
    const m = models.find(x => x.role === 'rank')
    if (!m) return
    m.role = role
    if (name) m.name = name
    if (row) { m.profile = toProfile(row); m.wounds = num(row.W) || 1; m.startW = m.wounds }
  }
  // (a champion bought by its own name, without the word: a Bladelord, a Keeper of the Flame, Lord's Bowmen for a Lord's
  // Bowman — the command entry that names the unit's champion profile row; command-groups__champions.md)
  const norm = n => String(n || '').toLowerCase().replace(/men\b/g, 'man').replace(/[^a-z]/g, '').replace(/s$/, '')
  const namedChamp = champRow && command.some(c => !/standard|musician|general|grail/i.test(c) && norm(c) === norm(champRow.Name))
  if (has(/champion/i) || namedChamp) promote('champion', champRow?.Name || 'Champion', champRow)
  if (has(/standard bearer/i) && !has(/battle standard/i)) promote('standard')
  if (has(/musician/i)) promote('musician')
  // tow: special-rules__grail-monk.md: a second champion, with its own profile
  if (has(/grail monk/i)) promote('monk', 'Grail Monk', rows.find(r => /grail monk/i.test(r.Name)))
  // tow: special-rules__grail-reliquae.md: the Battle Pilgrims' Grail Reliquae (its own profile row)
  if (has(/grail reliquae/i)) promote('reliquae', 'Grail Reliquae', rows.find(r => /reliquae/i.test(r.Name)))

  const unit = {
    id: game ? `u${game.nextUnitId++}` : `u${previewId++}`,
    cost: unitCost(entry, sel).total,
    side,
    army: armyId,
    entryId: entry.id,
    name: entry.name,
    category,                    // infantry, cavalry, monster, war machine, character, chariot...
    troopType,                   // e.g. ['Regular Infantry'] or ['Heavy Cavalry']
    base: { w: mmToIn(baseMm[0]), d: mmToIn(baseMm[1]) },
    crewBase: crewMm ? { w: mmToIn(crewMm[0]), d: mmToIn(crewMm[1]) } : null,
    models,
    // tow: weapons-of-war__wicked-claws.md: a mount armed with wicked claws (S, AP -2) — the Great Gryphon
    mount: mountRow ? { name: mountRow.Name, profile: toProfile(mountRow), claws: (entry.equipmentText || '').split('\n').some(l => l.toLowerCase().startsWith(mountRow.Name.replace(/\s*\(.*$/, '').toLowerCase()) && /wicked claws/i.test(l)) } : null,
    crew: crewOf(entry, rows, mountRow, isMountRow),
    // tow: special-rules__monster-handlers.md: the monster's handlers, its own profile row ("Chaos Dwarf Handlers (x3)")
    handlers: (entry.specialRules || []).some(r => (r.name || r) === 'Monster Handlers') ? rows.filter(r => /handler/i.test(r.Name)).map(r => ({ name: r.Name.replace(/\s*\(x\d+\)/, ''), profile: toProfile(r), count: Number((r.Name.match(/\(x(\d+)\)/) || [])[1] || 1) })) : null,
    // a chariot's beasts: how many draw each chariot ("Giant Wolves (x2)", +1 with the option for a third)
    beasts: mountRow ? Number((mountRow.Name.match(/\(x(\d+)\)/) || [])[1] || (/Chariot|Shrine/.test((entry.troopType || []).join(' ')) && String(entry.drawnBy || '').match(/^\s*(\d+)/)?.[1]) || 1) + (names.options.some(o => /third/i.test(o)) || (names.counts || []).some(c => /third/i.test(c.name)) ? 1 : 0) : 0,
    files: defaultFiles(category, sel.count),
    pos: { x: 0, y: 0 },
    facing: side === 0 ? -Math.PI / 2 : Math.PI / 2,
    placed: false,
    equipment: names.equipment || '',
    equipmentReplaces: names.equipmentReplaces || null, // what the chosen weapon replaces (WAP weapon kit, damage.js)
    armour: names.armor || '',
    mountChoice: names.mount || null,
    lore: names.lore || null,
    chosenSpells: names.chosenSpells?.length ? names.chosenSpells : null, // the spells picked in the army builder (WAP Rulebook p.34)
    options: names.options,
    command,
    isGeneral: command.includes('General'),
    isBSB: command.includes('Battle Standard Bearer'),
    // (special-rules__the-hierophant.md: a Desert Dead army names its Hierophant on the muster list — tombkings.js)
    isHierophant: command.includes('The Hierophant'),
    special,
    // tow: forming-units__formation-types.md / unusual-formations__*.md: the formation a unit's
    // special rules allow (Close Order first; Open Order; Skirmish is drawn and played as Open Order for now)
    // tow: characters__characters-and-formations.md: a Lone character is always in Skirmish formation
    formation: special.has('Close Order') ? 'close' : special.has('Open Order') ? 'open' : special.has('Skirmishers') || troopType.some(t => /^Swarms?$/.test(t)) ? 'skirmish' : (troopType.includes('Character') ? 'skirmish' : 'close'),
    armourValue: entry.armourValue || null,
    rulesPage: entry.rulesPage,
    equipmentText: entry.equipmentText || '',
    // the state of play
    status: { fleeing: false, engaged: false, charged: false, moved: false, marched: false, reformed: false, shot: false, dead: false, panicked: false }
  }
  // WAP Rulebook p.67 (The Crew): a war machine is one model whose Wounds are its crew; the crew profile is the first
  // profile row after the machine's own. Crew size is the book's CREW line ("3 Crew (Human)"), +1 for an extra crew
  // option or an Orc Bully (p.67: remove a crew model for each wound).
  if (/war machine/i.test(category)) {
    const row = rows[1]
    const n = Number((String(entry.crewText || '').match(/^\s*(\d+)/) || [])[1]) || 1
    const extra = names.options.filter(o => /additional crew|orc bully/i.test(o)).length
    if (row) unit.crew = [{ name: row.Name, profile: toProfile(row), count: n + extra }]
    unit.models[0].wounds = unit.models[0].startW = n + extra
  }
  // (a chariot is boarded after the character's magic items are fitted: their bonuses are the character's)
  // (a mount with no page of its own that is a row of the entry's profile — Tooth Thief's Biting Wolf — is already
  // there, as a Grand Master's Barded Warhorse is)
  const ownRow = names.mount && rows.some(r => r.Name === names.mount || r.Name + 's' === names.mount) && !isPlayableMount(mountFor(names.mount, armyId))
  // tow: special-rules__oathstone.md: a character standing on an Oathstone (a choice of mount, or an option)
  if (/^oathstone$/i.test(names.mount || '') || names.options.includes('Oathstone')) unit.special.add('Oathstone')
  // WAP Frostland p.36: "The Flying Mortar & Pestle gives Baba Yaga the Fly (10) special rule" - no model of its own
  else if (/^flying mortar/i.test(names.mount || '')) unit.special.add('Fly (10)')
  else if (names.mount && !/on foot/i.test(names.mount) && !chariotMountEntry(names.mount, armyId) && !ownRow) mountUp(unit, names.mount, armyId)
  // magic items: a character carries its own (a Battle Standard Bearer's magic standard among
  // them); a unit's magic standard is its standard bearer's (rules/items.js)
  // tow: special-rules__motley-crew.md: models of the unit with their own kit (per-model options) or of
  // another profile (Cave Beast Herders among Cave Cave Beasts). Extra models go at the back; the first models
  // carry the special weapons.
  const counts = names.counts || []
  for (const c of counts) {
    const row = rows.find(r => r.Name === c.name)
    if (row) for (let i = 0; i < c.n; i++) unit.models.push({ name: row.Name, profile: toProfile(row), wounds: num(row.W) || 1, startW: num(row.W) || 1, role: 'rank', type: row.Name })
  }
  let k = 0
  for (const c of counts.filter(c => !rows.some(r => r.Name === c.name) && /weapon|morning star|ironfist|cannon|pistol|spear/i.test(c.name))) {
    // 'X for Cave Beast Herder': on those models; otherwise on the unit's own models, front first
    const forType = (c.name.match(/ for (.+)$/) || [])[1]
    const pool = unit.models.filter(m => m.role === 'rank' && !m.kit && (forType ? m.name === forType : !m.type))
    for (const m of pool.slice(0, c.n)) m.kit = forType ? c.name.replace(/ for .+$/, '') : c.name
    k += c.n
  }
  const shields = counts.find(c => /^shields?$/i.test(c.name))
  if (shields) unit.shieldCount = shields.n
  if (counts.length) unit.motley = true
  // a named character's own items, from its equipment (magicItems.js UNIQUE)
  // WAP army books: a Special Character's own fixed items (the book's magicItems.fixed) come with it, free, and
  // are fitted like any other item. Never bought, so never in the list's points (data/wap/items.js FIXED_ITEMS).
  // (matched by name without regard to capitals: the books write "Von Raukov" in a heading and "von Raukov" in the list;
  // a character on a priced row of a shared entry is matched by its book unit's name too)
  const fixedFor = FIXED_ITEMS[armyId] || {}
  const fixedKey = Object.keys(fixedFor).find(n => n.toLowerCase() === entry.name.toLowerCase()) ||
    Object.keys(fixedFor).find(n => n.toLowerCase() === (rawUnitOf(armyId, entry)?.name || '').toLowerCase())
  // (a mount's own items go with it to its rider: the War Altar's Golden Griffon, WAP Empire p.23)
  const mountKey = names.mount && Object.keys(fixedFor).find(n => n.toLowerCase() === String(names.mount).toLowerCase().replace(/^the /, ''))
  const fixedIds = [...(fixedKey ? fixedFor[fixedKey] : []), ...(mountKey && mountKey !== fixedKey ? fixedFor[mountKey] : [])]
  const items = [...new Set([...fixedIds, ...(names.items || []), ...(UNIQUE[entry.id] || [])])] // (never one item twice)
  // a champion's own magic items (roster.js championMagic): its weapon, armour and talisman — combat.js champView
  unit.champItems = (names.champItems || []).length && unit.models.some(m => m.role === 'champion') ? [...names.champItems] : []
  if (category === 'characters' || troopType.includes('Character')) unit.items = items // (WAP: no magic items yet)
  else {
    // (a war machine's Engineering runes are its own: magic-items__engineering-runes.md)
    // (and a unit's Chaotic Trait is the whole unit's: magic-items__chaotic-traits.md)
    // (and a unit's own fixed items from its book entry: a Hierotitan's, WAP Desert Dead)
    unit.items = items.filter(id => ITEMS[id]?.type === 'engineering-runes' || ITEMS[id]?.type === 'chaotic-trait' || fixedIds.includes(id))
    unit.banner = items.find(id => ITEMS[id]?.type === 'banner') || null
    // (a unit's standard may carry up to three Standard runes: magic-items__standard-runes.md)
    unit.bannerRunes = items.filter(id => ITEMS[id]?.type === 'banner-runes')
  }
  // the Renegade Crowns' Infamous Origins and their units' upgrades (renegade.js)
  if (armyId === 'renegade-crowns' || entry.options.some(o => o.grants)) renegadeOptions(unit, entry, sel)
  // the Marks of Chaos, Cults, Forsaken and Spawn (chaos.js)
  chaosOptions(unit)
  chaosItemsAtFielding(unit)
  // magic-item__circlet-of-atrazar.md (+1 Toughness for infantry or cavalry), banner-of-resilience.md (its unit +1 Toughness)
  if (((unit.items || []).includes('circlet-of-atrazar') && /Infantry|Cavalry/.test(troopType.join(' '))) || unit.banner === 'banner-of-resilience') for (const m of unit.models) m.profile = { ...m.profile, T: Math.min(10, (m.profile.T ?? 3) + 1) }
  beastmenOptions(unit)
  applyItemsToUnit(unit)
  // a special character whose own banner "is the army's Battle Standard" (Maiden Knight's Fleur de Lys Banner, WAP Knightland p.37;
  // Fat Goblin King's Lucky Banner; Sun Mage-Lord's and Ancient Mage-Lord's standards, WAP Lizardmen) is the Battle Standard Bearer
  if (!unit.isBSB && (unit.items || []).some(id => /army.?s battle standard|is the battle standard/i.test(ITEMS[id]?.text || FIXED_ITEMS?.[id]?.text || ''))) unit.isBSB = true
  // magic-item__daemon-blooded-steed.md: the mount's Movement, Strength and Attacks +1 (to 10), and Impetuous
  if ((unit.items || []).includes('daemon-blooded-steed') && unit.mount) {
    const p = unit.mount.profile
    unit.mount.profile = { ...p, M: Math.min(10, (p.M ?? 0) + 1), S: Math.min(10, (p.S ?? 0) + 1), A: Math.min(10, (p.A ?? 0) + 1) }
    unit.special.add('Impetuous')
  }
  // WAP Rulebook p.97 (Wizarding Hat): the wearer is a Level 2 Wizard (data/wap/items.js gives the rule) of a lore
  // chosen at random from the eight at the start of the game (magic.js generateSpells rolls it: hatLore); a Wizard
  // with a lore of its own keeps it
  if ((unit.items || []).includes('wizarding-hat') && !(entry.lores || []).length) unit.hatLore = true
  // magic-item__arcane-familiar.md: a second lore
  unit.lore2 = names.lore2 || null
  // the rules of a Blessed Spawning, Clan Mon or Spite taken (data/wap/choiceLists.js)
  for (const r of choiceRules(unit.name, names.options || [])) unit.special.add(r)
  if (names.mount && chariotMountEntry(names.mount, armyId)) chariotMountUp(unit, armyId, chariotMountEntry(names.mount, armyId), side, names.mount)
  // Fanatics hidden in a Night Goblin Mob: released later (fanatics.js); their points are theirs
  unit.ruseBought = !!names.ruse
  // tow: special-rules__all-sneaky-like.md: Ambushers given by Tooth Thief (roster.js checks who may)
  if (names.ambushers) unit.special.add('Ambushers')
  if (names.fanatics) { unit.fanaticsHidden = names.fanatics; unit.cost -= names.fanatics * FANATIC_POINTS }
  // the unit's chosen upgrades that have rules text in the book (+1 Toughness, medium armour, a special rule ...):
  // rules/upgrades.js reads each and applies what it can read in full
  // WAP Rulebook p.54 (Chariots): a chariot "equipped with massive scythes" has Impact Hits (D6+1) instead of D6 (the
  // highest set is used, specialRules.js impactHits)
  if (/\bscythes\b/i.test(entry.equipmentText || '')) unit.special.add('Impact Hits (D6+1)')
  // (an army list files some upgrades under equipment, armour or command: a Rat Daemon's kind, a champion's Wall Warden;
  // those count only where the upgrade is written by hand)
  applyUpgrades(unit, armyId, entry, names.options || [], [names.equipment, names.armor, ...(names.command || [])].filter(Boolean))
  applyMountUpgrades(unit, armyId, names.mount, sel.mountOptions || [])
  armyHooks.fieldUnit(null, unit, { sel, entry }) // per-army post-processing (armies/index.js)
  return unit
}

// tow: characters__split-profile-chariot-mount.md: a character on a chariot joins its crew. The model
// is the chariot (its troop type, base, Movement of its beasts, Impact Hits at its Strength), the
// character's Wounds added to the chariot's; enemies hit on the character's Weapon Skill and wound
// against the higher Toughness; it saves with the better armour; the character and crew and beasts
// fight with their own profiles (combat.js chariot branch; the character with its own weapon).
function chariotMountUp (u, armyId, chariotId, side, sel0Name = '') {
  // a chariot with no army-list entry of its own (the War Altar): an entry made from its mount page
  const entry = findEntry(armyId, chariotId) || mountEntry(chariotId, armyId)
  const chSel = newUnit(entry)
  // "Hornback with an Engine of the Gods" (WAP Lizardmen p.31, p.39): the Hornback with that option bought
  const withOpt = (sel0Name.match(/\bwith an? (.+)$/i) || [])[1]
  if (withOpt) entry.options.forEach((o, i) => { if (o.name.toLowerCase() === withOpt.toLowerCase() && !chSel.options.includes(i)) chSel.options.push(i) })
  // (a throwaway: only its models, base and crew are copied onto the rider's unit, so it takes a preview id and
  // never uses one of the battle's ids)
  const ch = fieldUnit(armyId, chSel, side, entry)
  const rider = u.models[0]
  const chassis = ch.models[0]
  u.troopType = [ch.troopType[0], 'Character']
  // (an Titan is a behemoth with a howdah: a monster, not a chariot)
  const machine = /War Machine/.test(ch.troopType[0])
  // WAP Rulebook p.54-55: chariots and shrines; p.67-68: a war machine (Rune Anvil, Altar of Bullfather, Great Mawpot) with the character among its crew
  u.category = /Chariot|Shrine/.test(ch.troopType[0]) ? 'chariot' : machine ? 'war machine' : ch.category
  u.base = ch.base
  u.mount = ch.mount
  u.beasts = ch.beasts
  u.crew = [{ name: rider.name, profile: { ...rider.profile }, count: 1, character: true }, ...ch.crew]
  // a machine with no crew of its own (Great Mawpot p.19: the Slaughtermaster "counts as being the crew") has only the rider's Wounds
  const W = (num(chassis.profile.W) || (machine && !ch.crew.length ? 0 : chassis.wounds)) + (rider.wounds || 1)
  // WAP Rulebook p.55 (Shrines): a shrine with no Movement of its own (War Altar of Victory, M '-') moves at its draught beasts' Movement
  const chassisProfile = typeof chassis.profile.M === 'number' ? chassis.profile : { ...chassis.profile, M: ch.mount?.profile?.M ?? (machine ? rider.profile.M : chassis.profile.M) }
  u.models = [{ name: `${rider.name} on ${ch.name.replace(/s$/, '')}`, profile: { ...chassisProfile, T: Math.max(chassis.profile.T ?? 0, rider.profile.T ?? 0), W }, wounds: W, startW: W, role: 'rank' }]
  for (const r of ch.special) u.special.add(r)
  u.formation = ch.formation
  u.equipmentText = [u.equipmentText, ch.equipmentText].filter(Boolean).join('\n')
  // the better of the character's armour and the chariot's own armour value
  if (ch.armourValue && /^\d\+$/.test(ch.armourValue)) u.mountArmour = Number(ch.armourValue[0])
  u.chariotMount = ch.name
  // a war machine is moved by its crew (p.67): no draught beasts; a crewed monster's crew row is the crew, not a mount
  if (machine || /Monster/.test(ch.troopType[0])) { u.mount = null; u.beasts = 0 }
  // WAP Desert Dead p.35: the Chariot of the Lich King is a Skeleton Chariot with 2 additional Skeleton Steeds, Fly (8) and Terror
  if (/lich king/i.test(sel0Name)) { u.beasts = (u.beasts || 0) + 2; u.special.add('Fly (8)'); u.special.add('Terror') }
  if (ch.entryId === 'great-mawpot') { u.usOverride = 2; u.losOverride = 2 } // WAP Ogre Clans p.19
  if (/wolffather/i.test(sel0Name)) { u.special.delete('The Power of Founder'); u.special.add('The Power of Wolffather') } // WAP Empire p.4
  // (a War Wagon's crew keep their missile weapons when a character rides it: special-rules__assorted-weapons.md)
  if (ch.entryId === 'war-wagon') u.crewEquipment = ch.equipment
}

function mountEntry (id, armyId) {
  const m = mountFor(id.replace(/-/g, ' '), armyId)
  if (!m) throw new Error(`no mount ${id}`)
  return { id, name: m.name, category: 'rare', points: 0, minimum: 1, maximum: 1, armyComposition: [], command: [], equipment: [], armor: [], options: [], mounts: [], magic: null, lores: [], builderSpecialRules: [], rulesPage: m.page, profile: m.profile, troopType: m.troopType, drawnBy: m.drawnBy || '', unitCategory: [/Chariot|Shrine/.test(m.troopType[0]) ? 'Chariot' : /War Machine/.test(m.troopType[0]) ? 'War Machine' : 'Monster'], base: m.base, crewText: m.crewText || '', armourValue: m.armourValue, equipmentText: m.equipmentText || '', specialRules: m.specialRules }
}

// tow: characters__characters-and-cavalry-mounts.md: a character on a cavalry mount is of the mount's
// troop type, moves with the mount's Movement, has a split profile, and some mounts improve its
// Toughness or Wounds (shown "(+1)" on the mount's profile). The mount's page: unit__<mount>.md.
export { mountFor, isCavalryMount } from './mounts.js'
function mountUp (u, name, armyId) {
  const m = mountFor(name, armyId)
  if (!isPlayableMount(m)) { u.unplayableMount = name; return }
  const monster = isRiddenMonster(m)
  const row = m.profile[0]
  u.mount = { name: row.Name, profile: toProfile(row), claws: /wicked claws/i.test(m.equipmentText || '') }
  const bonus = k => { const v = String(row[k] || ''); const b = v.match(/\(\+(\d+)\)/); return b ? Number(b[1]) : 0 }
  for (const md of u.models) {
    for (const k of ['T', 'W']) if (bonus(k) && typeof md.profile[k] === 'number') md.profile[k] += bonus(k)
    md.wounds = md.profile.W; md.startW = md.profile.W
  }
  u.troopType = [m.troopType[0], 'Character']
  if (isBearers(m)) {
    // the bearers' own pages: Thronebearers WAP Kingdoms of Ind p.13 (LoS 2, +4 US); Chaos Dwarf Palanquin p.14 (+1 LoS, +4 US);
    // Ratmen War-litter p.20 (LoS 2); Palanquin of Plague, Daemons p.29 (US 3, LoS 2); Ogre Bodyguard, Halflings p.13 (US 3, LoS 2 = Monstrous Infantry)
    const k = (m.name || '').toLowerCase()
    if (k === 'thronebearers' || k === 'palanquin') { u.usAdd = 4; u.losOverride = 2 }
    else if (k === 'war-litter' || k === 'ogre bodyguard') u.losOverride = 2
    else if (k === 'palanquin of plague') { u.usAdd = 2; u.losOverride = 2 }
    // Araby p.10: a Flying Carpet has no Movement, only Fly (10); WAP Rulebook p.42: the swoop replaces the Movement value
    if (u.mount.profile.M == null) { const f = (m.specialRules || []).map(r => String(r.name).match(/^Fly \((\d+)\)/)).find(Boolean); if (f) u.mount.profile.M = +f[1] }
  }
  u.category = monster ? 'monster' : (isShieldbearers(m) || isBearers(m)) ? 'infantry' : 'cavalry'
  // tow: characters__characters-and-formations.md: on a ridden monster it takes the mount's formation
  if (monster) u.formation = (m.specialRules || []).some(r => (r.name || r) === 'Open Order') ? 'open' : 'close'
  const b = m.base?.model || m.base?.min || [30, 60]
  u.base = { w: mmToIn(b[0]), d: mmToIn(b[1]) }
  // (rules the character did not have already are the mount's: e.g. its Poisoned Attacks — combat.js)
  u.mountRules = m.specialRules.map(r => r.name).filter(r => !u.special.has(r))
  for (const r of m.specialRules) u.special.add(r.name)
  if (/barding/i.test(m.equipmentText)) u.armour = [u.armour, 'Barding'].filter(Boolean).join(', ')
  // a ridden monster's hide 'counts as' armour: the model saves with the better of the two
  // (characters__split-profile-ridden-monster.md)
  const hide = (m.equipmentText || '').match(/counts as (light|heavy|full plate) armour/i)
  if (hide) u.mountArmour = { light: 6, heavy: 5, 'full plate': 4 }[hide[1].toLowerCase()]
  // the mount's own printed armour save (e.g. "5+") combines with the rider's armour; WAP Rulebook p.52 (Cavalry), p.27
  if (m.armourValue && /^\d\+$/.test(m.armourValue)) u.mountPlus = 7 - Number(m.armourValue[0])
  u.mountPage = m.page
  // (its own weapons — a Chaos Dragon's breath — are the rider's to use: damage.js equip)
  u.mountEquipment = m.equipmentText || ''
}

// The frontage a unit is deployed with until the player changes it: at least five wide (enough
// for a Rank Bonus), and never deeper than wide, so a block starts in Combat Order rather than
// as a Marching Column (forming-units__combat-order-close-order.md, marching-column.md).
function defaultFiles (category, n) {
  if (n <= 1) return 1
  return Math.min(n, Math.max(5, Math.ceil(Math.sqrt(n))))
}

export const alive = u => u.models.filter(m => m.wounds > 0)
export const modelCount = u => alive(u).length
export const isDead = u => modelCount(u) === 0
// tow: special-rules__forming-the-lance.md: a Lance has one model in its front rank, two in the second, three in the
// third and so on (the last may be short). Its footprint here is the rectangle round it: as wide as its widest rank.
export function lanceRows (n) {
  const rows = []
  for (let k = 1, left = n; left > 0; k++) { rows.push(Math.min(k, left)); left -= k }
  return rows
}
export const ranksOf = u => u.formation === 'lance' ? lanceRows(modelCount(u)).length : Math.ceil(modelCount(u) / Math.max(1, Math.min(u.files, modelCount(u))))
export const filesOf = u => u.formation === 'lance' ? Math.max(1, ...lanceRows(modelCount(u))) : Math.max(1, Math.min(u.files, modelCount(u)))
// WAP Rulebook p.49 (Skirmish Formation): Skirmishers stand loose, roughly half an inch apart. When engaged
// they tighten into base contact (p.50, Skirmishers & Charging), so the gap closes.
export const gapOf = u => u.formation === 'skirmish' && !u.status?.engaged && u.models.length > 1 ? 0.5 : 0
export const width = u => filesOf(u) * u.base.w + (filesOf(u) - 1) * gapOf(u)
export const depth = u => ranksOf(u) * u.base.d + (ranksOf(u) - 1) * gapOf(u)

// The four corners, front-left first, then front-right, rear-right, rear-left
// ("left" as the unit sees it, looking out of its front).
export function corners (u) {
  const f = dirOf(u.facing); const r = rightOf(u.facing)
  const hw = width(u) / 2; const d = depth(u)
  const fl = add(u.pos, mul(r, -hw)); const fr = add(u.pos, mul(r, hw))
  return [fl, fr, add(fr, mul(f, -d)), add(fl, mul(f, -d))]
}
export const centre = u => add(u.pos, mul(dirOf(u.facing), -depth(u) / 2))

// tow: general-principles__measurement-general-principles.md — "Measurement" (Rulebook p.92):
// always from the closest point of one base to the closest point of the other.
// A unit's name for a question's answers: with its place on the table when another in `among` has the same name
export const unitLabel = (u, among = []) => among.filter(x => x.name === u.name).length > 1 ? `${u.name} (at ${Math.round(u.pos?.x ?? 0)}", ${Math.round(u.pos?.y ?? 0)}")` : u.name
export const distanceBetween = (a, b) => polyDist(corners(a), corners(b))

// The model positions, for drawing and for working out who is in base contact.
// Rank 0 is the front. Command models stand in the middle of the front rank.
export function modelSlots (u) {
  const live = alive(u)
  const files = filesOf(u)
  const f = dirOf(u.facing); const r = rightOf(u.facing)
  if (u.formation === 'lance') {
    // command models at the point, the standard first (special-rules__forming-the-lance.md, Command Group Models)
    const cmd = ['standard', 'champion', 'musician'].map(role => live.find(m => m.role === role)).filter(Boolean)
    const ordered = [...cmd, ...live.filter(m => !cmd.includes(m))]
    const slots = []
    let k = 0
    lanceRows(ordered.length).forEach((inRank, rank) => {
      const offset = (files - inRank) / 2
      for (let i = 0; i < inRank; i++) {
        const m = ordered[k++]
        const across = (offset + i) * u.base.w + u.base.w / 2 - width(u) / 2
        const back = rank * u.base.d + u.base.d / 2
        slots.push({ model: m, rank, file: offset + i, at: add(add(u.pos, mul(r, across)), mul(f, -back)), outside: i === 0 || i === inRank - 1 || rank === lanceRows(ordered.length).length - 1 })
      }
    })
    return slots
  }
  const ordered = orderForFront(live, files)
  const slots = []
  const ranks = Math.ceil(ordered.length / files)
  for (let rank = 0; rank < ranks; rank++) {
    const inRank = Math.min(files, ordered.length - rank * files)
    const offset = (files - inRank) / 2
    for (let i = 0; i < inRank; i++) {
      const m = ordered[rank * files + i]
      const g = gapOf(u)
      const across = (offset + i) * (u.base.w + g) + u.base.w / 2 - width(u) / 2
      const back = rank * (u.base.d + g) + u.base.d / 2
      slots.push({ model: m, rank, file: offset + i, at: add(add(u.pos, mul(r, across)), mul(f, -back)) })
    }
  }
  return slots
}

function orderForFront (live, files) {
  const cmd = ['champion', 'standard', 'musician']
  const command = cmd.map(role => live.find(m => m.role === role)).filter(Boolean)
  const rest = live.filter(m => !command.includes(m))
  const front = rest.slice(0, Math.max(0, files - command.length))
  const mid = Math.floor(front.length / 2)
  // standard in the very middle, champion to its right, musician to its left
  const row = [...front.slice(0, mid), ...(command.find(m => m.role === 'musician') ? [command.find(m => m.role === 'musician')] : []),
    ...(command.find(m => m.role === 'standard') ? [command.find(m => m.role === 'standard')] : []),
    ...(command.find(m => m.role === 'champion') ? [command.find(m => m.role === 'champion')] : []), ...front.slice(mid)]
  return [...row, ...rest.slice(front.length)]
}

// Which arc of `u` a point lies in: 'front', 'rear', 'left' or 'right'.
// tow: model-and-unit-facing__*.md — the arcs are drawn from the unit's corners at 45 degrees
// outward, so the front arc is everything in front of the front edge between those lines.
export function arcOf (u, p) {
  // WAP Rulebook p.49: Skirmishers keep a front, two flanks and a rear, so the arcs are the ordinary ones
  return sideOf(u, p)
}
// Which edge of the footprint a point faces, whatever the formation: where a charger is placed
// against a Skirmish unit (unusual-formations__formed-units-charging-skirmishers.md — the
// charger moves as directly as it can into contact, so it meets the side nearest it).
export function sideOf (u, p) {
  const f = dirOf(u.facing); const r = rightOf(u.facing)
  const c = corners(u)
  const fl = c[0]; const fr = c[1]; const rr = c[2]; const rl = c[3]
  const along = q => dot(sub(p, q), f)
  const across = q => dot(sub(p, q), r)
  // front: ahead of the front edge and inside the 45-degree lines from the front corners
  if (along(fl) >= 0 && across(fl) >= -along(fl) && across(fr) <= along(fr)) return 'front'
  // rear: behind the rear edge and inside the 45-degree lines from the rear corners
  if (along(rl) <= 0 && across(rl) >= along(rl) && across(rr) <= -along(rr)) return 'rear'
  return across(centre(u)) > 0 ? 'right' : 'left'
}

// Which arc of `target` most of `attacker` is in: its centre decides. (Charges decide this
// from where the charger starts — tow: the-movement-phase__*.md "Charge arc".)
export const arcOfUnit = (target, attacker) => arcOf(target, centre(attacker))
// WAP Rulebook p.13 (Flank and Rear Charges): a charger straddling two zones is in the zone where the majority of the models
// in its FRONT RANK are; with no clear majority a dice is rolled (charge.js declareCharge rolls it). Returns { arc, tied }:
// `tied` lists the zones that share the most front-rank models when there is no majority (else empty).
export function chargeZone (target, charger) {
  let slots = []
  try { slots = modelSlots(charger).filter(s => s.rank === 0) } catch { slots = [] }
  if (!slots.length) return { arc: arcOfUnit(target, charger), tied: [] }
  const n = {}
  for (const s of slots) { const a = arcOf(target, s.at); n[a] = (n[a] || 0) + 1 }
  const top = Math.max(...Object.values(n))
  const best = Object.keys(n).filter(a => n[a] === top)
  return best.length === 1 ? { arc: best[0], tied: [] } : { arc: best.includes(arcOfUnit(target, charger)) ? arcOfUnit(target, charger) : best[0], tied: best }
}

// WAP Rulebook p.74 (Flaming Attacks): the creatures that fear fire — War Beasts, Cavalry, Chariots and the Flammable
export const fearsFire = u => hasRule(u, 'Flammable') || /war beast|cavalry|chariot/i.test([].concat(u.troopType || []).join(' '))

export function unitSummary (u) {
  return `${u.name} (${modelCount(u)} models, ${filesOf(u)} wide × ${ranksOf(u)} deep)`
}

export const centreDistance = (a, b) => dist(centre(a), centre(b))

// A special rule by name, ignoring what is in brackets: hasRule(u, 'Armour Bane') matches
// 'Armour Bane (1)'. ruleValue(u, 'Regeneration') gives what is in the brackets, '5+'.
// The unit's special rules: its own, and those its magic standard (or a joined Battle Standard
// Bearer's) gives while it is carried (items.js). A unit that has lost its Frenzy keeps it lost.
// ITEM AURAS (itemEffects.js 'aura'): the auras of items carried by units on the table that reach unit `u`: a friendly
// or enemy unit within the radius of the bearer (measured from the unit it joined), matching `only` if given.
const AURA_RE = {}
export function itemAuras (game, u) {
  if (!game?.units || !u?.placed || u.status?.removed) return []
  const out = []
  for (const c of game.units) {
    if (!c.placed || c.status?.removed || !(c.items?.length || c.upgradeAuras?.length) || !c.models?.some(m => m.wounds > 0)) continue
    // (an upgrade's aura: data/wap/upgradeEffects.js, the Gibberer's -1 Leadership, WAP Northland p.25)
    for (const [id, list] of [...(c.items || []).map(id => [id, EFFECTS[id]?.auras || []]), ...(c.upgradeAuras || []).map(a => [a.item, [a]])]) {
      for (const a of list) {
        if ((a.who === 'enemy') !== (c.side !== u.side)) continue
        const from = c.status?.joinedTo ? game.units.find(h => h.id === c.status.joinedTo) || c : c
        if (u !== c && u !== from && distanceBetween(from, u) > a.radius) continue
        if (a.onlyArmy && u.army !== a.onlyArmy) continue
        if (a.notRule && [...(u.special || [])].some(r => r === a.notRule || r.startsWith(a.notRule))) continue // (its own rules only: rulesOf reads these auras) // (units of one army book: "Dwarf units", "Ogre units")
        if (a.only && !(AURA_RE[a.only] ||= new RegExp(a.only, 'i')).test([u.name, ...(u.troopType || []), ...(u.special || [])].join(' | '))) continue
        out.push({ ...a, item: id, bearer: c })
      }
    }
  }
  return out
}
// WAP Rulebook p.51-55 (Troop Types): the special rules each troop type carries.
const TYPE_RULES = {
  Cavalry: ['Impact Hits (1)', 'Swiftstride'],
  'Monstrous Infantry': ['Fear', 'Swiftstride'], 'Large Infantry': ['Fear', 'Swiftstride'],
  'War Beast': ['Expendable', 'Swiftstride', 'Vanguard'], 'War Beasts': ['Expendable', 'Swiftstride', 'Vanguard'],
  'Monstrous Cavalry': ['Fear', 'Impact Hits (1)', 'Swiftstride'],
  Swarm: ['Expendable', 'Skirmishers', 'Unstable'], Swarms: ['Expendable', 'Skirmishers', 'Unstable'],
  'Monstrous Beast': ['Fear', 'Swiftstride'], 'Monstrous Beasts': ['Fear', 'Swiftstride'],
  Monster: ['Stomp', 'Swiftstride', 'Terror'], Monsters: ['Stomp', 'Swiftstride', 'Terror'],
  'Monstrous Creature': ['Stomp', 'Swiftstride', 'Terror'],
  Chariot: ['Impact Hits (D6)', 'Swiftstride'], Chariots: ['Impact Hits (D6)', 'Swiftstride']
}
export const rulesOf = u => {
  const out = [...u.special]
  let kind = (u.troopType || []).find(t => TYPE_RULES[t])
  // (p.53-54: a character riding a war beast uses the rules for Cavalry, riding a monstrous beast Monstrous Cavalry)
  const rider = (u.troopType || []).includes('Character') && !!(u.mount || u.mountChoice)
  if (rider && /^War Beasts?$/.test(kind || '')) kind = 'Cavalry'
  if (rider && /^Monstrous Beasts?$/.test(kind || '')) kind = 'Monstrous Cavalry'
  for (const r of TYPE_RULES[kind] || []) if (!out.includes(r)) out.push(r)
  // per-army granted rules, through the registry (armies/index.js; e.g. Empire Knightly Orders p.5, Hold the Line p.14)
  for (const r of armyHooks.rulesOf(currentGame(), u, { joined: u.joined || [] })) if (!out.includes(r)) out.push(r)
  // Knightland: the Vows, the Aura of the Lady, the Grail Reliquae (knightland.js)
  for (const r of [...bretonnianRules(u, u.joined || []), ...reliquaeRules(currentGame(), u)]) if (!out.includes(r)) out.push(r)
  // the Dwarfs: Ancestral Grudge, Forgefire, King of the Slayer Hold (dwarfs.js)
  for (const r of dwarfJoinedRules(u, u.joined || [])) if (!out.includes(r)) out.push(r)
  for (const r of itemAuras(currentGame(), u).flatMap(a => a.rules || [])) if (!out.includes(r)) out.push(r)
  // rules a joined character's item gives the unit he is with (rule scope 'with-unit', itemEffects.js joinRules: the Crown of
  // Command's Stubborn, WAP Rulebook p.97; the Shroud of Pious Emperor, WAP Empire p.7 ...), and those given only to a unit of a kind
  // (flag joinUnitRules { rules, only }: the Blessed Ketche of the Crescent Moon, WAP Araby p.29 — a Janissary unit is Stubborn)
  for (const c of (u.joined || []).filter(c => !c.status?.removed && c.models?.some(m => m.wounds > 0))) {
    for (const id of c.items || []) {
      for (const r of EFFECTS[id]?.joinRules || []) if (!out.includes(r)) out.push(r)
      const j = EFFECTS[id]?.flags?.joinUnitRules
      if (j && (!j.only || new RegExp(j.only, 'i').test(`${u.name} ${u.entryId || ''}`))) for (const r of j.rules) if (!out.includes(r)) out.push(r)
    }
  }
  // (flag mrPerEnemyWizard: +1 Magic Resistance for each enemy Wizard on the battlefield, at most (3) — the Amulet of Sea Gold,
  // WAP Empire, Gold Wizard)
  if ((u.items || []).some(id => EFFECTS[id]?.flags?.mrPerEnemyWizard) && currentGame()) {
    const n = currentGame().units.filter(c => c.side !== u.side && c.placed && !c.status?.removed && c.models?.some(m => m.wounds > 0) && (c.wizard?.level || 0) > 0).length
    if (n) { const i = out.findIndex(r => /^Magic Resistance \(1\)$/.test(r)); const v = `Magic Resistance (${Math.min(3, 1 + n)})`; if (i >= 0) out[i] = v; else out.push(v) }
  }
  // rules an upgrade gives only in a turn the unit charged (rules/upgrades.js chargeRules: Shrike Talons, Swiftsense ...)
  if (u.status?.charged) for (const r of u.chargeRules || []) if (!out.includes(r)) out.push(r)
  // an item's charge-only rules for its bearer and the unit it joined (flag chargeUnitRules: Da Boss Trophy Rack, WAP O&G: Fear)
  if (u.status?.charged) for (const c of [u, ...(u.joined || [])]) for (const id of c.items || []) for (const r of EFFECTS[id]?.flags?.chargeUnitRules || []) if (!out.includes(r)) out.push(r)
  // rules an item gives once its bearer has lost a Wound (flag afterWoundRules: the Daemonhead Helmet's Magic Resistance (1))
  if ((u.status?.woundsTaken || 0) > 0) for (const id of u.items || []) for (const r of EFFECTS[id]?.flags?.afterWoundRules || []) if (!out.includes(r)) out.push(r)
  if (u.status?.spiritRebels && !out.includes('Random Movement')) out.push('Random Movement') // (special-rules__spirit-of-galrauch.md)
  if (u.status?.wilful && !out.includes('Frenzy')) out.push('Frenzy') // (special-rules__wilful-beast.md)
  // WAP Rulebook p.47 (Animated Construct): Unbreakable and cannot be poisoned (nor march: movement.js tryMarch)
  if (out.includes('Animated Construct')) for (const r of ['Unbreakable', 'Immunity (Poisoned Attacks)']) if (!out.includes(r)) out.push(r)
  // tow: special-rules__necromantic-undead.md: Fear, Immune to Psychology, Unbreakable, Unstable (vampires.js)
  // (special-rules__nehekharan-undead.md: the same)
  // tow: special-rules__daemonic.md: its universal rules; daemon-of-*.md: Hatred of the rival god's Daemons (daemons.js)
  if (u.special?.has('Daemonic')) for (const r of DAEMONIC_RULES) if (!out.includes(r)) out.push(r)
  if (godOf(u) && !out.includes(`Hatred (${RIVAL[godOf(u)]})`)) out.push(`Hatred (${RIVAL[godOf(u)]})`)
  if (u.special?.has('Necromantic Undead') || u.special?.has('Nehekharan Undead')) for (const r of ['Fear', 'Immune to Psychology', 'Unbreakable', 'Unstable']) if (!out.includes(r)) out.push(r)
  // (magic-item__banner-of-arcane-protection.md: friendly units within 6" of it Magic Resistance (-1))
  if (!out.some(r => r.startsWith('Magic Resistance')) && u.placed && currentGame()?.units.some(c => c !== u && c.side === u.side && c.placed && !c.status.removed && bannersOf(c).includes('banner-of-arcane-protection') && distanceBetween(c, u) <= 6)) out.push('Magic Resistance (-1)')
  // the Beastmen: Slaughterer's Call, Drunken (beastmen.js)
  if ((slaughterersCall(u.joined || []) || u.status?.drunk === 'belligerent') && !out.includes('Frenzy')) out.push('Frenzy')
  if (u.status?.drunk === 'unsteady' && !out.includes('Random Movement')) out.push('Random Movement')
  if (crownedHost(u.joined || []) && !out.includes('Stubborn')) out.push('Stubborn')
  // (special-rules__running-with-the-pack.md: Sabre Cats with a Hunter lose Impetuous; the Hunter has Swiftstride)
  if (u.special?.has('Running with the Pack') && /^sabre[ -]cat/.test(u.joinedHost?.entryId || '') && u.status?.joinedTo && !out.includes('Swiftstride')) out.push('Swiftstride')
  // (special-rules__herdstones.md, "A Tingle in the Air": the unit controlling a Herdstone has Magic Resistance (-1))
  if (u.placed && !out.some(r => r.startsWith('Magic Resistance')) && tingle(currentGame(), u, dtp)) out.push('Magic Resistance (-1)')
  // named terrain auras (terrainFeatures.js, WAP Rulebook p.74-81)
  for (const r of terrainRules(currentGame(), u)) if (!out.includes(r)) out.push(r)
  // the Forsaken's Rampant Mutation this Combat phase (chaos.js)
  for (const r of mutationRules(currentGame(), u)) if (!out.includes(r)) out.push(r)
  // tow: special-rules__citystate-stoicism.md: Stubborn while its character has made no Break test (renegade.js)
  if (u.joined?.length && stoicHost(u.joined) && !out.includes('Stubborn')) out.push('Stubborn')
  if (u.bannerRules?.length || u.joined?.some(c => c.bannerRules?.length)) {
    for (const id of bannersOf(u)) for (const r of EFFECTS[id]?.bannerRules || []) out.push(r)
  }
  // magic-item__icon-of-gravefather.md: Fear, or Terror if it already causes Fear
  if ((u.banner === 'icon-of-gravefather' || u.items?.includes('icon-of-gravefather') || u.joined?.some(c => c.items?.includes('icon-of-gravefather'))) && bannersOf(u).includes('icon-of-gravefather')) out.push(out.includes('Fear') ? 'Terror' : 'Fear')
  // magic-item__da-boss-trophy-rack.md: in a turn it charged, Tooth Thief and a Goblin Wolf Rider Mob he has joined cause Fear
  if (u.status?.charged && !out.includes('Fear') && (u.items?.includes('da-boss-trophy-rack') || (u.entryId === 'goblin-wolf-rider-mob' && (u.joined || []).some(c => !c.status?.removed && c.items?.includes('da-boss-trophy-rack'))))) out.push('Fear')
  // tow: magic-item__banner-of-the-wildwood.md: Fear, or Terror if it already causes Fear
  // (magic-item__the-shroud-of-shiyama.md: the same)
  if (bannersOf(u).includes('banner-of-the-wildwood') || bannersOf(u).includes('the-shroud-of-shiyama')) out.push(out.includes('Fear') ? 'Terror' : 'Fear')
  // tow: magic-item__a-blight-of-terrors.md, a-resplendence-of-luminescents.md: the Spite's model and any unit it has
  // joined gain Terror (Magical Attacks)
  for (const c of (u.joined || []).filter(c => !c.status?.removed)) {
    if (c.items?.includes('a-blight-of-terrors') && !out.includes('Terror')) out.push('Terror')
    if (c.items?.includes('a-resplendence-of-luminescents') && !out.includes('Magical Attacks')) out.push('Magical Attacks')
    // (magic-item__pearl-of-infinite-bleakness.md: and any unit it has joined, Immune to Psychology)
    if (c.items?.includes('pearl-of-infinite-bleakness') && !out.includes('Immune to Psychology')) out.push('Immune to Psychology')
    // (magic-item__amulet-of-the-serpent.md: and any unit it has joined, Poisoned Attacks)
    if (c.items?.includes('amulet-of-the-serpent') && !out.includes('Poisoned Attacks')) out.push('Poisoned Attacks')
  }
  // tow: special-rules__master-of-battle.md: a Knights unit joined by this character is Immune to Psychology
  if ((u.joined || []).some(c => !c.status?.removed && (c.special.has('Master of Battle'))) && /^(empire-knights|inner-circle-knights|great[ -]gryphon-knights)/.test(u.entryId || '') && !out.includes('Immune to Psychology')) out.push('Immune to Psychology')
  // tow: special-rules__fanatical-zeal.md: a Lector or Priest of Founder with Flagellants is Unbreakable
  if (u.status?.joinedTo && /^(lector|priest)-of-founder$/.test(u.entryId || '') && u.joinedHost?.special.has('Fanatical Zeal') && !out.includes('Unbreakable')) out.push('Unbreakable')
  // tow: armies__regimental-psychology.md: within 3" of its regimental unit, a detachment
  // has the regiment's Frenzy, Hatred (X), Immune to Psychology and Stubborn
  const reg = u.regiment
  if (reg && reg.placed && !reg.status.removed && !isDead(reg) && u.placed && distanceBetween(u, reg) <= 3) {
    for (const r of rulesOf(reg)) if (/^(Frenzy|Hatred|Immune to Psychology|Stubborn)/.test(r) && !out.includes(r)) out.push(r)
  }
  // WAP Rulebook p.45 (Unstable): an Unstable unit is Unbreakable
  if (out.includes('Unstable') && !out.includes('Unbreakable')) out.push('Unbreakable')
  return u.status?.frenzyLost ? out.filter(r => !r.startsWith('Frenzy')) : out
}
export const hasRule = (u, name) => rulesOf(u).some(s => s === name || s.startsWith(name + ' ('))
export function ruleValue (u, name) {
  const s = rulesOf(u).find(s => s.startsWith(name + ' ('))
  return s ? s.slice(name.length + 2, -1) : null
}

// The formations a unit may choose (tow: forming-units__formation-types.md: models with more than
// one formation rule choose at deployment, and may change by reforming). War machines and
// characters are not offered a choice.
export function formationsOf (u) {
  if (/war machine|chariot|monster/i.test((u.troopType || []).join(' ') + u.category) || (u.troopType || []).includes('Character')) return [u.formation]
  const out = []
  if (u.special.has('Close Order')) out.push('close')
  if (u.special.has('Open Order')) out.push('open')
  if (u.special.has('Skirmishers') || (u.troopType || []).some(t => /^Swarms?$/.test(t))) out.push('skirmish')
  // tow: special-rules__lance-formation.md
  if (u.special.has('Lance Formation')) out.push('lance')
  return out.length ? out : [u.formation]
}
export const FORMATION_NAMES = { close: 'Close Order', open: 'Open Order', skirmish: 'Skirmish', lance: 'Lance' }
