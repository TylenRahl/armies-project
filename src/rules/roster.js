// Army lists: what a player has bought, and what it costs.
//
// The unit entries are src/data/armies.js, compiled by tools/art/old-data-builders/tow_build_data.py from
// Old World Builder's data (points, options) and the rules index (stat lines). The SHAPE of
// an entry's choices is the builder's:
//   equipment, armor, mounts  — pick exactly one (the one marked `active` is the default)
//   options                   — any of them (a few carry `exclusive` groups; not enforced yet)
//   command                   — champion / standard bearer / musician for a unit, or
//                               General / Battle Standard Bearer for a character
// A choice's points are per model when it says `perModel`, otherwise once for the unit.

import { choiceProblems } from '../data/wap/choiceLists.js'
import { runeProblems } from './runes.js'
import { itemArmies } from './renegade.js'
import { EFFECTS as ITEM_EFFECTS } from './items.js'
import { ARMIES, MOUNTS, MOUNTS_BY_ARMY, PLAYABLE as WAP_PLAYABLE, ARMY_NAMES as WAP_ARMY_NAMES } from '../data/wap/adapter.js'
import { ITEMS } from '../data/wap/items.js'
import { RUNES, RUNE, isRune, runeLines, runePoints, runeWhy, groupRunes, runicProblems } from './runicItems.js'
import { categoryProblems, countedPoints } from './itemEffects.js'
import { isPlayable, mayTake } from './items.js'

import { armyHooks } from './armies/index.js'
import { isPlayableMountName } from './mounts.js'

// The 26 Warhammer Armies Project books, by slug (data/wap/adapter.js).
export const PLAYABLE = WAP_PLAYABLE
export const ARMY_NAMES = WAP_ARMY_NAMES

export function armyEntries (armyId) {
  const army = ARMIES[armyId]
  if (!army) throw new Error(`no army ${armyId}`)
  // (the Old World's detachment, Fanatic and Beast Pack special cases do not apply to the WAP books)
  return army.units.filter(u => u.profile && (u.armyComposition.length === 0 || u.armyComposition.includes(armyId)))
}

export function findEntry (armyId, entryId) {
  return ARMIES[armyId]?.units.find(u => u.id === entryId) ?? null
}

const activeIndex = list => Math.max(0, list.findIndex(o => o.active))

// A freshly added unit: the minimum size and every default choice.
export function newUnit (entry) {
  return {
    entryId: entry.id,
    count: Math.max(1, entry.minimum || 1),
    equipment: entry.equipment.length ? activeIndex(entry.equipment) : null,
    // armour the builder marks as the default; where it marks none (State Missile Troops' light
    // armour, a Weirdboy's Frenzy) the choice is an optional extra, not bought until asked for
    armor: entry.armor.some(o => o.active) ? activeIndex(entry.armor) : null,
    mount: entry.mounts.length ? activeIndex(entry.mounts) : null,
    // options the builder marks `active` are on from the start (a Wizard's "Wizard" option)
    options: entry.options.map((o, i) => o.active && !o.stackable ? i : -1).filter(i => i >= 0),
    // per-model options (the builder's 'stackable': Motley Crew weapons, Squig Herders...): how many models take each
    counts: Object.fromEntries(entry.options.map((o, i) => [i, o.stackable ? (o.minimum || 0) : null]).filter(([, v]) => v != null)),
    // the choice inside an option that has its own exclusive sub-options (Level 1 / Level 2 Wizard)
    optionSub: Object.fromEntries(entry.options.map((o, i) => [i, o.options ? Math.max(0, o.options.findIndex(x => x.active)) : null]).filter(([, v]) => v != null)),
    command: [],
    lore: entry.lores?.length ? entry.lores[0] : null,
    items: [] // magic item ids (data/magicItems.js); a unit's only item is its magic standard
  }
}

const isCharacter = entry => entry.category === 'lords' || entry.category === 'heroes'

// THE CHOSEN MOUNT'S OWN OPTIONS (its upgrades and barding, priced in the mount's book entry: an Imperial Griffon's
// Razorbeak +5, Bloodroar +10 ..., WAP Empire p.22). Before 2026-12-06 the builder never offered them. [{ name, points }]
// sel.mountOptions holds the names chosen; units.js fieldUnit applies them (rules/upgrades.js applyMountUpgrades).
export function mountOptions (armyId, entry, sel) {
  const name = sel?.mount != null ? entry?.mounts?.[sel.mount]?.name : null
  if (!name) return []
  const key = String(name).toLowerCase().replace(/^the /, '')
  const m = MOUNTS_BY_ARMY[armyId]?.[key] || MOUNTS[key]
  return (m?.options || []).filter(o => o.points != null && !o.choices?.length && /^May (?:take|have|be)/i.test(o.text || ''))
    .map(o => ({ name: String(o.text).replace(/^May (?:take|have|be given|be upgraded with|be upgraded to have) (?:a |an |the )?/i, '').trim(), points: o.points }))
}

// (only Savage Orcs carry Big Stabbas, WAP O&G p.30)
const savage = (entry, sel) => sel.options.some(i => /upgraded to Savage Orcs/i.test(entry.options[i]?.name || ''))
function stabbaProblems (list) {
  return list.units.flatMap(u => {
    const e = findEntry(list.army, u.entryId)
    return e && u.options.some(i => /to a Big Stabba/i.test(e.options[i]?.name || '')) && !savage(e, u) ? [`${e.name}: only Savage Orcs may carry Big Stabbas`] : []
  })
}
function choiceCost (choice, count) {
  if (!choice) return 0
  return (choice.points || 0) * (choice.perModel ? count : 1)
}

// The points of one unit, item by item, so the builder can show where they come from.
export function unitCost (entry, sel) {
  const n = sel.count
  const lines = [{ what: `${n} × ${entry.points}`, points: entry.points * n }]
  const add = (what, points) => { if (points) lines.push({ what, points }) }
  if (sel.equipment != null) add(entry.equipment[sel.equipment]?.name, choiceCost(entry.equipment[sel.equipment], n))
  if (sel.armor != null) add(entry.armor[sel.armor]?.name, choiceCost(entry.armor[sel.armor], n))
  if (sel.mount != null) add(entry.mounts[sel.mount]?.name, choiceCost(entry.mounts[sel.mount], 1))
  for (const o of mountOptions(entry.armyComposition?.[0], entry, sel).filter(o => (sel.mountOptions || []).includes(o.name))) add(`${o.name} (mount)`, o.points)
  for (const [i, k] of Object.entries(sel.counts || {})) if (k) add(`${k} × ${entry.options[i]?.name}`, (entry.options[i]?.points || 0) * k)
  for (const i of sel.options) {
    if (entry.options[i]?.stackable) continue // (counted above)
    // (a Nasty Skulker is bought one for every 10 models, WAP O&G p.33: not once for each model)
    add(entry.options[i]?.name, /one Nasty Skulker for every 10/i.test(entry.options[i]?.name || '') ? (entry.options[i].points || 0) * Math.floor(n / 10) : choiceCost(entry.options[i], n))
    const sub = sel.optionSub?.[i]
    if (sub != null && entry.options[i]?.options?.[sub]) add(entry.options[i].options[sub].name, choiceCost(entry.options[i].options[sub], n))
  }
  for (const i of sel.command) add(entry.command[i]?.name, entry.command[i]?.points || 0)
  // (two choices priced per fighter in the book, not in the list's data: WAP O&G p.30 Big Stabbas, p.33 Netters)
  if (sel.command.some(i => /^Netter for every/i.test(entry.command[i]?.name || ''))) add('Netters', 2 * Math.floor(n / 5))
  if (sel.options.some(i => /to a Big Stabba/i.test(entry.options[i]?.name || '')) && savage(entry, sel)) add('Big Stabbas', 5 * Math.floor(n / 10))
  for (const id of (sel.items || []).filter(id => !isRune(id))) add(ITEMS[id]?.name, ITEMS[id]?.points || 0)
  for (const l of runeLines(sel.items)) add(l.what, l.points) // WAP Dwarfs p.5: runes, tiered price
  for (const id of sel.champItems || []) add(`${ITEMS[id]?.name} (champion)`, ITEMS[id]?.points || 0)
  if (sel.fanatics) add(`${sel.fanatics} Fanatic${sel.fanatics === 1 ? '' : 's'}`, sel.fanatics * FANATIC_POINTS)
  // magic__sorcerous-ruses.md: 0-1 per Wizard, +25 points
  if (sel.ruse) add('Sorcerous Ruse', 25)
  return { total: lines.reduce((a, l) => a + l.points, 0), lines }
}

export function listCost (list) {
  return list.units.reduce((a, u) => a + unitCost(findEntry(list.army, u.entryId), u).total, 0)
}

// The army composition limits, as shares of the points limit.
// WAP Rulebook p.83: Lords up to 25%, Heroes up to 35%, no more than 35% over both; Core at least 25%;
// Special up to 50%; Rare up to 25%. (`characters` is the Lords-and-Heroes total, filled in by checkList.)
export const COMPOSITION = {
  lords: { max: 0.25 },
  heroes: { max: 0.35 },
  characters: { max: 0.35 },
  core: { min: 0.25 },
  special: { max: 0.5 },
  rare: { max: 0.25 }
}
// (no army has a composition of its own: the Old World's Renegade Crowns special case is gone)
export const compositionFor = armyId => COMPOSITION

