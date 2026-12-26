// UNIT UPGRADES WITH RULES TEXT (the WAP army books' "upgrades": a Rat Ogre pack's Armoured, Troll-blooded; Wolf Rats'
// Pox Feeders; a Warlock Engineer's Warlock Optics ...). The army list offers each as an option by name; this file reads
// what the book says the upgrade does and applies it to the unit when it is fielded (units.js fieldUnit).
//
// Only plain sentences are read, each in full: "+1 Toughness", "-1 to their Movement and Initiative", "medium armour",
// "the Poisoned Attacks special rule", "no longer subject to Stupidity and Frenzy", "counts as Clan Pestilens". An
// upgrade with any sentence this cannot read is applied for the sentences it can, and the rest is reported as
// unread (tools/character-coverage.mjs lists it as still to do; an army file applies it by hand).
// Source of each text: the unit's own entry in the army book (data/wap/<army>.json units[].upgrades, page on the unit).

import { UPGRADE_EFFECTS } from '../data/wap/upgradeEffects.js'
import { WAP_ARMIES } from '../data/wap/index.js'

const STAT = { movement: 'M', 'weapon skill': 'WS', 'ballistic skill': 'BS', strength: 'S', toughness: 'T', wound: 'W', wounds: 'W', initiative: 'I', attack: 'A', attacks: 'A', leadership: 'Ld' }
const SPELLING = { 'Poison Attacks': 'Poisoned Attacks', 'Always Strike First': 'Always Strikes First' }
const fixSpelling = x => SPELLING[x] || x.replace(/^Natual /, 'Natural ')
const ruleList = s => s.split(/,\s*(?![^()]*\))|\s+and\s+(?![^()]*\))/).map(x => x.trim().replace(/^(?:and |the )/i, '')).filter(Boolean).map(fixSpelling)
const statList = s => s.split(/,\s*|\s+and\s+/).map(x => STAT[x.trim().toLowerCase()]).filter(Boolean)

