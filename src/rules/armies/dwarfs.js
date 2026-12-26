// Dwarf army rules (WAP Dwarfs, sources/text/dwarfs.txt). Reaches the engine only through the registry.
// Mechanical: Ancestral Grudge (hates), Starmetal Armour (save), Rune of Stone (save), Forgefire (rulesOf), Rune of Slayer Hold (rerollWound).
// Resolute: wired through the leadership hook (ctx.kind 'break'). Also here: Deathblow, Rune Lore, Strike the Runes, Beer Casks, Oath Stones, Underground Advance, Locus of Power.
// Runic items: rules/runicItems.js + roster.js; effects through itemEffects.js.
import { registerArmy } from './index.js'
import { WAP_ARMIES } from '../../data/wap/index.js'
import { itemFlag } from '../items.js'
import { say } from '../game.js'
import { d3, d6, rollDice, artilleryDie, scatterDie, testLeadership } from '../dice.js'
import { spellHits } from '../spells.js'
import { applyWounds } from '../damage.js'
import { statModFor } from '../spells.js'
import { regrow } from '../spellEffects.js'
import { distanceBetween, isDead } from '../units.js'

const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const tagsOf = u => WAP_ARMIES[u?.army]?.units?.find(e => e.id === u.entryId)?.troopTags || []

// WAP Dwarfs p.4 (Ancestral Grudge): Hatred against Orcs, Goblins and Ratmen.
export const grudgeTarget = foe => !!foe && (foe.army === 'orcs-goblins' || foe.army === 'ratmen' || tagsOf(foe).some(t => /^(Orc|Goblin|Ratmen)/.test(t)))
// WAP Dwarfs p.4 (Starmetal Armour): +1 to armour saves if wearing light, medium or heavy armour.
export const gromrilBonus = u => (has(u, 'Starmetal Armour') && u.armour && !/no armour/i.test(u.armour) ? 1 : 0)
// WAP Dwarfs p.7 (Rune of Stone): +1 to its wearer's armour save.
export const stoneBonus = u => (itemFlag(u, 'armourPlus1', { personal: true }) ? 1 : 0)


const key = g => `${g.round}:${g.active}`
const optText = u => (u?.options || []).map(o => (typeof o === 'string' ? o : o?.text || '')).join(' | ')
const mine = (g, side, f) => (g?.units || []).filter(u => u.side === side && u.army === 'dwarfs' && u.placed && live(u) && !u.status?.removed && f(u))
const isDwarf = u => u.army === 'dwarfs'
export const onAnvil = u => /Rune Anvil/i.test(optText(u)) || /Rune Anvil/i.test(u?.mountText || '') || !!u?.status?.anvil
export const hasOathstone = u => /Oath ?stone/i.test(optText(u)) || (u?.items || []).some(i => /oath-?stone/i.test(i))
const strikable = c => (has(c, 'Rune Lore') || has(c, 'Runelord')) && !c.status?.fleeing

// WAP Dwarfs p.3 (Resolute): in Break tests they count as having lost by 1 fewer = +1 Leadership for that test (to 10, see leadership.js).
export const resoluteBonus = (u, ctx) => (ctx?.kind === 'break' && has(u, 'Resolute') ? 1 : 0)

// WAP Dwarfs p.3 (Deathblow): a slain model makes ONE Attack back against the unit that killed it. WS/S from the unit's model.
export function deathblowStrike (game, u, ctx) {
  if (!has(u, 'Deathblow')) return 0
  const m = u.models.find(x => x.wounds > 0 && x.role === 'rank') || u.models[0]; const p = m?.profile || {}
  say(game, 'roll', `${u.name}: Deathblow (WAP Dwarfs p.3) - one Attack back against ${ctx.killer.name}.`)
  return ctx.strike({ label: `${u.name}, Deathblow`, n: 1, attacks: 1, ws: p.WS ?? 3, init: 10, s: p.S ?? 3, ap: 0, bane: null, rules: [], weapon: 'Deathblow' }) || 0
}

