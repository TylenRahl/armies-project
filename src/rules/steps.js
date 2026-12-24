// Entering a sub-phase: the parts of the turn that happen by themselves when a step begins (the Ambushers'
// arrival rolls, the Start of Turn effects, Impetuous charges, the charge reactions and charge moves, rallying and
// fleeing, the Fanatics' spins), and the taking back of a move in Remaining Moves. Pure rules, no rendering.
//
// Used by rules/actions.js (the action dispatcher): the 'advance', 'firstTurn', 'bringReserves' and 'resume' actions
// end by entering a step, and the 'move' / 'reform' / 'undoMove' actions keep the undo list. These were in
// ui/phases.js; they live here so that a battle replayed from its actions (online play) makes the same rolls in
// the same order without the screen.
//
// `io`: what the rules may ask of the players and the screen while a step is entered.
//   io.ask(question, [[label, value]], { side })   a question with one answer per button, answered by `side`'s
//                                          player (recorded with its side: rules/actions.js)
//   io.pickPoint(question, ok, cancel, { side })   a point on the table, or null (recorded the same way)
//   io.fx.*                                screen-only hooks, all optional (nothing is done without a screen):
//     enter()      a step is entered: the screen leaves any mode and clears its question
//     render()     the side panel is redrawn now (it was, in the screen's old code, at this point)
//     blank()      the buttons are taken away while the charges are answered and moved
//     refresh()    the table is redrawn
//     circles(cs)  rings drawn on the table
//     settle()     a promise: the shots on the table have landed

import { sideName, unitsOf, say } from './game.js'
import { isDead, hasRule, distanceBetween, centre } from './units.js'
import { nextStep } from './turn.js'
import { checkVictory } from './victory.js'
import { syncJoined } from './joining.js'
import { ambushRolls, decideArrival, sneaky, arrivals, placeReinforcement, isGreenKnight } from './ambush.js'
import { returnFromPursuit } from './movement.js'
import { reactionsFor, resolveCharge, fleeFrom, fleeMove, greatestDanger, impetuousTests, counterCharge, declareCharge } from './charge.js'
import { rallyPhase, startOfTurn, canCallWaaagh } from './strategy.js'
import { standAndShoot } from './shooting.js'
import { castable, boundCastable } from './magic.js'
import { moveVortices } from './spells.js'
import { randomMovers } from './randomMovement.js'
import { canRelease, fanaticsToMove, choosesDirection, moveFanatic, randomAngle } from './fanatics.js'
import { canSetGrudgestone } from './dwarfs.js'
import { commandItems, activatedItems } from './commandItems.js'
import { canHunger } from './trolls.js'
import { canGaze } from './chaos.js'
import { canSkaryn, canHorn } from './woodelves.js'
import { canGoad } from './darkelves.js'
import { canInvoke } from './vampires.js'
import { canRoar } from './armies/lizardmen.js'
import { prayersOf, supportersOf, supportAction, supportChargeTargets, supportCharge, canSupportFire } from './armies/empire.js'

const fx = (io, name, ...args) => io?.fx?.[name]?.(...args)

// A priest who may still pray this turn (WAP Empire p.17: one attempt per priest per turn), the same test the
// Pray button uses (ui/phases.js). The Start of Turn waits for the player while one exists.
export const canPrayNow = (game, c) => prayersOf(c).length > 0 && !c.status.fleeing && !c.status.removed &&
  c.status.prayedTurn !== `${game.round}:${game.active}`

