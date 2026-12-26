// Magic items in play: how a unit carries them, and what the engine asks about them.
//
// The items (points, category, restrictions, structured effect) are src/data/wap/items.js; what each effect
// does is read by ONE interpreter, rules/itemEffects.js, which gives the record EFFECTS[id] returns here.
// WAP Rulebook p.94 (Selecting Magic Items): items are unique, one per category per model, Wizards cannot
// take magic armour unless they may have mundane armour. p.98: a magic standard goes with a standard bearer;
// the only character that may carry one is the Battle Standard Bearer.
import { ITEMS } from '../data/wap/items.js'
import { EFFECTS, weaponProfile } from './itemEffects.js'
import { alive } from './units.js'
import { say } from './game.js'
export { EFFECTS }

export const isPlayable = id => !!EFFECTS[id]
export const itemById = id => ITEMS[id] || null

// The magic standard a unit carries now: its own (while its standard bearer stands), or a joined
// Battle Standard Bearer's.
export function bannersOf (u) {
  const out = []
  const standing = !u.status?.lost_standard && alive(u).some(m => m.role === 'standard')
  if (u.banner && standing) out.push(u.banner)
  if (standing) out.push(...(u.bannerRunes || []))
  for (const c of [u, ...(u.joined || [])]) {
    if (c.status?.removed) continue
    for (const id of c.items || []) if (ITEMS[id]?.type === 'banner' || ITEMS[id]?.type === 'banner-runes') out.push(id)
  }
  return [...new Set(out)]
}

// Does the unit (or, for a unit-wide effect, its banner) have this named effect? Returns the
// item's flag value (true or a number) or undefined. `personal`: the bearer's own items only.
export function itemFlag (u, flag, { personal = false } = {}) {
  if (!u) return undefined
  const isStd = id => ITEMS[id]?.type === 'banner' || ITEMS[id]?.type === 'banner-runes'
  const ids = personal ? (u.items || []).filter(id => !isStd(id)) : [...(u.items || []).filter(id => !isStd(id)), ...bannersOf(u)]
  for (const id of ids) {
    if (itemLeft(u, id) <= 0 && (u.items || []).includes(id)) continue
    const v = EFFECTS[id]?.flags?.[flag]
    if (v !== undefined) return v
  }
  // (a hand-written upgrade's flag: data/wap/upgradeEffects.js, rules/upgrades.js applyHandUpgrade)
  if (u.upgradeFlags?.[flag] !== undefined) return u.upgradeFlags[flag]
  // (a flag an item used this turn put on the unit for a while: rules/commandItems.js useActivated `flags`, the horns)
  if (u.status?.tempFlags?.[flag] !== undefined) return u.status.tempFlags[flag].value
  return undefined
}
export const itemWith = (u, flag) => (u?.items || []).find(id => EFFECTS[id]?.flags?.[flag] !== undefined && itemLeft(u, id) > 0) || (bannersOf(u || {}).find(id => EFFECTS[id]?.flags?.[flag] !== undefined)) || (u?.upgradeFlags?.[flag] !== undefined ? u.upgradeFlagFrom?.[flag] || 'its upgrade' : null) || u?.status?.tempFlags?.[flag]?.from || null // (an upgrade: its name, which itemName gives back)
export const itemName = id => ITEMS[id]?.name || id
// The sum of a numeric effect over the bearer's own unspent items (a Wizard's Familiar and a Wand of Jet both +1)
export const itemSum = (u, flag) => [...new Set(u?.items || [])].flatMap(id => Array(Math.max(0, itemLeft(u, id))).fill(id)).reduce((a, id) => a + (Number(EFFECTS[id]?.flags?.[flag]) || 0), 0) + (Number(u?.status?.tempFlags?.[flag]?.value) || 0) // (and a flag an item put on it for a while: itemTables.js, commandItems.js)
// How many of this item the bearer still has unspent (an extremely common item may be carried twice).
export const itemLeft = (u, id) => (u?.items || []).filter(x => x === id).length - (u?.status?.spentItems || []).filter(x => x === id).length
// single-use and breakable items: spent for the rest of the game (one copy at a time)
export function spendItem (u, id) {
  u.status.spentItems = [...(u.status.spentItems || []), id]
}

