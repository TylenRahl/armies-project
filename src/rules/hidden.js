// Hidden (WAP Rulebook p.42). Pure engine: no drawing. Every message goes to the game log.
import { say } from './game.js'
import { hasRule } from './units.js'
import { join, joinedOf } from './joining.js'

// p.42: a Hidden model may deploy hidden inside a friendly RANKED unit (not a skirmish unit, not a war machine).
// It is not placed on the table; we note which unit conceals it. Which units may conceal which model is decided by the
// army list, which this engine does not check. Only during deployment.
export function hideIn (game, m, host) {
  if (game.phase !== 'deploy') return { ok: false, reason: 'a model can only be hidden during deployment (p.42)' }
  if (!hasRule(m, 'Hidden')) return { ok: false, reason: `${m.name} does not have the Hidden special rule` }
  if (m.side !== host.side) return { ok: false, reason: 'it must hide in a friendly unit' }
  if (host.formation === 'skirmish' || host.machine) return { ok: false, reason: `${host.name} is not a ranked unit` }
  m.placed = false
  m.status.hiddenIn = host.id
  say(game, '', `${m.name} deploys hidden (the table does not show it).`)
  return { ok: true }
}

// p.42: it may be revealed at the beginning of any of its player's Movement phases, or the start of any Close Combat phase.
export function canReveal (game, m, phase = game.phase) {
  if (m.status.hiddenIn == null || m.status.removed) return { ok: false, reason: `${m.name} is not hidden` }
  if (phase === 'combat' || phase === 'close-combat') return { ok: true }
  if (phase === 'movement' && game.active === m.side) return { ok: true }
  return { ok: false, reason: 'only at the start of your own Movement phase or any Close Combat phase (p.42)' }
}

// Reveal: declare it and place it in the front rank of its unit, displacing models as a joining character does (joining.js).
export function revealHidden (game, m, phase = game.phase) {
  const c = canReveal(game, m, phase)
  if (!c.ok) return c
  const host = game.units.find(u => u.id === m.status.hiddenIn)
  if (!host || host.status.removed) return { ok: false, reason: 'its unit is gone' }
  m.placed = true
  const r = join(game, m, host, { deploying: true })
  if (!r.ok) { m.placed = false; return r }
  m.status.hiddenIn = null
  say(game, 'good', `${m.name} is revealed in the front rank of ${host.name}!`)
  return { ok: true }
}

// p.42: if the concealing unit is wiped out or flees from the battlefield before the reveal, the model is a casualty.
// Nothing else can harm a hidden model. Called when a unit is removed (damage.js removeUnit).
export function hiddenHostLost (game, host) {
  for (const m of game.units) {
    if (m.status.hiddenIn !== host.id || m.status.removed) continue
    m.status.removed = true; m.status.hiddenIn = null; m.placed = false
    for (const x of m.models) x.wounds = 0
    say(game, 'bad', `${m.name}, hidden in ${host.name}, counts as a casualty (WAP Rulebook p.42).`)
  }
}
