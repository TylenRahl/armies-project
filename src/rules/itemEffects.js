// The one interpreter for magic items. It reads the structured `effect` of each item in data/wap/items.js
// (WAP Rulebook p.94-98 for the common items) and turns it into the record the engine reads when it fields a
// unit (items.js applyItemsToUnit), builds its kit (damage.js equip) and asks about it (itemFlag).
//
// Record shape (all optional): weapon {S, rules}, stats {X: n}, setStats, rules [], bannerRules [], joinRules [],
//   conditional [{when, sub}] (sub is a record of the same shape, applied only when `when` holds: itemConditions.js),
//   ward {value, shootingOnly, warMachineOnly}, armour {base, fixed, bonus, shield, helmet},
//   flags {hitBonus (combat), shootHitBonus (shooting), woundOn, hitPenalty (combat, at the bearer), shootHitPenalty (shooting, at the bearer), combatResult, combatResultDice, rerollCharge, rerollRally, dispelBonus,
//          castBonus, channelBonus, extraDice, extraPowerDice, ...}, bound {spell, power, singleUse}, oneUse, manual [].
import { RULEBOOK_WEAPONS } from '../data/wap/weapons.js'
import { spellById, LORES } from '../data/wap/lores.js'
import { ITEMS } from '../data/wap/items.js'
import { RUNES } from './runicItems.js'

// WAP Rulebook p.94-95: light armour is a 6+ save, medium 5+, heavy 4+.
const SUIT = { light: 6, medium: 5, heavy: 4 }

// (a part { kind: 'runes', list: [[rune name, how many], ...] } is the Dwarf runes an item is inscribed with: their parts
// are the rune table's own, rules/runicItems.js RUNES, so a Special Character's runic item and a bought one read the same)
export const partsOf = effect => !effect ? [] : effect.kind === 'combo' ? effect.parts.flatMap(partsOf) : effect.kind === 'runes' ? runeParts(effect.list) : [effect]
function runeParts (list) {
  return (list || []).flatMap(([name, n = 1]) => {
    const r = RUNES.find(x => x.name.toLowerCase() === name.toLowerCase())
    return r ? r.fx(n) : [{ kind: 'manual', text: `${name} (no such rune in the rune table)` }]
  })
}

