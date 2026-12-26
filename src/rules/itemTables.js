// ITEMS THAT ROLL ON A TABLE OF THEIR OWN (WAP army books). Each result is applied for a while through the engine's own
// pieces: rules granted (counted, as commandItems.js does), a close combat To Hit bonus ('toHitCombat', damage.js spellMod),
// item flags put on the unit (status.tempFlags, read by rules/items.js itemFlag and itemSum), close combat attack flags
// (status.tempAttackFlags, combat.js weaponFlags), missile weapon rules (status.tempShootRules, damage.js rangedWeaponsOf),
// characteristics (spells.js statModFor). Every roll is logged with the result.
//   treasureMap   Mydas' Treasure Map, WAP Dogs of War p.52: at the start of each of your turns, until the next
//   hismeBook     Hisme's Book of Sage Advice, WAP Halflings p.25: at the start of each of your turns (read: until the next)
//   leystone      the Malfunctioning Leystone, WAP O&G p.78: may be used at the start of any of your turns, until the next
//                 (commandItems.js: a "Use" button, `table: 'leystone'`)
//   quiver        the Trickster's Quiver, WAP Hobgoblins p.28: at the start of your Shooting phase, for that turn
import { say, onTable } from './game.js'
import { d6 } from './dice.js'
import { itemFlag, itemWith, itemName } from './items.js'
import { hostOf } from './joining.js'
import { distanceBetween, isDead } from './units.js'
import { addEffect, statModFor } from './spells.js'
import { applyWounds } from './damage.js'

const grantRule = (u, rules) => {
  u._grants = u._grants || {}
  const fresh = rules.filter(r => !u.special.has(r) || u._grants[r])
  for (const r of fresh) { u._grants[r] = (u._grants[r] || 0) + 1; u.special.add(r) }
  return () => { for (const r of fresh) { u._grants[r]--; if (!u._grants[r]) u.special.delete(r) } }
}
const putIn = (u, key, entries, from) => {
  const was = { ...(u.status[key] || {}) }
  u.status[key] = { ...was, ...Object.fromEntries(Object.entries(entries).map(([f, v]) => [f, key === 'tempFlags' ? { value: v, from } : v])) }
  return () => { const now = { ...(u.status[key] || {}) }; for (const f of Object.keys(entries)) { if (was[f] !== undefined) now[f] = was[f]; else delete now[f] } u.status[key] = now }
}
// apply one result to some units until `until` ('nextStartOfTurn' | 'endOfTurn'); returns nothing
function give (game, bearer, units, fx, until, from) {
  const reverts = []
  for (const x of units) {
    if (fx.rules) reverts.push(grantRule(x, fx.rules))
    if (fx.flags) reverts.push(putIn(x, 'tempFlags', fx.flags, from))
    if (fx.attackFlags) reverts.push(putIn(x, 'tempAttackFlags', fx.attackFlags, from))
    if (fx.shootRules) { const was = x.status.tempShootRules; x.status.tempShootRules = fx.shootRules; x.kit = null; reverts.push(() => { x.status.tempShootRules = was; x.kit = null }) }
    for (const [st, d] of Object.entries(fx.stats || {})) reverts.push(statModFor(game, x, [st], d))
    for (const [mod, d] of Object.entries(fx.mods || {})) addEffect(game, { kind: 'mod', mod, delta: d, unitId: x.id, side: bearer.side, until })
  }
  if (reverts.length) addEffect(game, { kind: 'itemTable', side: bearer.side, unitId: bearer.id, until, revert: () => [...reverts].reverse().forEach(f => f()) })
}
const friendsWithin = (game, u, r) => { const at = hostOf(game, u) || u; return onTable(game).filter(o => o.side === u.side && (o === at || distanceBetween(at, o) <= r)) }
const withUnit = (game, u) => { const h = hostOf(game, u); return h ? [h, ...(h.joined || [])] : [u] }