// ---- regiments and detachments ----
// tow: warhammer-armies__using-regiments-and-detachments.md, creating-a-regimental-unit.md,
// creating-a-detachment.md: a unit with the Regimental Unit rule may be accompanied by up to two
// detachments (units with the Detachment rule), each of 5 models up to half the regiment's
// (rounded down), with no command group. In a list, a detachment has `detachmentOf` = the `key`
// of its regiment's entry.
const ruleNames = e => (e.specialRules || []).map(r => r?.name ?? r)
export const canBeRegiment = e => ruleNames(e).includes('Regimental Unit')
export const canBeDetachment = e => ruleNames(e).includes('Detachment')
export const detachmentChoices = armyId => armyEntries(armyId).filter(canBeDetachment)
export function nextKey (list) { return 'k' + (1 + Math.max(0, ...list.units.map(u => Number((u.key || 'k0').slice(1)) || 0))) }
function detachmentProblems (list) {
  const out = []
  for (const u of list.units.filter(x => x.detachmentOf)) {
    const e = findEntry(list.army, u.entryId)
    const reg = list.units.find(x => x.key === u.detachmentOf)
    if (!reg) { out.push(`${e.name} (detachment): its regimental unit is not in the list`); continue }
    const re = findEntry(list.army, reg.entryId)
    if (!canBeDetachment(e)) out.push(`${e.name} cannot be a detachment`)
    if (!canBeRegiment(re) || reg.detachmentOf) out.push(`${re.name} cannot be accompanied by detachments`)
    const max = Math.floor(reg.count / 2)
    if (u.count < 5 || u.count > max) out.push(`${e.name} (detachment of ${re.name}): 5 to ${max} models (half the regiment's ${reg.count})`)
    if (u.command.length) out.push(`${e.name} (detachment): no command group`)
  }
  for (const reg of list.units.filter(x => x.key)) {
    const n = list.units.filter(x => x.detachmentOf === reg.key).length
    if (n > 2) out.push(`${findEntry(list.army, reg.entryId).name}: at most two detachments (${n})`)
  }
  return out
}

// tow: unit__night-goblin-mob.md: "Include 0-1 Fanatic per 10 Night Goblins, to a maximum of 3
// (+25 points each)" (the builder files them as a separate 'fanatics' detachment entry)
export const FANATIC_POINTS = 25
export const fanaticsAllowed = (entry, sel) => entry.id === 'night-goblin-mob' ? Math.min(3, Math.floor(sel.count / 10)) : 0

// An option offered in this army's Grand Army list: the builder repeats some under another composition
// (a Grand Master's Orders, once for the Knightly Order lists and once for the Grand Army)
export const optionOffered = (armyId, o) => !o.armyComposition || [].concat(o.armyComposition).includes(armyId)

// "(Black Orc only)", "(Common and Night Goblin only)", "(on foot only)" printed after a choice: why this character
// may not take it, or null. An Orc or Goblin is "Common" until upgraded to another kind (WAP O&G p.19-23).
const KINDS = ['black orc', 'savage orc', 'night goblin', 'forest goblin']
export function onlyWhy (entry, sel, choice) {
  const m = String(choice?.name || '').match(/\(([^()]*?) only\)/i)
  if (!m) return null
  const rule = m[1].toLowerCase()
  if (rule === 'on foot') {
    const mount = sel.mount != null ? entry.mounts?.[sel.mount]?.name : null
    return mount && mount !== 'On foot' ? 'only on foot' : null
  }
  if (!/^(common|black|savage|night|forest)\b/.test(rule)) return null // (a rule about something else)
  // (only characters: a unit's kind is named in the plural and in other ways, and is not checked here)
  if (!['lords', 'heroes', 'characters'].includes(entry.category)) return null
  const chosen = String(entry.equipment?.[sel.equipment]?.name || '').toLowerCase()
  const kind = KINDS.find(k => chosen === k) || 'common'
  const allowed = rule.split(/\s+(?:and|or)\s+/).map(w => w.replace(/ (orc|goblin)$/, '').trim())
  return allowed.includes(kind.replace(/ (orc|goblin)$/, '')) ? null : `${m[1]} only`
}
// one of a group of weapons, unless the character is a Black Orc, who may have several
export const oneOnly = (entry, sel, o) => !!o.exclusive && !(o.group === 'any-weapon' && entry.equipment?.[sel.equipment]?.name === 'Black Orc')

// The lores this selection may take: its entry's, and those its magic items open — magic-item__da-hags-brew.md
// (+ the Lore of Troll Magic)
export function loresFor (entry, sel) {
  const items = sel?.items || []
  const out = [...(entry.lores || [])]
  // (a Wizarding Hat's lore is rolled at the start of the game, WAP Rulebook p.97: magic.js generateSpells; nothing to choose)
  if (items.includes('da-hags-brew') && !out.includes('troll-magic')) out.push('troll-magic')
  // (magic-item__heartwood-pendant.md: + the Lore of the Wilds)
  if (items.includes('heartwood-pendant') && !out.includes('lore-of-the-wilds')) out.push('lore-of-the-wilds')
  return out
}