function apply (rec, p, item, inOneUse = false) {
  const f = rec.flags
  switch (p.kind) {
    case 'stat':
      // two parts on the same stat ADD (a bonus never overwrites another); a 'set' replaces
      rec.stats = { ...(rec.stats || {}), [p.stat]: p.set ?? ((rec.stats?.[p.stat] || 0) + p.delta) }
      if (p.set != null) (rec.setStatKeys = rec.setStatKeys || []).push(p.stat)
      break
    case 'conditional': {
      // a bonus that only applies when `when` holds (WAP army books: "Against X", "When charging"); read at attack
      // time by itemConditions.js. The parts are interpreted into their own record.
      const sub = { flags: {} }
      for (const q of p.parts) apply(sub, q, item)
      ;(rec.conditional = rec.conditional || []).push({ when: p.when, text: p.text, sub })
      break
    }
    case 'attacks': (rec.stats = rec.stats || {}).A = (rec.stats.A || 0) + p.delta; break
    // `base`: the rulebook weapon a magic weapon is ("A spear.", "A heavy lance.": WAP Rulebook p.56-57), whose own rules it
    // keeps (weaponEffects.js reads w.base)
    case 'weapon': rec.weapon = { S: p.S || rec.weapon?.S || 'S', rules: [...(rec.weapon?.rules || []), ...(p.rules || [])], ...((p.base || rec.weapon?.base) ? { base: p.base || rec.weapon.base } : {}) }; break
    case 'rule':
      if (p.scope === 'unit') (rec.bannerRules = rec.bannerRules || []).push(p.rule)
      else if (p.scope === 'with-unit') { (rec.rules = rec.rules || []).push(p.rule); (rec.joinRules = rec.joinRules || []).push(p.rule) } else (rec.rules = rec.rules || []).push(p.rule)
      break
    case 'magic-resistance': (rec.rules = rec.rules || []).push(`Magic Resistance (${p.value})`); break
    case 'ward': {
      // only a `vs` this engine understands makes a ward conditional on the attack; any other `vs` (a spell, a
      // Strength threshold ...) is NOT a full ward: it is logged as manual instead of being applied always
      if (p.vs && !['shooting', 'missile', 'war-machine', 'non-magical', 'magical'].includes(p.vs)) { (rec.manual = rec.manual || []).push(p); break }
      const w = { value: p.save }
      // 'non-magical': only against attacks without Magical Attacks (the Armour of Midnight, WAP Dark Elves); 'magical': only
      // against Magical Attacks (the Seal of Myrmidia, WAP Estalia); when 'wounded': only once the bearer has lost a Wound
      // (the Daemonhead Helmet, WAP Dogs of War / Hobgoblins) — read by damage.js saveFor
      if (p.vs === 'non-magical') w.nonMagical = true
      if (p.vs === 'magical') w.magicalOnly = true
      if (p.when === 'wounded') w.afterWound = true
      if (p.vs === 'shooting' || p.vs === 'missile') w.shootingOnly = true
      if (p.vs === 'war-machine') { w.shootingOnly = true; w.warMachineOnly = true }
      if (p.scope === 'unit' || p.scope === 'bearer-and-unit') rec.unitWard = w; else rec.ward = w
      break
    }
    case 'armour': {
      const a = rec.armour = rec.armour || {}
      if (p.armourType === 'shield') { a.shield = true; if (p.plus) a.shieldPlus = p.plus } else if (p.armourType === 'buckler') { a.buckler = true /* WAP Rulebook p.59: +1 in close combat, Parry (6+) with a hand weapon */ } else if (p.armourType === 'helmet') { a.helmet = p.save || 6 } else if (p.armourType === 'shield-vs') { a.shieldVs = { phase: p.vs, save: p.save } } else { a.base = SUIT[p.armourType]; if (p.fixed) a.fixed = p.fixed }
      break
    }
    case 'wound-on': f.woundOn = p.need; break
    // phase: 'shooting' (the bearer's unit shooting: read by shooting.js), 'combat' or none (close combat: combat.js),
    // 'first-round' / scope 'unit' (a standard: first round of close combat, combat.js). Anything else stays manual.
    case 'hit-bonus':
      if (p.phase === 'shooting') f.shootHitBonus = p.delta
      else if (p.phase === 'first-round' || p.scope === 'unit') f.unitHitBonus = p.delta
      else if (!p.phase || p.phase === 'combat') f.hitBonus = p.delta
      else (rec.manual = rec.manual || []).push(p)
      break
    // enemy-hit-penalty: the bearer is the TARGET. phase 'shooting' = missile attacks at it; 'combat' (or none, the old
    // reading) = close combat attacks at it.
    case 'enemy-hit-penalty':
      if (p.phase === 'shooting') f.shootHitPenalty = Math.abs(p.delta)
      else if (!p.phase || p.phase === 'combat') f.hitPenalty = Math.abs(p.delta)
      else (rec.manual = rec.manual || []).push(p)
      break
    case 'hit-multiply': f.hitMultiply = p.factor; break
    case 'combat-result': if (p.dice) f.combatResultDice = p.dice; else f.combatResult = p.delta; break
    case 'reroll':
      if (p.what === 'toWound') f.rerollWound = true
      else if (p.what === 'toHit') f.rerollHit = true
      else if (p.what === 'toHit1') f.rerollHit1 = true // (combat.js: natural 1s To Hit)
      else if (p.what === 'chargeDistance') f.rerollCharge = true
      else if (p.what === 'rallyLeadership') f.rerollRally = true
      else if (p.what === 'armour') f.rerollArmourFailed = true
      else if (p.what === 'breakTest') f.rerollBreak = true
      else if (p.what === 'successfulWoundsAgainst') f.enemyRerollWounds = true
      else if (p.what === 'successfulWards') f.rerollEnemyWards = true
      else (rec.manual = rec.manual || []).push(p)
      break
    case 'bound-spell': rec.bound = { spell: spellIdOf(p.spell), power: p.power, singleUse: !!item.oneUse, remains: !!p.remains, custom: !!p.custom, breaksOn1: !!p.breaksOn1 }; break
    case 'dispel-bonus': f.dispelBonus = p.delta; break
    case 'cast-bonus': f.castBonus = p.delta; break
    case 'channel-bonus': f.channelBonus = p.delta; break
    case 'extra-dice': f.extraDice = p.delta; break
    case 'extra-power-dice': if (!inOneUse) f.extraPowerDice = p.delta; break
    case 'extra-spell': f.extraSpell = p.n; break
    case 'flag': f[p.flag] = p.value ?? true; break // (a value where the flag is a number: spellRange 12)
    // healing at the start of a turn (rules/heal.js): amount 1 or 'all', each 'turn' (every player turn) or 'own-turn',
    // roll: the D6 score needed (none: always)
    case 'heal': rec.heal = { amount: p.amount ?? 1, each: p.each || 'turn', roll: p.roll ?? null }; break
    // a magic MISSILE weapon (the Dragon Bow, WAP Empire p.54): its own profile, used in the Shooting phase (items.js itemWeapon)
    case 'ranged-weapon': rec.ranged = { name: p.name || item.name, range: String(p.range), S: String(p.S), AP: p.AP ?? '-', rules: p.rules || [] }; break
    // +N To Wound with the magic weapon in close combat (combat.js, the roll To Wound)
    case 'wound-bonus': f.woundBonus = (f.woundBonus || 0) + p.delta; break
    // an aura: friendly or enemy units within `radius` inches of the bearer gain rules or a Leadership change
    // (rules/units.js itemAuraRules, rules/leadership.js itemAuraLd). `only`: a pattern the unit's name, troop type or
    // rules must match (Night Goblin, Daemon of Slaanesh, Forest Spirit)
    case 'aura': (rec.auras = rec.auras || []).push({ ...p }); break
    // an item its player uses at a chosen moment (rules/commandItems.js useActivated)
    case 'activate': rec.activate = { ...p }; break
    case 'one-use': rec.oneUse = { trigger: p.trigger, does: p.does }; if (p.does.kind === 'ward') apply(rec, p.does, item, true); break
    default: (rec.manual = rec.manual || []).push(p)
  }
}

