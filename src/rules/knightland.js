// The Kingdom of Knightland's own rules (Forces of Fantasy, Kingdom of Knightland; special-rules__*.md).

import { say } from './game.js'
import { rollDice } from './dice.js'
import { alive, isDead, distanceBetween } from './units.js'
import { commandRange } from './leadership.js'

// the battle being played (game.js createGame sets it): for the rules read where no game is passed (rulesOf, saveFor)
let current = null
export const setCurrentGame = g => { current = g }
export const currentGame = () => current

const has = (u, name) => [...(u?.special || [])].some(r => r === name || r.startsWith(name + ' ('))
// (in this order: a Vow bought as an option replaces the Knight's Vow the model starts with)
export const VOWS = ['The Grail Vow', 'The Questing Vow', "The Exile's Vow", "The Crusader's Vow", "The Knight's Vow"]
// (WAP Knightland units have their own Vow rules in armies/knightland.js; none of the known world ones below apply to them)
export const vowOf = u => u?.army === 'knightland' ? null : VOWS.find(v => has(u, v)) || null
export const isHandmaiden = u => has(u, 'Aura of the Lady') // Damsels, Prophetesses, Lady Élisse

// Rules a Vow gives (rulesOf, units.js):
// tow: special-rules__the-questing-vow.md — Stubborn; tow: special-rules__the-grail-vow.md — Immune to
// Psychology, Magical Attacks and Stubborn; tow: special-rules__the-exiles-vow.md — Stubborn and Veteran.
// tow: special-rules__aura-of-the-lady.md — a unit joined by a Handmaiden gains Magical Attacks.
export function bretonnianRules (u, joined = []) {
  const out = []
  const v = vowOf(u)
  if (v === 'The Questing Vow') out.push('Stubborn')
  if (v === 'The Grail Vow') out.push('Immune to Psychology', 'Magical Attacks', 'Stubborn')
  if (v === "The Exile's Vow") out.push('Stubborn', 'Veteran')
  // tow: special-rules__the-crusaders-vow.md — Veteran
  if (v === "The Crusader's Vow") out.push('Veteran')
  if (joined.some(c => !c.status?.removed && isHandmaiden(c))) out.push('Magical Attacks')
  // tow: weapons-of-war__blessed-triptych.md: a unit with a Blessed Triptych (its Grail Monk's) is Stubborn
  if (has(u, 'Blessed Triptych') && (u.models || []).some(m => m.role === 'monk' && m.wounds > 0)) out.push('Stubborn')
  if (antlered(u) || joined.some(c => !c.status?.removed && antlered(c))) out.push('Move Through Cover')
  return out
}

// tow: special-rules__the-questing-vow.md — re-roll any failed Fear, Panic or Terror test (leadership.js)
export const questingReroll = (u, kind) => ['fear', 'panic', 'terror'].includes(kind) && vowOf(u) === 'The Questing Vow'

// Panic from friends (shooting.js panicFromFriend): a Vow-holder does not test when a friendly Peasantry unit (an
// Exile also for Levies) is destroyed within 6" or flees through it (the-knights-vow.md, the-questing-vow.md,
// the-grail-vow.md, the-exiles-vow.md)
export function vowIgnoresPanic (f, source) {
  const v = vowOf(f)
  if (!v || !source) return false
  if (has(source, 'Peasantry')) return true
  return v === "The Exile's Vow" && has(source, 'Levies')
}