// What an upgrade's text does: { stats: { T: +1 }, rules: [], noRules: [], armour: 'medium' | null, unread: [sentences] }
export function readUpgrade (text) {
  const out = { stats: {}, rules: [], noRules: [], armour: null, ranged: [], breath: null, chargeRules: [], rerollWound: false, hitPenalty: null, unread: [] }
  const body = String(text || '').replace(/\s+/g, ' ').trim()
  for (const raw of body.split(/(?<=\.)\s+/)) {
    const s = raw.replace(/\.$/, '').trim()
    if (!s) continue
    // (a bare category label, "Enchanted Item.", and army-list building, "cannot be taken as Core Units", "For each character
    // with ... you may upgrade one unit", change nothing on the table: read, nothing to apply)
    if (/^(Enchanted Item|Talisman|Arcane Item|Magic Weapon|Magic Armour|Magic Standard)$/i.test(s) || /\b(Core Units?|Special Units?|Rare Units?|may upgrade one unit|in your army|points?|can use spells from|may choose multiple weapon options)\b/i.test(s)) continue
    // "This changes their Troop Type to Infantry (Character, Savage Orc)": the kind it becomes, kept as a rule so the
    // army rules that ask "is it a Savage Orc / Night Goblin" find it
    { const tt = s.match(/^This changes (?:their|its) Troop Type to [A-Za-z ]+ \((?:Character, )?([^)]+)\)$/); if (tt) { out.rules.push(tt[1].trim()); continue } }
    let read = false
    let m
    // a missile weapon with a printed profile: "Strangleroots have the following profile: Range: Strength: Special
    // Rules: 6/12" 5 Multiple Shots (D6+1), Quick Shot, Rapid Fire" (the first range figure: WAP has no long range, p.26)
    if ((m = s.match(/^(?:The )?(.+?) (?:have|has) the following profile:? Range:\s*Strength:\s*Special Rules:\s*(\d+)(?:\/\d+)?"\s+(\d+)\s+(.+)$/i))) {
      const rules = m[4].trim() === '-' ? [] : m[4].split(/,\s*(?![^()]*\))/).map(x => x.trim())
      if (rules.every(r => /^[A-Z][\w'-]*(?: (?:[A-Z][\w'-]*|\([^)]*\)|&))*$/.test(r))) { out.ranged.push({ name: m[1].trim(), range: m[2], S: m[3], AP: '-', rules }); continue }
    }
    // "The model gains a Strength 4 Breath Weapon with the Flaming Attacks special rule" / "has a Strength 3 Breath Weapon
    // that has the Flaming Attacks special rule" / "a Strength 2 Breath Weapon with the Ignores Armour Saves special rule"
    // (WAP Rulebook p.47 Breath Weapon; one with a condition, "only in close combat", is left unread)
    if ((m = s.match(/^(?:This gives |The |A )?[\w' -]*?\b(?:gains?|has|gives(?: the [\w' -]+?)?) a Strength (\d+) Breath Weapon(?:,? (?:with|which has|that has) the (.+?) special rules?| which (Ignores Armour) saves)?$/i)) && !/\b(only|when|if|instead)\b/i.test(s)) {
      const rules = m[2] ? ruleList(m[2]) : m[3] ? ['Ignores Armour Saves'] : []
      if (rules.every(r => /^[A-Z][\w'-]*(?: (?:[A-Z][\w'-]*|\([^)]*\)))*$/.test(r))) { out.breath = { S: m[1], rules }; continue }
    }
    // "The model gains the Mighty Blow (1) special rule in any turn it charges / in turns it charges / when charging": a
    // rule only in a turn the unit charged (rules/units.js rulesOf; a mount's: its own attacks, combat.js)
    if (!/\benem/i.test(s) && (m = s.match(/^(?:The |This gives the |A )?[\w' -]*?\bgains? the (.+?) special rules? (?:in any turn (?:it|that they|they) charges?|in turns? (?:it|they) charges?|when charging)$/i))) {
      const rs = ruleList(m[1])
      if (rs.every(r => /^[A-Z][\w'-]*(?: (?:[A-Z][\w'-]*|\([^)]*\)|of|the))*$/.test(r))) { out.chargeRules.push(...rs); continue }
    }
    // "A Pegasus with this upgrade re-rolls failed To Wound rolls" (the books print "re-roils"): every failed roll To Wound
    // of its attacks re-rolled (combat.js; a mount's: its own attacks)
    if (!/\b(enem|against|when|if|turn)\b/i.test(s) && /^(?:The |A |An )?[\w' -]+? (?:may )?re-?ro[il]+s? failed (?:rolls )?To Wound(?: rolls)?$/i.test(s)) { out.rerollWound = true; continue }
    // "All attacks targeting the Dread Lizard suffer a -1 To Hit modifier" / "All enemy missile attacks targeting the model
    // suffer -1 To Hit": -1 To Hit for attacks at the unit (combat.js, shooting.js)
    if ((m = s.match(/^All (enemy )?(missile )?attacks targeting the [\w' -]+? suffer (?:a )?-1 To Hit(?: modifier)?$/i))) { out.hitPenalty = { missile: true, combat: !m[2] }; continue }
    // "The Rune Guardian gains +1 to its armour save": a plus-value that combines, as Natural Armour (WAP Rulebook p.79)
    if ((m = s.match(/^(?:The |A )?[\w' -]+? gains? \+(\d) to (?:its|their) armour saves?$/i))) { out.rules.push(`Natural Armour (${7 - Number(m[1])}+)`); continue }
    const one = { stats: {}, rules: [], noRules: [], armour: null } // this sentence's parts, kept only if it is read in full
    // "+1 Toughness", "+1 Attack and +1 Strength", "+1 to their Ballistic Skill"
    for (const g of s.matchAll(/\+(\d) (?:to (?:their |its )?)?(Movement|Weapon Skill|Ballistic Skill|Strength|Toughness|Wounds?|Initiative|Attacks?|Leadership)\b/gi)) {
      const k = STAT[g[2].toLowerCase()]; one.stats[k] = (one.stats[k] || 0) + Number(g[1]); read = true
    }
    // "suffer -1 to their Movement and Initiative"
    if ((m = s.match(/-(\d) (?:to (?:their |its )?)?([A-Z][A-Za-z ,]+?)$/))) { for (const k of statList(m[2])) one.stats[k] = (one.stats[k] || 0) - Number(m[1]); read = true }
    // "gain medium armour" / "gains heavy armour"
    if ((m = s.match(/\b(light|medium|heavy) armour\b/i))) { one.armour = m[1].toLowerCase(); read = true }
    // "gain the Poisoned Attacks special rule" / "the Armour Piercing (1) and Magical Attacks special rules"
    // (the last "the" before "special rule": "The Manticore gains the Hatred special rule" names Hatred)
    // (each name must look like a rule name: capitalised words and a bracket, "Fly (10)"; else the sentence is not read)
    // every "the X special rule(s)" phrase the unit GAINS (not one it loses): each list's names must look like rule names
    { const lists = [...s.matchAll(/\bthe ((?:(?!\bthe\b).)+?) (?:deployment |special )*rules?\b/gi)].filter(g => !/\bloses\s*$/i.test(s.slice(0, g.index))).map(g => ruleList(g[1]))
      if (lists.length && lists.every(rs => rs.every(r => /^[A-Z][\w'-]*(?: (?:[A-Z][\w'-]*|\([^)]*\)|of|the))*$/.test(r)))) { for (const rs of lists) one.rules.push(...rs); read = true } }
    // "are no longer subject to Stupidity and Frenzy"
    // "is subject to Frenzy and Hatred"
    if (!/no longer/i.test(s) && (m = s.match(/\bis subject to (.+)$/i))) { const rs = ruleList(m[1]); if (rs.every(r => /^[A-Z]/.test(r))) { one.rules.push(...rs); read = true } }
    if ((m = s.match(/no longer subject to (.+)$/i))) { one.noRules.push(...ruleList(m[1])); read = true }
    // "The Cursed Ettin loses the Hammer Hand special rule but gains ..." (WAP Northland): the rule lost
    if ((m = s.match(/\bloses the (.+?) special rules?\b/i))) { const rs = ruleList(m[1]); if (rs.every(r => /^[A-Z][\w'-]*(?: (?:[A-Z][\w'-]*|\([^)]*\)|of|the))*$/.test(r))) { one.noRules.push(...rs); read = true } }
    // "counts as Clan Pestilens"
    if ((m = s.match(/counts? as (Clan [A-Z]\w+)/))) { one.rules.push(m[1]); read = true }
    // what is left after the parts read must be only the subject and joining words, or the sentence is not read in full
    // (the subject, "All Rat Ogres in the unit", is everything before the first verb)
    const rest = s.replace(/^This gives (?:the )?[A-Z][\w']*(?: [A-Z][\w']*)* /, 'gains ').replace(/^.*?\b(gains?|has|have|is|are|suffers?|counts?)\b/i, '')
      .replace(/\bto (?:its|their) Attacks\b/i, '') // "+1 Strength to its Attacks" (WAP Araby War Elephant, Spiked Tusks)
      .replace(/\+(\d) (?:to (?:their |its )?)?(Movement|Weapon Skill|Ballistic Skill|Strength|Toughness|Wounds?|Initiative|Attacks?|Leadership)\b/gi, '')
      .replace(/-(\d) (?:to (?:their |its )?)?([A-Z][A-Za-z ,]+?)$/, '')
      .replace(/\b(light|medium|heavy) armour\b/i, '')
      .replace(/\bloses the ((?:(?!\bthe\b).)+?) special rules?\b/i, '').replace(/\bthe ((?:(?!\bthe\b).)+?) (?:deployment |special )*rules?\b/gi, '').replace(/\bbut\b/i, '')
      .replace(/(?:no longer )?subject to (.+)$/i, '')
      .replace(/counts? as (Clan [A-Z]\w+)/, '')
      .replace(/\b(gains?|gain|has|have|is|are|and|but|suffers?|also|as well as|its|their|bonus|a|an|the|with|to)\b/gi, '')
      .replace(/[\s,.]+/g, '')
    // (a sentence about enemies, a condition or a range is never a plain change to the unit: left for an army file)
    const conditional = /\b(enemy|enemies|when|whenever|while|if|within|against|targeting|instead|only|once|turn|phase)\b/i.test(s)
    // (a sentence about a part of the unit, "Impact Hits ...", "their longbows", "a Breath Weapon", the crew or a rider, is
    // not a change to every model: left for an army file)
    // (the rule list read is taken out first: "gains the Impact Hits (D3) special rule" is a rule, not a part)
    const subPart = /\b(impact hits?|bows?|longbows?|crossbows?|guns?|breath weapon|weapon(?! skill)|crew|bully|rider|mount|shots?|attack that)\b/i.test(s.replace(/\bthe ((?:(?!\bthe\b).)+?) (?:deployment |special )*rules?\b/gi, ''))
    if (!read || conditional || subPart || rest.length > 6) { out.unread.push(raw); continue }
    for (const [k, d] of Object.entries(one.stats)) out.stats[k] = (out.stats[k] || 0) + d
    out.rules.push(...one.rules); out.noRules.push(...one.noRules)
    if (one.armour) out.armour = one.armour
  }
  return out
}

// A Breath Weapon an upgrade gives (WAP Rulebook p.47), as the kit's breath record (rules/damage.js equip uses it when the
// unit has no breath of its own): the printed Strength, Armour Piercing from its rules
const breathFrom = (name, b) => ({ key: 'upgrade breath', name: `${name} (Breath Weapon)`, S: String(b.S), AP: (() => { const a = b.rules.find(r => /^Armour Piercing \(\d\)/.test(r)); return a ? '-' + a.match(/\d/)[0] : '-' })(), rules: ['Breath Weapon', ...b.rules.filter(r => !/^Armour Piercing/.test(r))], notes: '', page: 'army book upgrade' })

// Charge-only rules (readUpgrade chargeRules) onto a fielded unit: a mount upgrade's attack rules go on the mount's own
// attacks (combat.js mount groups), the rest on the model (units.js rulesOf, in a turn it charged)
const MOUNT_ATTACK_RULE = /^(Armour Piercing|Multiple Wounds|Poisoned Attacks|Mighty Blow|Killing Blow|Heroic Killing Blow|Flaming Attacks|Magical Attacks|Ice Attacks|Lightning Attacks)\b/
function addChargeRules (unit, rules, fromMount = false) {
  for (const x of rules || []) {
    if (fromMount && unit.mount && MOUNT_ATTACK_RULE.test(x)) unit.mount.chargeRules = [...(unit.mount.chargeRules || []), x]
    else unit.chargeRules = [...(unit.chargeRules || []), x]
  }
}

// The army book's record of a unit entry (data/wap/<army>.json), matched by page and name
export function rawUnitOf (armyId, entry) {
  const book = WAP_ARMIES[armyId]
  if (!book || !entry) return null
  return book.units.find(r => r.page === entry.page && (r.name === entry.name || r.profiles?.some(p => p.name === entry.name))) ||
    book.units.find(r => r.name === entry.name) || null
}

// Apply the chosen MOUNT options (sel.mountOptions, rules/roster.js mountOptions) to a rider's unit: its upgrades read from
// the mount's own book entry; stats go on the mount's profile, special rules and barding on the model (the rider and
// mount are one model on the table). An upgrade not read in full is listed in unit.upgradesApplied and not applied.
export function applyMountUpgrades (unit, armyId, mountName, chosen) {
  if (!mountName || !chosen?.length) return
  const key = String(mountName).toLowerCase().replace(/^the /, '')
  const raw = (WAP_ARMIES[armyId]?.units || []).find(r => r.name.toLowerCase() === key)
  for (const name of chosen) {
    if (/^barding$/i.test(name)) { unit.options = [...(unit.options || []), 'barding']; continue }
    const up = (raw?.upgrades || []).find(x => x.name.toLowerCase() === name.toLowerCase())
    if (!up?.text) continue
    // (an upgrade written by hand, data/wap/upgradeEffects.js: on the mount)
    const hand = UPGRADE_EFFECTS[`upgrade:${armyId}:${raw.id}:${up.name}`]
    if (hand) { applyHandUpgrade(unit, hand, up.name, true); continue }
    const r = readUpgrade(up.text)
    if (r.unread.length) { (unit.upgradesApplied = unit.upgradesApplied || []).push({ name: up.name, mount: true, unread: r.unread, applied: false }); continue }
    if (unit.mount?.profile) { unit.mount.profile = { ...unit.mount.profile }; for (const [k, d] of Object.entries(r.stats)) if (typeof unit.mount.profile[k] === 'number') unit.mount.profile[k] = Math.max(1, Math.min(10, unit.mount.profile[k] + d)) }
    // (the rules of its attacks go on the mount's own attacks, combat.js; the rest on the model)
    const WEAPONISH = /^(Armour Piercing|Multiple Wounds|Poisoned Attacks|Mighty Blow|Killing Blow|Heroic Killing Blow|Flaming Attacks|Magical Attacks|Ice Attacks|Lightning Attacks)\b/
    for (const x of r.rules) { if (WEAPONISH.test(x) && unit.mount) unit.mount.rules = [...(unit.mount.rules || []), x]; else unit.special.add(x) }
    if (r.breath) unit.upgradeBreath = breathFrom(up.name, r.breath) // the mount's breath (a Great Taurus's Flaming Breath)
    // the mount's charge-only rules: its own attacks, in a turn it charged (combat.js mount groups); others on the model
    addChargeRules(unit, r.chargeRules, true)
    if (r.rerollWound && unit.mount) unit.mount.rerollWound = true // (Iron-hard Hooves: the Pegasus's own attacks)
    if (r.hitPenalty) unit.upgradeHitPenalty = { missile: !!(unit.upgradeHitPenalty?.missile || r.hitPenalty.missile), combat: !!(unit.upgradeHitPenalty?.combat || r.hitPenalty.combat) }
    ;(unit.upgradesApplied = unit.upgradesApplied || []).push({ name: up.name, mount: true, unread: [] })
  }
}

// A hand-written upgrade (data/wap/upgradeEffects.js) onto a fielded unit: stats and set values on its models (the mount's
// profile for a mount upgrade), rules, flags the engine reads as the unit's item flags (rules/items.js itemFlag), its attacks'
// and missile weapons' flags, missile weapons, a -1 To Hit at it, auras (rules/units.js itemAuras).
export function applyHandUpgrade (unit, e, name, onMount) {
  const profiles = onMount ? (unit.mount?.profile ? [unit.mount] : []) : (unit.models || []).filter(m => m.profile)
  for (const m of profiles) {
    m.profile = { ...m.profile }
    for (const [k, d] of Object.entries(e.stats || {})) if (typeof m.profile[k] === 'number') m.profile[k] = Math.max(k === 'A' ? 0 : 1, Math.min(10, m.profile[k] + d))
    for (const [k, v] of Object.entries(e.set || {})) m.profile[k] = v
  }
  for (const x of e.rules || []) unit.special.add(x)
  for (const x of e.noRules || []) for (const s of [...unit.special]) if (s === x || s.startsWith(x + ' (')) unit.special.delete(s)
  for (const [k, v] of Object.entries(e.flags || {})) { unit.upgradeFlags = { ...(unit.upgradeFlags || {}), [k]: v }; unit.upgradeFlagFrom = { ...(unit.upgradeFlagFrom || {}), [k]: name } }
  if (e.attackFlags) { unit.upgradeAttackFlags = { ...(unit.upgradeAttackFlags || {}), ...e.attackFlags }; unit.upgradeAttackFrom = { ...(unit.upgradeAttackFrom || {}), ...Object.fromEntries(Object.keys(e.attackFlags).map(k => [k, name])) } }
  if (e.shootFlags) unit.upgradeShootFlags = { ...(unit.upgradeShootFlags || {}), ...e.shootFlags }
  if (e.rangedRules) unit.upgradeRangedRules = [...(unit.upgradeRangedRules || []), e.rangedRules]
  for (const w of e.ranged || []) (unit.upgradeRanged = unit.upgradeRanged || []).push({ ...w })
  if (e.breath) unit.upgradeBreath = { ...breathFrom(name, e.breath), ...(e.breath.combatOnly ? { combatOnly: true } : {}), ...(e.breath.notes ? { notes: e.breath.notes } : {}) }
  if (e.ammo) unit.upgradeAmmo = { ...e.ammo }
  if (e.breath?.slime) unit.upgradeBreath = { ...unit.upgradeBreath, slime: true }
  if (e.noSteamGun) unit.noSteamGun = true
  if (e.flags?.platformCrew) unit.crew = [] // (the platform's six take the Engineer Commander's place)
  // (other beasts in the shafts: they replace the ones it had)
  if (e.beasts && unit.mount) { unit.mount = { ...unit.mount, name: e.beasts.name, profile: { ...unit.mount.profile, ...e.beasts.profile } }; unit.beasts = e.beasts.count }
  if (e.companion) unit.companionWanted = e.companion
  for (const [k, v] of Object.entries(e.atLeast || {})) for (const m of unit.models || []) if (typeof m.profile?.[k] === 'number' && m.profile[k] < v) m.profile = { ...m.profile, [k]: v }
  // (a shrine in the unit: one model with its own Wounds, in place of some of the others; it counts for their Unit Strength)
  if (e.shrine && unit.models?.length > e.shrine.replaces) {
    const base = unit.models[0]
    if (e.shrine.replaces) unit.models.splice(unit.models.length - e.shrine.replaces, e.shrine.replaces)
    const W = e.shrine.profile.W
    unit.models.push({ ...base, role: e.shrine.role, profile: { ...base.profile, ...e.shrine.profile }, wounds: W, startW: W })
    unit.usBonus = (unit.usBonus || 0) + W - 1
  }
  if (e.usBonus) unit.usBonus = (unit.usBonus || 0) + e.usBonus
  if (e.lore) unit.lore = e.lore
  for (const w of e.melee || []) (unit.upgradeMelee = unit.upgradeMelee || []).push({ ...w, magic: true })
  if (e.extraCrew && unit.models?.[0]) { const m = unit.models[0]; m.wounds += e.extraCrew; if (m.startW) m.startW += e.extraCrew }
  if (e.hitPenalty) unit.upgradeHitPenalty = { missile: !!(unit.upgradeHitPenalty?.missile || e.hitPenalty.missile), combat: !!(unit.upgradeHitPenalty?.combat || e.hitPenalty.combat) }
  for (const a of e.auras || []) (unit.upgradeAuras = unit.upgradeAuras || []).push({ ...a, item: name })
  ;(unit.upgradesApplied = unit.upgradesApplied || []).push({ name, ...(onMount ? { mount: true } : {}), unread: [], hand: true })
}

// Apply the chosen upgrades to a newly fielded unit (units.js fieldUnit). `chosen`: the option names picked.
export function applyUpgrades (unit, armyId, entry, chosen = [], elsewhere = []) {
  const raw = rawUnitOf(armyId, entry)
  if (!raw?.upgrades?.length || !(chosen.length || elsewhere.length)) return
  // (an option may be the upgrade's bare name, "Armoured", or a phrase around it, "May take Strangleroots")
  const picked = chosen.map(c => String(c).toLowerCase())
  // (the book's "Ogre Slave" is the list's "Slave Ogre")
  const ALIAS = { 'ogre slave': 'slave ogre', 'big stabbas': 'big stabba', 'nasty skulkers': 'nasty skulker', netters: 'netter', 'runes of hate': 'runes of hates', 'thwackwheezer puffshrooms': 'twackwheezer puffshrooms', "hunt king's equerries": 'hounds of hunt king' }
  const named = (list, n) => list.some(c => c === n || new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(c))
  const takesIn = (list, name) => { const n = name.toLowerCase(); return named(list, n) || (ALIAS[n] && named(list, ALIAS[n])) }
  const other = elsewhere.map(c => String(c).toLowerCase())
  const takes = name => takesIn(picked, name) || (!!UPGRADE_EFFECTS[`upgrade:${armyId}:${raw.id}:${name}`] && takesIn(other, name))
  for (const up of raw.upgrades) {
    if (!up.text || !takes(up.name)) continue
    // (an upgrade written by hand, data/wap/upgradeEffects.js, is applied from its entry, not read)
    const hand = UPGRADE_EFFECTS[`upgrade:${armyId}:${raw.id}:${up.name}`]
    if (hand) { applyHandUpgrade(unit, hand, up.name, false); continue }
    const r = readUpgrade(up.text)
    // (an upgrade is applied only when every sentence is read: half of one could give a benefit without its drawback)
    if (r.unread.length) { (unit.upgradesApplied = unit.upgradesApplied || []).push({ name: up.name, unread: r.unread, applied: false }); continue }
    // the stats of every model of the unit's own kind (not a joined character, not a mount: the upgrade is the unit's)
    for (const m of unit.models || []) {
      if (!m.profile) continue
      m.profile = { ...m.profile }
      for (const [k, d] of Object.entries(r.stats)) if (typeof m.profile[k] === 'number') m.profile[k] = Math.max(1, Math.min(10, m.profile[k] + d))
    }
    for (const x of r.rules) unit.special.add(x)
    for (const x of r.noRules) for (const s of [...unit.special]) if (s === x || s.startsWith(x + ' (')) unit.special.delete(s)
    // armour: the better of what it wears and the upgrade's (rules/damage.js equip reads the words)
    if (r.armour) {
      const rank = { light: 1, medium: 2, heavy: 3 }
      const now = (String(unit.armour || '').match(/\b(light|medium|heavy) armour\b/i) || [])[1]?.toLowerCase()
      if (!now || rank[r.armour] > rank[now]) unit.armour = [String(unit.armour || '').replace(/\b(light|medium|heavy) armour\b/i, '').replace(/^[,\s]+|[,\s]+$/g, ''), `${r.armour[0].toUpperCase()}${r.armour.slice(1)} armour`].filter(Boolean).join(', ')
    }
    // a missile weapon the upgrade gives (rules/damage.js equip adds it to the unit's missile weapons)
    for (const w of r.ranged) (unit.upgradeRanged = unit.upgradeRanged || []).push({ key: 'upgrade:' + w.name.toLowerCase(), ...w })
    if (r.breath) unit.upgradeBreath = breathFrom(up.name, r.breath)
    addChargeRules(unit, r.chargeRules)
    if (r.rerollWound) unit.rerollWoundAll = true
    if (r.hitPenalty) unit.upgradeHitPenalty = { missile: !!(unit.upgradeHitPenalty?.missile || r.hitPenalty.missile), combat: !!(unit.upgradeHitPenalty?.combat || r.hitPenalty.combat) }
    ;(unit.upgradesApplied = unit.upgradesApplied || []).push({ name: up.name, unread: r.unread })
  }
}