export function checkList (list) {
  const problems = []
  const byCat = {}
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    // WAP Lizardmen p.5: a Core unit with two Blessed Spawnings counts as Special, a Special one as Rare
    const blessed = u.options.filter(i => e.options[i]?.group === 'spawning').length > 1
    const cat = blessed ? { core: 'special', special: 'rare' }[e.category] || e.category : e.category
    byCat[cat] = (byCat[cat] || 0) + unitCost(e, u).total
    // (a detachment's size is 5 to half its regiment instead: creating-a-detachment.md)
    if (e.minimum && u.count < e.minimum && !u.detachmentOf) problems.push(`${e.name}: at least ${e.minimum} models`)
    if (e.maximum && u.count > e.maximum) problems.push(`${e.name}: at most ${e.maximum} models`)
  }
  byCat.characters = (byCat.lords || 0) + (byCat.heroes || 0)
  const total = listCost(list)
  if (total > list.points) problems.push(`${total} points is over the ${list.points}-point limit`)
  for (const [cat, rule] of Object.entries(compositionFor(list.army))) {
    const p = byCat[cat] || 0
    if (rule.max != null && p > rule.max * list.points) problems.push(`${cat}: ${p} points is over ${Math.round(rule.max * 100)}% (${Math.floor(rule.max * list.points)})`)
    if (rule.min != null && p < rule.min * list.points) problems.push(`${cat}: ${p} points is under ${Math.round(rule.min * 100)}% (${Math.ceil(rule.min * list.points)})`)
  }
  problems.push(...duplicateProblems(list))
  problems.push(...limitProblems(list))
  problems.push(...itemProblems(list))
  problems.push(...choiceProblems(list, findEntry, u => countedPoints((u.items || []).filter(id => ITEMS[id] && ITEMS[id].category !== 'standard'))))
  // tow: magic-items__rules-of-the-runes.md (runes.js)
  if (list.units.some(u => [...(u.items || []), ...(u.champItems || [])].some(id => ITEMS[id]?.rune))) problems.push(...runeProblems(list, findEntry))
  problems.push(...detachmentProblems(list), ...stabbaProblems(list))
  problems.push(...armyHooks.listCheck(null, null, { army: list.army, list })) // per-army list rules (registry)
  // per-model options: no more models than the unit has; the weapons are 'one of the following'
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    const c = Object.entries(u.counts || {}).map(([i, k]) => ({ o: e.options[i], k })).filter(x => x.k)
    const extra = c.filter(x => isExtraModels(e, x.o))
    const herders = extra.reduce((a, x) => a + x.k, 0)
    for (const x of c) {
      if (x.o.minimum && x.k < x.o.minimum) problems.push(`${e.name}: at least ${x.o.minimum} ${x.o.name}`)
      if (x.o.maximum && x.k > x.o.maximum) problems.push(`${e.name}: at most ${x.o.maximum} ${x.o.name}`)
      if (!isExtraModels(e, x.o) && / for /i.test(x.o.name) && x.k > herders) problems.push(`${e.name}: more ${x.o.name} than there are models to carry them`)
      else if (!x.o.maximum && !isExtraModels(e, x.o) && !/ for /i.test(x.o.name) && x.k > u.count) problems.push(`${e.name}: ${x.k} ${x.o.name} for ${u.count} models`)
    }
    const weapons = c.filter(x => /weapon|morning star|ironfist|cannon|pistol/i.test(x.o.name) && !/ for /i.test(x.o.name)).reduce((a, x) => a + x.k, 0)
    if (weapons > u.count) problems.push(`${e.name}: ${weapons} models with a special weapon, but only ${u.count} models (one each)`)
  }
  // the builder's 'exclusive' options are one choice among them (a Grand Master's Order, a Witch
  // Hunter's specialism); options of another army composition are not on offer
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    const ex = u.options.filter(i => e.options[i] && oneOnly(e, u, e.options[i]))
    const taken = [e.equipment?.[u.equipment], e.armor?.[u.armor], ...u.options.map(i => e.options[i]), ...u.options.map(i => e.options[i]?.options?.[u.optionSub?.[i]])]
    for (const choice of taken) { const why = onlyWhy(e, u, choice); if (why) problems.push(`${e.name}: ${choice.name.replace(/\s*\([^()]*\)$/, '')} is ${why}`) }
    // (an option's `group` keeps separate choices apart: an Infamous Origin, and a Noble Outlaw's weapon)
    for (const g of new Set(ex.map(i => e.options[i].group || ''))) {
      const inG = ex.filter(i => (e.options[i].group || '') === g)
      if (inG.length > 1) problems.push(`${e.name}: only one of ${inG.map(i => e.options[i].name).join(', ')}`)
    }
    for (const i of u.options) if (e.options[i]?.needs && !u.options.some(j => e.options[j]?.name === e.options[i].needs)) problems.push(`${e.name}: ${e.options[i].name} only with ${e.options[i].needs}`)
    for (const i of u.options) if (e.options[i] && !optionOffered(list.army, e.options[i])) problems.push(`${e.name}: ${e.options[i].name} is not offered in this army`)
    // tow: special-rules__suffer-not.md: each Witch Hunter must have one specialism
    if (e.id === 'witch-hunter' && !ex.length) problems.push(`${e.name}: choose a specialism (The Witch, The Revenant, The Mutant or The Daemon)`)
  }
  // tow: warhammer-armies__named-characters-warhammer-armies.md: one of each named character
  for (const id of new Set(list.units.map(u => u.entryId))) {
    const e = findEntry(list.army, id)
    const n = list.units.filter(u => u.entryId === id).length
    if ((e.troopType || []).includes('Named Character') && n > 1) problems.push(`${e.name}: a named character, only one in an army (${n})`)
  }
  // magic-item__virtue-of-duty.md, virtue-of-the-ideal.md: its bearer cannot be the army's General
  for (const u of list.units) { const e = findEntry(list.army, u.entryId); if ((u.items || []).some(id => ITEM_EFFECTS[id]?.flags?.notGeneral) && u.command.some(i => /^General$/i.test(e.command[i]?.name || ''))) problems.push(`${e.name}: a character with that Virtue cannot be the General`) }
  // tow: special-rules__loner.md: a Loner cannot be the General
  for (const u of list.units) { const e = findEntry(list.army, u.entryId); if ((e.specialRules || []).some(r => (r.name || r) === 'Loner') && u.command.some(i => /^General$/i.test(e.command[i]?.name || ''))) problems.push(`${e.name} is a Loner and cannot be the General`) }
  // tow: special-rules__all-sneaky-like.md: with Kiknik, 0-1 Goblin Wolf Rider Mob may have Ambushers for free
  const sneakers = list.units.filter(x => x.ambushers)
  if (sneakers.some(x => x.entryId !== 'goblin-wolf-rider-mob')) problems.push('only a Goblin Wolf Rider Mob may take Ambushers (All Sneaky Like)')
  if (sneakers.length && !list.units.some(x => x.entryId === 'kiknik-toofsnatcha')) problems.push('Ambushers for a Goblin Wolf Rider Mob needs Kiknik Toofsnatcha in the list (All Sneaky Like)')
  if (sneakers.length > 1) problems.push(`only one Goblin Wolf Rider Mob may take Ambushers (All Sneaky Like): ${sneakers.length}`)
  // a lore the selection may not take (its items changed since it was chosen)
  // (a Wizarding Hat wearer with no lore of its own has its lore rolled in the battle, WAP Rulebook p.97: a lore left in
  // an old saved list is ignored, not a problem)
  for (const u of list.units.filter(x => x.lore)) { const e = findEntry(list.army, u.entryId); if ((u.items || []).includes('wizarding-hat') && !(e.lores || []).length) continue; if (!loresFor(e, u).includes(u.lore)) problems.push(`${e.name}: it cannot take ${u.lore.replace(/-/g, ' ')}`) }
  for (const u of list.units.filter(x => x.lore2)) { const e = findEntry(list.army, u.entryId); if (!(u.items || []).includes('arcane-familiar')) problems.push(`${e.name}: a second lore needs an Arcane Familiar`) }
  for (const u of list.units.filter(x => x.ruse)) { const e = findEntry(list.army, u.entryId); if (!isWizardSel(e, u)) problems.push(`${e.name}: only a Wizard may buy a Sorcerous Ruse`) }
  for (const u of list.units) {
    if (!u.fanatics) continue
    const e = findEntry(list.army, u.entryId)
    const max = fanaticsAllowed(e, u)
    if (u.fanatics > max) problems.push(`${e.name}: at most ${max} Fanatic${max === 1 ? '' : 's'} (one per 10 Night Goblins, up to 3)`)
  }
  // WAP Rulebook p.83 (Minimum Units): at least one Core, Special or Rare unit per 500 points played,
  // in addition to any Lords and Heroes (0-500 needs 1, 501-1000 needs 2, and so on: points / 500 rounded up).
  const counted = list.units.filter(u => !isCharacter(findEntry(list.army, u.entryId)))
  const needed = Math.max(1, Math.ceil(list.points / 500))
  if (counted.length < needed) problems.push(`at least ${needed} Core, Special or Rare unit${needed === 1 ? '' : 's'} for ${list.points} points (${counted.length} taken)`)
  // WAP Rulebook p.83 (Core Units): for every Core unit with Expendable there must be another Core unit without it.
  const coreUnits = list.units.map(u => findEntry(list.army, u.entryId)).filter(e => e.category === 'core')
  const expendable = coreUnits.filter(e => (e.specialRules || []).some(r => r.name === 'Expendable')).length
  const named = want => { const n = new Map(); for (const e of coreUnits) if ((e.specialRules || []).some(r => r.name === 'Expendable') === want) n.set(e.name, (n.get(e.name) || 0) + 1); return [...n].map(([name, k]) => `${name}${k > 1 ? ' ×' + k : ''}`).join(', ') || 'none' }
  if (expendable > coreUnits.length - expendable) problems.push(`each Core unit with Expendable needs another Core unit without it. Expendable: ${named(true)}. Other Core units: ${named(false)}`)
  // only cavalry mounts are in the game yet (not monsters, chariots, or mounts that move a random distance)
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    const m = u.mount != null ? e.mounts[u.mount]?.name : null
    if (m && !isPlayableMountName(m, list.army) && !(e.profile || []).some(r => r.Name === m || r.Name + 's' === m)) problems.push(`${e.name} on a ${m}: that mount is not playable yet`)
  }
  // WAP Rulebook p.83 (The General): an army must include at least one Lord or Hero to be its General;
  // if it includes both Lords and Heroes, the General must be a Lord.
  const generals = list.units.filter(u => {
    const e = findEntry(list.army, u.entryId)
    return isCharacter(e) && u.command.some(i => /^general$/i.test(e.command[i]?.name || ''))
  })
  const hasLord = list.units.some(u => findEntry(list.army, u.entryId).category === 'lords')
  if (generals.length !== 1) problems.push(generals.length ? 'only one General' : 'the army needs a General (a Lord or Hero with the General option)')
  else if (hasLord && findEntry(list.army, generals[0].entryId).category !== 'lords') problems.push('the army includes a Lord, so its General must be a Lord')
  return { total, byCat, problems }
}

// The choices a unit has made, as names: what the battle needs to know.
export function chosenNames (entry, sel) {
  return {
    equipment: sel.equipment != null ? entry.equipment[sel.equipment]?.name : null,
    equipmentReplaces: sel.equipment != null ? entry.equipment[sel.equipment]?.replaces || null : null,
    armor: sel.armor != null ? entry.armor[sel.armor]?.name : null,
    mount: sel.mount != null ? entry.mounts[sel.mount]?.name : null,
    options: sel.options.filter(i => !entry.options[i]?.stackable).flatMap(i => [entry.options[i]?.name, sel.optionSub?.[i] != null ? entry.options[i]?.options?.[sel.optionSub[i]]?.name : null]).filter(Boolean),
    counts: Object.entries(sel.counts || {}).filter(([, k]) => k > 0).map(([i, k]) => ({ name: entry.options[i]?.name, n: k })),
    lore: sel.lore || null,
    chosenSpells: [...(sel.chosenSpells || [])],
    command: sel.command.map(i => entry.command[i]?.name).filter(Boolean),
    items: groupRunes(sel.items), // (WAP Dwarfs p.5: a character's runes become one runic item per kind)
    champItems: [...(sel.champItems || [])],
    fanatics: sel.fanatics || 0,
    ruse: !!sel.ruse,
    lore2: sel.lore2 || null,
    ambushers: !!sel.ambushers,
    key: sel.key || null,
    detachmentOf: sel.detachmentOf || null
  }
}

