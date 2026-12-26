import { bombTargets, dropBomb } from './gearUnits.js'
import { runGearUse } from './gearMagic.js'
// Magic items used in the Command sub-phase of their bearer's turn (single use unless noted).
//
// tow: magic-items__enchanted-items.md: a model can only consume a single potion (of any type) per
//   Command phase.
// tow: magic-item__healing-potion.md: recovers D3 lost Wounds.
// tow: magic-item__potion-of-strength.md / potion-of-toughness.md / potion-of-speed.md /
//   potion-of-fervour.md: +D3 Strength / Toughness / Initiative / Attacks until the end of that turn
//   (to a maximum of 10).
// tow: magic-item__potion-of-foolhardiness.md: Immune to Psychology until the end of that turn.
// tow: magic-item__elixir-of-power.md: +1 Strength, Attacks and Initiative until the next Start of
//   Turn sub-phase; then it loses a single Wound (no Regeneration).
// tow: magic-item__big-boss-at.md: (not single use) not engaged, a Leadership test on its own
//   Leadership: passed, it and any unit it has joined are Unbreakable until the next Start of Turn.
// tow: magic-item__fungus-wine.md: Night Goblin characters; not engaged, a Leadership test on its own
//   Leadership: passed, it and any unit it has joined are Immune to Psychology until the next Start
//   of Turn.

import { chaliceLd } from './knightland.js'
import { arcaneCommandItems, useArcaneCommand, ARCANE_COMMAND } from './arcane.js'
import { onTable } from './game.js'
import { distanceBetween, isDead } from './units.js'
import { commandRange, leadershipTest } from './leadership.js'
import { removeUnit } from './damage.js'
import { say } from './game.js'
import { d3, d6 } from './dice.js'
import { testLeadership } from './dice.js'
import { addEffect, statModFor } from './spells.js'
import { spendItem, itemName, itemLeft, EFFECTS as ITEM_EFFECTS } from './items.js'
import { hostOf } from './joining.js'
import { rollItemTable } from './itemTables.js'
import { applyWounds } from './damage.js'

const POTIONS = {
  'healing-potion': { heal: true },
  'potion-of-strength': { stat: 'S' },
  'potion-of-toughness': { stat: 'T' },
  'potion-of-speed': { stat: 'I' },
  'potion-of-fervour': { stat: 'A' },
  'potion-of-foolhardiness': { rules: ['Immune to Psychology'] },
  'elixir-of-power': { elixir: true }
}
// tow: magic-item__taskmasters-scourge.md: (not single use) a Leadership test on its own Leadership: passed, it and its
// unit +D3 Movement (to 10) until the next Start of Turn
const TESTED = { 'big-boss-at': { rules: ['Unbreakable'], reusable: true }, 'fungus-wine': { rules: ['Immune to Psychology'] }, 'taskmasters-scourge': { moveD3: true, rules: [], reusable: true } }
// the Beastmen's single-use Command items (magic-item__dark-heart.md, chalice-of-dark-rain.md, stone-of-spite.md;
// banner-of-the-warped-moon.md is tested on its bearer's own Leadership: TESTED below)
const BEAST_ONCE = ['dark-heart', 'chalice-of-dark-rain', 'stone-of-spite', 'hellheart']
TESTED['banner-of-the-warped-moon'] = { grounded: true, rules: [] }
export const COMMAND_ITEMS = [...Object.keys(POTIONS), ...Object.keys(TESTED), 'periapt-of-soul-exchange', ...BEAST_ONCE]

const turnKey = game => `${game.round}:${game.active}`
// granted rules are counted, so one effect ending does not take away a rule another still gives
const grant = (u, rules) => {
  u._grants = u._grants || {}
  const fresh = rules.filter(r => !u.special.has(r) || u._grants[r])
  for (const r of fresh) { u._grants[r] = (u._grants[r] || 0) + 1; u.special.add(r) }
  return () => { for (const r of fresh) { u._grants[r]--; if (!u._grants[r]) u.special.delete(r) } }
}
const bump = (u, stat, d) => {
  const applied = []
  for (const m of u.models) { const was = m.profile[stat]; if (typeof was !== 'number') continue; m.profile = { ...m.profile, [stat]: Math.min(10, was + d) }; applied.push([m, m.profile[stat] - was]) }
  return () => { for (const [m, x] of applied) m.profile = { ...m.profile, [stat]: m.profile[stat] - x } }
}