// One-use items (WAP Rulebook p.94-98 "One use only"): the bearer's own unspent items whose effect record carries a
// `oneUse` with this trigger (and, if given, this kind of effect). Returns the item ids, in the order carried.
export const oneUseItems = (u, trigger, does) => [...new Set(u?.items || [])].filter(id => {
  const o = EFFECTS[id]?.oneUse
  return o && o.trigger === trigger && (!does || o.does.kind === does) && itemLeft(u, id) > 0
})
// Spend a one-use item and say so in the log (the used flag is status.spentItems, which itemLeft reads).
export function useOneUse (game, u, id, text) {
  spendItem(u, id)
  say(game, 'roll', `${u.name}: ${itemName(id)} (one use only, now used) — ${text}`)
}

// Fit the bearer's items to the unit record when it is fielded: rules gained, characteristics,
// wards, and the standard's rules. Called once, by fieldUnit (units.js); equip (damage.js) reads
// the armour and weapon with itemArmour and itemWeapon.
export function applyItemsToUnit (u) {
  const mr = []
  for (const id of [...(u.items || []), ...(u.banner ? [u.banner] : [])]) {
    const e = EFFECTS[id]
    if (!e) continue
    for (const r of e.rules || []) {
      if (r.startsWith('Magic Resistance')) mr.push(Math.abs(Number(r.match(/-?\d+/)[0])))
      else u.special.add(r)
    }
    if (e.stats) {
      for (const m of u.models) {
        m.profile = { ...m.profile }
        // (magic-item__master-rune-of-adamant.md: a Toughness of 10 — set, not added)
        for (const [k, v] of Object.entries(e.stats)) m.profile[k] = (e.setStatKeys || []).includes(k) ? v : Math.min(10, (m.profile[k] ?? 0) + v)
        if (e.stats.W) { m.wounds += e.stats.W; m.startW = (m.startW || 1) + e.stats.W }
      }
    }
    if (e.ward) u.wards = [...(u.wards || []), { ...e.ward, item: id }]
    if (e.unitWard) u.wards = [...(u.wards || []), { ...e.unitWard, item: id }] // (a standard's ward: its unit's, p.98)
    for (const w of e.wards || []) u.wards = [...(u.wards || []), { ...w, item: id }]
  }
  // tow: magic-item__rune-of-shielding.md: one rune a 6+ Ward, each more improves it by 1
  const shields = (u.items || []).filter(id => id === 'rune-of-shielding').length
  if (shields) u.wards = [...(u.wards || []), { value: 7 - Math.min(3, shields), item: 'rune-of-shielding' }]
  // tow: magic-item__obsidian-lodestone.md: one stone -1, two -2, three -3
  const stones = (u.items || []).filter(id => id === 'obsidian-lodestone').length
  if (stones) mr.push(Math.min(3, stones))
  // more than one source of Magic Resistance: the best is used (an assumption; no page says)
  if (mr.length) {
    for (const r of [...u.special]) if (r.startsWith('Magic Resistance')) { mr.push(Math.abs(Number(r.match(/-?\d+/)?.[0] || 0))); u.special.delete(r) }
    u.special.add(`Magic Resistance (${Math.max(...mr)})`)
  }
  u.bannerRules = [...new Set((u.items || []).concat(u.banner ? [u.banner] : [], u.bannerRunes || []).flatMap(id => EFFECTS[id]?.bannerRules || []))]
}

// The bearer's magic armour, read by equip: { base, fixed, bonus, shield } merged.
export function itemArmour (u) {
  // WAP Rulebook p.95: a magic suit or shield replaces the mundane one; a helmet gives a 6+ save (p.96)
  const out = { bonus: 0 }
  for (const id of u.items || []) {
    const a = EFFECTS[id]?.armour
    if (!a) continue
    if (a.base) out.base = a.base
    if (a.fixed) out.fixed = a.fixed
    if (a.shield) out.shield = true
    if (a.buckler) out.buckler = true // (a magic buckler: the Takai War Fan, the Buckler of the Red Rooster)
    if (a.shieldPlus) out.bonus += a.shieldPlus - 1 // p.96 Enchanted Shield: +2 rather than a shield's +1
    if (a.helmet) out.helmet = Math.min(out.helmet || 7, a.helmet)
  }
  return out
}