// Joining (joining.js canJoin). Returns a reason it may not, or null.
// tow: special-rules__peasantry.md — a Peasantry character joins only a Peasantry unit.
// tow: special-rules__the-knights-vow.md / the-questing-vow.md / the-grail-vow.md — who may join whom.
// tow: magic-item__virtue-of-empathy.md — a Duke, Baron or Paladin with it may join a Peasantry unit.
export function bretonnianJoinProblem (c, host) {
  const cv = vowOf(c); const hv = vowOf(host)
  const empathy = (c.items || []).includes('virtue-of-empathy')
  if (has(c, 'Peasantry') && !has(host, 'Peasantry')) return `${c.name} is of the Peasantry: it joins only a Peasantry unit`
  if (cv && cv !== "The Exile's Vow" && has(host, 'Peasantry') && !empathy) return `${c.name} has ${cv}: it cannot join a Peasantry unit`
  if ((hv === "The Knight's Vow" || hv === "The Crusader's Vow") && has(c, 'Peasantry')) return `${host.name} have the Knight's Vow: no Peasantry character joins them`
  if (hv === 'The Questing Vow' && (cv === "The Knight's Vow" || has(c, 'Peasantry'))) return `${host.name} have the Questing Vow: no character with the Knight's Vow or of the Peasantry joins them`
  if (hv === 'The Grail Vow' && cv !== 'The Grail Vow' && !isHandmaiden(c)) return `${host.name} have the Grail Vow: only a Grail Vow character or a Handmaiden of the Lady joins them`
  return null
}

// tow: special-rules__peasantry.md — within 6" of a friendly, not-fleeing model with the Knight's, Questing or
// Grail Vow, a Peasantry unit may use its Leadership (leadership.js)
export function peasantLeader (game, u) {
  if (!has(u, 'Peasantry')) return null
  let best = null
  for (const k of game.units) {
    if (k.side !== u.side || !k.placed || k.status.removed || isDead(k) || k.status.fleeing || k === u) continue
    if (!["The Knight's Vow", 'The Questing Vow', 'The Grail Vow'].includes(vowOf(k))) continue // (the Peasantry page names these three)
    if (distanceBetween(k, u) > 6) continue
    const ld = Math.max(0, ...alive(k).map(m => m.profile.Ld ?? 0))
    if (!best || ld > best.value) best = { value: ld, from: `${k.name}'s Leadership ${ld} (Peasantry)` }
  }
  return best
}

// tow: special-rules__blessings-of-the-lady.md — instead of the roll-off for the first turn the army may pray; its
// opponent then counts as having won the roll-off, and every model with the rule has a 6+ Ward save (5+ against
// Strength 5 or more). Grail Vow models always have it, and need no prayer (the-grail-vow.md); so does a model
// with the Virtue of Purity, which always has a 5+ Ward (magic-item__virtue-of-purity.md). Lost by a model or unit
// that flees (not falling back in good order) and a character that refuses a challenge.
export const canPray = (game, side) => game.units.some(u => u.side === side && has(u, 'Blessings of the Lady') && !u.status.removed) && !game.sides.every(s => s.army === 'kingdom-of-knightland')
export function pray (game, side) {
  game.blessed = { ...(game.blessed || {}), [side]: true }
  say(game, 'good', `${game.sides[side].name} kneels and prays for the Blessings of the Lady: its knights have a 6+ Ward save (5+ against Strength 5 or more). ${game.sides[1 - side].name} counts as having won the roll-off.`)
}
export function blessingWard (game, u, strength) {
  if (u.status?.blessingLost) return null
  const purity = (u.items || []).includes('virtue-of-purity')
  const grail = vowOf(u) === 'The Grail Vow'
  // (a unit with a Grail Reliquae always has it, WAP Knightland p.26: rules/gearUnits.js)
  if (!purity && !grail && !u.upgradeFlags?.alwaysBlessed && !(has(u, 'Blessings of the Lady') && game?.blessed?.[u.side])) return null
  const v = purity ? 5 : (strength ?? 0) >= 5 ? 5 : 6
  return { value: v, source: 'the Blessings of the Lady' }
}
export function loseBlessing (game, u, why) {
  // (WAP Knightland p.3: the Blessing is lost by fleeing or refusing a challenge; armies/knightland.js reads status.blessingLost)
  if (u.status.blessingLost || !(has(u, 'Blessings of the Lady') || has(u, 'Blessing of the Lady') || vowOf(u) === 'The Grail Vow')) return
  u.status.blessingLost = true
  say(game, 'bad', `${u.name} ${why}: it loses the Blessings of the Lady.`)
}