// Per-turn effects (runes, beers) live in u.status.dwarfBuff = { name, until } and drop at the start of the owner's next turn.
const clearBuffs = (game, side) => { for (const u of game.units) if (u.side === side && u.status?.dwarfBuff) { u.status.dwarfBuff.revert?.(); u.status.dwarfBuff = null } }
const buff = (u, name, extra = {}) => { u.status.dwarfBuff = { name, ...extra } }
const bname = u => u?.status?.dwarfBuff?.name

// WAP Dwarfs p.13 (Rune Lore): Leadership test on own unmodified Leadership; one rune per unit at a time.
export function strikeRune (game, c, rune) {
  const t = testLeadership(game.rng, c.models.find(m => m.wounds > 0)?.profile.Ld ?? 9)
  say(game, 'roll', `${c.name} strikes the Rune of ${rune}: Leadership test 2D6 ${t.dice.join('+')}=${t.total}, needs ${t.need} or less - ${t.passed ? 'STRUCK' : 'fails'}.`)
  if (!t.passed || c.status.dwarfBuff) return t.passed && false
  const targets = [c, ...(c.status.joinedTo ? [game.units.find(x => x.id === c.status.joinedTo || x === c.status.joinedTo)] : [])].filter(Boolean)
  const host = targets[targets.length - 1]
  if (rune === 'Wrath & Ruin') {
    for (const e of game.units.filter(o => o.side !== c.side && o.placed && !isDead(o) && !o.status.removed && o.status.engagedWith?.[host.id] !== undefined || (o.engagedWith && o.engagedWith[host.id]))) {
      const n = rollDice(game.rng, 2).reduce((a, b) => a + b, 0)
      say(game, 'roll', `Wrath & Ruin: ${n} Strength 4 hits on ${e.name} (2D6).`)
      spellHits(game, e, n, 4, 0, { label: 'Wrath & Ruin: ' })
    }
  } else for (const x of new Set(targets)) {
    const b = { rune }
    if (rune === 'Haste & Urgency') b.revert = statModFor(game, x, ['M'], 1)
    buff(x, rune, b)
  }
  return true
}
function autoRune (game, c) {
  const host = c.status.joinedTo ? game.units.find(x => x === c.status.joinedTo || x.id === c.status.joinedTo) || c : c
  const touching = game.units.some(o => o.side !== c.side && o.placed && !isDead(o) && o.engagedWith?.[host.id])
  return touching ? 'Wrath & Ruin' : 'Haste & Urgency'
}

// WAP Dwarfs p.18 (Strike the Runes): Ancestor Runes of an Rune Anvil's Runelord; Failed Rune table.
export function strikeAncestorRune (game, c, rune, target) {
  const ld = c.models.find(m => m.wounds > 0)?.profile.Ld ?? 9
  const t = testLeadership(game.rng, ld)
  say(game, 'roll', `${c.name} (Rune Anvil) strikes the Ancestor Rune of ${rune}: Leadership 2D6 ${t.dice.join('+')}=${t.total}, needs ${t.need} - ${t.passed ? 'STRUCK' : 'FAILS'}.`)
  if (!t.passed) {
    const r = d6(game.rng)
    say(game, 'bad', `Failed Rune table: D6 = ${r} - ${r === 1 ? 'the Rune Anvil, Runelord and Guards are removed' : r <= 3 ? 'no effect and no further runes this turn' : 'no effect'}.`)
    if (r === 1) { for (const m of c.models) m.wounds = 0; c.status.removed = true } else if (r <= 3) c.status.anvilSilenced = key(game)
    return { passed: false, roll: r }
  }
  if (rune === 'Minefather') buff(target, 'Ancestor Rune of Minefather')
  else if (rune === 'Hearthmother') { const n = d3(game.rng) + 1; const got = regrow(game, target, n); say(game, 'good', `Hearthmother: D3+1 = ${n} Wounds' worth of models return on ${target.name} (${got}).`) }
  else if (rune === 'Warfather') { const n = rollDice(game.rng, 2).reduce((a, b) => a + b, 0); say(game, 'roll', `Warfather: 2D6 = ${n} Strength 4 hits on ${target.name}.`); spellHits(game, target, n, 4, 0, { label: 'Warfather: ' }) }
  return { passed: true }
}