// The magic weapon profile the bearer fights or shoots with, as weapons.js would give it.
// every missile weapon its magic items give (a character may carry two: Darahma's bow and his one arrow, WAP Kingdoms of Ind p.34)
export function itemRangedWeapons (u) {
  return (u.items || []).filter(id => EFFECTS[id]?.ranged && itemLeft(u, id) > 0).map(id => {
    const r = EFFECTS[id].ranged
    return { key: 'magic:' + id, name: r.name, range: r.range, S: r.S, AP: r.AP, rules: [...new Set(['Magical Attacks', ...r.rules])], magic: true, itemId: id, flags: EFFECTS[id].flags || null }
  })
}
export function itemWeapon (u, kind) {
  // WAP Rulebook p.95: a magic weapon is a hand weapon with its extras, unless it is a missile weapon with a profile of
  // its own (itemEffects.js 'ranged-weapon': the Dragon Bow, the Amber Bow ...)
  if (kind !== 'combat') return itemRangedWeapons(u)[0] || null
  for (const id of u.items || []) if (EFFECTS[id]?.weapon && itemLeft(u, id) > 0) return weaponProfile(id)
  return null
}

// Is the unit (any of its banners or a joined character's) carrying the item?
export const carries = (u, id) => bannersOf(u).includes(id) || (u.items || []).includes(id)

// "Extra Attacks (+D3)" → the number to add this time, rolled with the game's dice.
export function extraAttacks (rules, roll) {
  const r = (rules || []).find(x => x.startsWith('Extra Attacks'))
  if (!r) return { n: 0 }
  const m = r.match(/\(\+(D?)(\d+)\)/)
  if (!m) return { n: 1 }
  if (!m[1]) return { n: Number(m[2]) }
  const d = roll(Number(m[2]))
  return { n: d, rolled: d, dice: `D${m[2]}` }
}

// "Multiple Wounds (D3)" → a function giving the Wounds each unsaved wound causes.
export function multipleWounds (rules, roll) {
  // WAP Rulebook p.43 (Multiple Wounds): with two sets (say D3 and D6) only the highest set is used, rolled
  // separately for each unsaved wound. "Highest" is read as the best average.
  const sets = (rules || []).filter(x => x.startsWith('Multiple Wounds')).map(x => x.match(/\((D?)(\d+)(?:\+(\d+))?\)/)).filter(Boolean)
  if (!sets.length) return null
  const avg = m => (m[1] ? (Number(m[2]) + 1) / 2 : Number(m[2])) + Number(m[3] || 0)
  const m = sets.sort((x, y) => avg(y) - avg(x))[0]
  return () => (m[1] ? roll(Number(m[2])) : Number(m[2])) + Number(m[3] || 0)
}

// Who may take the item (beyond the allowance and category checks in roster.js). WAP Rulebook p.94-98.
export function mayTake (entry, sel, id, { wizard = false, armourOption = false } = {}) {
  const it = ITEMS[id]
  if (!it) return 'no such item'
  const r = it.restrictions || {}
  const tt = (entry.troopType || []).join(' ')
  const text = [entry.equipmentText, ...(entry.armor || []).map(x => x.name), ...(entry.options || []).map(x => x.name)].join(' ').toLowerCase()
  // p.94 Magic Armour / Magical Interference: a Wizard needs an option for normal armour
  if (it.category === 'armour' && !armourOption) return 'only a model that has or may have armour, a shield or barding may take magic armour'
  if (it.category === 'arcane' && !wizard) return 'only Wizards may take arcane items' // p.96
  if (r.needs === 'shield' && !/shield/.test(text)) return 'needs a shield option'
  if (r.needs === 'heavy' && !/heavy armour|plate/.test(text)) return 'needs heavy armour'
  if (r.needs === 'medium' && !/heavy armour|medium armour|plate/.test(text)) return 'needs medium or heavy armour'
  if (r.footOnly && sel?.mount != null && !/on foot/i.test(entry.mounts?.[sel.mount]?.name || 'on foot')) return 'model on foot only'
  if (r.infantryOnFoot && !/Infantry/.test(tt)) return 'infantry on foot only'
  if (r.generalOnly && !(sel?.command || []).some(i => /^general$/i.test(entry.command?.[i]?.name || '')) && !/^general$/i.test(entry.name)) return 'the General only'
  if (r.wizardOnly && !wizard) return 'Wizards only'
  return null
}
