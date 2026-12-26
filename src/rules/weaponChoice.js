// More Than One Combat Weapon: which combat weapon a unit fights with, chosen by its player.
//
// tow: weapons-of-war__more-than-one-combat-weapon.md (rulebook p.213): "If a unit that is engaged in combat is
//   equipped with two or more combat weapons, you must choose which weapon it will fight with when its combat is
//   chosen during Step 1.1 of each and every Choose & Fight Combat sub-phase."
//   "The entire unit, including command, must use the same weapon (with the possible exception of units with the
//   Motley Crew special rule). Characters can always choose separately - they are not obliged to use the same
//   weapon as a unit they have joined."
//   "If a unit champion has the option to be equipped differently to the rest of their unit, they can choose which
//   weapon they will use separately."  (Not built: no mundane champion option in the data differs; see below.)
// tow: weapons-of-war__hand-weapon.md (p.213): every model has a hand weapon "unless specified otherwise", so it is
//   always one of the choices unless the unit's equipment names other weapons in its place (Crocodilians: great weapons only).
// tow: weapons-of-war__two-hand-weapons-additional-hand-weapon.md (p.213): Extra Attacks (+1), Requires Two Hands.
// tow: weapons-of-war__great-weapon.md (p.214): S+2, AP -2, Armour Bane (1), Requires Two Hands, Strike Last.
// tow: special-rules__requires-two-hands.md (p.176) and weapons-of-war__shield.md (p.221): no shield alongside a
//   weapon with Requires Two Hands in combat - so choosing the hand weapon keeps the shield, the other two lose it.
// tow: special-rules__motley-crew.md: each kind of model in a Motley Crew may fight with its own weapon - a Black Orc
//   Mob's models with great weapons choose among hand weapon / great weapon, those with additional hand weapons among
//   hand weapon / additional hand weapons, each kit on its own (the page's "possible exception").
//
// READINGS (rulings made here, not printed on a page):
//  1. Motley Crew (special-rules__motley-crew.md, p.174): p.213 only says "possible exception"; here each KIT of a Black
//     Orc Mob (great weapons / additional hand weapons) is asked on its own, since its models are different "types".
//  2. The Boss (champion) of a Motley Crew is not asked separately and fights with the unit's plain weapon.
//  3. A choice is offered only when the unit's OWN rank and file carry both weapons: never for crew, mount or beast
//     weapons (Hornback, War Hydra, Sea Beast...), chariots, Giants, Howdahs, or a magic weapon (always used).
//  4. A lance (weapons-of-war__lance.md, p.215) or cavalry spear is only offered in a turn the unit charged (out of
//     a charge a cavalry spear is just a hand weapon).
// The engine never picks: chooseCombatWeapon records what the player said. Where there is only one weapon
// (combatWeaponChoices(...).length === 1) there is no choice and nothing is asked. Not built: magic weapons
// (a magic weapon is always used - items.js), a champion equipped differently (no data), a joined character
// swapping within the unit's rank (characters are separate units here and are asked on their own).

import { meleeWeaponOf, equip, kitTwin } from './damage.js'
import { hasRule } from './units.js'

const turnKey = game => `${game.round}:${game.active}`

function describe (u, key, charged) {
  const w = meleeWeaponOf(u, { charged, pick: key })
  const hand = key === 'hand weapon'
  return {
    id: key,
    name: hand ? 'Hand weapon' : (w.name || key),
    S: w.S, ap: w.ap ?? 0,
    armourBane: (w.rules || []).find(r => r.startsWith('Armour Bane')) || null,
    extraAttacks: (w.rules || []).find(r => r.startsWith('Extra Attacks')) || null,
    rules: w.rules || [],
    twoHanded: !!w.twoHanded,
    // p.176 / p.221: a shield is not used with a Requires Two Hands weapon in combat
    keepsShield: !!u.kit.shield && !w.twoHanded,
    page: w.page || null
  }
}

// Units whose attacks do not come from the rank and file's own weapons (combat.js attackGroupsInner)
function ownWeapons (u) {
  return !(u.crew?.length || hasRule(u, 'Howdah') || hasRule(u, 'Giant Attacks') || hasRule(u, 'Motherly Love') ||
    /Chariot/.test((u.troopType || []).join(' ')) || /monster|behemoth/i.test((u.troopType || []).join(' ') + ' ' + u.category))
}