// WAP Dwarfs p.15 (Beer Casks): a D6 of 1 gives -1 WS, BS and I as well. A Beer Cart extends it to friendly units within 6".
export function bestowBeer (game, c, beer) {
  const host = c.status.joinedTo ? game.units.find(x => x === c.status.joinedTo || x.id === c.status.joinedTo) || c : c
  const cart = /Beer Cart/i.test(optText(c))
  const group = new Set([c, host, ...(cart ? game.units.filter(o => o.side === c.side && o.placed && !isDead(o) && distanceBetween(host, o) <= 6) : [])])
  const r = d6(game.rng)
  say(game, 'roll', `${c.name} bestows ${beer}: D6 = ${r}${r === 1 ? ' - too strong: -1 WS, BS and I' : ''}.`)
  for (const x of group) { if (x.status.dwarfBuff) continue; buff(x, beer, r === 1 ? { revert: statModFor(game, x, ['WS', 'BS', 'I'], -1) } : {}) }
}

// WAP Dwarfs p.22 (Underground Advance): marker, scatter and artillery dice, Underground Mishap chart. `p` = marker point,
// `facing` as radians. Returns {ok, outcome}. (Placement against an enemy under the marker: the unit counts as charging.)
export function undergroundEmerge (game, u, p, facing = 0) {
  const sc = scatterDie(game.rng); let pt = { ...p }; let ok = true
  if (!sc.hit) {
    const a = artilleryDie(game.rng)
    if (a === 'misfire' || a?.misfire || String(a).toLowerCase().includes('misfire')) ok = false
    else { const d = Number(a?.value ?? a); const r = ((sc.angle ?? 0) * Math.PI) / 180; pt = { x: p.x + Math.sin(r) * d, y: p.y - Math.cos(r) * d }; say(game, 'roll', `${u.name}: marker moves ${d}" (artillery dice).`) }
  }
  if (ok) { Object.assign(u, { pos: pt, facing, placed: true }); u.reserve = false; u.status.arriving = false; say(game, 'h', `${u.name} emerges from underground (Underground Advance, WAP Dwarfs p.22).`); return { ok: true, outcome: 'emerged' } }
  const r = d6(game.rng)
  say(game, 'bad', `${u.name}: Underground Mishap D6 = ${r} - ${r <= 2 ? 'Cave-in! The Miners are killed' : r <= 5 ? 'Partial Collapse: each model takes a Strength test or is removed; survivors may not move or charge' : 'Should Have Taken That Left Turn: the opponent places the marker within 18" of the original; no move or charge'}.`)
  if (r <= 2) { for (const m of u.models) m.wounds = 0; u.status.removed = true; return { ok: false, outcome: 'cave-in' } }
  if (r <= 5) { u.models.forEach(m => { const t = d6(game.rng); if (t > (m.profile.S ?? 3) || t === 6) m.wounds = 0 }); Object.assign(u, { pos: p, facing, placed: true }); u.reserve = false; u.status.noMarch = true; u.status.noCharge = true; return { ok: true, outcome: 'partial-collapse' } }
  return { ok: false, outcome: 'left-turn' }
}

