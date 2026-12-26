import { spellsTurnStart } from './armySpells.js'
import { gearTurnStart, gearTurnEnd } from './gearMore.js'
import { mirageWalk } from './gearMagic.js'
// The turn sequence: four phases a turn (Movement, Magic, Shooting, Close Combat; WAP Rulebook p.7), two turns a round.

import { healAtTurnStart } from './heal.js'
import { fragileRoll } from './alliances.js'
import { endOfRoundEnds } from './scenarios.js'
import { fallenPending, crumble, hungerFeeds } from './vampires.js'
import { leadershipTest } from './leadership.js'
import { unitStrength } from './troops.js'
import { applyWounds, removeUnit } from './damage.js'
import { polyDist } from './geometry.js'
import { corners } from './units.js'
import { hornEnds } from './woodelves.js'
import { armyHooks } from './armies/index.js'
import { say, sideName, unitsOf } from './game.js'
import { endEffects } from './spells.js'
import { newTurnForWizards, startMagicPhase, storeMagicDice } from './magic.js'
import { endOfMagicEffects, endOfPhaseEffects } from './spellPhases.js'
import { startOfTurn as terrainStartOfTurn, endOfMovement as terrainEndOfMovement, endOfShooting as terrainEndOfShooting, endOfTurnHits, templeOfSkulls } from './terrainFeatures.js'
import { buildingsStartOfTurn } from './buildings.js'
import { itemsAtPhaseStart } from './phaseItems.js'
import { itemTablesAt } from './itemTables.js'

// WAP Rulebook p.7: a player turn has four phases: Movement, Magic, Shooting, Close Combat.
// WAP Rulebook p.9 (and p.16-17): the Movement phase runs Start of Turn, Charge (declare charges and reactions, then
// charge moves), Compulsory Moves (fleeing units first: Rally Fleeing Units p.16, then the rest) and Remaining Moves.
export const SUBPHASES = {
  movement: ['start', 'charges', 'chargeMoves', 'compulsory', 'remaining'],
  // WAP Rulebook p.7: all spellcasting is in the Magic phase (one sub-phase for now)
  magic: ['magic'],
  shooting: ['shoot'],
  combat: ['fight']
}
export const SUB_NAMES = {
  start: 'Start of turn',
  charges: 'Declare charges',
  chargeMoves: 'Charge moves',
  compulsory: 'Compulsory moves (rally, flee)',
  remaining: 'Remaining moves',
  magic: 'Cast spells',
  shoot: 'Shoot',
  fight: 'Choose & fight combats'
}

const ORDER = ['movement', 'magic', 'shooting', 'combat']

export function setSub (game, phase, sub) {
  const newPhase = game.phase !== phase
  if (newPhase) armyHooks.phaseStart(game, null, { phase })
  game.phase = phase
  game.sub = sub
  game.subName = SUB_NAMES[sub]
  armyHooks.subPhaseStart(game, null, { phase, sub })
  if (phase === 'magic' && newPhase) startMagicPhase(game) // WAP p.20: roll the Winds of Magic when the phase starts
  if (newPhase) {
    // one Panic test a phase (the-psychology-of-war__no-need-for-hysterics-psychology.md), one
    // flee move a phase, and heavy casualties are counted from the start of the phase
    for (const u of game.units) {
      u.status.panicTested = false
      u.status.fledThisPhase = false
      u.status.foughtThisPhase = false
      u.status.phaseStartCount = u.models.filter(m => m.wounds > 0).length
      u.status.phaseStartUS = unitStrength(u) // WAP Rulebook p.40-41: Panic is judged on Unit Strength at the start of the phase
    }
    // items striking at the start of their bearer's Magic or Shooting phase (phaseItems.js): after the phase's casualty count is
    // taken, so their casualties count toward Panic (WAP Rulebook p.40-41)
    itemsAtPhaseStart(game, phase)
    if (phase === 'shooting') itemTablesAt(game, 'shooting') // (the Trickster's Quiver)
  }
}