// A unit built by names rather than indices, for the default lists and the tests.
export function unitByNames (armyId, entryId, count, { equipment, armor, mount, options = [], command = [], lore = null, level = null, items = [], fanatics = 0, key = null, detachmentOf = null, ruse = false, ambushers = false, counts = {} } = {}) {
  const entry = findEntry(armyId, entryId)
  if (!entry) throw new Error(`no entry ${entryId} in ${armyId}`)
  const sel = newUnit(entry)
  sel.count = count
  const idx = (list, name) => {
    // (the one offered in this army, where the builder repeats a choice for another composition)
    const same = o => o.name.toLowerCase() === name.toLowerCase()
    let i = list.findIndex(o => same(o) && optionOffered(armyId, o))
    if (i < 0) i = list.findIndex(same)
    if (i < 0) throw new Error(`${entry.name} has no choice "${name}" (has: ${list.map(o => o.name).join(' | ')})`)
    return i
  }
  if (equipment) sel.equipment = idx(entry.equipment, equipment)
  if (armor) sel.armor = idx(entry.armor, armor)
  if (mount) sel.mount = idx(entry.mounts, mount)
  // (a per-model option named here is taken by every model of the unit)
  // (an 'exclusive' option named here replaces the default one: a Witch Hunter's specialism)
  const named = options.map(n => idx(entry.options, n))
  if (named.some(i => entry.options[i].exclusive)) sel.options = sel.options.filter(i => !entry.options[i].exclusive)
  for (const i of named) { if (entry.options[i].stackable) sel.counts[i] = count; else sel.options = [...new Set([...sel.options, i])] }
  sel.command = command.map(n => idx(entry.command, n))
  if (lore) sel.lore = lore
  for (const id of items) if (!ITEMS[id]) throw new Error(`no magic item ${id}`)
  sel.items = [...items]
  if (fanatics) sel.fanatics = fanatics
  if (key) sel.key = key
  if (ruse) sel.ruse = true
  if (ambushers) sel.ambushers = true
  for (const [name, k] of Object.entries(counts)) sel.counts[idx(entry.options, name)] = k
  if (detachmentOf) sel.detachmentOf = detachmentOf
  if (level) {
    const wi = entry.options.findIndex(o => o.name === 'Wizard')
    sel.optionSub[wi] = entry.options[wi].options.findIndex(o => o.name === `Level ${level} Wizard`)
  }
  return sel
}