// WAP Rulebook p.42 (Ambushers): a unit that arrives does so in the Remaining Moves sub-phase; the Green Knight (not an
// Ambusher) still comes on in Compulsory Moves. Their player clicks the battlefield edge for each (rules/ambush.js).
const arrivalsNow = (game, side) => arrivals(game, side).filter(u => (game.sub === 'remaining') !== isGreenKnight(u))
// True when there were arrivals to place (they are placed, then the step is entered again).
async function placeArrivals (game, side, io) {
  if (!arrivalsNow(game, side).length) return false
  syncJoined(game); fx(io, 'render')
  for (const u of arrivalsNow(game, side)) {
    for (;;) {
      const p = await io.pickPoint(isGreenKnight(u) ? `${sideName(game, side)}: ${u.name} awakens. Click inside a wood, marsh or stream — he must stand wholly within it, not within 1" of an enemy.` : `${sideName(game, side)}: ${u.name} arrives (Ambushers). Click near a battlefield edge — it stands with its rear on the nearest edge, facing the centre, not within 8" of an enemy.`, () => true, 'Hold it back until next turn', { side })
      if (!p) { u.status.arriving = false; say(game, '', `${u.name} stays in reserve this turn.`); break }
      const r = placeReinforcement(game, u, p)
      if (r.ok) break
      say(game, 'bad', `${u.name} cannot arrive there: ${r.reason}.`)
    }
  }
  fx(io, 'refresh')
  await enterStep(game, io)
  return true
}
// (the 'bringReserves' action: a scenario reserve called on in Remaining Moves)
export async function bringReserves (game, u, io) {
  u.status.arriving = true
  if (!(await placeArrivals(game, game.active, io))) u.status.arriving = false
}