// ---- WAP items their player uses at a chosen moment (data/wap/effectHelpers.js use(): an effect record's `activate`) ----
// "One use only, at the start of a turn / phase / Close Combat phase / Magic phase" (the special characters' potions,
// horns, drums and draughts, WAP army books). Offered as a "Use ..." button when its moment has come.
const ACTIVE = id => ITEM_EFFECTS[id]?.activate
function activateNow (game, u, a) {
  const engaged = !!(u.status.engaged || hostOf(game, u)?.status.engaged)
  const own = u.side === game.active
  if (a.when === 'turn') return own && game.sub === 'start'
  if (a.when === 'any-turn') return game.sub === 'start' // "at the start of any turn": its own or the enemy's
  if (a.when === 'enemy-turn') return !own && game.sub === 'start'
  if (a.when === 'enemy-shoot') return !own && game.sub === 'shoot' // ("at the beginning of any enemy Shooting phase": the Sunburst Standard) // "at the start of any enemy turn" (the Thunderhorn)
  if (a.when === 'magic') return own && game.sub === 'magic'
  if (a.when === 'shoot') return own && game.sub === 'shoot'
  if (a.when === 'move') return own && game.sub === 'remaining' && !u.status.moved && !u.status.charged && !u.status.fleeing
  if (a.when === 'lost-combat') return game.sub === 'start' && u.status.lostRound != null && engaged
  if (a.when === 'enemy-magic') return !own && game.sub === 'magic' // ("at the start of the enemy Magic phase": Fay Enchantress's Mirror)
  if (a.when === 'combat') return game.sub === 'fight' && engaged
  // "at the start of any phase": the Start of Turn, the Magic, Shooting and Combat phases, either player's turn
  if (a.when === 'phase') return ['start', 'magic', 'shoot', 'fight'].includes(game.sub)
  return false
}
//   target 'friend'      a friendly unit within `range`" of the bearer (its own unit included)
//   target 'hurtCharacter' a friendly character within `range`" that has lost a Wound; the bearer only when no other is
const targetsOf = (game, u, a) => {
  const at = hostOf(game, u) || u
  const near = o => o.placed && !o.status.removed && !isDead(o) && o.side === u.side && (o === u || o === at || distanceBetween(at, hostOf(game, o) || o) <= (a.range || 12))
  if (a.target === 'friend') return onTable(game).filter(near)
  if (a.target === 'enemyUnengaged') return onTable(game).filter(o => o.side !== u.side && !o.status.engaged && distanceBetween(at, o) <= (a.range || 12))
  if (a.target === 'enemyWizard') return game.units.filter(o => o.side !== u.side && o.placed && !o.status.removed && !isDead(o) && (o.wizard?.level || 0) > 0) // ("any enemy Wizard on the battlefield")
  if (a.target === 'hurtCharacter') {
    const hurt = game.units.filter(o => near(o) && (o.troopType || []).includes('Character') && o.models.some(m => m.wounds > 0 && m.wounds < (m.startW || m.profile?.W || 1)))
    const others = hurt.filter(o => o !== u)
    return others.length ? others : hurt
  }
  return []
}
export function activatedItems (game, u) {
  if (u.status.removed || !u.placed) return []
  const out = []
  for (const o of bombTargets(game, u)) out.push({ id: `skybomb@${o.id}`, name: `Drop a Sky Bomb on ${o.name}`, why: null })
  for (const id of [...new Set(u.items || [])]) {
    const a0 = ACTIVE(id)
    if (!a0) continue
    // (an item with a choice of powers, `options`: one button each, each checked as merged with the item — the Dolorous
    // Blade, Da Skull Smasha)
    let each = a0.options?.length ? a0.options.map((o, k) => [`${id}#${k}`, `${itemName(id)}: ${o.label}`, { ...a0, ...o, options: null }]) : [[id, itemName(id), a0]]
    // (an item used on ONE unit its player picks, `target`: one button for each unit it may be used on — the Samisen of
    // Oracular Vision, WAP Nippon p.44; the Star of Evergrove, WAP High Elves p.38)
    if (a0.target) each = each.flatMap(([bid, name, a]) => targetsOf(game, u, a).map(o => [`${bid}@${o.id}`, `${name} on ${o.name}`, a]))
    for (const [bid, name, a] of each) {
      if (!activateNow(game, u, a)) continue
      if (a.oncePerGame && u.status.usedGame?.[id]) continue // (a once-a-game power of an item kept for its other powers)
      if (itemLeft(u, id) <= 0) continue // (spent: a one-use item used, or a reusable one used up — the Chalice of Potions on a 6)
      let why = null
      if (a.reusable && u.status.usedTurn?.[id] === turnKey(game)) why = 'already used this turn'
      if (a.heal && !a.target && !u.models.some(m => m.wounds > 0 && m.wounds < (m.startW || m.profile?.W || 1))) why = 'it has lost no Wounds'
      out.push({ id: bid, name, why })
    }
  }
  return out
}
const rollAmount = (game, v) => {
  if (typeof v === 'number') return { n: v, text: String(v) }
  const m = String(v).match(/^D(\d)$/i)
  if (!m) return { n: Number(v) || 0, text: String(v) }
  const n = m[1] === '3' ? d3(game.rng) : d6(game.rng)
  return { n, text: `${v} = ${n}` }
}
// INCREASE a characteristic to a value for a while (Loremage Prince's Potion of Inner Strength, WAP High Elves p.36: "increase his
// Weapon Skill and Initiative to 6, and Strength, Toughness and Attacks to 3": never lowers one already higher). Kept as a
// delta, as statModFor's, so it undoes cleanly whatever else changed the characteristic in between
const setTo = (u, stat, v) => {
  const applied = []
  for (const m of [...u.models, ...(u.mount ? [u.mount] : []), ...(u.crew || [])]) { const was = m.profile?.[stat]; if (typeof was !== 'number' || was >= v) continue; m.profile = { ...m.profile, [stat]: v }; applied.push([m, v - was]) }
  return () => { for (const [m, d] of applied) m.profile = { ...m.profile, [stat]: m.profile[stat] - d } }
}
export function useActivated (game, u, id0) {
  const [idk, tid] = String(id0).split('@')
  const [id, k] = idk.split('#')
  const a0 = ACTIVE(id)
  const a = a0 && k != null && a0.options?.[Number(k)] ? { ...a0, ...a0.options[Number(k)], options: null } : a0
  const c = activatedItems(game, u).find(x => x.id === id0)
  if (!a || !c) return { ok: false, reason: 'it cannot use that now' }
  if (c.why) return { ok: false, reason: c.why }
  if (a.power && !game.magic) return { ok: false, reason: 'the Magic phase has not started' }
  // (oncePerGame: used once, the item kept for its other powers — Aladora's Necklace keeps its Ward save)
  if (a.oncePerGame) u.status.usedGame = { ...(u.status.usedGame || {}), [id]: true }; else if (a.reusable) u.status.usedTurn = { ...(u.status.usedTurn || {}), [id]: turnKey(game) }; else spendItem(u, id)
  const host = hostOf(game, u)
  // who it reaches: the bearer; with unit, the unit it joined and that unit's other characters; with radius, friendly units within
  let who = [u]
  if (a.target) who = [game.units.find(o => o.id === tid || String(o.id) === tid)].filter(Boolean)
  if (a.unit && host) who = [u, host, ...(host.joined || []).filter(x => x !== u)]
  if (a.radius) for (const o of onTable(game)) if (o.side === u.side && !who.includes(o) && distanceBetween(host || u, o) <= a.radius) who.push(o)
  // (onlyArmy: the units of one army book only — "friendly High Elf units", "friendly Hobgoblin units")
  if (a.onlyArmy) who = who.filter(x => x === u || x.army === a.onlyArmy)
  // (an item with its own effect: rules/gearMagic.js)
  if (a.do) { runGearUse(game, u, id, a.do); return { ok: true } }
  const until = a.last === 'next' ? 'nextStartOfTurn' : a.last === 'combat' ? 'combat' : 'endOfTurn'
  const bits = []
  const reverts = []
  for (const [st, v] of Object.entries(a.stats || {})) {
    const r = rollAmount(game, v)
    // (spells.js: rider, mount and crew alike, a delta undone; noMount: the item's text leaves the mount out)
    for (const x of who) reverts.push(statModFor(game, a.noMount ? { ...x, mount: null } : x, [st], r.n))
    bits.push(`+${r.text} ${st}`)
  }
  for (const [st, v] of Object.entries(a.set || {})) { const was = u.models[0]?.profile?.[st]; for (const x of who) reverts.push(setTo(x, st, v)); bits.push(typeof was === 'number' && was >= v ? `${st} stays ${was} (already ${v} or more)` : `${st} raised to ${v}`) }
  if (a.rules?.length) { for (const x of who) reverts.push(grant(x, a.rules)); bits.push(a.rules.join(', ')) }
  // (flags: item flags put on each unit reached for the while — the War Horn of Huntsfather's rerollCharge, WAP Wood Elves p.45;
  // the Dragonhorn's rerollRally and rerollPanic, WAP High Elves p.42; the Horn of the Steppe's combatResult, WAP Hobgoblins p.26)
  if (a.flags) {
    for (const x of who) {
      const was = { ...(x.status.tempFlags || {}) }
      x.status.tempFlags = { ...was, ...Object.fromEntries(Object.entries(a.flags).map(([f, v]) => [f, { value: v, from: itemName(id) }])) }
      reverts.push(() => { const now = { ...(x.status.tempFlags || {}) }; for (const f of Object.keys(a.flags)) { if (was[f]) now[f] = was[f]; else delete now[f] } x.status.tempFlags = now })
    }
    bits.push(a.flagsText || Object.keys(a.flags).join(', '))
  }
  // (mods: a To Hit bonus in close combat only, `toHitCombat`, read by combat.js as the spells' modifiers are: damage.js spellMod)
  for (const [mod, d] of Object.entries(a.mods || {})) { for (const x of who) addEffect(game, { kind: 'mod', mod, delta: d, unitId: x.id, side: u.side, until, say: `${x.name}: ${itemName(id)} wears off.` }); bits.push(`${d > 0 ? '+' : ''}${d} To Hit in close combat`) }
  if (reverts.length) addEffect(game, { kind: 'activated', side: u.side, unitId: u.id, until, revert: () => [...reverts].reverse().forEach(f => f()), say: `${u.name}'s ${itemName(id)} wears off.` })
  if (a.heal) {
    const r = rollAmount(game, a.heal)
    const m = (a.target ? who[0] || u : u).models.find(x => x.wounds > 0 && x.wounds < (x.startW || x.profile?.W || 1))
    const got = m ? Math.min(r.n, (m.startW || m.profile?.W || 1) - m.wounds) : 0
    if (m) m.wounds += got
    bits.push(`${r.text} Wounds back: ${got} recovered`)
  }
  // (vsWizardDispel: +N to the bearer's dispels against the chosen enemy Wizard this turn — Fay Enchantress's Mirror, WAP Knightland p.40;
  // magic.js tryDispel reads it)
  if (a.vsWizardDispel && who[0]) { u.status.mirror = { key: turnKey(game), id: who[0].id, bonus: a.vsWizardDispel }; bits.push(`+${a.vsWizardDispel} to dispel ${who[0].name}'s spells this turn`); who = [] }
  // (banTest: the chosen enemy unit takes a Psychology (Leadership) test; failed, it cannot move voluntarily, cast or shoot
  // until the start of the bearer's next turn — the Guqin of Everlasting Repose, WAP Cathay p.48)
  if (a.banTest && who[0]) {
    const t = who[0]; const lt = leadershipTest(game, t, { label: `${t.name} — Psychology test (${itemName(id)})` }); say(game, 'roll', lt.text)
    if (!lt.passed) { t.status.itemBan = { move: true, cast: true, shoot: true, from: itemName(id) }; addEffect(game, { kind: 'itemBan', side: u.side, unitId: t.id, until: 'nextStartOfTurn', revert: () => { t.status.itemBan = null } }); bits.push(`${t.name} cannot move voluntarily, cast or shoot until the start of your next turn`) } else bits.push(`${t.name} passes`)
    who = []
  }
  // (chargeTest: enemy units within `radius`" must pass a Leadership test to declare charges this turn — the Thunderhorn, WAP
  // Dwarfs p.42, blown at the start of an enemy turn; charge.js declareCharge tests them)
  if (a.chargeTest) { const at = hostOf(game, u) || u; const foes = onTable(game).filter(o => o.side !== u.side && distanceBetween(at, o) <= a.chargeTest); for (const o of foes) { o.status.chargeLdTest = turnKey(game); o.status.chargeLdFrom = itemName(id) } bits.push(`enemy units within ${a.chargeTest}" must pass a Leadership test to declare charges this turn (${foes.map(o => o.name).join(', ') || 'none'})`) }
  // (table: a table of its own rolled on use — the Malfunctioning Leystone, itemTables.js)
  if (a.table) { rollItemTable(game, u, a.table); return { ok: true } }
  if (a.power && game.magic) { const r = rollAmount(game, a.power); game.magic.power += r.n; bits.push(`+${r.text} Power dice (pool ${game.magic.power})`) }
  const reach = a.target && who.length ? ` on ${who.map(x => x.name).join(', ')}` : who.length > 1 ? ` (${who.map(x => x.name).join(', ')})` : ''
  say(game, 'roll', `${u.name} uses ${itemName(id)}${a.reusable ? '' : ' (one use only)'}: ${bits.join('; ')}${reach}${reverts.length ? (until === 'endOfTurn' ? ', until the end of the turn' : until === 'combat' ? ', for the rest of the combat' : ', until its next turn') : ''}.`)
  return { ok: true }
}

