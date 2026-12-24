// Grand Cathay's own rules (the Arcane Journal: Armies of Grand Cathay; special-rules__*.md).

import { hasRule, ruleValue, isDead } from './units.js'

const live = c => !c.status?.removed && !isDead(c)
const turnKey = game => `${game.round}:${game.active}`

// tow: special-rules__celestial-forged-armour-x.md — a Ward save of X+ (damage.js saveFor); a Wizard with it may wear
// armour without penalty (magic.js armoured)
export function cathayWards (u) {
  if (!hasRule(u, 'Celestial Forged Armour')) return []
  const v = Number(String(ruleValue(u, 'Celestial Forged Armour') || '5').replace('+', '')) || 5
  return [{ value: v, source: 'Celestial Forged Armour' }]
}
export const celestialWizard = u => hasRule(u, 'Celestial Forged Armour')

// tow: special-rules__defensive-stance.md — unless it charged (or counts as having charged), natural 1s on Armour
// Saves in the Combat phase re-rolled (damage.js itemSaveRerolls)
export const defensiveStance = (game, t) => hasRule(t, 'Defensive Stance') && !t.status?.charged && game?.phase === 'combat'

// tow: special-rules__cathayan-cataphracts.md — a follow up move: it counts as having charged in the next turn
// (combat.js, as a unit that pursued into a fight)
export const cataphracts = u => hasRule(u, 'Cathayan Cataphracts')

// tow: special-rules__grand-strategist.md — unless fleeing, friendly units in its Command range (not the General) may
// use its Leadership (leadership.js)
export function grandStrategist (game, u, distanceBetween, commandRange, hostOf) {
  // ("except your General": nor a unit the General leads)
  if (u.isGeneral || (u.joined || []).some(c => live(c) && c.isGeneral)) return null
  return game.units.filter(c => c !== u && c.side === u.side && c.placed && live(c) && !c.status.fleeing && hasRule(c, 'Grand Strategist') && distanceBetween(hostOf(game, c) || c, u) <= commandRange(c))
    .map(c => ({ c, ld: Math.max(0, ...c.models.filter(m => m.wounds > 0).map(m => m.profile.Ld ?? 0), ...(c.crew || []).map(x => x.profile?.Ld ?? 0)) }))
    .sort((a, b) => b.ld - a.ld)[0] || null
}

// tow: special-rules__heavenly-beacon.md — friendly units within 12" of a Sky Lantern (not fleeing) re-roll a failed
// Panic or Rally test (leadership.js)
export const beaconNear = (game, u, distanceBetween) => game.units.some(c => c !== u && c.side === u.side && c.placed && live(c) && !c.status.fleeing && hasRule(c, 'Heavenly Beacon') && distanceBetween(c, u) <= 12)

// tow: special-rules__will-of-the-dragons.md — a failed Panic test re-rolled when a friendly unit within 6" is destroyed,
// or when fled through (leadership.js)
export const willOfDragons = (u, why) => hasRule(u, 'Will of the Dragons') && /destroyed|wiped out|fled through|flees through|fell back through/i.test(why || '')

// tow: special-rules__mastery-of-the-elemental-winds.md — once a turn, a Wizard with it within 6" of another friendly
// Wizard with it: +1 to a Casting roll (magic.js)
export function elementalMastery (game, u, distanceBetween, hostOf) {
  if (!hasRule(u, 'Mastery of the Elemental Winds') || u.status.masteryTurn === turnKey(game)) return false
  const from = hostOf(game, u) || u
  const near = game.units.some(c => c !== u && c.side === u.side && c.placed && live(c) && c.wizard && hasRule(c, 'Mastery of the Elemental Winds') && distanceBetween(hostOf(game, c) || c, from) <= 6)
  if (near) u.status.masteryTurn = turnKey(game)
  return near
}