// The Grand Army composition lists' limits on particular units.
// tow: warhammer-armies__empire-of-man-army-list.md, warhammer-armies__orc-and-goblin-tribes-army-list.md
// `per1000`: how many per 1,000 points; `needs`: only with at least one of these entries.
const LIMITS = {
  'empire-of-man': [
    { ids: ['general-of-the-empire', 'grand-master'], per1000: 1, what: 'General of the Empire or Grand Master' },
    { ids: ['lector-of-sigmar', 'high-priest-of-ulric'], per1000: 1, what: 'Lector of Sigmar or High Priest of Ulric' },
    { ids: ['veteran-state-troops'], per1000: 1, what: 'unit of Veteran State Troops' },
    { ids: ['inner-circle-knights'], per1000: 1, what: 'unit of Inner Circle Knights' },
    { ids: ['empire-road-wardens'], per1000: 1, what: 'unit of Empire Road Wardens' },
    { ids: ['great-cannon', 'mortar'], per1000: 3, what: 'Great Cannon or Mortar' },
    { ids: ['helblaster-volley-gun', 'helstrom-rocket-battery'], per1000: 1, what: 'Helblaster Volley Gun or Helstorm Rocket Battery' },
    { ids: ['steam-tank'], per1000: 1, what: 'Steam Tank' },
    { ids: ['war-wagon'], per1000: 1, what: 'War Wagon' },
    { ids: ['harbinger-of-doom'], needs: ['flagellants'], what: 'Harbinger of Doom (needs Flagellants)' },
    { ids: ['teutogen-guard'], perEach: ['priest-of-ulric', 'high-priest-of-ulric'], what: 'unit of Teutogen Guard per Warrior Priest of Ulric' }
  ],
  'orc-and-goblin-tribes': [
    { ids: ['black-orc-warboss', 'orc-warboss', 'orc-weirdnob'], per1000: 1, what: 'Black Orc Warboss, Orc Warboss or Orc Weirdnob' },
    { ids: ['night-goblin-mob'], perEach: ['night-goblin-warboss', 'night-goblin-bigboss', 'night-goblin-oddnob', 'night-goblin-oddgit'], what: 'Night Goblin Mob per Night Goblin character' },
    { ids: ['night-goblin-squig-herd'], perEach: ['night-goblin-warboss', 'night-goblin-bigboss', 'night-goblin-oddnob', 'night-goblin-oddgit'], what: 'Night Goblin Squig Herd per Night Goblin character' },
    { ids: ['night-goblin-squig-hopper-mob'], perEach: ['night-goblin-warboss', 'night-goblin-bigboss', 'night-goblin-oddnob', 'night-goblin-oddgit'], what: 'Squig Hopper Mob per Night Goblin character' },
    { ids: ['mangler-squigs'], perEach: ['night-goblin-warboss', 'night-goblin-bigboss', 'night-goblin-oddnob', 'night-goblin-oddgit'], what: 'Mangler Squig per Night Goblin character' },
    { ids: ['goblin-bolt-throwa'], per1000: 2, what: 'Goblin Bolt Throwa' },
    { ids: ['goblin-rock-lobber'], per1000: 1, what: 'Goblin Rock Lobber' },
    { ids: ['doom-diver-catapult'], per1000: 1, what: 'Doom Diver Catapult' },
    { ids: ['troll-hag'], needs: ['common-troll-mob', 'river-troll-mob', 'stone-troll-mob', 'common-troll-mob-special', 'river-troll-mob-special', 'stone-troll-mob-special'], what: 'Troll Hag (needs a Troll Mob)' }
  ],
  // tow: warhammer-armies__kingdom-of-bretonnia-army-list.md
  'kingdom-of-bretonnia': [
    { ids: ['duke'], max: 1, what: 'Duke' },
    { ids: ['baron', 'prophetess'], per1000: 1, what: 'Baron or Prophetess' },
    { ids: ['knights-of-the-realm', 'mounted-knights-of-the-realm'], required: true, what: 'the army needs a unit of Knights of the Realm on Foot or Mounted Knights of the Realm' },
    { ids: ['men-at-arms', 'peasant-bowmen'], required: true, what: 'the army needs a unit of Men-at-Arms or Peasant Bowmen' },
    { ids: ['knights-errant'], perEach: ['knights-of-the-realm', 'mounted-knights-of-the-realm'], what: 'unit of Knights Errant per unit of Knights of the Realm' },
    { ids: ['battle-pilgrims-special', 'battle-pilgrims'], per1000: 2, what: 'units of Battle Pilgrims' },
    { ids: ['field-trebuchet'], per1000: 1, what: 'Field Trebuchet' }
  ],
  // tow: warhammer-armies__dwarfen-mountain-holds-army-list.md
  'dwarfen-mountain-holds': [
    { ids: ['king', 'anvil-of-doom', 'runelord'], per1000: 1, what: 'King, Anvil of Doom or Runelord' },
    { ids: ['rangers-core'], max: 1, what: 'unit of Rangers as a Core choice' },
    { ids: ['long-beards-core'], max: 1, what: 'unit of Longbeards as a Core choice' },
    // (special-rules__royal-guard.md: one unit of Hammerers for every King or Thane)
    { ids: ['hammerers'], perEach: ['king', 'thane', 'thorgrim-ullekson', 'ungrim-ironfist'], what: 'unit of Hammerers per King or Thane' },
    { ids: ['bolt-thrower', 'grudge-thrower', 'cannon'], per1000: 3, what: 'Bolt Throwers, Grudge Throwers or Cannons' },
    { ids: ['organ-gun', 'flame-cannon'], per1000: 2, what: 'Organ Guns or Flame Cannons' },
    { ids: ['dwarf-cart'], max: 4, what: 'Dwarf Carts' },
    // (unit__goblin-hewer.md: "one or more Slayers of Legend" — read as a Daemon Slayer, Dragon Slayer or Ungrim)
    { ids: ['goblin-hewer'], per1000: 1, needs: ['daemon-slayer', 'dragon-slayer', 'ungrim-ironfist'], what: 'Goblin-hewer (needs a Slayer of Legend: a Daemon Slayer, Dragon Slayer or Ungrim Ironfist)' }
  ],
  // tow: warhammer-armies__high-elf-realms-army-list.md
  'high-elf-realms': [
    { ids: ['prince', 'archmage'], per1000: 1, what: 'High Elf Prince or Archmage' },
    { ids: ['dragon-mage', 'handmaiden-of-the-everqueen'], per1000: 1, what: 'Dragon Mage or Handmaiden of the Everqueen' },
    { ids: ['storm-weaver'], per1000: 1, what: 'Storm Weaver' },
    { ids: ['sister-of-avelorn-core'], max: 1, general: ['handmaiden-of-the-everqueen'], what: 'Sisters of Avelorn as a Core choice (the General a Handmaiden)' },
    { ids: ['dragon-princes'], per1000: 1, what: 'unit of Dragon Princes' },
    { ids: ['flamespyre-phoenix', 'frostheart-phoenix-'], per1000: 1, what: 'Flamespyre or Frostheart Phoenix' },
    { ids: ['great-eagle'], per1000: 2, what: 'Great Eagles' },
    { ids: ['eagle-claw-bolt-thrower'], per1000: 2, what: 'Eagle-Claw Bolt Throwers' },
    { ids: ['war-lions'], max: 1, needs: ['white-lions'], what: 'unit of War Lions (needs White Lions of Chrace)' },
    { ids: ['lion-chariot-of-chrace'], per1000: 1, generalHas: 'chracian-hunter', what: 'Lion Chariot of Chrace as a Special choice (the General a Chracian Hunter)' },
    { ids: ['lothern-skycutters'], max: 1, generalHas: 'sea-guard', what: 'Lothern Skycutter as a Special choice (the General with the Sea Guard honour)' },
    { ids: ['merwyrms'], max: 1, needs: ['lothern-sea-guard'], what: 'Merwyrm (needs Lothern Sea Guard)' }
  ],
  // tow: warhammer-armies__wood-elf-realms-army-list.md
  'wood-elf-realms': [
    { ids: ['glade-lord', 'spellweaver'], per1000: 1, what: 'Glade Lord or Spellweaver' },
    { ids: ['treeman-ancient'], per1000: 1, what: 'Treeman Ancient' },
    { ids: ['glade-guard'], required: true, what: 'at least one unit of Glade Guard' },
    { ids: ['deepwood-scouts-core'], per1000: 1, what: 'unit of Deepwood Scouts as a Core choice' },
    { ids: ['treekin'], per1000: 2, what: 'units of Tree Kin' },
    { ids: ['waywatchers'], perEach: ['waystalker'], what: 'unit of Waywatchers per Waystalker' },
    { ids: ['giant-eagle'], per1000: 3, what: 'Great Eagles' }
  ],
  // tow: warhammer-armies__dark-elves-legacy-army-list.md
  'dark-elves': [
    { ids: ['dark-elf-dreadlord', 'supreme-sorceress'], per1000: 1, what: 'Dark Elf Dreadlord or Supreme Sorceress' },
    { ids: ['witch-elves-core'], max: 1, needs: ['death-hag'], what: 'unit of Witch Elves as a Core choice (needs a Death Hag)' },
    { ids: ['black-guard-of-naggarond'], perEach: ['dark-elf-dreadlord', 'dark-elf-master'], what: 'unit of Black Guard of Naggarond per Dark Elf Noble' },
    { ids: ['cold-one-knights'], per1000: 1, what: 'unit of Cold One Knights' },
    { ids: ['scourgerunner-chariots', 'cold-one-chariots'], per1000: 2, what: 'Scourgerunner or Cold One Chariots' },
    { ids: ['war-hydra-special', 'kharibdyss-special'], max: 1, general: ['high-beastmaster'], what: 'War Hydra or Kharibdyss as a Special choice (the General a High Beastmaster)' },
    { ids: ['doomfire-warlocks'], per1000: 1, what: 'unit of Doomfire Warlocks' },
    { ids: ['reaper-bolt-throwers'], per1000: 2, what: 'Reaper Bolt Throwers' }
  ],
  // tow: warhammer-armies__vampire-counts-legacy-army-list.md (special-rules__the-death-of-a-general.md: the General
  // must be a Wizard)
  'vampire-counts': [
    { ids: ['vampire-count', 'vampire-thrall', 'master-necromancer', 'necromantic-acolyte', 'strigoi-ghoul-king'], required: true, general: ['vampire-count', 'vampire-thrall', 'master-necromancer', 'necromantic-acolyte', 'strigoi-ghoul-king'], what: 'a Wizard as the General (a Vampire, Necromancer or Strigoi Ghoul King)' },
    { ids: ['vampire-count', 'master-necromancer', 'strigoi-ghoul-king'], per1000: 1, what: 'Vampire Count, Master Necromancer or Strigoi Ghoul King' },
    { ids: ['wight-king', 'tomb-banshee'], per1000: 1, what: 'Wight King or Tomb Banshee' },
    { ids: ['grave-guard-core', 'black-knights-core'], max: 1, needs: ['wight-king', 'wight-lord'], what: 'unit of Grave Guard or Black Knights as a Core choice (needs a Wight)' },
    { ids: ['grave-guard', 'black-knights'], per1000: 1, what: 'unit of Grave Guard or Black Knights' },
    { ids: ['crypt-horrors', 'fell-bats'], per1000: 1, what: 'unit of Crypt Horrors or Fell Bats' },
    { ids: ['corpse-cart'], max: 3, what: 'Corpse Carts' },
    { ids: ['spirit-hosts'], perEach: ['cairn-wraith', 'tomb-banshee'], what: 'unit of Spirit Hosts per Cairn Wraith or Tomb Banshee' },
    { ids: ['vargheists', 'terrorgheist'], max: 1, general: ['strigoi-ghoul-king'], what: 'Vargheists or a Terrorgheist as a Special choice (the General a Strigoi Ghoul King)' },
    { ids: ['vargheists-rare'], per1000: 1, what: 'unit of Vargheists' },
    { ids: ['black-coach'], max: 2, what: 'Black Coaches' },
    { ids: ['terrorgheist-rare', 'varghulf'], per1000: 1, what: 'Terrorgheist or Varghulf' },
    { ids: ['blood-knights'], per1000: 1, what: 'unit of Blood Knights' },
    { ids: ['hexwraiths'], perEach: ['cairn-wraith', 'tomb-banshee'], what: 'unit of Hexwraiths per Cairn Wraith or Tomb Banshee' }
  ],
  // tow: warhammer-armies__tomb-kings-of-khemri-army-list.md (special-rules__the-hierophant.md: a Liche Priest)
  'tomb-kings-of-khemri': [
    { ids: ['tomb-king', 'tomb-prince', 'settra-the-imperishable-the-great-king-of-nehekhara'], required: true, what: 'at least one Tomb King or Tomb Prince' },
    { ids: ['high-priest', 'mortuary-priest'], required: true, what: 'at least one High Priest or Mortuary Priest (the Hierophant)' },
    { ids: ['tomb-king', 'high-priest'], per1000: 1, what: 'Tomb King or High Priest' },
    { ids: ['skeleton-warriors', 'skeleton-archers'], required: true, what: 'at least one unit of Skeleton Warriors or Skeleton Archers' },
    { ids: ['tomb-guard-core', 'sepulchral-stalkers-core'], max: 1, what: 'unit of Tomb Guard or Sepulchral Stalkers as a Core choice' },
    { ids: ['tomb-scorpion'], per1000: 3, what: 'Tomb Scorpions' },
    { ids: ['khemrian-warsphinx'], per1000: 2, what: 'Khemrian Warsphinxes' },
    { ids: ['screaming-skull-catapult'], per1000: 2, what: 'Screaming Skull Catapults' },
    { ids: ['casket-of-souls'], per1000: 1, what: 'Casket of Souls' },
    { ids: ['winged-warsphinx'], per1000: 1, what: 'Winged Warsphinx' }
  ],
  // tow: warhammer-armies__skaven-army-list.md (unit__clanrats.md, stormvermin.md: "Have one weapon team" each)
  skaven: [
    { ids: ['skaven-warlord', 'grey-seer'], per1000: 1, what: 'Skaven Warlord or Grey Seer' },
    { ids: ['warlock-engineer', 'master-assassin', 'plague-priest'], per1000: 1, what: 'Warlock Engineer, Master Assassin or Plague Priest' },
    { ids: ['stormvermin-core'], per1000: 1, what: 'unit of Stormvermin' },
    { ids: ['clanrats'], requiredPer1000: 1, what: 'unit of Clanrats per 1,000 points' },
    { ids: ['weapon-team'], perEach: ['clanrats', 'stormvermin-core'], what: 'Weapon Team per unit of Clanrats or Stormvermin' },
    { ids: ['rat-ogres'], per1000: 2, what: 'units of Rat Ogres' },
    { ids: ['plague-monks'], perEach: ['plague-priest'], what: 'unit of Plague Monks per Plague Priest' },
    // (no 'one unit of Warplock Jezzails / Poisoned Wind Globadiers per Warlock Engineer': an Old World rule, not in the
    // WAP Skaven book (Warplock Jezzails and Poisoned Wind Globadiers entries) or the WAP Rulebook; its id matched no
    // WAP unit, so every WAP Skaven list with either unit was told it broke it)
    { ids: ['hell-pit-abomination'], per1000: 1, what: 'Hell Pit Abomination' },
    { ids: ['doomwheel', 'warp-lightning-cannon'], per1000: 1, needs: ['warlock-engineer'], what: 'Doomwheel or Warp Lightning Cannon (needs a Warlock Engineer)' },
    { ids: ['plagueclaw-catapult', 'plague-censer-bearers'], per1000: 1, needs: ['plague-priest'], what: 'Plagueclaw Catapult or unit of Plague Censer Bearers (needs a Plague Priest)' }
  ],
  // tow: warhammer-armies__lizardmen-army-list.md
  lizardmen: [
    { ids: ['slann-mage-priest'], max: 1, what: 'Slann Mage-Priest' },
    { ids: ['saurus-oldblood', 'skink-priest'], per1000: 1, what: 'Saurus Oldblood or Skink Priest' },
    // (no 'at least one unit of Saurus Warriors': an Old World rule, not in the WAP Lizardmen book or the WAP Rulebook;
    // its id matched no WAP unit, so every Lizardmen list was told it lacked them)
    { ids: ['temple-guard'], max: 1, what: 'unit of Temple Guard' },
    { ids: ['terradon-riders'], perEach: ['skink-chief', 'skink-priest'], what: 'unit of Terradon Riders per Skink Hero' },
    { ids: ['ripperdactyl-riders'], perEach: ['skink-chief', 'skink-priest'], what: 'unit of Ripperdactyl Riders per Skink Hero' },
    { ids: ['bastiladon'], per1000: 2, what: 'Bastiladons' },
    { ids: ['salamander-packs', 'razordon-packs'], per1000: 1, what: 'Salamander or Razordon Pack' },
    { ids: ['stegadon', 'ancient-stegadon', 'troglodon'], per1000: 1, what: 'Stegadon or Troglodon' }
  ],
  // tow: warhammer-armies__chaos-dwarfs-army-list.md (special-rules__da-boyz.md: one Black Orc Boss per Black Orc Mob)
  'chaos-dwarfs': [
    { ids: ['sorcerer-prophet', 'infernal-castellan'], per1000: 1, what: 'Sorcerer-Prophet or Infernal Castellan' },
    { ids: ["bull-centaur-taur'ruk"], perEach: ['bull-centaur-renders'], what: "Bull Centaur Taur'ruk per unit of Bull Centaur Renders" },
    { ids: ['black-orc-warboss', 'black-orc-bigboss'], max: 1, needs: ['black-orc-mob'], what: 'Black Orc Bigboss or Warboss (needs a Black Orc Mob)' },
    { ids: ['infernal-guard'], required: true, what: 'at least one unit of Infernal Guard' },
    { ids: ['black-orc-mob'], max: 1, needs: ['black-orc-warboss', 'black-orc-bigboss'], what: 'Black Orc Mob (needs a Black Orc Boss)' },
    { ids: ['iron-daemon'], per1000: 1, what: 'Iron Daemon' },
    { ids: ['deathshrieker-rocket-launcher', 'magma-cannon'], per1000: 1, what: 'Deathshrieker Rocket Launcher or Magma Cannon' },
    { ids: ['hobgoblin-bolt-thrower'], per1000: 2, what: 'Hobgoblin Bolt Throwers' },
    { ids: ['dreadquake-mortar', 'hellcannon'], per1000: 1, what: 'Dreadquake Mortar or Hellcannon' }
  ],
  // tow: warhammer-armies__grand-cathay-army-list.md
  'grand-cathay': [
    { ids: ['miao-ying'], per1000: 1, what: 'Cathayan Dragon' },
    { ids: ['shugengan-lord', 'gate-master', 'lord-magistrate', 'supreme-astromancer'], per1000: 1, what: 'Shugengan Lord, Gate Master, Lord Magistrate or Supreme Astromancer' },
    { ids: ['jade-lancers-core'], max: 1, general: ['gate-master', 'gate-keeper'], what: 'Jade Lancers as a Core choice (the General a Gate Master or Gate Keeper)' },
    { ids: ['fire-rain-rocket-battery', 'cathayan-grand-cannon'], per1000: 2, what: 'Fire Rain Rocket Batteries or Grand Cannons' },
    { ids: ['cathayan-sentinel-special'], max: 1, general: ['shugengan-lord', 'shugengan'], what: 'Cathayan Sentinel as a Special choice (the General a Shugengan)' },
    { ids: ['sky-lantern-special'], max: 1, general: ['lord-magistrate', 'strategist'], what: 'Sky Lantern as a Special choice (the General a Magistrate or Strategist)' }
  ],
  // tow: warhammer-armies__daemons-of-chaos-army-list.md (generalGod: the General's Daemonic Alignment)
  'daemons-of-chaos': [
    { ids: ['bloodthirster', 'great-unclean-one', 'keeper-of-secrets', 'lord-of-change'], max: 1, what: 'Greater Daemon' },
    { ids: ['daemon-prince'], per1000: 1, what: 'Daemon Prince' },
    { ids: ['daemonic-herald-of-khorne'], perEach: ['bloodletters-of-khorne', 'bloodletters-of-khorne-special', 'flesh-hounds-of-khorne-core', 'flesh-hounds-of-khorne', 'bloodcrushers-of-khorne', 'bloodcrushers-of-khorne-rare', 'skull-cannon-of-khorne'], what: 'Herald of Khorne per unit of Khorne' },
    { ids: ['daemonic-herald-of-nurgle'], perEach: ['plaguebearers-of-nurgle', 'plaguebearers-of-nurgle-special', 'nurglings-core', 'nurglings', 'beasts-of-nurgle', 'beasts-of-nurgle-rare', 'plague-drones-of-nurgle', 'plague-drones-of-nurgle-rare'], what: 'Herald of Nurgle per unit of Nurgle' },
    { ids: ['daemonic-herald-of-slaanesh'], perEach: ['daemonettes-of-slaanesh', 'daemonettes-of-slaanesh-special', 'seekers-of-slaanesh-core', 'seekers-of-slaanesh', 'fiends-of-slaanesh', 'fiends-of-slaanesh-rare', 'seeker-chariot-of-slaanesh', 'seeker-chariot-of-slaanesh-rare', 'hellflayer-of-slaanesh', 'hellflayer-of-slaanesh-rare'], what: 'Herald of Slaanesh per unit of Slaanesh' },
    { ids: ['daemonic-herald-of-tzeentch'], perEach: ['pink-horrors-of-tzeentch-core', 'pink-horrors-of-tzeentch', 'blue-horrors-of-tzeentch-core', 'blue-horrors-of-tzeentch', 'brimstone-horrors-of-tzeentch', 'brimstone-horrors-of-tzeentch-special', 'screamers-of-tzeentch', 'screamers-of-tzeentch-rare', 'flamers-of-tzeentch', 'flamers-of-tzeentch-rare', 'burning-chariot-of-tzeentch'], what: 'Herald of Tzeentch per unit of Tzeentch' },
    { ids: ['bloodletters-of-khorne', 'flesh-hounds-of-khorne-core', 'bloodcrushers-of-khorne'], generalGod: 'Khorne', what: 'Khorne units as Core or Special choices (the General a Daemon of Khorne)' },
    { ids: ['plaguebearers-of-nurgle', 'nurglings-core', 'beasts-of-nurgle', 'plague-drones-of-nurgle'], generalGod: 'Nurgle', what: 'Nurgle units as Core or Special choices (the General a Daemon of Nurgle)' },
    { ids: ['daemonettes-of-slaanesh', 'seekers-of-slaanesh-core', 'fiends-of-slaanesh', 'hellflayer-of-slaanesh', 'seeker-chariot-of-slaanesh'], generalGod: 'Slaanesh', what: 'Slaanesh units as Core or Special choices (the General a Daemon of Slaanesh)' },
    { ids: ['pink-horrors-of-tzeentch-core', 'blue-horrors-of-tzeentch-core', 'brimstone-horrors-of-tzeentch', 'flamers-of-tzeentch', 'screamers-of-tzeentch'], generalGod: 'Tzeentch', what: 'Tzeentch units as Core or Special choices (the General a Daemon of Tzeentch)' },
    { ids: ['skull-cannon-of-khorne'], per1000: 1, what: 'Skull Cannon of Khorne' }
  ],
  // tow: warhammer-armies__ogre-kingdoms-legacy-army-list.md
  'ogre-kingdoms': [
    { ids: ['tyrant', 'slaughtermaster'], per1000: 1, what: 'Tyrant or Slaughtermaster' },
    // (no 'the army needs a unit of Ogre Bulls': an Old World rule, not in the WAP Ogre Kingdoms book or the WAP
    // Rulebook; its id matched no WAP unit, so every Ogre Kingdoms list was told it lacked them)
    { ids: ['maneaters'], per1000: 1, what: 'unit of Maneaters' },
    { ids: ['mournfang-cavalry'], per1000: 1, what: 'unit of Mournfang Cavalry' },
    { ids: ['ironblaster', 'gnoblar-scraplauncher'], per1000: 1, what: 'Ironblaster or Gnoblar Scraplauncher' },
    { ids: ['thundertusk-riders'], per1000: 1, what: 'Thundertusk Riders' },
    { ids: ['stonehorn-riders'], per1000: 1, what: 'Stonehorn Riders' },
    { ids: ['gorgers'], max: 3, what: 'Gorgers' }
  ],
  // tow: warhammer-armies__beastmen-brayherds-army-list.md (`general`: only if the General is one of these)
  'beastmen-brayherds': [
    { ids: ['beastlord', 'great-bray-shaman', 'doombull'], per1000: 1, what: 'Beastlord, Great Bray-Shaman or Doombull' },
    { ids: ['gor-herds', 'gors'], required: true, what: 'the army needs a Gor Herd' },
    { ids: ['bestigor-herds-core'], max: 1, general: ['beastlord', 'wargor'], what: 'Bestigor Herd as a Core choice (the General a Beastlord or Wargor)' },
    { ids: ['minotaur-herds-core'], max: 1, general: ['doombull', 'gorebull'], what: 'Minotaur Herd as a Core choice (the General a Doombull or Gorebull)' },
    { ids: ['jabberslythe', 'cygor-special'], max: 1, general: ['great-bray-shaman', 'bray-shaman', 'kralmaw'], what: 'Jabberslythe or Cygor as a Special choice (the General a Bray-Shaman)' },
    { ids: ['ghorgon'], max: 1, general: ['doombull', 'gorebull'], what: 'Ghorgon as a Special choice (the General a Doombull or Gorebull)' },
    { ids: ['preyton'], per1000: 1, what: 'Preyton' },
    { ids: ['herdstone'], max: 1, what: 'Herdstone' },
    { ids: ['gigantic-spawn-of-chaos'], per1000: 1, what: 'Gigantic Spawn of Chaos' }
  ],
  // tow: warhammer-armies__warriors-of-chaos-army-list.md
  'warriors-of-chaos': [
    { ids: ['chaos-lord', 'daemon-prince'], max: 1, what: 'Chaos Lord or Daemon Prince' },
    { ids: ['exalted-champion', 'sorcerer-lord'], per1000: 1, what: 'Exalted Champion or Sorcerer Lord' },
    { ids: ['chosen-chaos-warriors'], max: 1, what: 'unit of Chosen Chaos Warriors' },
    { ids: ['chosen-chaos-knights'], max: 1, what: 'unit of Chosen Chaos Knights' },
    { ids: ['hellcannon'], per1000: 1, what: 'Hellcannon' },
    { ids: ['dragon-ogre-shaggoth'], perEach: ['dragon-ogres'], what: 'Dragon Ogre Shaggoth per unit of Dragon Ogres' },
    { ids: ['chaos-giant'], per1000: 1, what: 'Chaos Giant' },
    { ids: ['gigantic-spawn-of-chaos'], per1000: 1, what: 'Gigantic Spawn of Chaos' },
    { ids: ['warpfire-dragon'], max: 1, what: 'Warpfire Dragon' }
  ],
  // tow: warhammer-armies__renegade-crowns.md
  // (the page's "0-1 war machine chosen from the following list per 1,000 points" lists the Organ Gun, with the
  // Bombard on the next line: read here as both being in the list)
  'renegade-crowns': [
    { ids: ['renegade-prince'], per1000: 1, what: 'Renegade Prince' },
    { ids: ['veteran-sellswords'], per1000: 1, what: 'unit of Veteran Sellswords' },
    { ids: ['border-princes-mortar'], per1000: 2, what: 'Border Princes Mortars' },
    { ids: ['border-princes-organ-gun', 'border-princes-bombard'], per1000: 1, what: 'Border Princes Organ Gun or Bombard' }
  ]
}

