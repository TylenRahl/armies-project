// Adapter: turns the parsed Warhammer Armies Project army books (the JSON files beside this one)
// into the entry shape the list builder, roster.js and units.js fieldUnit already understand.
// Exports ARMIES (army id -> { id, name, units: [entries] }), MOUNTS (lower-case name -> mount),
// PLAYABLE (the 26 army ids) and ARMY_NAMES (display names). Army ids are the book slugs.
// Magic items, spells and lores are NOT converted yet (deferred): entries carry empty lores.

import { withChoiceLists } from './choiceLists.js'
import { WAP_ARMIES } from './index.js'
import { loresFromText } from './lores.js'

export const ARMY_NAMES = {
  albion: 'Albion', amazons: 'Amazons', araby: 'Araby', beastmen: 'Beastmen', bretonnia: 'Bretonnia',
  'chaos-dwarfs': 'Chaos Dwarfs', 'daemons-of-chaos': 'Daemons of Chaos', 'dark-elves': 'Dark Elves',
  'dogs-of-war': 'Dogs of War', dwarfs: 'Dwarfs', empire: 'The Empire', estalia: 'Estalia',
  'grand-cathay': 'Grand Cathay', halflings: 'Halflings', 'high-elves': 'High Elves', hobgoblins: 'Hobgoblins',
  'kingdoms-of-ind': 'Kingdoms of Ind', kislev: 'Kislev', lizardmen: 'Lizardmen', nippon: 'Nippon',
  norsca: 'Norsca', 'ogre-kingdoms': 'Ogre Kingdoms', 'orcs-goblins': 'Orcs & Goblins', skaven: 'Skaven',
  'tomb-kings': 'Tomb Kings', 'wood-elves': 'Wood Elves'
}
export const PLAYABLE = Object.keys(WAP_ARMIES)