// The items this unit (a character) may use now, with the reason any cannot be.
export function commandItems (game, u) {
  const wap = activatedItems(game, u)
  if (game.sub !== 'start' || u.side !== game.active || u.status.removed || !u.placed) return wap
  const out = [...wap]
  for (const id of [...new Set(u.items || [])]) {
    if (!COMMAND_ITEMS.includes(id) || (itemLeft(u, id) <= 0 && !TESTED[id]?.reusable)) continue
    let why = null
    if (POTIONS[id] && u.status.potionTurn === turnKey(game)) why = 'one potion a Command phase'
    if (TESTED[id] && (u.status.engaged || hostOf(game, u)?.status.engaged)) why = 'not while engaged in combat'
    if (id === 'fungus-wine' && !hostOf(game, u)) why = 'it is shared out to a unit the character has joined'
    if (TESTED[id]?.reusable && u.status.usedTurn?.[id] === turnKey(game)) why = 'already used this turn'
    if (id === 'periapt-of-soul-exchange' && !periaptUnits(game, u).length) why = 'no friendly unit within its Command range'
    if (id === 'periapt-of-soul-exchange' && !u.models.some(m => m.wounds > 0 && m.wounds < (m.startW || 1))) why = 'it has lost no Wounds'
    if ((id === 'healing-potion' || id === 'dark-heart') && !u.models.some(m => m.wounds > 0 && m.wounds < (m.startW || 1))) why = 'it has lost no Wounds'
    if ((id === 'chalice-of-dark-rain' || id === 'stone-of-spite' || id === 'banner-of-the-warped-moon') && (u.status.engaged || hostOf(game, u)?.status.engaged)) why = 'not while engaged in combat'
    out.push({ id, name: itemName(id), why })
  }
  // the Staff of Quietude and the Arch-Lightning Rod (arcane.js)
  out.push(...arcaneCommandItems(game, u))
  return out
}