// Options only some units may take: `per1000` units, or one unit for each character with an Infamous Origin
// (`perOrigin`; special-rules__the-origins-of-the-infamous.md and the pages it lists). `opts` are matched against
// the unit's chosen option names (an option's sub-choice included).
const OPTION_LIMITS = {
  'renegade-crowns': [
    // tow: unit__border-princes-brigands.md: "0-1 unit per 1,000 points may replace Open Order with Close Order / Skirmishers"
    { ids: ['border-princes-brigands'], opts: ['Close Order'], per1000: 1, what: 'unit of Brigands in Close Order' },
    { ids: ['border-princes-brigands'], opts: ['Skirmishers'], per1000: 1, what: 'unit of Brigands as Skirmishers' },
    // tow: unit__hireling-outriders.md: "0-1 unit per 1,000 points may have Feigned Flight / Reserve Move / Vanguard / a magic standard"
    { ids: ['hireling-outriders'], opts: ['Feigned Flight', 'Reserve Move', 'Vanguard'], per1000: 1, what: 'unit of Hireling Outriders with Feigned Flight, Reserve Move or Vanguard' },
    // tow: special-rules__the-mercenary-hosts.md, special-rules__the-outcast-knights.md, the-outlaw-and-renegade.md,
    // the-wandering-duelists.md
    { ids: ['sellsword-infantry', 'veteran-sellswords'], opts: ['Heavy Infantry, Phalanx'], perOrigin: 'The Might of Miragliano', what: 'unit with Heavy Infantry and Phalanx (one per character with the Might of Miragliano)' },
    { ids: ['freeblade-knights', 'veteran-freeblades'], opts: ['Lance Formation, Noble Disdain'], perOrigin: 'The Renegade Knight', what: 'unit with Lance Formation and Noble Disdain (one per character with the Renegade Knight)' },
    { ids: ['hireling-outriders'], opts: ['Ambushers'], perOrigin: 'The Noble Outlaw', what: 'unit of Hireling Outriders with Ambushers (one per character with the Noble Outlaw)' },
    { ids: ['border-princes-brigands'], opts: ['+1 to Weapon Skill'], perOrigin: 'The Wandering Diestro', what: 'unit of Brigands with +1 Weapon Skill (one per character with the Wandering Diestro)' }
  ]
}