// Clear the per-turn marks on the active player's units at the start of their turn.
export function beginTurn (game) {
  // (magic-item__horn-of-the-wild-hunt.md: its Frenzy lasts until the end of the turn it was sounded — woodelves.js)
  hornEnds(game)
  armyHooks.turnStart(game, null, {})
  healAtTurnStart(game) // items that heal their bearer at the start of a turn (heal.js)
  endEffects(game, 'startOfTurn', game.active)
  // items rolling a table at the start of each of your turns (itemTables.js): after last turn's results have ended, or the
  // new result (lasting "until the start of your next turn") would be ended at once
  itemTablesAt(game, 'turn')
  newTurnForWizards(game)
  for (const u of unitsOf(game, game.active)) {
    Object.assign(u.status, { charged: false, chargeFailed: false, moved: false, marched: false, reformed: false, shot: false, rallied: false, countsAsMoved: false, marchTested: null, steppedForward: false, fled: false, declaredCharge: null, fearTested: false, disordered: false, rallyCried: false, noMarch: false, joinedThisTurn: false, randomMove: null, steamBonus: 0, noTurns: false, freeReformed: false, reserveMoved: false, reserveMoving: false })
  }
  for (const u of game.units) {
    // magic-item__battleaxe-of-the-last-big-war-cry.md: its Extra Attacks are gone after the Combat phase a 6 was rolled
    if (u.status.extraAttacksLostAfterPhase) u.status.extraAttacksLost = true
    u.status.terrorTested = false
    u.status.mustFlee = false
    u.status.counterCharged = false
  }
  for (const u of unitsOf(game, 1 - game.active)) {
    Object.assign(u.status, { stoodAndShot: false, reaction: null })
  }
  // (after the turn's slate is wiped: some of these use up a unit's move)
  for (const u of game.units.filter(x => x.side === game.active && x.status.mirage)) mirageWalk(game, u)
  gearTurnStart(game)
  spellsTurnStart(game)
  // WAP Rulebook p.78 (Sinister Statue): at the start of each player turn, a die per unit within 6"
  terrainStartOfTurn(game)
  // WAP Rulebook p.74 (Temple of Skulls): a character on it may embrace the Chaos Gods at the start of the player turn (status.embrace set by its player)
  for (const u of unitsOf(game, game.active)) if (u.status.embrace) { u.status.embrace = false; if ((game.terrain || []).some(f => f.feature === 'temple-of-skulls' && polyDist(corners(u), f.poly) < 1e-6)) templeOfSkulls(game, u, x => { x.models.forEach(m => { m.wounds = 0 }); removeUnit(game, x, 'taken by the Chaos Gods') }) }
  buildingsStartOfTurn(game)
  setSub(game, 'movement', 'start')
}

// The next sub-phase, phase, turn or round. Returns what it moved to.
export function nextStep (game) {
  const subs = SUBPHASES[game.phase]
  const i = subs.indexOf(game.sub)
  armyHooks.subPhaseEnd(game, null, { phase: game.phase, sub: game.sub })
  if (i < subs.length - 1) { setSub(game, game.phase, subs[i + 1]); return game.sub }
  // the end of a phase: the Death of a General's first tests (special-rules__the-death-of-a-general.md); The Hunger
  // feeds at the end of a Combat phase (special-rules__the-hunger.md) (vampires.js)
  for (const s of fallenPending(game)) crumble(game, s, leadershipTest, applyWounds)
  if (game.phase === 'combat') hungerFeeds(game)
  // spell effects that fire as a phase ends (vortex moves and Fire-Cloak hits at the end of the Magic phase, WAP Rulebook p.21, p.90;
  // Flame Cage when its target has moved, fled or pursued, p.90)
  if (game.phase === 'magic') { storeMagicDice(game); endOfMagicEffects(game) } // (items storing unused dice: magic.js)
  // named terrain that fires as a phase ends: WAP Rulebook p.75-76 (Wildwood, Mist-Wreathed Swamp), p.78 (Wyrding Well) at the end of Movement; p.81 (Haunted Mansion) at the end of Shooting
  if (game.phase === 'movement') terrainEndOfMovement(game)
  if (game.phase === 'shooting') terrainEndOfShooting(game)
  endOfPhaseEffects(game, game.phase)
  armyHooks.phaseEnd(game, null, { phase: game.phase })
  game.lastShooter = null // (whose shooting it was: only for that phase — tombkings.js)
  const p = ORDER.indexOf(game.phase)
  if (p < ORDER.length - 1) {
    const ph = ORDER[p + 1]
    setSub(game, ph, SUBPHASES[ph][0])
    return game.sub
  }
  endEffects(game, 'endOfTurn')
  gearTurnEnd(game)
  // (an entangled unit has now missed its Movement phase: the Binding Bolas, rules/gearShooting.js)
  for (const u of game.units) if (u.side === game.active && u.status.entangled) delete u.status.entangled
  armyHooks.turnEnd(game, null, {})
  endOfTurnHits(game) // WAP Rulebook p.75 (Boiling Flood): a model in it at the end of any turn takes a Strength 4 hit
  // end of the turn: First Charge disruption lasts to the end of the Combat phase; the
  // Frenzy bonus for following up lasts to the end of the next turn
  for (const u of game.units) {
    u.status.disruptedUntilEndOfCombat = false
    if (u.side !== game.active) u.status.followedUp = false
    u.status.standShootWounds = 0
    // the charge is over at the end of the turn it was made in — except that a unit that pursued
    // into a fight counts as having charged during the next turn (the-combat-phase__catching-the-curs.md)
    if (u.status.pursuedIn && u.status.engaged) { u.status.charged = true; u.status.chargeDistance = 0 } else { u.status.charged = false; u.status.chargeDistance = 0 }
    u.status.pursuedIn = false
    u.status.impactDone = false
  }
  if (game.active === game.first) {
    game.active = 1 - game.first
  } else {
    if (game.round >= game.rounds || endOfRoundEnds(game)) { // WAP Rulebook p.89: the Watchtower's D6 end
      game.phase = 'over'
      game.sub = null
      game.subName = ''
      say(game, 'h', `The battle ends after round ${game.round}.`)
      return null
    }
    game.round++
    game.active = game.first
    say(game, 'h', `ROUND ${game.round}`)
  }
  say(game, 'h', `${sideName(game, game.active)} — TURN ${game.round}`)
  fragileRoll(game, game.active) // WAP Rulebook p.85 (Fragile Alliances): no-op without one
  beginTurn(game)
  return game.sub
}