// WAP Dwarfs p.31 (Rotor Craft, Dive Bomb): once per game, in the Remaining Moves sub-phase, not fleeing: pick an unengaged enemy
// unit the Rotor Craft moved over this turn; an artillery dice is the number of Strength 3 Armour Piercing (1) hits (missile
// attacks from the rear); a misfire is one Wound on the Rotor Craft, no armour save. No other shooting that turn.
// (movement.js still calls the known world bombsAway in rules/dwarfs.js; the view should call this for a Rotor Craft instead.)
export function diveBomb (game, u, target) {
  if (!has(u, 'Dive Bomb')) return { ok: false, reason: 'no Dive Bomb' }
  if (u.status.diveBombed) return { ok: false, reason: 'Dive Bomb is once per game (p.31)' }
  if (u.status.fleeing || target.status.engaged) return { ok: false, reason: 'not while fleeing, and the target must be unengaged (p.31)' }
  u.status.diveBombed = true; u.status.noShootingTurn = key(game)
  const a = artilleryDie(game.rng)
  if (a === 'misfire') { say(game, 'bad', `${u.name} Dive Bomb: misfire - the Rotor Craft takes a Wound with no armour save (p.31).`); applyWounds(game, u, 1, 'Dive Bomb misfire'); return { ok: true, misfire: true } }
  say(game, 'roll', `${u.name} Dive Bomb on ${target.name}: artillery dice ${a} = ${a} Strength 3 AP -1 hits from the rear (p.31).`)
  spellHits(game, target, a, 3, -1, { label: 'Dive Bomb: ', nonMagical: true })
  return { ok: true, hits: a }
}
// WAP Dwarfs p.28 (Iron Guard, Shieldwall): may re-roll failed Parry saves. Parry is a Ward save in close combat
// (WAP Rulebook p.45), so the rerollSave hook (kind 'ward') is the nearest fit: it re-rolls any failed Ward in combat.
export const shieldwall = (game, u, ctx) => ctx.kind === 'ward' && game?.phase === 'combat' && has(u, 'Shieldwall')

const anvilsOf = (g, side) => mine(g, side, u => onAnvil(u))

registerArmy('dwarfs', {
  leadership: (game, u, ctx) => resoluteBonus(u, ctx),
  deathblow: (game, u, ctx) => deathblowStrike(game, u, ctx),
  hates: (game, u, ctx) => withJoined(u).some(c => has(c, 'Ancestral Grudge')) && grudgeTarget(ctx.foe),
  save: (game, u, ctx) => ctx.kind === 'armour' ? gromrilBonus(u) + stoneBonus(u) : 0,
  rulesOf: (game, u) => {
    const out = []
    if ((u?.joined || []).some(c => live(c) && has(c, 'Forgefire'))) out.push('Armour Piercing (1)') // WAP Dwarfs p.13 (Forgefire)
    if (has(u, 'Underground Advance')) out.push('Ambushers') // p.22
    if (has(u, 'Rune Anvil') || onAnvil(u)) out.push('Unbreakable') // p.18
    if (hasOathstone(u) || has(u, 'Wards of Warfather')) out.push('Magic Resistance (2)') // p.3 (Oath Stones; Wards of Warfather)
    for (const c of withJoined(u)) {
      const b = bname(c)
      if (b === 'Hearth & Hold') out.push('Stubborn') // p.13
      if (b === 'Haste & Urgency') out.push('Swiftstride') // p.13
      if (b === 'Stone & Steel') out.push('Natural Armour (6+)') // p.13 Rune of Stone & Steel: a 6+ armour (combines as Natural Armour, WAP Rulebook p.46)
      if (b === "Master Brewer's XXXXXX") out.push('Mighty Blow (1)') // p.15
      if (b === 'Dwarf Special Reserve') out.push('Immunity (Psychology)') // p.15
      if (b === 'Troll Brew') out.push('Regeneration (6+)') // p.15
      if (b === 'Ancestor Rune of Minefather') out.push('Fight in Extra Ranks (1)') // p.18
    }
    return out
  },
  rerollHit: (game, u) => bname(u) === 'Ancestor Rune of Minefather' || withJoined(u).some(c => bname(c) === 'Ancestor Rune of Minefather'), // p.18
  rerollWound: (game, u) => !!itemFlag(u, 'slayer-hold'),
  rerollSave: (game, u, ctx) => shieldwall(game, u, ctx),
  wards: (game, u) => {
    const out = []
    if (onAnvil(u) || has(u, 'Rune Anvil')) out.push({ value: 4, source: 'Rune Anvil (p.18)', magicalOnly: true }) // Magical Ward (4+)
    for (const f of (game?.units || [])) if (f.side === u.side && f !== u && f.placed && live(f) && itemFlag(f, 'grimnirAura', { personal: true }) && has(u, 'Slayer') && distanceBetween(f, u) <= 12) out.push({ value: 5, source: 'Master Rune of Warfather (p.9)', shootingOnly: true }) // p.9: Magical Ward (5+) against ALL missile attacks (not only magical ones)
    // WAP Dwarfs p.3 (Wards of Warfather): the model has Magical Ward (6+) against missile attacks
    if (withJoined(u).some(c => has(c, 'Wards of Warfather'))) out.push({ value: 6, source: 'Wards of Warfather (p.3)', shootingOnly: true })
    return out
  },
  magicPool: (game, u, ctx) => (ctx.kind === 'dispel' ? anvilsOf(game, ctx.side).length : 0), // p.18 Locus of Power: +1 dispel die per Anvil
  subPhaseStart: (game, u, ctx) => {
    if (ctx.phase !== 'movement' || ctx.sub !== 'start') return
    clearBuffs(game, game.active)
    for (const c of mine(game, game.active, x => has(x, 'Rune Lore') && !onAnvil(x) && strikable(x))) strikeRune(game, c, autoRune(game, c)) // p.13
    for (const c of mine(game, game.active, x => has(x, 'Beer Casks'))) bestowBeer(game, c, "Master Brewer's XXXXXX") // p.15
  }
})

