// High Elf unit rules that need the game state (WAP High Elves, sources/text/high-elves.txt). Registered by high-elves.js.
// Every die goes through game.rng; every roll is said. Distances in inches.
import { say, onTable } from '../game.js'
import { d6, d3 } from '../dice.js'
import { distanceBetween, isDead } from '../units.js'
import { spellHits } from '../spells.js'
import { leadershipTest } from '../leadership.js'
import { touched } from './skavenMachines.js'

const LARGE = 5 // WAP Rulebook p.8: large round template 5" across
const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const alive = u => u && !u.status?.removed && !isDead(u)
export const optionNames = u => [...(u?.options || []), u?.mountChoice || ''].map(o => (typeof o === 'string' ? o : o?.name || '')).join(' | ')

// WAP High Elves p.33 (Frostheart Phoenix upgrade): loses Flaming Attacks, Immunity (Flaming Attacks), Phoenix Reborn and Wake of Fire;
// gains Ice Attacks and Natural Armour (5+). The engine strikes Ice Attacks' victims last (combat.js, WAP Rulebook p.48).
export const isFrostheart = u => /frostheart/i.test(`${u?.entryId || ''} ${u?.name || ''} ${optionNames(u)}`) && has(u, 'Attuned to Magic')
export function makeFrostheart (u) {
  if (!isFrostheart(u) || u.status?.frostheart) return
  for (const r of ['Flaming Attacks', 'Immunity (Flaming Attacks)', 'Phoenix Reborn', 'Wake of Fire']) u.special.delete?.(r)
  u.special.add?.('Ice Attacks'); u.special.add?.('Natural Armour (5+)')
  u.status = u.status || {}; u.status.frostheart = true
}
// WAP High Elves p.33 (Frostheart Phoenix): enemy units in base contact with a Frostheart Phoenix suffer -1 Strength (not below 1),
// no effect on models with Immunity (Ice Attacks). Returned as enemyAura items.
export function frostheartAura (game, u) {
  if (!game || !u || has(u, 'Immunity (Ice Attacks)')) return []
  const out = []
  for (const id of Object.keys(u.engagedWith || {})) {
    const o = game.units.find(x => x.id === id)
    if (o && o.side !== u.side && alive(o) && o.army === 'high-elves' && o.status?.frostheart) out.push({ what: 'S', mod: -1, source: 'Frostheart Phoenix (WAP High Elves p.33)' })
  }
  return out.slice(0, 1)
}

// WAP High Elves p.33 (Attuned to Magic): after the Winds of Magic roll each turn, divide the result by the number of full 1000 points
// played (rounded up) and read the table until the next Magic phase. game.magic.windsDice is replaced at every Magic phase start.
export function attunedScore (game) {
  const dice = game?.magic?.windsDice
  if (!dice?.length) return 0
  const per = Math.max(1, Math.floor((game.points || 2000) / 1000))
  return Math.ceil(dice.reduce((a, b) => a + b, 0) / per)
}
// 2 Magical Dearth (-1 to the Magical Ward), 3 Ebbing Zephyr (-1 S), 4 Energising Breeze (+1 A), 5 Invigorating Winds (+1 S), 6 Howling Gale (+1 to the ward)
export const attunedEffect = game => ({ 2: 'dearth', 3: 'zephyr', 4: 'breeze', 5: 'winds', 6: 'gale' })[Math.min(6, attunedScore(game))] || null
export function attunedStat (game, u, stat) {
  if (!has(u, 'Attuned to Magic') || !game) return 0
  const e = attunedEffect(game)
  if (stat === 'S') return e === 'zephyr' ? -1 : e === 'winds' ? 1 : 0
  if (stat === 'A') return e === 'breeze' ? 1 : 0
  return 0
}
export function attunedWard (game, u) {
  const e = attunedEffect(game)
  return 5 + (e === 'dearth' ? 1 : 0) - (e === 'gale' ? 1 : 0)
}

// WAP High Elves p.16 (Prayers of Mathlann): at the start of each of your turns a Storm/Mist Weaver, unless fleeing, takes a Leadership test
// (Eye of the Storm: re-roll it when not in close combat). If passed, one prayer takes effect until the start of your next turn; a friendly
// unit can be under only one Prayer at a time. The prayer is the model's `u.prayer` ('Armour of Mathlann' | 'Mistress of the Deep' |
// 'The Writhing Mists') if the view set it, else Armour of Mathlann. The effects are kept in game.effects (kind 'mathlannPrayer').
export const PRAYERS = ['Armour of Mathlann', 'Mistress of the Deep', 'The Writhing Mists']
export function mathlannPrayers (game) {
  const side = game.active
  game.effects = (game.effects || []).filter(e => !(e.kind === 'mathlannPrayer' && e.side === side)) // until the start of your next turn
  for (const u of game.units) {
    if (u.side !== side || !u.placed || !alive(u) || u.status.fleeing || !has(u, 'Prayers of Mathlann')) continue
    const t = leadershipTest(game, u, { label: `${u.name}: Prayer of Mathlann`, reroll: has(u, 'Eye of the Storm') && !Object.keys(u.engagedWith || {}).length ? 'Eye of the Storm' : null })
    if (!t.passed) { say(game, 'bad', `${u.name}: the prayer is not answered.`); continue }
    const prayer = PRAYERS.includes(u.prayer) ? u.prayer : PRAYERS[0]
    const group = [u, ...(u.joined || []).filter(alive)]
    const host = game.units.find(h => (h.joined || []).includes(u))
    const targets = [u, host, ...(host?.joined || [])].filter(Boolean)
    if (targets.some(x => (game.effects || []).some(e => e.kind === 'mathlannPrayer' && e.unitId === x.id))) { say(game, 'roll', `${u.name}: its unit is already under a Prayer.`); continue }
    void group
    for (const x of new Set(targets)) game.effects.push({ kind: 'mathlannPrayer', prayer, unitId: x.id, side, say: null })
    say(game, 'good', `${u.name}: ${prayer} is answered (WAP High Elves p.16), until the start of your next turn.`)
  }
}
export const prayerOn = (game, u, prayer) => (game?.effects || []).some(e => e.kind === 'mathlannPrayer' && e.prayer === prayer && (e.unitId === u.id || (u.joined || []).some(j => j.id === e.unitId)))