// Entering the sub-phase the game stands in: the automatic parts happen here; it returns when the player has
// something to do (or the battle is over). It moves on by itself through steps where nothing waits for the player.
export async function enterStep (game, io) {
  game.moveUndo = []
  fx(io, 'enter')
  const side = game.active
  switch (game.sub) {
    case 'start': {
      say(game, 'h', `${sideName(game, side)} — MOVEMENT PHASE: start of turn`)
      // Ambushers in reserve roll to arrive (rules/ambush.js) — first, before anything else here
      const rolls = ambushRolls(game, side)
      if (rolls.length) {
        for (const r of rolls) {
          let mod = 0
          // special-rules__all-sneaky-like.md: +1 or -1 to the roll, its player's choice
          if (!r.auto && sneaky(game, r.unit)) mod = await io.ask(`${r.unit.name} rolled ${r.roll} to arrive (4+). All Sneaky Like: modify it?`, [['No change', 0], [`+1 (${r.roll + 1})`, 1], [`-1 (${r.roll - 1})`, -1]], { side: r.unit.side })
          decideArrival(game, r, mod || 0)
        }
        return enterStep(game, io)
      }
      moveVortices(game)
      startOfTurn(game)
      // Thorgrim may set the Grudgestone now (rules/dwarfs.js)
      if (game.units.some(c => canSetGrudgestone(game, c))) { say(game, 'h', 'Start of Turn: Thorgrim may SET THE GRUDGESTONE. Select him (or his unit), or END START OF TURN.'); return }
      // Night Goblin Mobs may release their Fanatics now (special-rules__release-the-fanatics.md)
      if (unitsOf(game, side).some(u => canRelease(game, u).ok)) {
        say(game, 'h', 'Start of Turn: a Night Goblin Mob may RELEASE FANATICS. Select it, then click where each lands (within 3"); END START OF TURN when done.')
        return
      }
      // (WAP Rulebook p.9: there is no separate Command sub-phase; its abilities happen here, in the Start of Turn)
      // potions and other items used now (commandItems.js)
      // (an item usable "at the start of any turn" is offered to the other player too: commandItems.js activatedItems)
      if (game.units.some(c => c.side !== side && activatedItems(game, c).some(x => !x.why))) {
        say(game, 'h', 'Start of Turn: the OTHER player has a character with an item usable at the start of any turn (select it to use it), or END START OF TURN.')
        return
      }
      if (game.units.some(c => c.side === side && (commandItems(game, c).some(x => !x.why) || canPrayNow(game, c) || canHunger(game, c) || canGaze(game, c) || canSkaryn(game, c) || canHorn(game, c) || canGoad(game, c) || canInvoke(game, c) || canRoar(game, c)))) {
        say(game, 'h', 'Start of Turn: a character may use a potion or another magic item, a Warrior Priest pray, a Troll Hag feed (Indiscriminate Hunger), or a Champion of Chaos seek the Gaze of the Gods, now. Select it (or its unit); then END START OF TURN.')
        return
      }
      if (unitsOf(game, side).some(u => canCallWaaagh(game, u)) || game.units.some(c => c.side === side && c.status.joinedTo && canCallWaaagh(game, c))) {
        say(game, 'h', 'Start of Turn: a character may call the WAAAGH! (once a game). Select it, or the unit it is with; then END START OF TURN.')
        return
      }
      nextStep(game)
      return enterStep(game, io)
    }
    case 'magic':
      // Enchantment and Hex spells (magic__casting-spells.md): wait here only if a Wizard can cast
      if (!game.units.some(u => u.side === side && u.placed && !u.status.removed && (castable(game, u).length || boundCastable(game, u).length))) { nextStep(game); return enterStep(game, io) }
      say(game, 'h', 'Magic phase: select a Wizard to cast a spell, then END MAGIC.')
      return
    case 'charges': {
      say(game, 'h', `${sideName(game, side)} — MOVEMENT PHASE: declare charges. Select one of your units, then CHARGE and click the enemy.`)
      const must = impetuousTests(game)
      if (must.length) {
        syncJoined(game); fx(io, 'render')
        for (const m of must) {
          const t = m.targets.length === 1 ? m.targets[0] : await io.ask(`${m.unit.name} failed its Impetuous test and must charge. Which enemy?`, m.targets.map(t => [t.name, t]), { side: m.unit.side })
          declareCharge(game, m.unit, t)
        }
      }
      return
    }
    case 'chargeMoves':
      try { return await reactions(game, io) } catch (e) { say(game, 'bad', 'Error while resolving charges: ' + e.message); throw e }
    case 'compulsory': {
      // Ambushers arriving: their player clicks the battlefield edge for each (rules/ambush.js)
      if (await placeArrivals(game, side, io)) return
      for (const u of game.units.filter(u => u.side === side && u.status.offTable && !u.status.removed)) returnFromPursuit(game, u)
      // WAP Rulebook p.16: fleeing units first take their Rally test; those that fail then flee
      if (game.rallyKey !== `${game.round}:${side}`) { game.rallyKey = `${game.round}:${side}`; rallyPhase(game) }
      const fleeing = unitsOf(game, side).filter(u => u.placed && u.status.fleeing && !u.status.rallied && !u.status.fledThisPhase)
      for (const u of fleeing) fleeMove(game, u, { label: 'keeps fleeing (compulsory move)' })
      const fans = fanaticsToMove(game)
      // Random Movement units (Squig Hoppers, Mangler Squigs) wait for their player here
      const finish = () => {
        if (randomMovers(game).length) {
          say(game, 'h', `Compulsory moves: ${randomMovers(game).map(u => u.name).join(', ')} move${randomMovers(game).length === 1 ? 's' : ''} a random distance. Select ${randomMovers(game).length === 1 ? 'it' : 'each'}, ROLL, then move it, bound into an enemy, or leave it; END COMPULSORY MOVES when done.`)
          return
        }
        nextStep(game)
        return enterStep(game, io)
      }
      if (!fleeing.length && !fans.length && !randomMovers(game).length) say(game, '', 'Compulsory moves: none.')
      if (!fans.length) return finish()
      // Fanatics: the ones just released go where their player points; the rest spin at random
      syncJoined(game); fx(io, 'render')
      // (an error is not caught here: a replay with a wrong kept answer must say so, and the screen shows it)
      for (const f of fans) {
        if (f.status.removed) continue
        let angle
        if (choosesDirection(game, f)) {
          fx(io, 'circles', [{ at: centre(f), r: 12, colour: 0xffa040 }])
          const p = await io.pickPoint(`${sideName(game, f.side)}: click the direction this Fanatic spins in (it goes 2D6").`, q => Math.hypot(q.x - centre(f).x, q.y - centre(f).y) > 0.5, 'Let it spin at random', { side: f.side })
          fx(io, 'circles', [])
          f.status.fanatic.chosen = !!p
          angle = p ? Math.atan2(p.y - centre(f).y, p.x - centre(f).x) : randomAngle(game)
        } else { f.status.fanatic.chosen = false; angle = randomAngle(game) }
        moveFanatic(game, f, angle, f.side === side ? '' : ` (${sideName(game, f.side)})`)
        fx(io, 'refresh')
      }
      if (checkVictory(game)) return
      return finish()
    }
    case 'remaining':
      if (await placeArrivals(game, side, io)) return
      say(game, 'h', 'Remaining moves. Select a unit and move it; END MOVEMENT when done.')
      return
    case 'shoot':
      say(game, 'h', `${sideName(game, side)} — SHOOTING PHASE. Select a unit with missile weapons, then SHOOT and click the target.`)
      return
    case 'fight':
      say(game, 'h', `${sideName(game, side)} — COMBAT PHASE.`)
  }
}