const CATEGORY = { 'CORE UNITS': 'core', 'SPECIAL UNITS': 'special', 'RARE UNITS': 'rare' }
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const clean = s => String(s || '').replace(/\s+/g, ' ').trim()
const singular = s => clean(s).toLowerCase().replace(/\s*\(.*$/, '').replace(/^\d+\s+/, '').replace(/s$/, '')

// ---- stat lines ----
// A WAP profile row becomes the builder's row: every value a string, '-' for "none".
// `mount` marks a row that is the unit's steed (so fieldUnit does not take it for the rank and file).
const toRow = (p, mount) => ({
  Name: p.name,
  ...Object.fromEntries(['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'].map(k => [k, p[k] == null ? '-' : String(p[k])])),
  ...(mount ? { mount: true } : {})
})

// Which of a unit's rows are its mount or draught beasts: the unpriced rows named by its
// "mount" / "drawnBy" text, or (cavalry) any unpriced row after the first that is not crew.
function isMountRowOf (u, p, i) {
  if (i === 0 || p.points != null) return false
  if (/crew|handler/i.test(p.name)) return false
  const named = [u.mount, u.drawnBy].filter(Boolean).map(singular)
  if (named.includes(singular(p.name))) return true
  // (a whole word: "Gor", the crewman, is not named by "drawn by 2 Tuskgors")
  const word = (text, w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(text)
  return /Cavalry/.test(u.troopType || '') || named.some(n => word(singular(p.name), n) || word(n, singular(p.name)))
}

// ---- troop types ----
// The WAP troop type kept as the builder's troopType; unitCategory is the engine's family.
function families (u, isCharacter) {
  const t = /Monstrous Infantry/.test(u.troopType) ? 'Monstrous Infantry' : u.troopType
  const family = {
    Infantry: 'Infantry', 'Monstrous Infantry': 'Infantry', 'Large Infantry': 'Infantry', 'War Beast': 'Infantry',
    Swarm: 'Infantry', 'Monstrous Beast': 'Infantry', Cavalry: 'Cavalry', 'Monstrous Cavalry': 'Cavalry',
    Chariot: 'Chariot', Shrine: 'Chariot', // (a shrine is carried on a platform that moves like a chariot)
    'War Machine': 'War Machine', Monster: 'Monster', 'Monstrous Creature': 'Monster'
  }[t] || 'Infantry'
  const named = (u.troopTags || []).includes('Special Character')
  if (isCharacter) return { troopType: [t, named ? 'Named Character' : 'Character'], unitCategory: [named ? 'Named Character' : 'Character'] }
  return { troopType: [t], unitCategory: [family] }
}

// ---- base sizes ----
// "20x20 or 25x25" -> the first size, in mm. A war machine's text names a second (crew) base:
// "50x75 (Cannon), 20x20 or 25x25 (Crew)".
const sizes = s => [...String(s || '').matchAll(/(\d+)\s*x\s*(\d+)/g)].map(m => [+m[1], +m[2]])
function baseOf (u) {
  const segs = String(u.baseSize || '').split(/\)\s*,/)
  const first = sizes(segs[0])
  if (u.troopType === 'War Machine' && segs.length > 1) {
    return { 'war machine': first[first.length - 1] || [50, 50], crew: sizes(segs[segs.length - 1])[0] || [25, 25] }
  }
  return { model: first[0] || [25, 25] }
}

// ---- special rules ----
// Names are kept as the book prints them. A few books glue a rule's whole text into its name; cut that.
const ruleName = n => { const s = clean(n); return s.length > 50 ? s.split(/[.!:?]/)[0].trim() : s }
const rulesOf = u => (u.specialRules || []).map(r => typeof r === 'string' ? { name: ruleName(r) } : { name: ruleName(r.name), ...(r.text ? { text: r.text } : {}) })

// ---- options ----
const NO_COST = /\s+(free|no points limit|\+\d+\.?)$/i
const pts = v => (v == null ? 0 : v)
const optName = t => clean(t).replace(NO_COST, '')
const isArmourText = t => /armour|plate|mail|barding/i.test(t)
const isMountOption = o => /^(may|must) be mounted on|^must be mounted/i.test(clean(o.text))

// "Griffon (General only)" is for the General row only; "(Light Battle Wizard Lord only, ...)" for that row.
function mountChoicesFor (o, rowName) {
  const list = o.choices && o.choices.length ? o.choices : [{ text: clean(o.text).replace(/^(may|must) be mounted on (an? )?/i, ''), points: o.points }]
  const out = []
  for (const c of list) {
    const only = clean(c.text).match(/\(([^)]*?) only/i)
    if (only && rowName && !clean(only[1]).toLowerCase().endsWith(singular(rowName))) continue
    out.push({ name: clean(c.text).replace(/\s*\(.*$/, ''), points: pts(c.points), ...(only ? { only: only[1] } : {}) })
  }
  return out
}

// One book unit row -> the builder's choices.
function choicesOf (u, rowName, isCharacter, magicPoints) {
  const equipment = []; const armor = []; const mounts = []; const options = []; const command = []
  let sawWeapons = false
  for (let o of u.options || []) {
    const text = clean(o.text)
    // WAP Dogs of War p.14 / p.22 (Paycart), Ogre Kingdoms p.19 (Great Mawpot): books that sell a shrine or war machine as
    // "May take ..." rather than "May be mounted on" - it is the character's mount all the same (units.js chariotMountUp)
    const takenMount = t => /^(?:may take )?(?:an? )?(paycart|great mawpot)\b/i.test(clean(t))
    if (takenMount(text)) {
      const ms = mountChoicesFor({ choices: [{ text: clean(text).replace(/^may take (an? )?/i, ''), points: o.points }] }, rowName)
      if (ms.length) { if (!mounts.length) mounts.push({ name: 'On foot', points: 0, active: true }); mounts.push(...ms) }
      continue
    }
    if (o.choices && o.choices.some(c => takenMount(c.text))) {
      for (const c of o.choices.filter(c => takenMount(c.text))) {
        if (!mounts.length) mounts.push({ name: 'On foot', points: 0, active: true })
        mounts.push(...mountChoicesFor({ choices: [c] }, rowName))
      }
      o = { ...o, choices: o.choices.filter(c => !takenMount(c.text)) }
    }
    if (isMountOption(o)) {
      const ms = mountChoicesFor(o, rowName)
      if (ms.length) { if (!mounts.length) mounts.push({ name: 'On foot', points: 0, active: true }); mounts.push(...ms) }
      continue
    }
    // command group: "May upgrade one Pistolier to a Leader"
    const up = text.match(/upgrade one .+? to an? (.+?)$/i)
    if (up && !/knightly order|wizard/i.test(text)) {
      const role = clean(up[1]).replace(NO_COST, '')
      const name = /musician/i.test(role) ? 'Musician' : /standard bearer/i.test(role) ? 'Standard bearer' : `${role} (champion)`
      command.push({ name, points: pts(o.points) })
      for (const c of o.choices || []) options.push({ name: optName(c.text), points: pts(c.points), perModel: !!c.perModel })
      continue
    }
    const bsb = text.match(/^One (.+?) may carry the Battle Standard/i)
    if (bsb) { if (!rowName || singular(bsb[1]) === singular(rowName)) command.push({ name: 'Battle Standard Bearer', points: pts(o.points) }); continue }
    if (o.choices && o.choices.length && o.group) {
      // `replaces`: what the group's header says the choice replaces ("May replace heavy lances with one of the
      // following:" -> "heavy lances"), so the rules engine can take that weapon away when the choice is taken
      const rep = (text.match(/replace\s+(?:one |two |the )?(.+?)\s+with\b/i) || [])[1]
      const cs = o.choices.map(c => ({ name: optName(c.text), points: pts(c.points), perModel: !!c.perModel, ...(rep ? { replaces: rep } : {}) }))
      // "May choose any of the following": each is its own tick, as many as wanted. The Orc Bosses are the exception
      // (WAP O&G p.19): only a Black Orc may have more than one of their weapons (rules/roster.js oneOnly)
      if (/choose any of the following/i.test(text)) {
        const bosses = /^orc (warboss|big boss)$/i.test(rowName || '')
        for (const c of cs) options.push(bosses ? { ...c, exclusive: true, group: 'any-weapon' } : c)
        continue
      }
      // (an upgrade of the model's kind - Black Orc, Night Goblin - is listed before the weapons: it takes the
      // equipment slot, and the weapon list after it is a choice of its own)
      if (o.group === 'choose-one' || o.group === 'must-choose-one') {
        // the first weapon group is the unit's weapon choice, an armour group its armour; later groups are sub-choices
        if (cs.every(c => isArmourText(c.name)) && !armor.length) { armor.push(...cs); continue }
        if (!sawWeapons && !/knightly order/i.test(text)) { sawWeapons = true; equipment.push({ name: 'As listed', points: 0, perModel: !!cs[0].perModel, active: true }, ...cs); continue }
        options.push({ name: text.replace(/:$/, ''), points: 0, perModel: false, options: [{ name: 'None', points: 0, active: true }, ...cs] })
        continue
      }
      for (const c of cs) options.push(c) // "choose up to two": each is its own option
      continue
    }
    // (a heading whose choices the book parser could not attach, "May choose one of the following:", buys nothing)
    if (/:$/.test(text) && !(o.choices || []).length) continue
    options.push({ name: optName(text), points: pts(o.points), perModel: !!o.perModel })
    for (const c of o.choices || []) options.push({ name: optName(c.text), points: pts(c.points), perModel: !!c.perModel })
  }
  if (isCharacter) command.unshift({ name: 'General', points: 0 })
  return { equipment, armor, mounts, options, command, magicPoints }
}

// ---- Lord or Hero ----
// WAP Rulebook p.83 splits characters into Lords and Heroes, but the army books do not label them.
// Heuristic used here: a character row is a LORD when its magic-item allowance is 100 points or
// more, or it is a Level 3 or 4 Wizard; otherwise it is a HERO. Allowances and wizard levels are
// read from the book's text for that row's own name ("A General may take Magic Items up to a
// total of 100"; "A Battle Wizard Lord is a Level 3 Wizard"). A Special Character with no allowance
// at all (fixed items only) counts as a Lord when it costs 200 points or more.
function allowanceFor (u, rowName, onlyRow) {
  const list = u.magicItems?.allowances || []
  const hit = list.find(a => { const m = clean(a.text).match(/^(?:An?|The)\s+(.+?)\s+(?:may|take)\b/i); return m && singular(m[1]) === singular(rowName) })
  if (hit) return hit.points || 0
  // no allowance names this row: the one allowance is its, or the biggest when it is the only priced row
  if (list.length === 1 || (onlyRow && list.length)) return Math.max(...list.map(a => a.points || 0))
  return 0
}
function wizardLevel (u, rowName) {
  const re = /(?:An?|The)\s+([A-Z][\w' -]*?)\s+is an?\s+Level\s+(\d)/g
  for (const m of String(u.magic || '').matchAll(re)) if (singular(m[1]) === singular(rowName)) return +m[2]
  const only = String(u.magic || '').match(/is an?\s+Level\s+(\d)\s+Wizard/)
  return only && (u.profiles || []).filter(p => p.points != null).length === 1 ? +only[1] : 0
}

// Which lores a Wizard entry may use, read from its MAGIC text (WAP Rulebook p.19: "select which Lore of Magic each of
// your Wizards is going to use"). A Wizard with one fixed spell and no lore line (Lord Kroak) gets its army's lore, if any.
function loresOf (armyId, u) {
  const found = loresFromText(armyId, u.magic)
  return found
}

// ---- building ----
function baseEntry (slugId, armyName, u, extra) {
  return {
    armyComposition: [slugId],
    equipment: [], armor: [], mounts: [], options: [], command: [], lores: [], magic: null, builderSpecialRules: [],
    minimum: 1, maximum: 1, unitSize: '1',
    rulesPage: u.page, page: u.page, pageReference: u.page,
    source: `WAP ${armyName} p.${u.page}`,
    equipmentText: (u.equipment || []).join(', '),
    crewText: u.crew || '', drawnBy: u.drawnBy || '',
    armourValue: u.armourSave || null,
    base: baseOf(u), baseText: u.baseSize || '',
    specialRules: rulesOf(u),
    ...extra
  }
}

// A priced second row of a character is either an alternative character ("General 95 / Captain 55") or a COMPANION bought
// alongside the character (Kingdoms of Ind Beastmaster's Tiger, WAP Kingdoms of Ind p.10: "A Beastmaster may be accompanied by up to a
// total of 5 Tigers"). It is a companion when the unit's option or note text says the character "may be accompanied by" / "may take
// up to N" of that row's name. Returns Map(row -> most that may be taken).
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }
export function companionRows (u) {
  const texts = [...(u.notes || []), ...(u.options || []).flatMap(o => [o.text, ...(o.choices || []).map(c => c.text)])].map(clean)
  const found = new Map()
  u.profiles.forEach((p, i) => {
    if (i === 0 || p.points == null) return
    const name = singular(p.name)
    for (const t of texts) {
      const m = t.match(/(?:accompanied by|may take)\s+(?:up to\s+)?(?:a total of\s+)?(\d+|one|two|three|four|five|six)?\s*(.+?)(?:[.,;(]|\s{2,}|$)/i)
      if (!m || !/accompanied by|up to/i.test(t.slice(0, m.index + m[0].length))) continue
      if (singular(m[2]) !== name && singular(m[2].replace(/ies$/i, 'y')) !== name) continue
      const n = m[1] ? (NUMBER_WORDS[m[1].toLowerCase()] || +m[1]) : 1
      found.set(p, n)
    }
  })
  return found
}

function buildUnit (slugId, armyName, u, out) {
  const isCharacter = u.category === 'CHARACTERS' || u.category === 'SPECIAL CHARACTERS'
  const priced = u.profiles.filter(p => p.points != null)
  const rows = u.profiles.map((p, i) => toRow(p, isMountRowOf(u, p, i)))
  const used = new Set(out.map(e => e.id))
  const idFor = base => { let id = base; for (let n = 2; used.has(id); n++) id = `${base}-${n}`; used.add(id); return id }

  if (isCharacter) {
    // one builder entry per priced row ("General 95", "Captain 55")
    const companions = companionRows(u)
    const mains = (priced.length ? priced : [u.profiles[0]]).filter(p => !companions.has(p))
    for (const p of mains) {
      const multi = mains.length > 1
      const rowIdx = u.profiles.indexOf(p)
      // (a mount named in the character's choices keeps its own row: Naestra's Gwindalor, resolveNamedMounts)
      const chosen = choicesOf(u, p.name, true, 0).mounts.map(m => m.name.toLowerCase())
      const named = r => chosen.includes(clean(r.Name).toLowerCase().replace(/\s*\(.*$/, ''))
      const profile = multi ? [rows[rowIdx], ...u.profiles.map((q, i) => i > rowIdx && q.points == null && (rows[i].mount || named(rows[i])) ? rows[i] : null).filter(Boolean)] : rows
      const magicPoints = allowanceFor(u, p.name, !multi)
      const level = wizardLevel(u, p.name)
      // (a Special Character whose book gives no allowance, only fixed items, is a Lord when it costs 200+ points)
      const lord = magicPoints >= 100 || level >= 3 || (u.category === 'SPECIAL CHARACTERS' && !magicPoints && pts(p.points) >= 200)
      const rules = rulesOf(u)
      if (level) rules.push({ name: `Level ${level} Wizard` })
      const ch = choicesOf(u, p.name, true, magicPoints)
      for (const [c, max] of companions) ch.options.push({ name: c.name, points: pts(c.points), perModel: false, stackable: true, minimum: 0, maximum: max })
      out.push(withChoiceLists(slugId, baseEntry(slugId, armyName, u, {
        id: idFor(multi ? `${u.id}-${slug(p.name)}` : u.id),
        name: p.name, category: lord ? 'lords' : 'heroes', points: pts(p.points),
        minimum: 0, maximum: 0, profile, specialRules: rules,
        ...families(u, true), magic: magicPoints ? { types: [], maxPoints: magicPoints } : null,
        wapMagicPoints: magicPoints, wizardLevel: level, lores: level ? loresOf(slugId, u) : [],
        equipment: ch.equipment, armor: ch.armor, mounts: ch.mounts, options: ch.options, command: ch.command
      }), u))
    }
    return
  }

  // a unit: its first priced row is the model price; other priced rows are extra models (a Hunt Master)
  const main = priced[0] || u.profiles[0]
  const ch = choicesOf(u, null, false, 0)
  for (const p of priced.slice(1)) ch.options.push({ name: p.name, points: pts(p.points), perModel: false, stackable: true, minimum: 1, maximum: 1 })
  const sized = !!u.unitSize
  // a unit that is itself a Wizard ("A unit of Cleavers is a Level 1 Wizard"): WAP Rulebook p.19
  const ulevel = wizardLevel(u, main.name)
  const urules = rulesOf(u)
  if (ulevel) urules.push({ name: `Level ${ulevel} Wizard` })
  out.push(withChoiceLists(slugId, baseEntry(slugId, armyName, u, {
    ...(ulevel ? { wizardLevel: ulevel, lores: loresOf(slugId, u) } : {}), specialRules: urules,
    id: idFor(u.id), name: u.name, category: CATEGORY[u.category] || 'rare', points: pts(main.points),
    minimum: sized ? u.unitSize.min : 1, maximum: sized ? u.unitSize.max : 1, unitSize: sized ? `${u.unitSize.min}-${u.unitSize.max}` : '1',
    profile: rows, ...families(u, false),
    // "May take a Magic Standard worth up to N": the most a unit's standard may cost (WAP Rulebook p.98)
    wapStandardPoints: Math.max(0, ...(u.magicItems?.allowances || []).filter(a => /magic standard/i.test(a.text)).map(a => a.points || 0)),
    equipment: ch.equipment, armor: ch.armor, mounts: ch.mounts, options: ch.options, command: ch.command
  }), u))
}

export const ARMIES = {}
// A character mount (Warhorse, Pegasus, Imperial Griffon, War Altar) is a mount, not a list entry.
function buildMount (armyName, u, mounts, keyName) {
  const rows = u.profiles.map((p, i) => toRow(p, i > 0))
  const key = clean(keyName || u.name).toLowerCase()
  mounts[key] = {
    name: u.name, page: u.page, source: `WAP ${armyName} p.${u.page}`,
    profile: rows, troopType: [u.troopType], base: baseOf(u),
    equipmentText: (u.equipment || []).join(', '), armourValue: u.armourSave || null, crewText: u.crew || '', drawnBy: u.drawnBy || '',
    specialRules: rulesOf(u), options: u.options || []
  }
}

// Mounts are scoped to the army whose book names them: two books each have a 'Warhorse' (or Cold One, Pegasus ...) with
// their own page. MOUNTS_BY_ARMY[army id][lower-case name]; MOUNTS is the flat fallback (the last book to name one wins)
// for callers that do not know the army.
export const MOUNTS = {}
export const MOUNTS_BY_ARMY = {}
const UNIT_MOUNT_TYPES = /^(Chariot|Shrine|War Machine|Monster|Monstrous Creature)$/

// A name in a character's mount choices the book has no CHARACTER MOUNTS page for is one of two things:
// (a) another unit of the same book the character rides (Tuskgor Chariot, Stegadon, War Elephant, Cauldron of Blood): the unit's
//     own page is the mount (WAP Rulebook p.54 chariots, p.55 shrines, p.53 monsters, p.62 characters on them);
// (b) a named steed whose row is in the character's own profile ("Beaquis (Royal Hippogryph)", "Daisy (Warhorse)"): the row's stat
//     line, with the troop type, rules and equipment of the kind of beast named in the brackets if that has a page of its own.
//     With no page for the beast, a dragon, phoenix, hippogryph, griffon or eagle is a Monster (WAP Rulebook p.53), any other steed Cavalry (p.52).
function resolveNamedMounts (armyId, armyName, book, units, mounts) {
  const find = n => mounts[clean(n).toLowerCase()]
  for (const e of units) for (const c of e.mounts || []) {
    const nm = clean(c.name); const key = nm.toLowerCase()
    if (/^(none|on foot|oathstone|shieldbearers)$/i.test(nm) || find(nm)) continue
    // the mount's name may add to its unit's ("Stegadon with an Engine of the Gods"), shorten it ("Chariot" for Albion's Chariots,
    // "Exalted Chariot" for the Exalted Seeker Chariot) or be plural/singular; a name that fits more than one unit is not guessed at
    const riddenUnits = book.units.filter(u => !/CHARACTER/.test(u.category) && UNIT_MOUNT_TYPES.test(u.troopType))
    const bare = key.replace(/\s+with an? .*$/, '')
    const words = bare.split(/\s+/)
    const exact = riddenUnits.find(u => clean(u.name).toLowerCase() === bare || singular(u.name) === singular(bare))
    const fuzzy = riddenUnits.filter(u => words.every(w => clean(u.name).toLowerCase().split(/\s+/).some(x => x === w || x === `${w}s`)))
    const unit = exact || (fuzzy.length === 1 ? fuzzy[0] : null)
    if (unit) { buildMount(armyName, unit, mounts, nm); continue }
    // Tomb Kings p.35: "Chariot of the Liche King: This is a Skeleton Chariot with 2 additional Skeleton Steeds, the Fly (8) and Terror
    // special rules" - the Skeleton Chariot's own page (units.js chariotMountUp adds the steeds and rules)
    if (/^chariot of the liche king$/.test(key) && mounts['skeleton chariot']) { mounts[key] = mounts['skeleton chariot']; continue }
    const row = (e.profile || []).find((r, i) => i > 0 && r.Name.toLowerCase().replace(/\s*\(.*$/, '') === key)
    if (!row) continue
    const inner = (row.Name.match(/\(([^)]+)\)/) || [])[1]
    const base = inner && (find(inner) || find(inner.replace(/^(imperial|royal|bretonnian) /i, '')) || find(`imperial ${inner}`))
    const monsterish = /dragon|phoenix|hippogryph|griffon|eagle/i.test(`${nm} ${inner || ''}`)
    mounts[key] = {
      name: nm, page: e.page, source: `WAP ${armyName} p.${e.page}`,
      profile: [{ ...row, mount: true }],
      troopType: base ? base.troopType : [monsterish ? 'Monster' : 'Cavalry'],
      base: base ? base.base : { model: monsterish ? [50, 100] : [25, 50] },
      equipmentText: base ? base.equipmentText : '', armourValue: base ? base.armourValue : null, crewText: '',
      specialRules: base ? base.specialRules : [], options: [], namedRow: true
    }
  }
}

for (const [id, book] of Object.entries(WAP_ARMIES)) {
  const name = ARMY_NAMES[id]
  const units = []
  const own = MOUNTS_BY_ARMY[id] = {}
  for (const u of book.units) {
    if (u.category === 'CHARACTER MOUNTS') { buildMount(name, u, own); buildMount(name, u, MOUNTS) }
    else buildUnit(id, name, u, units)
  }
  resolveNamedMounts(id, name, book, units, own)
  ARMIES[id] = { id, name, units }
}