// An item names its spell as the book does ("fireball", "burning-head"); the lores file it as "fire-fireball",
// "fire-the-burning-head". The first lore that has it gives it (the rulebook's lores come first).
let spellIds = null
function spellIdOf (name) {
  if (!name || spellById(name)) return name
  spellIds ||= Object.values(LORES).flatMap(l => l.spells.map(x => x.id))
  return spellIds.find(id => [`-${name}`, `-the-${name}`, `-${name}s`].some(end => id.endsWith(end))) || name
}

const cache = {}
// The engine's record for an item id, or undefined for an unknown id.
export function effectOf (id) {
  if (id in cache) return cache[id]
  const item = ITEMS[id]
  if (!item) return (cache[id] = undefined)
  const rec = { flags: {} }
  for (const p of partsOf(item.effect)) apply(rec, p, item)
  // WAP Rulebook p.95: a magic weapon replaces the hand weapon and is a hand weapon unless it says otherwise
  // (a magic missile weapon is not also a hand weapon)
  if (item.category === 'weapon' && !rec.weapon && !rec.ranged) rec.weapon = { S: 'S', rules: [] }
  if (rec.weapon && !rec.weapon.rules.includes('Magical Attacks')) rec.weapon.rules.unshift('Magical Attacks')
  if (rec.bound && item.oneUse) rec.bound.singleUse = true
  return (cache[id] = rec)
}

// EFFECTS[id] reads the same way the older table did.
export const EFFECTS = new Proxy({}, { get: (_, id) => typeof id === 'string' ? effectOf(id) : undefined, has: (_, id) => !!effectOf(id) })

// The weapon profile of a magic weapon, as damage.js wants it (WAP Rulebook p.95: a hand weapon with extras).
export function weaponProfile (id) {
  const e = effectOf(id); const item = ITEMS[id]
  if (!e?.weapon) return null
  const ap = e.weapon.rules.map(r => r.match(/^Armour Piercing \((\d)\)/)).find(Boolean)
  // (a magic weapon of a rulebook kind: that weapon's Strength and rules under the item's own, e.g. a magic lance's
  // +2 Initiative and Strength Bonus (2) on the charge, WAP Rulebook p.57)
  const b = e.weapon.base && RULEBOOK_WEAPONS[e.weapon.base]
  if (b) {
    const { key: _k, name: _n, page: _p, rules: br, S: bS, AP: _a, ...extra } = b
    const S = e.weapon.S && e.weapon.S !== 'S' ? e.weapon.S : bS
    return { ...extra, key: 'magic:' + id, base: e.weapon.base, name: item.name, range: 'Combat', S, AP: ap ? '-' + ap[1] : '-', rules: [...new Set([...e.weapon.rules, ...br])], page: item.source, magic: true, itemId: id }
  }
  return { key: 'magic:' + id, name: item.name, range: 'Combat', S: e.weapon.S, AP: ap ? '-' + ap[1] : '-', rules: e.weapon.rules, page: item.source, magic: true, itemId: id }
}

// ---- buying rules, WAP Rulebook p.94 ----
// One of each category per model; Arcane Items up to two, one of which is "one use only", never two of those
// (p.96); the Warrior Familiar may be taken in addition to another Enchanted Item (p.98).
export function categoryProblems (ids) {
  const out = []
  const by = {}
  for (const id of ids) { const it = ITEMS[id]; if (it) (by[it.category] = by[it.category] || []).push(it) }
  for (const [cat, list] of Object.entries(by)) {
    const counted = cat === 'enchanted' ? list.filter(i => i.id !== 'warrior-familiar') : list
    if (cat === 'arcane') {
      if (list.length > 2) out.push('only two Arcane Items')
      else if (list.length === 2 && !list.some(i => !i.oneUse)) out.push('two Arcane Items need one that is not one use only')
      else if (list.length === 2 && list.every(i => i.oneUse)) out.push('not two one use only Arcane Items')
      else if (list.length === 2 && list.filter(i => i.oneUse).length !== 1) out.push('one of two Arcane Items must be one use only')
    } else if (counted.length > 1 && !['rune', 'gift', 'other'].includes(cat)) out.push(`only one ${cat} item`)
  }
  return out
}
// Points that count against a character's allowance: the Warrior Familiar does not (p.98).
export const countedPoints = ids => ids.reduce((a, id) => a + (id === 'warrior-familiar' ? 0 : ITEMS[id]?.points || 0), 0)
