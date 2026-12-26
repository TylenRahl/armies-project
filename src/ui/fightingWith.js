// The stats panel's "Fighting with" line: the combat weapon(s) chosen at Step 1.1 of this turn's Choose & Fight
// sub-phase (rulebook p.213, More Than One Combat Weapon). Shows what the engine recorded; decides nothing.
import { combatWeaponChoices, weaponChosenThisTurn } from '../rules/weaponChoice.js'

// '' when no choice is current (none made, or made in an earlier turn: weaponChosenThisTurn), else e.g. 'Great Weapon'
// or, for a Motley Crew, 'Great weapons: Great weapon; Additional hand weapons: Hand weapon'.
export function fightingWith (game, u) {
  if (!u || !weaponChosenThisTurn(game, u)) return ''
  const wc = u.status.weaponChoice
  const charged = !!u.status?.charged && !u.status?.hesitated
  // (ids and names compared case-insensitively; shown in Title Case, 'Great Weapon', whatever case the engine spelled it)
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
  const title = t => String(t).replace(/\b([a-z])/g, c => c.toUpperCase())
  const nameOf = (id, kit) => title(combatWeaponChoices(u, { charged, kit }).find(o => same(o.id, id))?.name || id)
  const parts = []
  if (wc.unit) parts.push(nameOf(wc.unit, null))
  for (const [kit, id] of Object.entries(wc.kits || {})) if (id) parts.push(`${kit}: ${nameOf(id, kit)}`)
  return parts.join('; ')
}