// magic-item__periapt-of-soul-exchange.md: the friendly units within the bearer's Command range (its own among them)
export function periaptUnits (game, u) {
  const from = hostOf(game, u) || u
  return onTable(game).filter(o => o.side === u.side && o !== u && !o.status.fanatic && (o === from || distanceBetween(from, o) <= commandRange(u)))
}
// `target`: for the Periapt, the friendly unit whose models are given up (its player's choice)
export function useCommandItem (game, u, id, { target = null } = {}) {
  if (String(id).startsWith('skybomb@')) {
    const t = bombTargets(game, u).find(o => `skybomb@${o.id}` === id)
    if (!t) return { ok: false, reason: 'it cannot drop a bomb on that now' }
    dropBomb(game, u, t)
    return { ok: true }
  }
  if (ACTIVE(String(id).split('@')[0].split('#')[0])) return useActivated(game, u, id)
  const c = commandItems(game, u).find(x => x.id === id)
  if (!c) return { ok: false, reason: 'it cannot use that now' }
  if (c.why) return { ok: false, reason: c.why }
  if (ARCANE_COMMAND.includes(id)) return useArcaneCommand(game, u, id)
  // "Single use. ... D3 friendly models within the bearer's Command range are removed from play as casualties
  // and the bearer recovers that many lost Wounds."
  if (id === 'periapt-of-soul-exchange') {
    const t = target || periaptUnits(game, u)[0]
    if (!periaptUnits(game, u).includes(t)) return { ok: false, reason: 'that unit is not within its Command range' }
    spendItem(u, id)
    const r = d3(game.rng)
    const before = t.models.filter(m => m.wounds > 0).length
    for (let k = 0; k < r; k++) { const m = [...t.models].reverse().find(x => x.wounds > 0 && x.role === 'rank') || t.models.find(x => x.wounds > 0); if (m) m.wounds = 0 }
    const gone = before - t.models.filter(m => m.wounds > 0).length
    if (isDead(t)) removeUnit(game, t, 'given to the Periapt of Soul Exchange')
    const m = u.models.find(x => x.wounds > 0)
    const got = m ? Math.min(gone, (m.startW || 1) - m.wounds) : 0
    if (m) m.wounds += got
    say(game, 'roll', `${u.name} uses the Periapt of Soul Exchange: D3 = ${r} — ${gone} model${gone === 1 ? '' : 's'} of ${t.name} removed as casualties; ${got} Wound${got === 1 ? '' : 's'} recovered.`)
    return { ok: true }
  }
  if (BEAST_ONCE.includes(id)) {
    spendItem(u, id)
    if (id === 'dark-heart') { const m = u.models.find(x => x.wounds > 0 && x.wounds < (x.startW || 1)); m.wounds += 1; say(game, 'good', `${u.name} devours a Dark Heart: one Wound recovered (${m.wounds} of ${m.startW}).`); return { ok: true } }
    if (id === 'chalice-of-dark-rain') { game.darkRain = { side: u.side }; addEffect(game, { kind: 'darkRain', side: u.side, until: 'nextStartOfTurn', revert: () => { game.darkRain = null }, say: 'The dark rain passes.' }); say(game, 'good', `${u.name} drinks from the Chalice of Dark Rain: enemy missile ranges are halved and enemy war machines cannot shoot until its next Start of Turn.`); return { ok: true } }
    // tow: magic-item__hellheart.md: it loses a Wound; until the next Start of Turn an enemy natural double miscasts
    if (id === 'hellheart') {
      applyWounds(game, u, 1, 'the Hellheart')
      game.hellheart = { ...(game.hellheart || {}), [u.side]: (game.hellheart?.[u.side] || 0) + 1 }
      addEffect(game, { kind: 'hellheart', side: u.side, until: 'nextStartOfTurn', revert: () => { game.hellheart[u.side] = Math.max(0, game.hellheart[u.side] - 1) }, say: 'The Hellheart is spent.' })
      say(game, 'good', `${u.name} bites into the Hellheart: until its next Start of Turn, any enemy Wizard rolling a natural double miscasts.`)
      return { ok: true }
    }
    game.stoneOfSpite = (game.stoneOfSpite || 0) + 1
    addEffect(game, { kind: 'stoneOfSpite', side: u.side, until: 'nextStartOfTurn', revert: () => { game.stoneOfSpite = Math.max(0, (game.stoneOfSpite || 0) - 1) }, say: 'The Stone of Spite fades: the Winds of Magic return.' })
    say(game, 'good', `${u.name} crushes the Stone of Spite: every Wizard is -2 to cast until its next Start of Turn.`)
    return { ok: true }
  }
  const P = POTIONS[id]
  if (P) {
    u.status.potionTurn = turnKey(game)
    spendItem(u, id)
    if (P.heal) {
      const r = d3(game.rng)
      const m = u.models.find(x => x.wounds > 0 && x.wounds < (x.startW || 1))
      if (!m) return { ok: false, reason: 'it has lost no Wounds' }
      const got = Math.min(r, (m.startW || 1) - m.wounds)
      m.wounds += got
      u.status.woundsTaken = Math.max(0, (u.status.woundsTaken || 0) - got)
      say(game, 'roll', `${u.name} drinks a Healing Potion: D3 = ${r} — ${got} Wound${got === 1 ? '' : 's'} recovered (${m.wounds} of ${m.startW || 1}).`)
    } else if (P.stat) {
      const r = d3(game.rng)
      const revert = bump(u, P.stat, r)
      addEffect(game, { kind: 'potion', side: u.side, unitId: u.id, until: 'endOfTurn', revert, say: `${u.name}'s ${itemName(id)} wears off.` })
      say(game, 'roll', `${u.name} drinks a ${itemName(id)}: D3 = ${r} — +${r} ${P.stat} until the end of the turn (now ${u.models[0].profile[P.stat]}).`)
    } else if (P.rules) {
      const revert = grant(u, P.rules)
      addEffect(game, { kind: 'potion', side: u.side, unitId: u.id, until: 'endOfTurn', revert, say: `${u.name}'s ${itemName(id)} wears off.` })
      say(game, '', `${u.name} drinks a ${itemName(id)}: Immune to Psychology until the end of the turn.`)
    } else if (P.elixir) {
      const reverts = ['S', 'A', 'I'].map(st => bump(u, st, 1))
      addEffect(game, {
        kind: 'potion', side: u.side, unitId: u.id, until: 'nextStartOfTurn',
        revert: () => {
          reverts.forEach(f => f())
          if (!u.status.removed) { say(game, 'bad', `The Elixir of Power wears off: ${u.name} loses a Wound (no Regeneration).`); applyWounds(game, u, 1, 'the Elixir of Power') }
        }
      })
      say(game, '', `${u.name} drinks the Elixir of Power: +1 Strength, Attacks and Initiative until its next Start of Turn.`)
    }
    return { ok: true }
  }
  const T = TESTED[id]
  if (T.reusable) { u.status.usedTurn = { ...(u.status.usedTurn || {}), [id]: turnKey(game) } } else spendItem(u, id)
  const ld = chaliceLd(game, u, Math.max(...u.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0)))
  const t = testLeadership(game.rng, ld)
  const host = hostOf(game, u)
  say(game, 'roll', `${u.name} uses ${itemName(id)}: Leadership test on its own Leadership ${ld}: ${t.dice.join('+')}=${t.total} — ${t.passed ? 'PASSED' : 'FAILED'}.`)
  if (t.passed && T.grounded) {
    const enemies = game.units.filter(x => x.side !== u.side)
    for (const x of enemies) x.status.grounded = (x.status.grounded || 0) + 1 // (counted: two such effects end one at a time)
    addEffect(game, { kind: 'grounded', side: u.side, until: 'nextStartOfTurn', revert: () => { for (const x of enemies) x.status.grounded = Math.max(0, (x.status.grounded || 0) - 1) }, say: 'The Warped Moon sets: enemy fliers may Fly again.' })
    say(game, 'good', `The Banner of the Warped Moon: no enemy unit may Fly until ${u.name}'s next Start of Turn.`)
    return { ok: true }
  }
  if (t.passed && T.moveD3) {
    const r = d3(game.rng)
    const reverts = [u, ...(host ? [host] : [])].map(x => bump(x, 'M', r))
    addEffect(game, { kind: 'potion', side: u.side, unitId: u.id, until: 'nextStartOfTurn', revert: () => reverts.forEach(f => f()), say: `The Taskmaster's Scourge: the extra Movement ends.` })
    say(game, 'good', `${u.name}${host ? ` and ${host.name}` : ''}: +${r} Movement (D3) until the next Start of Turn.`)
    return { ok: true }
  }
  if (t.passed) {
    const reverts = [u, ...(host ? [host] : [])].map(x => grant(x, T.rules))
    addEffect(game, { kind: 'potion', side: u.side, unitId: u.id, until: 'nextStartOfTurn', revert: () => reverts.forEach(f => f()), say: `${itemName(id)}: ${T.rules.join(', ')} ends.` })
    say(game, 'good', `${u.name}${host ? ` and ${host.name}` : ''}: ${T.rules.join(', ')} until the next Start of Turn.`)
  }
  return { ok: true }
}