// WAP Rulebook p.83-84 (Duplicate Choices): how many of the SAME Special or Rare unit one army may take. The limit is on the
// basic unit type, whatever its size or wargear, and does not limit Special/Rare units in total.
// Table (p.84), by points level: Special 0-999: 1, 1000-1999: 2, 2000-2999: 3, 3000-3999: 4, 4000-4999: 5, +1 per 1000 after.
// Rare 0-999: 1, 1000-1999: 1, 2000-2999: 1, 3000-3999: 2, 4000-4999: 3, +1 per 1000 after.
export function duplicateLimit (category, points) {
  const k = Math.floor(points / 1000)
  if (category === 'special') return k + 1
  if (category === 'rare') return k < 3 ? 1 : k - 1
  return Infinity
}

// WAP Rulebook p.83 (Limited Choices): an entry written 0-1 or 0-2 in the army list is limited to that many in the army.
// The WAP army data carries no such limit today (checked: no "0-1" or "per army" text on any unit in src/data/wap/*.json), so
// an entry only has one if its data says so in `limit`; the hook is here for when the data does.
// WAP Rulebook p.83: a character whose Monster, Chariot, Shrine or War Machine mount is a Special or Rare choice counts that
// mount towards the duplicate limit too (a mount record that names its `category`; the adapter gives mounts none yet).
function duplicateProblems (list) {
  const out = []
  const seen = {}
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    if (!e) continue
    if (e.limit != null) { (seen[`L:${e.id}`] ||= { e, n: 0, what: 'limited' }).n++ }
    if (e.category === 'special' || e.category === 'rare') (seen[`D:${e.id}`] ||= { e, n: 0, what: 'duplicate' }).n++
    const m = u.mount != null ? e.mounts?.[u.mount] : null
    const mc = m && MOUNTS[(m.name || '').toLowerCase()]?.category
    if (mc === 'special' || mc === 'rare') (seen[`M:${m.name}`] ||= { e: { name: `${m.name} (mount)`, category: mc }, n: 0, what: 'duplicate' }).n++
  }
  for (const { e, n, what } of Object.values(seen)) {
    if (what === 'limited') { if (n > e.limit) out.push(`${e.name}: limited to 0-${e.limit} in an army (${n} taken)`) } else {
      const max = duplicateLimit(e.category, list.points)
      if (n > max) out.push(`${e.name}: at most ${max} of the same ${e.category} choice at ${list.points} points (${n} taken)`)
    }
  }
  return out
}

function limitProblems (list) {
  const out = []
  const ids = list.units.map(u => u.entryId)
  const thousands = Math.max(1, Math.floor(list.points / 1000))
  for (const l of LIMITS[list.army] || []) {
    const n = ids.filter(id => l.ids.includes(id)).length
    if (l.required && !n) out.push(l.what)
    // ("1+ unit of Clanrats per 1,000 points": at least one for each full 1,000)
    if (l.requiredPer1000 && n < l.requiredPer1000 * thousands) out.push(`at least ${l.requiredPer1000 * thousands} ${l.what} (${n} taken)`)
    if (!n) continue
    if (l.max && n > l.max) out.push(`at most ${l.max} ${l.what} (${n} taken)`)
    if (l.generalGod) { const gen = list.units.find(x => (findEntry(list.army, x.entryId).command || []).some((c, i) => /^general$/i.test(c.name) && x.command.includes(i))); const names = gen ? (findEntry(list.army, gen.entryId).specialRules || []).map(r => r.name || r) : []; if (!names.some(r => r === `Daemon of ${l.generalGod}` || r === `Daemons of ${l.generalGod}`)) out.push(`${l.what}: not with this General`) }
    if (l.general || l.generalHas) { const gen = list.units.find(x => (findEntry(list.army, x.entryId).command || []).some((c, i) => /^general$/i.test(c.name) && x.command.includes(i))); if (!gen || (l.general && !l.general.includes(gen.entryId)) || (l.generalHas && !(gen.items || []).includes(l.generalHas))) out.push(`${l.what}: not with this General`) }
    if (l.per1000 && n > l.per1000 * thousands) out.push(`at most ${l.per1000 * thousands} ${l.what} at ${list.points} points (${n} taken)`)
    if (l.needs && !ids.some(id => l.needs.includes(id))) out.push(l.what)
    if (l.perEach) { const m = ids.filter(id => l.perEach.includes(id)).length; if (n > m) out.push(`at most one ${l.what} (${n} taken, ${m} allowed)`) }
  }
  const names = u => chosenNames(findEntry(list.army, u.entryId), u).options
  for (const l of OPTION_LIMITS[list.army] || []) {
    const n = list.units.filter(u => l.ids.includes(u.entryId) && names(u).some(o => l.opts.includes(o))).length
    if (!n) continue
    const m = l.per1000 ? l.per1000 * thousands : list.units.filter(u => names(u).includes(l.perOrigin)).length
    if (n > m) out.push(`at most ${m} ${l.what} (${n} taken)`)
  }
  return out
}