// The inactive player answers each charge, then the charges are moved; then the Compulsory Moves are entered.
async function reactions (game, io) {
  fx(io, 'blank')
  const chargers = unitsOf(game, game.active).filter(u => u.status.declaredCharge)
  // (WAP Rulebook p.23: a charge that must also take in a unit it would touch, `also`, puts that unit to its own reaction)
  // (a charger that panicked at another unit's Stand & Shoot has no charge left)
  const aimedAt = c => c.status.declaredCharge ? [c.status.declaredCharge.target, ...(c.status.declaredCharge.also || [])] : []
  const targets = [...new Set(chargers.flatMap(aimedAt))].map(id => game.units.find(x => x.id === id))
  for (const t of targets) {
    if (!t || t.status.removed) continue
    let by = chargers.filter(c => aimedAt(c).includes(t.id))
    const options = reactionsFor(game, t, by[0])
    const label = { hold: 'Hold', stand: 'Stand & Shoot', flee: 'Flee', fireflee: 'Fire & Flee', counter: 'Counter Charge' }
    // what each reaction does, on its button, so the player being charged need not know the rules by heart
    // WAP Rulebook p.10 (Hold, Stand and Shoot, Flee: Main Rulebook p.21-22), p.44 (Fire & Flee)
    const does = {
      hold: 'stay put and fight the chargers when they arrive',
      stand: 'shoot at the chargers now, then stay put and fight',
      flee: `turn and run 2D6" straight away from the chargers; they may still catch it and cut it down`,
      fireflee: 'shoot at the chargers now, then turn and run 2D6"',
      counter: 'charge out to meet them'
    }
    let choice = options[0]
    if (options.length > 1) {
      const dist = Math.min(...by.map(b => distanceBetween(b, t)))
      choice = await io.ask(`${sideName(game, t.side).toUpperCase()} ANSWERS A CHARGE (it is not your turn, but this choice is yours). ${t.name} is charged by ${by.map(b => b.name).join(' and ')}, ${dist.toFixed(1)}" away. ` +
        'Choose how it reacts; after this the chargers roll for their charge distance and move.', options.map(o => [`${label[o]}: ${does[o]}`, o]), { side: t.side })
    }
    say(game, '', `${t.name} reacts: ${label[choice].toUpperCase()}.`)
    t.status.reaction = choice
    if (choice === 'flee') fleeFrom(game, t, greatestDanger(game, by), { label: 'flees from the charge', reaction: true })
    if (choice === 'stand' || choice === 'fireflee') {
      t.status.stoodAndShot = true
      await standAndShoot(game, t, by[0])
      // its arrows reach the chargers before the dead are taken off and the charge goes on (view/shotFx.js)
      await fx(io, 'settle')
    }
    if (choice === 'fireflee' && !t.status.removed) fleeFrom(game, t, greatestDanger(game, by), { label: 'fires and flees', keepHighest: true, noSwift: true, reaction: true }) // WAP Rulebook p.44: Fire & Flee flees by a plain 2D6, no Swiftstride
    if (choice === 'counter') counterCharge(game, t, by[0])
    // its detachments may support it (warhammer-armies__supporting-actions.md)
    if (choice !== 'flee' && choice !== 'fireflee') {
      for (const d of supportersOf(game, t, choice === 'stand' ? 'standAndShoot' : choice)) {
        const alive = by.filter(c => !c.status.removed && !isDead(c) && c.placed)
        if (!alive.length) break
        by = alive
        const names = { fire: 'Support Fire (Stand & Shoot)', charge: 'Support Charge (at the end of the Charge Moves)', none: 'No supporting action' }
        const opts = [...(canSupportFire(d, distanceBetween(d, by[0]), by[0].profile?.M ?? by[0].models?.[0]?.profile?.M ?? 0) ? ['fire'] : []), 'charge', 'none']
        const a = await io.ask(`${sideName(game, d.side)}: ${d.name} may support ${t.name}. Which Support Action (Leadership test)?`, opts.map(o => [names[o], o]), { side: d.side })
        const r = await supportAction(game, d, t, by[0], a)
        if (!r.ok) say(game, 'bad', r.reason)
        if (a === 'fire') await fx(io, 'settle')
      }
    }
  }
  for (const c of chargers) {
    if (isDead(c) || c.status.removed) continue
    // tow: special-rules__temperamental.md: its player chooses Bang! or Phweee! for a natural 1 on the Charge roll
    if (hasRule(c, 'Temperamental')) c.status.temperChoice = await io.ask(`${c.name} charges: if its Charge roll shows a natural 1 — Bang! (lose a Wound, keep going) or Phweee! (halt)?`, [['Bang!', 'bang'], ['Phweee!', 'phweee']], { side: c.side })
    resolveCharge(game, c)
  }
  // Supporting Charges, out of sequence, at the end of the Charge Moves sub-phase
  for (const d of game.units.filter(x => x.side !== game.active && x.status.supportCharge)) {
    const ts = supportChargeTargets(game, d)
    if (!ts.length) { say(game, '', `${d.name}: no enemy charged into its regiment; no Supporting Charge.`); d.status.supportCharge = null; continue }
    const t = ts.length === 1 ? ts[0] : await io.ask(`${sideName(game, d.side)}: ${d.name} makes its Supporting Charge at which enemy?`, ts.map(x => [x.name, x]), { side: d.side })
    supportCharge(game, d, t)
  }
  fx(io, 'clearOverlays')
  nextStep(game) // to compulsory moves
  return enterStep(game, io)
}

