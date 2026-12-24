// Conditional magic-item bonuses (WAP army books: "Against Daemons ...", "When charging ...", "... Toughness 5 or greater").
// data/wap/items.js parseArmyEffect keeps the condition as { kind:'conditional', when, parts }; itemEffects.js turns it
// into effectOf(id).conditional = [{ when, sub }]; combat.js strikeInner asks applyItemConditions at attack time, so the
// bonus applies only to the attacks that meet the condition (the book pages are in each item's own `source`).
// when: { charging, firstRound, vsToughnessMin, vsToughnessMax, vsTags }.
import { EFFECTS } from './items.js'
import { rulesOf } from './units.js'

const stem = w => String(w).toLowerCase().trim().replace(/s$/, '')
// armies whose units are the thing a tag names (the target's own army id is not a word in its name)
const TAG_ARMIES = { undead: ['tomb-kings', 'vampire-counts'], vampire: ['vampire-counts'], daemon: ['daemons-of-chaos'], dwarf: ['dwarfs'], beastman: ['beastmen'], beastmen: ['beastmen'], goblin: ['orcs-goblins', 'hobgoblins'], orc: ['orcs-goblins'], elf: ['high-elves', 'dark-elves', 'wood-elves'] }

export function targetMatchesTag (target, tag) {
  const t = stem(tag)
  const hay = [target.name, target.category, ...(target.troopType || []), ...(() => { try { return rulesOf(target) || [] } catch { return [...(target.special || [])] } })()].filter(Boolean).join(' | ').toLowerCase()
  if (hay.includes(t)) return true
  return (TAG_ARMIES[t] || TAG_ARMIES[tag.toLowerCase()] || [t]).includes(target.army)
}

// ctx: { attacker, target, toughness, charged, firstRound }
export function conditionHolds (when, ctx) {
  if (when.charging && !ctx.charged) return false
  if (when.firstRound && !ctx.firstRound) return false
  if (when.vsToughnessMin != null && !(ctx.toughness >= when.vsToughnessMin)) return false
  // in close combat the attacker is in base contact with the target (WAP Rulebook, close combat)
  if (when.vsToughnessMax != null && !(ctx.toughness <= when.vsToughnessMax)) return false
  if (when.vsTags && !when.vsTags.some(tag => targetMatchesTag(ctx.target, tag))) return false
  return true
}

// Returns the attack group with every conditional part of its magic weapon that holds applied, and a list of
// what applied (for the log). Group fields: s (Strength), rules, attacks, wflags (flags the weapon reads).
export function applyItemConditions (game, a, b, g, toughness) {
  const conds = g.itemId && !g.isMount ? EFFECTS[g.itemId]?.conditional : null
  if (!conds?.length) return { g, applied: [] }
  const ctx = { attacker: a, target: b, toughness, charged: !!a.status?.charged, firstRound: (a.status?.roundsInCombat || 0) === 0 }
  const applied = []
  let out = g
  for (const c of conds) {
    if (!conditionHolds(c.when, ctx)) continue
    const sub = c.sub
    const dS = Number(String(sub.weapon?.S || '').match(/^S\+(\d+)$/)?.[1] || 0)
    const rules = (sub.weapon?.rules || []).filter(r => !(out.rules || []).includes(r))
    const ap = (sub.weapon?.rules || []).map(r => r.match(/^Armour Piercing \((\d)\)/)).find(Boolean)
    out = {
      ...out,
      s: (out.s ?? 3) + dS,
      ap: ap ? Math.min(out.ap ?? 0, -Number(ap[1])) : out.ap,
      rules: [...(out.rules || []), ...rules],
      attacks: (out.attacks ?? 1) + (sub.stats?.A || 0),
      wflags: { ...(out.wflags || EFFECTS[g.itemId]?.flags || {}), ...Object.fromEntries(Object.entries(sub.flags || {}).filter(([, v]) => v)) }
    }
    applied.push(c.text || 'conditional bonus')
  }
  return { g: out, applied }
}