// The combat weapons `u` (a unit, or a Motley Crew's `kit` of models) may fight with: [{ id, name, S, ap,
// armourBane, extraAttacks, rules, twoHanded, keepsShield }]. One entry = no choice, so nothing is asked.
export function combatWeaponChoices (u, { charged = false, kit = null } = {}) {
  if (kit) u = kitTwin(u, kit)
  if (!u.kit) equip(u)
  const melee = u.kit.melee
  // a magic weapon is always the one used (items.js): nothing to choose
  if (melee.some(w => w.magic)) return [describe(u, melee.find(w => w.magic).key, charged)]
  // only a unit's own rank-and-file weapons are a choice: not a crew's, a mount's, a chariot's or a Giant's
  if (!ownWeapons(u)) return [describe(u, 'hand weapon', charged)]
  const text = [u.equipment, ...(u.options || [])].join(' ').toLowerCase().replace(/additional hand weapons?/g, '')
  const keys = []
  // lances (p.215) and cavalry spears only on the charge; otherwise a cavalry spear is only a hand weapon (damage.js)
  const special = melee.filter(w => !((w.key === 'lance' || w.key === 'cavalry spear') && !charged))
  if (/hand weapon/.test(text) || !special.length) keys.push('hand weapon')
  for (const w of special) if (!keys.includes(w.key)) keys.push(w.key)
  return keys.map(k => describe(u, k, charged))
}
// Every choice a unit makes at Step 1.1: [{ kit|null, label, options }] - one entry for the unit, plus one for
// each kit of a Motley Crew. Only entries with 2+ options need asking.
export function weaponChoicePoints (u, { charged = false } = {}) {
  const pts = [{ kit: null, label: u.name, options: combatWeaponChoices(u, { charged }) }]
  if (u.motley) {
    const kits = [...new Set((u.models || []).filter(m => m.wounds > 0 && m.role === 'rank' && m.kit).map(m => m.kit))]
    for (const k of kits) pts.push({ kit: k, label: `${u.name}, models with ${k.toLowerCase()}`, options: combatWeaponChoices(u, { charged, kit: k }) })
  }
  return pts
}

// Record the player's choice for this turn's Choose & Fight sub-phase (p.213). `weapon` must be one of the ids
// from combatWeaponChoices; returns false (recording nothing) when it is not.
export function chooseCombatWeapon (game, u, weapon, { kit = null, charged = false } = {}) {
  if (!combatWeaponChoices(u, { charged, kit }).some(o => o.id === weapon)) return false
  u.status = u.status || {}
  const key = turnKey(game)
  if (!u.status.weaponChoice || u.status.weaponChoice.turn !== key) u.status.weaponChoice = { turn: key, unit: null, kits: {} }
  if (kit) u.status.weaponChoice.kits[kit] = weapon
  else u.status.weaponChoice.unit = weapon
  return true
}

// Has this unit's player already chosen this sub-phase? (Asked once per turn, not once per enemy unit.)
export const weaponChosenThisTurn = (game, u) => u.status?.weaponChoice?.turn === turnKey(game)

// The weapon used now (what combat resolves with): the recorded choice, else the old default.
export const chosenCombatWeapon = (u, { charged = false, kit = null } = {}) => meleeWeaponOf(kit ? kitTwin(u, kit) : u, { charged })

// Step 1.1 in a combat: ask the player (via `ask(question, [[label, value]...])`, as the rest of combat.js does)
// for every weapon choice the unit has and record it. With no `ask` nothing is recorded (the old default stands).
export async function askCombatWeapons (game, u, ask, say = () => {}) {
  if (weaponChosenThisTurn(game, u)) return
  const charged = !!u.status?.charged && !u.status?.hesitated
  const twoHandedShield = o => o.twoHanded && (u.kit?.shield || (u.shieldCount || 0) > 0)
  for (const pt of weaponChoicePoints(u, { charged })) {
    if (pt.options.length < 2) continue
    const used = () => chosenCombatWeapon(u, { charged, kit: pt.kit }).name || 'hand weapon'
    const label = o => `${o.name}: S ${o.S}, AP ${o.ap || '-'}${o.rules.length ? ', ' + o.rules.join(', ') : ''}${twoHandedShield(o) ? ' (no shield)' : ''}`
    const pick = ask ? await ask(`${pt.label}: which combat weapon for this combat? (rulebook p.213, Step 1.1)`, pt.options.map(o => [label(o), o.id]), { side: u.side }) : undefined
    if (chooseCombatWeapon(game, u, pick, { kit: pt.kit, charged })) say(game, '', `${pt.label} fight with ${pt.options.find(o => o.id === pick).name.toLowerCase()}.`)
    // never silent: no answer (or one that is not a weapon on offer) is said out loud, with the weapon that stands in
    else say(game, 'bad', `${pt.label}: ${ask ? `"${String(pick)}" is not one of its combat weapons` : 'no choice made'} - fighting with ${used().toLowerCase()} (the default, not a choice).`)
  }
}