// WAP Dwarfs p.3 (Oath Stones): a unit containing a model with an Oath Stone can never choose to flee as a charge reaction, cannot be
// disrupted, and a character with an Oath Stone must always accept a challenge (disruptImmune, chargeReactionBan, challengeBan hooks).
const oathUnit = u => [u, ...(u?.joined || [])].some(c => c && !c.status?.removed && hasOathstone(c))
registerArmy('dwarfs', {
  disruptImmune: (g, u) => oathUnit(u),
  chargeReactionBan: (g, u, ctx) => ctx?.reaction === 'flee' && oathUnit(u),
  challengeBan: (g, u) => hasOathstone(u)
})

// WAP Dwarfs p.29 (Fire Thrower): a Weapon Team (infantry, not a war machine) carrying a fire thrower, the rulebook's
// war machine weapon (WAP Rulebook p.73): it shoots as that machine does (warMachines.js 'fire thrower', its own
// misfire table). Without this the team had no missile weapon at all.
registerArmy('dwarfs', {
  machineType: (g, u) => (u.entryId === 'fire-thrower' && /\bfire thrower\b/i.test(u.equipmentText || '') ? [{ type: 'fire thrower', spec: {} }] : [])
})

// WAP Dwarfs p.48 (Young Engineer): his Grudge-raker, printed in his equipment: 15/30" (the first figure, WAP has no
// long range: Rulebook p.26), Strength 5, Armour Piercing (1), Dwarf-crafted, Multiple Shots (2D3). The equipment reader
// split the printed profile into words; it is given here as a missile weapon (rules/damage.js equip, upgradeRanged).
registerArmy('dwarfs', {
  fieldUnit: (g, u) => {
    if (u.entryId !== 'young-engineer') return
    u.upgradeRanged = [...(u.upgradeRanged || []), { key: 'grudge-raker', name: 'Grudge-raker', range: '15', S: '5', AP: '-', rules: ['Armour Piercing (1)', 'Dwarf-crafted', 'Multiple Shots (2D3)'] }]
  }
})