export function rollItemTable (game, u, table) {
  const r = d6(game.rng)
  const name = itemName(itemWith(u, 'itemTable')) || table
  const next = 'nextStartOfTurn'
  let text = ''
  if (table === 'treasureMap') {
    if (r <= 2) { const h = hostOf(game, u); const guards = h && /bodyguard/i.test(h.name) ? [h] : []; text = `Mydas' Bodyguards +1 To Hit in close combat until your next turn${guards.length ? '' : ' (he is with no Bodyguards: no effect)'}`; give(game, u, guards, { mods: { toHitCombat: 1 } }, next, name) } else if (r <= 4) { const us = friendsWithin(game, u, 12); text = `friendly units within 12" are Stubborn until your next turn (${us.map(x => x.name).join(', ')})`; give(game, u, us, { rules: ['Stubborn'] }, next, name) } else { const us = friendsWithin(game, u, 12); text = `friendly units within 12" +1 combat result until your next turn (${us.map(x => x.name).join(', ')})`; give(game, u, us, { flags: { combatResult: 1 } }, next, name) }
  } else if (table === 'hismeBook') {
    const us = withUnit(game, u)
    if (r <= 2) { text = 'his unit re-rolls 1s To Hit in close combat'; give(game, u, us, { attackFlags: { rerollHit1: true } }, next, name) } else if (r <= 4) { text = 'his unit re-rolls 1s To Wound in close combat'; give(game, u, us, { attackFlags: { rerollWound1: true } }, next, name) } else { text = 'his unit +1 combat result'; give(game, u, us, { flags: { combatResult: 1 } }, next, name) }
  } else if (table === 'leystone') {
    if (r === 1) { text = 'Glyph of Shyish: Troll King suffers 1 Wound, no saves'; say(game, 'roll', `${u.name}'s ${name}: D6 = ${r} — ${text}.`); applyWounds(game, u, 1, name); return r } else if (r === 2) { text = 'Glyph of Aqshy: Flaming Attacks and Multiple Wounds (D3) until your next turn'; give(game, u, [u], { rules: ['Flaming Attacks', 'Multiple Wounds (D3)'] }, next, name) } else if (r === 3) { text = 'Glyph of Beast: +1 Attack until your next turn'; give(game, u, [u], { stats: { A: 1 } }, next, name) } else if (r === 4) { text = 'Glyph of Light: +1 Leadership until your next turn'; give(game, u, [u], { stats: { Ld: 1 } }, next, name) } else if (r === 5) { text = 'Glyph of Ulgu: enemy shooting and close combat attacks -1 To Hit him until your next turn'; give(game, u, [u], { flags: { hitPenalty: 1, shootHitPenalty: 1 } }, next, name) } else { text = 'Glyph of Chamon: a 3+ armour save until your next turn'; give(game, u, [u], { flags: { armourSet: 3 } }, next, name) }
  } else if (table === 'chalice') {
    // the Chalice of Potions, WAP Knightland p.40: "roll a D3 (using a D6)" Power dice; a natural 6 and it is used no more
    const k = Math.ceil(r / 2)
    if (game.magic) game.magic.power += k
    text = `+${k} Power dice (pool ${game.magic?.power ?? '-'})${r === 6 ? '; a natural 6: the Chalice cannot be used again' : ''}`
    if (r === 6) { const id = itemWith(u, 'itemTable'); if (id) u.status.spentItems = [...(u.status.spentItems || []), id] }
  } else if (table === 'quiver') {
    const rules = [null, 'Flaming Attacks', 'Armour Piercing (1)', 'Poisoned Attacks', 'Multiple Wounds (D3)', 'Lightning Attacks', 'Ice Attacks'][r]
    const arrow = [null, 'Flame Arrows', 'Bodkin Arrows', 'Poisoned Arrows', 'Burst Arrows', 'Storm Arrows', 'Frost Arrows'][r]
    text = `${arrow}: all his shots have ${rules} this turn`
    give(game, u, [u], { shootRules: [rules] }, 'endOfTurn', name)
  }
  say(game, 'roll', `${u.name}'s ${name}: D6 = ${r} — ${text}.`)
  return r
}

// the tables rolled by themselves: at the start of the turn (treasureMap, hismeBook), at the start of the Shooting phase (quiver)
export function itemTablesAt (game, when) {
  for (const u of game.units.filter(u => u.side === game.active && u.placed && !u.status.removed && !isDead(u) && !u.status.fleeing)) {
    const t = itemFlag(u, 'itemTable', { personal: true })
    // (only the tables that roll by themselves: the Leystone and the Chalice are rolled when their player uses them)
    if (!['treasureMap', 'hismeBook', 'quiver'].includes(t)) continue
    if ((when === 'turn') === (t === 'quiver')) continue
    rollItemTable(game, u, t)
  }
}
