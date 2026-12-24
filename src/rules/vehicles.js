// The Empire's engines: the Steam Tank (unit__empire-steam-tank.md) and the War Wagon (unit__empire-war-wagon.md).

import { say } from './game.js'
import { rollDice } from './dice.js'
import { hasRule, alive } from './units.js'
import { applyWounds } from './damage.js'

const turnKey = game => `${game.round}:${game.active}`

// tow: special-rules__steam-power.md — "A Steam Tank cannot march. Instead, you may make a 'Steam Power'
// roll and add the result to the model's Movement characteristic. To make a Steam Power roll, roll two D6
// and discard the lowest result."
// tow: special-rules__temperamental.md — a natural 1 on either dice of a Steam Power roll or a Charge roll:
// Bang! (it loses a single Wound) or Phweee! (it halts and cannot move again this turn); a natural 1 on
// both: it loses a Wound AND halts.
export const hasSteamPower = u => hasRule(u, 'Steam Power')
export function steamPowerRoll (game, u) {
  const dice = rollDice(game.rng, 2)
  const kept = Math.max(...dice)
  say(game, 'roll', `${u.name}: Steam Power roll ${dice.join(', ')}, keeps the highest — +${kept}" Movement this move.`)
  return { dice, kept, ones: dice.filter(d => d === 1).length }
}
// Apply Temperamental after a roll with `ones` natural 1s. `choice`: 'bang' or 'phweee' (its player's,
// asked when one die shows a 1). Returns true when it halts.
export function temperamental (game, u, ones, choice = 'bang') {
  if (!ones || !hasRule(u, 'Temperamental')) return false
  if (ones >= 2) {
    say(game, 'bad', `${u.name}: a natural 1 on both dice — Temperamental: the pressure is too great. It loses a Wound and halts for the rest of the turn.`)
    applyWounds(game, u, 1, 'Temperamental')
    u.status.halted = turnKey(game)
    return true
  }
  if (choice === 'phweee') {
    say(game, 'bad', `${u.name}: a natural 1 — Temperamental: PHWEEE! The pressure is let out; it halts and cannot move again this turn.`)
    u.status.halted = turnKey(game)
    return true
  }
  say(game, 'bad', `${u.name}: a natural 1 — Temperamental: BANG! It loses a single Wound.`)
  applyWounds(game, u, 1, 'Temperamental')
  return false
}
export const isHalted = (game, u) => u.status.halted === turnKey(game)

// tow: special-rules__assorted-weapons.md — six crew, each with one unique weapon: in the Shooting phase each
// with a missile weapon shoots it; in combat each uses its unique weapon or its hand weapon (its player's
// choice: asked once a combat for the crew, combat.js).
export const ASSORTED = {
  // (WAP Empire p.44, Mixed Weaponry, names its guns blunderbuss, Hochland long rifle and repeater handgun: the WAP names
  // are listed beside the old ones so the WAP War Wagon's crew all shoot. The combat list keeps one name per weapon,
  // the keys of WEAPONS, which combat.js loops over)
  missile: ['blunderbuss', 'long rifle', 'repeating rifle', 'hochland long rifle', 'repeater handgun'],
  combat: ['ball & chain', 'hooked halberd', 'man-catcher']
}
// WAP Empire p.44 (War Wagon equipment): the WAP book's own crew weapons, used for a WAP War Wagon in place of the Old
// World ones above. Ball & Chain: "Flail. Each successful Hit ... is multiplied into D3 Hits." (Flail, WAP Rulebook p.56:
// Requires Two Hands, Strength Bonus (2) in the first round.) Hook Halberd: "Polearm. Against Cavalry and Monstrous
// Cavalry ... +1 To Hit." (Polearm p.56: +1 Strength, Requires Two Hands.) Man Catcher: "the Killing Blow special rule".
export const WAP_ASSORTED_COMBAT = [
  { name: 'ball & chain', sPlus: 0, firstRoundS: 2, rules: ['Requires Two Hands', 'Strength Bonus (2)'], flags: { hitMultiplyD: 3 } },
  { name: 'hook halberd', sPlus: 1, rules: ['Requires Two Hands'], vsCavalryHit: 1 },
  { name: 'man catcher', sPlus: 0, rules: ['Killing Blow'] }
]
export const hasAssortedWeapons = u => u.entryId === 'war-wagon' || u.chariotMount === 'War Wagon' || /war wagon/i.test(u.chariotMount || '')

// tow: special-rules__stable-firing-platform.md — the War Wagon's crew may shoot even if it marched
export const stableFiringPlatform = u => hasRule(u, 'Stable Firing Platform')

// tow: special-rules__grinding-wheels.md — low linear obstacles are open terrain to a Steam Tank;
// tow: special-rules__crushing-weight.md — dangerous terrain to a War Wagon (other chariots: impassable,
// troop-types-in-detail__iron-shod-wheels.md)
export const wallsAs = u => hasRule(u, 'Grinding Wheels') ? 'open' : hasRule(u, 'Crushing Weight') ? 'dangerous' : 'impassable'

export const crewModel = u => alive(u)[0]