// WAP High Elves p.33 (Phoenix Reborn): a Flamespyre Phoenix that loses its last Wound leaves a counter; at the end of every turn a D6 per
// counter (+1 if it had a rider): 1-2 dead; 3-5 Flame Kindled (large template, S4 Flaming hit on every model, friend or foe; the counter
// stays); 6+ it rises with D3+2 Wounds, within 6" of the counter and 1" from any unit, else Flame Kindled instead.
// The Phoenix is placed on the spot where it fell (the nearest legal spot within 6" is not searched for).
export function phoenixFell (game, u) {
  if (!has(u, 'Phoenix Reborn') || u.status.frostheart) return
  const rider = !!(u.mount && !/phoenix/i.test(u.mount.name || '')) || (u.joined || []).some(alive)
  game.phoenixCounters = game.phoenixCounters || []
  if (game.phoenixCounters.some(c => c.unit === u)) return
  game.phoenixCounters.push({ unit: u, rider })
  say(game, 'roll', `${u.name} falls: a Phoenix Reborn counter marks the spot (WAP High Elves p.33).`)
}
function flameKindled (game, c) {
  const u = c.unit
  const at = u.pos
  say(game, 'bad', `Flame Kindled: the large round template over the Phoenix Reborn counter; every model under it takes a Strength 4 Flaming hit.`)
  const cleansing = /cleansing flames/i.test(optionNames(u))
  for (const o of onTable(game).filter(x => x !== u)) {
    const n = touched(o, at, LARGE / 2).n
    if (!n) continue
    const undeadOrDaemon = ['daemons-of-chaos', 'tomb-kings'].includes(o.army) || [...(o.special || [])].some(r => /^(Undead|Daemon)/i.test(r))
    spellHits(game, o, n, 4 + (cleansing && undeadOrDaemon ? 1 : 0), 0, { flaming: true, nonMagical: true, label: 'Flame Kindled: ' }) // p.33: Strength 4, Flaming Attacks; non-physical
  }
}
export function phoenixCounters (game) {
  const list = game.phoenixCounters || []
  const keep = []
  for (const c of list) {
    const u = c.unit
    const die = d6(game.rng)
    const r = die + (c.rider ? 1 : 0)
    if (r <= 2) { say(game, 'roll', `Phoenix Reborn (${u.name}): D6 = ${die}${c.rider ? ' +1 (rider)' : ''} = ${r} - Dead Embers. The Phoenix is gone for good.`); continue }
    if (r >= 6) {
      const free = onTable(game).every(o => o === u || distanceBetween(o, u) >= 1)
      if (free) {
        const w = d3(game.rng) + 2
        const m = u.models[0]
        m.wounds = w; if (m.profile) m.profile = { ...m.profile, W: Math.max(m.profile.W || 0, w) }
        Object.assign(u.status, { removed: false, destroyed: null, fleeing: false, engaged: false, woundsTaken: 0 }); u.engagedWith = {}
        game.effects = (game.effects || []).filter(e => e.unitId !== u.id && e.targetId !== u.id)
        say(game, 'good', `Phoenix Reborn (${u.name}): D6 = ${die}${c.rider ? ' +1 (rider)' : ''} = ${r} - Rise from the Ashes! It returns with ${w} Wounds.`)
        continue
      }
      say(game, 'roll', `Phoenix Reborn (${u.name}): D6 = ${die} = ${r} - Rise from the Ashes, but there is no room: Flame Kindled instead.`)
    } else say(game, 'roll', `Phoenix Reborn (${u.name}): D6 = ${die}${c.rider ? ' +1 (rider)' : ''} = ${r} - Flame Kindled.`)
    flameKindled(game, c)
    keep.push(c)
  }
  game.phoenixCounters = keep
}

// WAP High Elves p.33 (Omen of Hope): the model gains Hold Your Ground (12). Friendly units within 12" of it re-roll failed Panic tests
// (the Break test re-roll of Hold Your Ground is not covered: no hook).
export const omenOfHopeNear = (game, u) => !!game && (game.units || []).some(o => o.side === u.side && alive(o) && o.placed && !o.status.fleeing && /omen of hope/i.test(optionNames(o)) && (o === u || distanceBetween(o, u) <= 12))
// WAP High Elves p.33 (Omen of Sacrifice): friendly Elf units within 6" gain Hatred.
export const omenOfSacrificeNear = (game, u) => !!game && (game.units || []).some(o => o.side === u.side && alive(o) && o.placed && /omen of sacrifice/i.test(optionNames(o)) && (o === u || distanceBetween(o, u) <= 6))
