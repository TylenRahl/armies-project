// ONE TEST FOR EVERY MAGIC ITEM. A model is fielded carrying the item and each thing the item says it gives is looked
// for where the game would use it: the rule on the model, the Ward in its save, the weapon in its hand, the spell it
// can cast, the "Use" button. An item still kept as printed text is listed as TODO: it is not in the game.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fieldUnit, hasRule } from './units.js'
import { equip, saveFor } from './damage.js'
import { unitByNames, armyEntries } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { allItems } from '../data/wap/items.js'
import { EFFECTS, itemFlag } from './items.js'
import { boundSpellsOf } from './magic.js'
import { spellById } from '../data/wap/lores.js'
import { WAP_ARMIES } from '../data/wap/index.js'

// every engine file's text, to see that a flag an item sets is read by something
const files = dir => readdirSync(new URL(dir, import.meta.url), { withFileTypes: true }).flatMap(f => (f.isDirectory() ? files(`${dir}${f.name}/`) : /\.js$/.test(f.name) && !/\.test\.js$/.test(f.name) ? [readFileSync(new URL(dir + f.name, import.meta.url), 'utf8')] : []))
const ENGINE = [...files('./'), ...files('../ui/')].join('\n')
const isRead = flag => new RegExp(`['"\`.]${flag}\\b|\\b${flag}\\s*[:}?]`).test(ENGINE)

const tryField = (army, entry, items) => {
  try {
    const sel = unitByNames(army, entry.id, entry.unitSize?.min || 1, {})
    sel.items = items
    const u = fieldUnit(army, sel, 0)
    u.placed = true; u.side = 0; equip(u)
    return u
  } catch { return null }
}
const heroes = {}
function heroOf (army) {
  return (heroes[army] ||= armyEntries(army).find(e => [e.troopType].flat().includes('Character') && !/\bspecial\b/i.test(e.category || '') && tryField(army, e, [])) ||
    armyEntries(army).find(e => [e.troopType].flat().includes('Character') && tryField(army, e, [])))
}
function ownerOf (item) {
  const army = item.id.split(':')[1]
  const who = String(item.fixedFor).toLowerCase()
  const entry = armyEntries(army).find(e => e.name.toLowerCase() === who) || armyEntries(army).find(e => e.name.toLowerCase().includes(who) || who.includes(e.name.toLowerCase()))
  return { army, entry }
}
const world = u => setCurrentGame({ units: [u], sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 1, sub: 'start', rng: () => 0.5, log: [], listeners: new Set(), effects: [], terrain: [] })

const parts = e => (e.kind === 'combo' ? e.parts.flatMap(parts) : [e])

// (some items are looked for by their own id instead of by a flag)
const byId = item => ENGINE.includes(`includes('${item.id}')`)

// What one part of an item must show on the model carrying it. Returns a problem, or null.
function check (part, u, bare, item) {
  const rec = EFFECTS[item.id]
  switch (part.kind) {
    case 'manual': return null
    case 'rule': {
      if (!['bearer', 'with-unit', undefined].includes(part.scope)) return null
      const name = String(part.rule).replace(/\s*\([^)]*\)$/, '')
      return hasRule(u, name) ? null : `the model does not have ${part.rule}`
    }
    case 'ward': {
      if (part.when || part.vs === 'war-machine') return rec.ward || rec.unitWard || (rec.manual || []).length ? null : 'no Ward recorded'
      const missile = ['shooting', 'missile'].includes(part.vs)
      const sv = saveFor(u, { phase: missile ? 'shooting' : 'combat', missile, magical: part.vs === 'magical', strength: 4 })
      return sv.ward && sv.ward <= part.save ? null : `Ward ${part.save}+ not in its save (got ${sv.ward || 'none'})`
    }
    case 'armour': {
      // (a special character always has his own items, so there is no "without it" to compare with)
      if (item.army === 'fixed' || ['helmet', 'shield-vs'].includes(part.armourType)) return rec.armour ? null : 'no armour recorded'
      const a = saveFor(u, { phase: 'combat' }).armour; const b = saveFor(bare, { phase: 'combat' }).armour
      return a < 7 && a <= b ? null : `armour save did not improve (${b} -> ${a})`
    }
    case 'weapon': return (u.kit.melee || []).some(w => w.itemId === item.id || w.key === `magic:${item.id}`) ? null : 'the weapon is not in its hand'
    case 'ranged-weapon': return (u.kit.ranged || []).some(w => String(w.key).includes(item.id) || w.name === (part.name || item.name)) ? null : 'it cannot shoot the weapon'
    case 'stat': {
      if (item.army === 'fixed' || part.delta == null) return rec.stats?.[part.stat] != null ? null : `${part.stat} not recorded`
      const was = bare.models[0].profile[part.stat]; const now = u.models[0].profile[part.stat]
      if (typeof was !== 'number') return null
      const want = Math.max(0, Math.min(10, was + part.delta))
      return (part.delta > 0 ? now >= want : now <= want) ? null : `${part.stat} ${was} -> ${now}, expected ${want}`
    }
    case 'bound-spell': {
      const mine = boundSpellsOf(u).find(b => b.item === item.id)
      if (!mine) return 'no Bound spell offered'
      if (part.custom && !spellById(mine.slug)) return null
      return spellById(mine.slug) ? null : `its spell "${mine.slug}" does not exist`
    }
    case 'activate': return rec.activate ? null : 'no Use button recorded'
    case 'magic-resistance': return hasRule(u, 'Magic Resistance') || rec.flags?.magicResistance ? null : 'no Magic Resistance'
    case 'flag': {
      if (itemFlag(u, part.flag) === undefined) return `the flag ${part.flag} is not on the model`
      return isRead(part.flag) || byId(item) ? null : `nothing in the game reads ${part.flag}`
    }
    default: {
      const flags = Object.keys(rec.flags || {})
      const dead = flags.filter(f => !isRead(f))
      return dead.length && !byId(item) ? `nothing in the game reads ${dead.join(', ')}` : null
    }
  }
}

for (const item of allItems()) {
  const real = parts(item.effect).filter(p => p.kind !== 'manual')
  if (!real.length) { test(`${item.id} — ${item.name}`, { todo: 'printed text only: not in the game yet' }, () => {}); continue }
  test(`${item.id} — ${item.name}`, t => {
    let army; let entry
    if (item.army === 'fixed') ({ army, entry } = ownerOf(item))
    else {
      army = item.army === 'common' ? 'empire' : item.army
      const standard = item.type === 'banner' || item.type === 'banner-runes'
      entry = standard ? armyEntries(army).find(e => (e.unitSize?.min || 1) >= 5 && tryField(army, e, [])) : heroOf(army)
    }
    if (!WAP_ARMIES[army] || !entry) return t.skip('no model in the army list to carry it')
    const u = tryField(army, entry, [item.id])
    const bare = tryField(army, entry, [])
    if (!u || !bare) return t.skip(`${entry.name} cannot be fielded on its own`)
    if (!(u.items || []).includes(item.id) && u.banner !== item.id && !(u.bannerRunes || []).includes(item.id)) return t.skip(`${entry.name} does not carry it`)
    world(u)
    // a character with two magic weapons fights with the first only: the second is not in the game yet
    if (real.some(p => p.kind === 'weapon') && (u.kit.melee || []).some(w => w.magic && w.itemId && w.itemId !== item.id)) return t.todo('he carries two magic weapons and the game only uses the first')
    const problems = real.map(p => check(p, u, bare, item)).filter(Boolean)
    assert.deepEqual(problems, [], problems.join('; '))
  })
}
