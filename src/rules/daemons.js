import { itemFlag } from './items.js'
import { distanceBetween } from './units.js'
// The Daemons of Chaos' own rules (Forces of Fantasy and the Arcane Journal, Daemons of Chaos; special-rules__*.md).

import { say } from './game.js'
import { hasRule, ruleValue, isDead, alive } from './units.js'
import { rollDice } from './dice.js'

const live = c => !c.status?.removed && !isDead(c)

// tow: special-rules__daemonic.md — a 5+ Ward against non-magical attacks; Daemonic Instability, Fear, Immune to
// Psychology, Magical Attacks, Unbreakable, Warp-spawned (units.js rulesOf); a Daemonic character joins only Daemonic
// units, and vice versa (joining.js)
export const DAEMONIC_RULES = ['Daemonic Instability', 'Fear', 'Immune to Psychology', 'Magical Attacks', 'Unbreakable', 'Warp-spawned']
export const isDaemonic = u => [...(u.special || [])].includes('Daemonic')
export const daemonWards = u => isDaemonic(u) ? [{ value: 5, nonMagical: true, source: 'Daemonic' }] : []

// tow: special-rules__daemonic-alignment.md — one god per model and unit; a character of a god joins only a unit of
// that god or of none; one of none joins any (the Daemons of X / Daemon of X rules read as the alignment — a guess:
// the 'Daemons of X' pages were never saved)
const GODS = ['Khorne', 'Nurgle', 'Slaanesh', 'Tzeentch']
export const godOf = u => GODS.find(g => [...(u.special || [])].some(r => r === `Daemons of ${g}` || r === `Daemon of ${g}`)) || null
export function daemonJoinProblem (c, host) {
  if (isDaemonic(c) !== isDaemonic(host)) return isDaemonic(c) ? `${c.name} is Daemonic: it can only join a Daemonic unit` : `${host.name} are Daemonic: only a Daemonic character may join them`
  const a = godOf(c); const b = godOf(host)
  if (a && b && a !== b) return `${c.name} is a Daemon of ${a}: it cannot join Daemons of ${b}`
  return null
}

// tow: special-rules__daemon-of-khorne.md (and the rest) — Hatred of the rival god's Daemons (units.js rulesOf);
// Khorne +1 Strength in a turn it charged (not its mount); Nurgle: attacks at it re-roll natural 6s To Hit; Slaanesh +1"
// maximum charge range and +1 to Charge (charge.js) and Pursuit rolls (combat.js); Tzeentch: a Wizard +1 to cast
export const RIVAL = { Khorne: 'Daemons of Slaanesh', Nurgle: 'Daemons of Tzeentch', Slaanesh: 'Daemons of Khorne', Tzeentch: 'Daemons of Nurgle' }
export const khorneCharge = (u, charged) => charged && godOf(u) === 'Khorne'
export const nurgleSixes = b => godOf(b) === 'Nurgle'
export const slaaneshSpeed = u => godOf(u) === 'Slaanesh'
export const daemonOfTzeentch = u => godOf(u) === 'Tzeentch'

// tow: special-rules__daemonic-instability.md — losing a round, a Leadership test (before it Gives Ground) with +1 to
// the result for each point it lost by; failed, it loses a Wound for each point it failed by (fewer by its Infernal
// Favour, special-rules__infernal-favour.md: the highest in the unit); a natural double 6, the unit is gone (combat.js)
export function daemonicInstability (game, u, diff, applyWounds, removeUnit) {
  const ld = Math.max(0, ...alive(u).map(m => m.profile.Ld ?? 0), ...(u.joined || []).filter(live).flatMap(c => alive(c).map(m => m.profile.Ld ?? 0)))
  let d = rollDice(game.rng, 2)
  // (flag rerollInstability: friendly Daemons of Slaanesh within 12" of its bearer may re-roll a failed test — the Sceptre of
  // Slaanesh, WAP Daemons p.62; re-rolled when it failed)
  if (d[0] + d[1] + diff > ld && godOf(u) === 'Slaanesh') {
    const near = (game.units || []).find(c => c.side === u.side && c.placed && !c.status.removed && itemFlag(c, 'rerollInstability', { personal: true }) && distanceBetween(c, u) <= 12)
    if (near) { const again = rollDice(game.rng, 2); say(game, 'roll', `${near.name}'s Sceptre of Slaanesh: ${u.name} re-rolls the test, ${d.join('+')} becomes ${again.join('+')}.`); d = again }
  }
  const total = d[0] + d[1] + diff
  const favour = Math.max(0, ...[u, ...(u.joined || []).filter(live)].map(c => hasRule(c, 'Infernal Favour') ? Number(String(ruleValue(c, 'Infernal Favour') || '1').replace(/[^\d]/g, '')) || 1 : 0))
  if (d[0] === 6 && d[1] === 6) {
    say(game, 'bad', `${u.name} — Daemonic Instability: ${d.join('+')} — a natural double 6: DRAGGED BACK INTO THE AETHER.`)
    for (const x of [u, ...(u.joined || [])]) for (const m of x.models) m.wounds = 0
    for (const c of (u.joined || [])) removeUnit(game, c, 'wiped out (Daemonic Instability)')
    removeUnit(game, u, 'wiped out (Daemonic Instability)')
    return
  }
  // (a natural double 1 always passes a Leadership test)
  const passed = (d[0] === 1 && d[1] === 1) || total <= ld
  const lost = passed ? 0 : Math.max(0, total - ld - favour)
  say(game, passed ? 'roll' : 'bad', `${u.name} — Daemonic Instability: ${d.join('+')} + ${diff} (lost by) = ${total}, Leadership ${ld} — ${passed ? 'all is well' : `failed by ${total - ld}${favour ? `, less ${favour} (Infernal Favour)` : ''}: ${lost} Wound${lost === 1 ? '' : 's'} lost`}.`)
  if (lost) applyWounds(game, u, lost, 'Daemonic Instability')
}

// tow: special-rules__soporific-musk.md — enemies in combat with Fiends cannot Strike First; those without it Strike
// Last (combat.js)
export const musky = b => [b, ...(b.joined || [])].some(x => live(x) && hasRule(x, 'Soporific Musk'))
// tow: special-rules__daemonic-charge.md — Impact Hits AP -2 (combat.js)
export const daemonicCharge = u => hasRule(u, 'Daemonic Charge')
// tow: special-rules__slime-trail.md — no flank or rear combat result bonus against Beasts of Nurgle (combat.js)
export const slimeTrail = u => hasRule(u, 'Slime Trail')

// tow: special-rules__slashing-attack.md — flying over an enemy unit not engaged in Remaining Moves: D3 S4 hits for each
// model that moved over it (every model here) (dwarfs.js bombsAway)
export function slashingAttack (game, u, under, spellHits) {
  const n = alive(u).reduce(a => a + Math.ceil(rollDice(game.rng, 1)[0] / 2), 0)
  say(game, 'roll', `${u.name} make a SLASHING ATTACK on ${under.name}: D3 for each of ${alive(u).length} = ${n} Strength 4 hits.`)
  spellHits(game, under, n, 4, 0, { label: 'Slashing Attack: ' })
}