// tow: special-rules__grail-reliquae.md — within 12" of a friendly, not-fleeing Grail Vow model, its unit is Immune to
// Psychology and Unbreakable (rulesOf). It counts as a standard bearer and a musician, and loses no Wounds while any
// Battle Pilgrim remains (damage.js casualtyOrder).
export function reliquaeRules (game, u) {
  const r = u.models.find(m => m.role === 'reliquae' && m.wounds > 0)
  if (!r || !game) return []
  const near = game.units.some(k => k.side === u.side && k.placed && !k.status.removed && !isDead(k) && !k.status.fleeing && vowOf(k) === 'The Grail Vow' && (k === u || distanceBetween(k, u) <= 12))
  return near ? ['Immune to Psychology', 'Unbreakable'] : []
}

// tow: special-rules__beguiling-aura.md — an enemy model must pass a Leadership test before rolling To Hit against
// the model in the Combat phase; failed, only natural 6s hit (combat.js strike)
// (WAP Rulebook p.3: a Leadership test passes on 2D6 at or under the value; no automatic pass on a double 1 or fail on a double 6)
export function beguiled (game, a, what = 'a Beguiling Aura') {
  const ld = Math.max(0, ...alive(a).map(m => m.profile.Ld ?? 0), ...(a.crew || []).map(c => c.profile.Ld ?? 0))
  const d = rollDice(game.rng, 2)
  const passed = ld > 0 && d[0] + d[1] <= ld
  say(game, 'roll', `${a.name} — Leadership test before striking ${what}: ${d.join('+')} = ${d[0] + d[1]}, needs ${ld} or less — ${passed ? 'passed' : 'FAILED, only natural 6s hit'}.`)
  return !passed
}

// tow: special-rules__the-wyrm-slayer.md — Sir Cecil, slaying a monstrous infantry, monstrous cavalry, monstrous
// creature or behemoth model in combat, gains Terror for the rest of the game
export function wyrmSlain (game, a, b) {
  if (!has(a, 'The Wyrm Slayer') || a.special.has('Terror')) return
  if (!/Monstrous Infantry|Monstrous Cavalry|Monstrous Creature|Behemoth/.test((b.troopType || []).join(' '))) return
  a.special.add('Terror')
  say(game, 'good', `${a.name} has slain a monstrous foe: the Wyrm Slayer now causes Terror.`)
}

// tow: magic-item__chalice-of-southmarch.md — an enemy character within the bearer's Command range, testing Leadership
// to use a special rule or magic item: -2 Leadership (to a minimum of 2). Returns the Leadership to test.
export function chaliceLd (game, c, ld) {
  const near = game.units.some(o => o.side !== c.side && o.placed && !o.status.removed && !isDead(o) && (o.items || []).includes('chalice-of-southmarch') && distanceBetween(o, c) <= commandRange(o))
  if (!near) return ld
  say(game, '', `The Chalice of Southmarch: ${c.name} tests at -2 Leadership.`)
  return Math.max(2, ld - 2)
}

// tow: magic-item__antlers-of-the-great-hunt.md — mounted on a (Barded) Warhorse, its wearer and any unit it joins
// have Move Through Cover
export const antlered = c => (c.items || []).includes('antlers-of-the-great-hunt') && /warhorse/i.test(c.mountChoice || c.mount?.name || '')

export const peasantsDuty = u => has(u, "Peasant's Duty") || (u.joined || []).some(c => !c.status?.removed && has(c, "Peasant's Duty"))
// tow: special-rules__peasants-duty.md — friendly Levies within the (not fleeing) Sergeant's Command range re-roll a failed Panic test
export const levyReroll = (game, u) => has(u, 'Levies') && game.units.some(c => c.side === u.side && c.placed && !c.status.removed && !isDead(c) && !c.status.fleeing && has(c, "Peasant's Duty") && distanceBetween(c, u) <= commandRange(c))