// ---------- UNDO MOVE ----------
// A unit's move in the Remaining Moves sub-phase can be taken back, the last first, for as long as nothing has
// happened since: no dice rolled (a march test, a Dangerous Terrain test) and nothing written to the log but the
// moves themselves. A move that rolled dice cannot be taken back at all — undoing it would let a bad roll be rolled
// again, and the one random source exists so that it cannot be.
// (Not a printed rule: on a real table a move is only finished when the player lets go of the models.)
// The list is game.moveUndo, emptied each time a step is entered.
const removedCount = game => game.units.filter(x => x.status.removed || isDead(x)).length
const saveUnit = x => ({ x, pos: { ...x.pos }, facing: x.facing, files: x.files, formation: x.formation, placed: x.placed, status: { ...x.status } })
function restoreUnit (s) {
  Object.assign(s.x, { pos: { ...s.pos }, facing: s.facing, files: s.files, formation: s.formation, placed: s.placed })
  for (const k of Object.keys(s.x.status)) if (!(k in s.status)) delete s.x.status[k]
  Object.assign(s.x.status, s.status)
}
// make the move with `doIt`, keeping what is needed to take it back
export function withUndo (game, u, doIt) {
  if (game.sub !== 'remaining') return doIt()
  const before = { log: game.log.length, rng: game.rng.state(), removed: removedCount(game), units: game.units.map(saveUnit) }
  const r = doIt()
  if (!r?.ok) return r
  game.moveUndo ??= []
  if (game.rng.state() !== before.rng || removedCount(game) !== before.removed) {
    game.moveUndo.length = 0
    say(game, '', `(${u.name}'s move rolled dice: it cannot be undone.)`)
    return r
  }
  // (something happened between the last move and this one: the older moves stay where they are)
  if (game.moveUndo.at(-1)?.logAfter !== before.log) game.moveUndo.length = 0
  game.moveUndo.push({ name: u.name, saved: before.units, logBefore: before.log, logAfter: game.log.length, rngAfter: game.rng.state() })
  return r
}
// the move that may be taken back now, or null
export function undoableMove (game) {
  const top = game.moveUndo?.at(-1)
  if (!top) return null
  if (game.sub !== 'remaining' || game.log.length !== top.logAfter || game.rng.state() !== top.rngAfter) { game.moveUndo.length = 0; return null }
  return top
}
export function undoMove (game) {
  const top = undoableMove(game)
  if (!top) return { ok: false, reason: 'no move to take back' }
  game.moveUndo.pop()
  for (const s of top.saved) restoreUnit(s)
  syncJoined(game)
  say(game, '', `UNDO: ${top.name} — its move is taken back; it stands where it was.`)
  const prev = game.moveUndo.at(-1)
  if (prev) { if (prev.logAfter === top.logBefore) prev.logAfter = game.log.length; else game.moveUndo.length = 0 }
  return { ok: true }
}