// ---- magic items ----

// A per-model option that adds models of another profile row (the Squig Herd's Squig Herders)
export const isExtraModels = (entry, o) => !!o?.stackable && (entry.profile || []).some(r => r.Name === o.name)

export const isWizardSel = (entry, sel) => sel.options.some(i => /Wizard$/i.test(entry.options[i]?.name || '')) || (entry.specialRules || []).some(r => /^Wizard/.test(r?.name ?? r))
// (a Wizard is never offered armour: magic__wizards-and-armour.md; the builder files a Weirdboy's
// Frenzy under armour)
const hasArmourOption = (entry, sel) => !isWizardSel(entry, sel) && (entry.armor.length > 0 || entry.options.some(o => /shield|armour|barding/i.test(o.name)) || /armour|shield|barding/i.test(entry.equipmentText || ''))
export const isBSBSel = (entry, sel) => sel.command.some(i => /battle standard/i.test(entry.command[i]?.name || ''))
export const hasStandardSel = (entry, sel) => sel.command.some(i => /standard bearer/i.test(entry.command[i]?.name || '') && !/battle standard/i.test(entry.command[i]?.name || ''))

// The items a unit could take: those of the general list and its own army, of a category it is
// allowed, with the reason any is not open to it. Returns [{ id, item, why }].
export function itemChoices (armyId, entry, sel) {
  // WAP Rulebook p.94: the allowance is on the unit's list entry; Magic Standards go with a standard bearer or the
  // Battle Standard Bearer (p.98); army items only for their own army; every item is unique in the army (p.94).
  const character = isCharacter(entry)
  const bsb = isBSBSel(entry, sel)
  const out = []
  const mine = (sel.items || []).map(id => ITEMS[id]).filter(Boolean)
  for (const it of Object.values(ITEMS)) {
    if (it.army !== 'common' && it.army !== armyId) continue
    if (it.runic) continue // (a runic item made from runes: bought as its runes)
    if (!['weapon', 'armour', 'talisman', 'enchanted', 'arcane', 'standard'].includes(it.category)) continue
    let why = null
    if (it.category === 'standard') {
      if (character) { if (!bsb) continue } else if (!entry.wapStandardPoints) continue
      else if (!hasStandardSel(entry, sel)) why = 'needs a standard bearer'
      else if (it.points > entry.wapStandardPoints) why = `over its ${entry.wapStandardPoints}-point limit`
    } else {
      if (!character || !entry.wapMagicPoints) continue
      why = mayTake(entry, sel, it.id, { wizard: isWizardSel(entry, sel) || entry.wizardLevel > 0, armourOption: hasArmourOption(entry, sel) })
    }
    if (!why && it.category !== 'standard') {
      const spent = countedPoints((sel.items || []).filter(id => ITEMS[id]?.category !== 'standard' && id !== it.id))
      if (!(sel.items || []).includes(it.id) && spent + (it.id === 'warrior-familiar' ? 0 : it.points) > entry.wapMagicPoints) why = `over its ${entry.wapMagicPoints}-point allowance`
    }
    // (an entry whose allowance is for one kind only: the Ulfjarl's talismans, WAP Norsca)
    if (entry.magicOnly && it.category !== 'standard' && it.category !== entry.magicOnly) continue
    // p.97 Wizarding Hat: may not choose Arcane Items
    if (!why && it.category === 'arcane' && (sel.items || []).includes('wizarding-hat')) why = 'a Wizarding Hat bearer may not choose Arcane Items'
    if (!why && it.id === 'wizarding-hat' && mine.some(x => x.category === 'arcane')) why = 'may not choose Arcane Items'
    if (!why && !(sel.items || []).includes(it.id) && categoryProblems([...(sel.items || []), it.id]).length && !(it.category === 'standard')) why = categoryProblems([...(sel.items || []), it.id])[0].replace(/^only/, 'already has').replace(/ item$/, ' item (one of each category)')
    if (!why && it.category === 'standard' && mine.some(x => x.category === 'standard') && !(sel.items || []).includes(it.id)) why = 'only one magic standard'
    out.push({ id: it.id, item: it, why })
  }
  // WAP Dwarfs pp.5-11: the runes a selection may inscribe (each may be listed several times in sel.items)
  if (armyId === 'dwarfs') {
    const standardBearer = hasStandardSel(entry, sel) || bsb
    for (const r of RUNES) out.push({ id: r.id, item: ITEMS[r.id], rune: true, why: runeWhy(entry, sel, r.id, { hasArmour: hasArmourOption(entry, sel) || !character, bsb, standardBearer }) })
  }
  return out
}

// tow: magic-items__limitations-and-uniqueness.md, magic-items__extremely-common-magic-items.md,
// magic-items__purchasing-magic-items.md (see items.js for the rules in full)
// tow: magic-items__purchasing-magic-items.md / command-groups__champions-and-challenges.md: a unit's champion may
// buy magic items where its command option says so ('magic': the categories and points). The champion's weapon,
// armour and talisman act for the champion alone: its own attacks, and its saves in a challenge (combat.js). Its
// enchanted and arcane items are not in the game yet.
export function championMagic (entry, sel) {
  for (const i of sel.command || []) { const c = entry.command[i]; if (c?.magic && /champion|preceptor|boss|captain|crusher|sergeant|leader/i.test(c.name)) return c.magic }
  return null
}
export function champItemChoices () {
  return [] // WAP Rulebook p.94: usually only characters carry magic items
}

function itemProblems (list) {
  const out = []
  const seen = {}
  for (const u of list.units) {
    const e = findEntry(list.army, u.entryId)
    const items = (u.items || []).filter(id => !isRune(id)) // (runes: runicProblems below, WAP Dwarfs p.5)
    if (!(u.items || []).length) continue
    const choices = Object.fromEntries(itemChoices(list.army, e, u).map(c => [c.id, c]))
    for (const id of items) {
      const it = ITEMS[id]
      if (!it) { out.push(`${e.name}: unknown magic item ${id}`); continue }
      if (!choices[id]) out.push(`${e.name} may not take ${it.name}`)
      else if (choices[id].why && !/over its|already has|only one|may not choose/.test(choices[id].why)) out.push(`${e.name}: ${it.name} — ${choices[id].why}`)
      // WAP Rulebook p.94 (Unique): one of each in the army
      if (seen[id]) out.push(`${it.name}: only one in the army`)
      seen[id] = true
    }
    // WAP Rulebook p.94 (Balance of Power): one of each category; p.96 Arcane Items
    for (const p of categoryProblems(items.filter(id => ITEMS[id]?.category !== 'standard'))) out.push(`${e.name}: ${p}`)
    if (items.filter(id => ITEMS[id]?.category === 'standard').length > 1) out.push(`${e.name}: only one magic standard`)
    if (items.includes('wizarding-hat') && items.some(id => ITEMS[id]?.category === 'arcane')) out.push(`${e.name}: a Wizarding Hat bearer may not choose Arcane Items`)
    const spend = countedPoints(items.filter(id => ITEMS[id]?.category !== 'standard')) + runePoints((u.items || []).filter(id => RUNE[id] && RUNE[id].slot !== 'banner' && RUNE[id].slot !== 'engineering')) // (p.12: Magic Items and/or Runic Items)
    if (spend > (e.wapMagicPoints || 0)) out.push(`${e.name}: ${spend} points of magic items, over its ${e.wapMagicPoints || 0}-point allowance`)
    for (const id of items.filter(id => ITEMS[id]?.category === 'standard')) {
      const limit = isCharacter(e) ? Infinity : e.wapStandardPoints
      if (ITEMS[id].points > limit) out.push(`${e.name}: ${ITEMS[id].name} is over its ${limit}-point standard limit`)
    }
  }
  out.push(...runicProblems(list.units.map(u => ({ entry: findEntry(list.army, u.entryId), sel: u })))) // WAP Dwarfs p.5
  return [...new Set(out)]
}
