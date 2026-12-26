// The phases on the battle screen: which buttons the side panel offers, and the modes that
// take the table's clicks. The rules themselves are all in src/rules.

import { isKey } from '../shared/keys.js'
import { canRoar } from '../rules/armies/lizardmen.js'
// (Desert Dead: My Will Be Done is a passive rule in WAP, rules/armies/desert-dead.js; no Command action)
import { canSkaryn, canHorn } from '../rules/woodelves.js'
import { canGoad, goadTargets } from '../rules/darkelves.js'
import { canInvoke, nehekTargets, canDirge } from '../rules/vampires.js'
import { sightTo } from '../rules/sight.js'
import { commandRange } from '../rules/leadership.js'
import { canGaze } from '../rules/chaos.js'
import { canSetGrudgestone } from '../rules/dwarfs.js'
import { weaponChoices } from '../rules/specialShots.js'
import { hasSteamPower } from '../rules/vehicles.js'
import { canHunger, hungerTargets } from '../rules/trolls.js'
import { buildingOf, canGarrison } from '../rules/buildings.js'
import { sideName, onTable } from '../rules/game.js'
import { modelCount, filesOf, corners, centre, isDead, hasRule, formationsOf, FORMATION_NAMES, distanceBetween } from '../rules/units.js'
import { polyDist, add, sub, dirOf, rightOf, dot, angleOf, normAngle } from '../rules/geometry.js'
import { checkMove, movementOf, flyMovement, hasFreeReform, freeReformSteps, pivotsFreely, isMarchingColumn, snapshot, restore, applyStep, isLumbering, canFellRedress, canFreeReform, canReserveMove, canGreenStep } from '../rules/movement.js'
import { canDeclareCharge, maxChargeRange, anyChargeTarget, chargeChance } from '../rules/charge.js'
import { canCallWaaagh } from '../rules/strategy.js'
import { shootingTargets, canShoot, shotPreview, crewShotPreview } from '../rules/shooting.js'
import { combatsToFight } from '../rules/combat.js'
import { isCharacter, joinedOf, canLeave, syncJoined, hostOf, canJoin } from '../rules/joining.js'
import { castable, spellTargets, needsPoint, baseRange, boundCastable, vortexPointOk } from '../rules/magic.js'
import { canPloy } from '../rules/ploys.js'
import { spellById } from '../data/wap/lores.js'
import { vanguardUnits } from '../rules/vanguard.js'
import { extraOn } from '../shared/options.js'
import { terrainOf, kindOf } from '../rules/terrain.js'
import { typeRules } from '../rules/winds.js'
import { commandItems, periaptUnits, activatedItems } from '../rules/commandItems.js'
import { prayersOf, prayerLimit, PRAYERS } from '../rules/armies/empire.js'
import { itemName } from '../rules/items.js'
import { hasSmoke } from '../rules/armies/skavenRules.js'
import { canReveal } from '../rules/hidden.js'
import { PRAYERS as ARABY_PRAYERS } from '../rules/armies/araby.js'
import { PRAYERS as FROSTLAND_PRAYERS } from '../rules/armies/frostland.js'
import { PRAYERS as ESTALIA_PRAYERS } from '../rules/armies/estalia.js'
import { PRAYERS as NIPPON_PRAYERS } from '../rules/armies/nippon.js'
import { isWarMachine, machineWeapon } from '../rules/warMachines.js'
import { hasRandomMovement, randomMovementDice, randomContactTargets } from '../rules/randomMovement.js'
import { act } from '../rules/actions.js'
import { undoableMove } from '../rules/steps.js'
import { canRelease } from '../rules/fanatics.js'

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) e.append(k); return e }

// The first turn: `side` takes it (the 'firstTurn' action: rules/actions.js), its Start of Turn is entered.
export function phaseActions (ui, side) {
  ui.undoMove = () => undoMove(ui)
  if (!ui.started) {
    ui.started = true
    return runStep(ui, { type: 'firstTurn', side })
  }
  render(ui)
}

// A battle set up already in the middle of a turn (a test set-up): its
// turn has begun, so the sub-phase it stands in is entered without beginning the turn again.
export function resumeAt (ui) {
  ui.started = true
  ui.undoMove = () => undoMove(ui)
  return runStep(ui, { type: 'resume' })
}

// ---------- the actions ----------
// Every change a player makes goes through the action dispatcher (rules/actions.js act): the screen names the units
// by id, and the questions the rules ask on the way are put to the players here and kept with the action. `io` is
// what the rules may ask of this screen while an action is worked out (rules/steps.js lists the hooks).
export function ioFor (ui, { refreshOnAnswer = false } = {}) {
  return {
    // (a weapon picked at Step 1.1, p.213, changes the picture and the stats panel at once: refresh once the answer is recorded)
    // (the last argument says whether the question may be taken away unanswered: rules/actions.js makeAsk)
    // (the second says who answers: ui.answerFor, the seam online play takes over, ui/battle.js)
    answerFor: refreshOnAnswer ? async (side, q, a, c) => { const v = await ui.answerFor(side, q, a, c); setTimeout(() => ui.refresh(), 0); return v } : (side, q, a, c) => ui.answerFor(side, q, a, c),
    pickPoint: (q, cancelLabel, o) => ui.computerSide != null && o?.side === ui.computerSide ? Promise.resolve(ui.computerPoint(q)) : pickPoint(ui, q, cancelLabel, { side: o?.side ?? null }),
    // (a short message on the screen, not in the roll log: a click far off the table, rules/actions.js makePickPoint)
    notice: text => ui.notice?.(text),
    fx: {
      enter: () => { ui.setMode(null); ui.clearAsk() },
      render: () => render(ui),
      blank: () => { ui.phaseButtons = []; ui.actions = []; ui.refresh() },
      refresh: () => ui.refresh?.(),
      circles: cs => ui.board.setCircles(cs),
      settle: () => ui.board?.settle?.(),
      clearOverlays: () => ui.board.clearOverlays(),
      castSpellFx: x => ui.board?.castSpellFx?.(x),
      // (a dispel: the camera goes to the halfway point between the caster and the wizard who dispels it)
      dispelSpellFx: async x => {
        const flight = cinematicMidway(ui, x.caster, x.by)
        try { return await ui.board?.dispelSpellFx?.(x) } finally { if (flight?.own) cinematicBack(ui, flight) }
      }
    }
  }
}
// doAct: an action from this screen.
// - Another action still being worked out (act refuses it, { ok: false, busy: true }): the screen says to wait, and
//   the refusal is returned for the caller to stop at; nothing is done.
// - An error in the action, at once or later in its promise: the game is half-changed, so the screen rolls it back
//   (ui/battle.js rollBack: the battle made again from the kept actions, the screen started again on it). The caller
//   gets { ok: false, undone: true, error } and finds this screen closed (ui.dead): it stops there too.
export const WAIT_TEXT = 'Wait — the last action is still being resolved.'
export function doAct (ui, action, opts) {
  if (ui.dead) return { ok: false, dead: true, reason: 'this battle screen has been closed' }
  let r
  const flown = cinematic(ui, action)
  // (online, ui/lockstep.js: the action is sent to the friend's copy as well, and only when it is this player's moment;
  // the refusal, notYours, says why itself)
  try { r = ui.online ? ui.online.act(action, ioFor(ui, opts)) : act(ui.game, action, ioFor(ui, opts)) } catch (e) { cinematicBack(ui, flown); return undone(ui, e) }
  if (r && r.busy) { cinematicBack(ui, flown); if (!r.notYours) ui.notice?.(WAIT_TEXT); return r }
  if (r && typeof r.then === 'function') return r.then(v => { cinematicBack(ui, flown); return v }, e => { cinematicBack(ui, flown); return undone(ui, e) })
  cinematicBack(ui, flown)
  return r
}

// THE CINEMATIC ZOOM (Options > Zoom in on shots and spells; Void Wars has the same): when a unit shoots or casts a spell the camera
// flies in on the shooter and what it aims at, and once the volley or the spell has landed it waits a moment and flies back to where the
// player was looking. A pan or zoom of the player's own while it is in cancels the flight back. A picture only: no rule reads it.
const unitNamed = (game, id) => game.units.find(x => x.id === id)
function cinematic (ui, action) {
  if (action.type !== 'shoot' && action.type !== 'cast') return null
  if (!extraOn('cinematicZoom') || !ui.board?.frame || ui.game.phase === 'over') return null
  const g = ui.game
  const points = []
  for (const id of [action.unit, action.target]) {
    const u = id != null ? unitNamed(g, id) : null
    if (u) points.push(...corners(u))
  }
  if (action.point) points.push(action.point)
  if (points.length < 2) return null
  clearTimeout(ui.cineTimer)
  // (the camera may still be part-way back from the last shot, as it left it: the view to come back to is still the one before that)
  const home = ui.cineHome && ui.cineHome.touched === ui.board.touched ? ui.cineHome.back : null
  const flight = ui.cineFlight || { back: home || ui.board.cameraNow(), touched: ui.board.touched }
  ui.cineFlight = flight
  const aimed = action.point || (action.target != null && unitNamed(g, action.target) ? centre(unitNamed(g, action.target)) : null)
  ui.board.frame(points, 650, 3, aimed)
  return flight
}
function cinematicMidway (ui, a, b) {
  if (!extraOn('cinematicZoom') || !ui.board?.frame || !a || !b || a === b) return null
  clearTimeout(ui.cineTimer)
  const own = !ui.cineFlight // (nothing flown in yet: this flight ends with the dispel)
  const flight = ui.cineFlight || { back: ui.board.cameraNow(), touched: ui.board.touched, own }
  ui.cineFlight = flight
  // (no frame here: the board's own dispel effect carries the camera, from the caster along the counter-bolt: view/board.js dispelSpellFx)
  return flight
}
function cinematicBack (ui, flight) {
  if (!flight || ui.cineFlight !== flight) return
  clearTimeout(ui.cineTimer)
  ui.cineTimer = setTimeout(() => {
    if (ui.dead || ui.cineFlight !== flight) return
    ui.cineFlight = null
    // it pulls back only about halfway, so the shooters and what they hit stay big enough to see (TylenRahl, 2026-12-22: "the zoom out is a bit too much")
    if (ui.board.touched === flight.touched) { ui.board.restoreCamera(flight.back, 650, 0.5); ui.cineHome = { back: flight.back, touched: ui.board.touched } }
  }, 1300)
}
function undone (ui, e) {
  // (a screen with no rollBack — none here, but a harness may make one — is told of the error as before)
  if (!ui.rollBack) throw e
  ui.rollBack(e)
  return { ok: false, undone: true, error: e, reason: `undone after an error: ${e?.message || e}` }
}
// a button or key pressed while an action is still being worked out (a question waiting on the panel): only the
// wait message, nothing else happens
const whenFree = (ui, fn) => (...args) => { if (ui.game.acting) { ui.notice?.(WAIT_TEXT); return } return fn(...args) }

// An action that may enter the next step (the End button, the first turn, reserves called on): nothing else is
// pressed while it runs; the panel is drawn when it is done.
export async function runStep (ui, action) {
  ui.busy = true
  try { await doAct(ui, action) } catch (e) { showError(ui, e) } finally { ui.busy = false }
  render(ui)
}
// An action that failed with an error (rules/actions.js does not swallow them): said on the screen's log, not the
// game's (the battle's log is the same in every copy of it), and in the console.
export function showError (ui, e) {
  console.error(e)
  ui.log?.({ kind: 'bad', text: `Error: ${e?.message || e}. (This action was not kept.)` })
}

// UNDO MOVE: a move in Remaining Moves taken back while nothing has happened since (rules/steps.js undoMove)
function undoMove (ui) {
  if (ui.game.acting) { ui.notice?.(WAIT_TEXT); return }
  if (!undoableMove(ui.game) || ui.busy || ui.fighting) return
  if (doAct(ui, { type: 'undoMove' })?.undone) return
  ui.setMode(null)
  ui.clearAsk()
  render(ui)
}

function render (ui) {
  // (a screen closed meanwhile — rolled back after an error, or left — draws nothing more)
  if (ui.dead) return
  const game = ui.game
  // (joined characters follow their units; not while an action is being worked out: it does that itself)
  if (!game.acting) syncJoined(game)
  const u = ui.selected && !isDead(ui.selected) && !ui.selected.status.removed ? ui.selected : null
  ui.actions = []
  ui.phaseButtons = []
  if (game.phase === 'over') { ui.refresh(); return }
  const endLabel = { start: 'End Start of Turn', compulsory: 'End Compulsory moves', magic: 'End Magic phase', charges: 'Charges declared', remaining: 'End Movement phase', shoot: 'End Shooting phase', fight: 'End Combat phase (and the turn)' }[game.sub] || 'Next'
  const endBtn = el('button', { className: 'primary', textContent: endLabel })
  endBtn.onclick = () => {
    if (ui.game.acting) { ui.notice?.(WAIT_TEXT); return }
    if (ui.busy || ui.fighting) return
    // (the step must be finished first — every Random Movement rolled, every combat fought: the action says so)
    runStep(ui, { type: 'advance' })
  }
  ui.phaseButtons = ui.busy || ui.fighting ? [] : [endBtn]
  // UNDO MOVE, beside the End button (above)
  const back = !ui.busy && !ui.fighting && undoableMove(game)
  if (back) ui.phaseButtons.unshift(el('button', { className: 'undo', textContent: `Undo move: ${back.name} (Ctrl+Z)`, title: 'Put the unit back where it stood before its last move. Only while no dice have been rolled since.', onclick: () => undoMove(ui) }))

  buildActions(ui, u)
  ui.refresh()
}

// The buttons for unit `u` in this step, pushed onto ui.actions (the side panel's, or the guide's — actionsFor)
function buildActions (ui, u) {
  const game = ui.game
  const mine = u && u.side === game.active
  // (each button builds a plain action: units by id, rules/actions.js)
  const run = (action, opts) => doAct(ui, action, opts)
  const id = x => x?.id ?? null
  if (game.sub === 'compulsory' && u && mine && hasRandomMovement(u) && !u.status.engaged && !u.status.fleeing) {
    const r = u.status.randomMove
    if (!r) ui.actions.push([`Roll Random Movement (${randomMovementDice(u)})`, () => { run({ type: 'rollRandomMove', unit: u.id }); render(ui) }])
    else if (!r.done) {
      for (const x of randomContactTargets(game, u)) ui.actions.push([`Bound into ${x.t.name} (${x.needed.toFixed(1)}")`, () => { run({ type: 'randomContact', unit: u.id, target: x.t.id }); render(ui) }])
      ui.actions.push([`Move… (up to ${r.rolled}", forward and wheels)`, () => ui.setMode(moveMode(ui, u, false, true))])
      ui.actions.push(['Stay where it is', () => { run({ type: 'randomStay', unit: u.id }); render(ui) }])
    }
  }
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canSetGrudgestone(game, c))) ui.actions.push([`${c.name}: set the Grudgestone (no moving from here, Unbreakable)`, () => { run({ type: 'grudgestone', unit: c.id }); render(ui) }])
  if (game.sub === 'start' && u && u.fanaticsHidden && mine) {
    const c = canRelease(game, u)
    ui.actions.push([c.ok ? `Release a Fanatic (${u.fanaticsHidden} hidden)…` : `Cannot release Fanatics: ${c.reason}`, () => releaseMode(ui, u), !c.ok || !!ui.busy])
  }
  // (the known world Butcher's Cauldron offering is gone: the WAP Ogre Clans book has no such rule; Ogre rules live in rules/armies/ogre-clans.js)
  // (the known world Brayhorn and Swallow Whole buttons are gone: the WAP Beastmen book has no Brayhorn; its Swallow Whole is a pure function in rules/armies/beastmen.js, needs a combat hook)
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canGaze(game, c))) ui.actions.push([`${c.name}: seek the Gaze of the Gods (D6 on the table)`, () => { run({ type: 'gaze', unit: c.id }); render(ui) }])
  // the Wood Elves: Skaryn the Eye Thief, the Horn of the Wild Hunt (rules/woodelves.js)
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canSkaryn(game, c))) {
    const ts = onTable(game).filter(t => t.side !== c.side && distanceBetween(hostOf(game, c) || c, t) <= 18)
    if (ts.length) ui.actions.push([`${c.name}: send Skaryn the Eye Thief (D6, 3+: a S4 AP -1 hit within 18")`, async () => { const t = ts.length === 1 ? ts[0] : await ui.askAsync('Skaryn strikes at which enemy?', [...ts.map(x => [x.name, x]), ['Cancel', null]], { side: c.side }); if (!t) return; run({ type: 'skaryn', unit: c.id, target: id(t) }); render(ui) }])
  }
  // the Vampire Counts: the Invocation of Nehek; a Wailing Dirge in the Shooting phase (rules/vampires.js)
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canInvoke(game, c))) {
    const ts = nehekTargets(game, c, distanceBetween)
    if (ts.length) ui.actions.push([`${c.name}: the Invocation of Nehek (Leadership test; a Undead unit within 12" recovers Wounds)`, async () => { const t = ts.length === 1 ? ts[0] : await ui.askAsync('Raise which unit?', [...ts.map(x => [x.name, x]), ['Cancel', null]], { side: c.side }); if (!t) return; run({ type: 'nehek', unit: c.id, target: id(t) }); render(ui) }])
  }
  if (game.sub === 'shoot' && u) for (const c of [u, ...joinedOf(u)].filter(c => canDirge(game, c))) {
    const from = hostOf(game, c) || c
    const ts = onTable(game).filter(t => t.side !== c.side && (from.engagedWith?.[t.id] || (distanceBetween(from, t) <= 8 && sightTo(game, from, t).sees)))
    if (ts.length) ui.actions.push([`${c.name}: a Wailing Dirge (an enemy within 8": Leadership test at -2, a wound for each point failed)`, async () => { const t = ts.length === 1 ? ts[0] : await ui.askAsync('The Wailing Dirge at which enemy?', [...ts.map(x => [x.name, x]), ['Cancel', null]], { side: c.side }); if (!t) return; run({ type: 'dirge', unit: c.id, target: id(t) }); render(ui) }])
  }
  // the Lizardmen: a Cave Drake's Primeval Roar (rules/lizardmen.js)
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canRoar(game, c))) ui.actions.push([`${c.name}: Primeval Roar (once a game: Predatory Fighter units within 12" gain the extra Attack on a 5+ this phase)`, () => { run({ type: 'roar', unit: c.id }); render(ui) }])
  // (Desert Dead: My Will Be Done is passive in WAP, see rules/armies/desert-dead.js)
  // the Dark Elves: a High Beastmaster goads a monster (rules/darkelves.js)
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canGoad(game, c))) {
    const ts = goadTargets(game, c, distanceBetween, commandRange)
    if (ts.length) ui.actions.push([`${c.name}: Goad Beast (+D3 Attacks to a monster this turn)`, async () => { const t = ts.length === 1 ? ts[0] : await ui.askAsync('Goad which monster?', [...ts.map(x => [x === c ? `${c.name}'s mount` : x.name, x]), ['Cancel', null]], { side: c.side }); if (!t) return; run({ type: 'goad', unit: c.id, target: id(t) }); render(ui) }])
  }
  if (game.sub === 'start' && u) for (const c of [u, ...joinedOf(u)].filter(c => canHorn(game, c))) ui.actions.push([`${c.name}: sound the Horn of the Wild Hunt (once a game: units in his Command range Frenzied this turn)`, () => { run({ type: 'horn', unit: c.id }); render(ui) }])
  if (game.sub === 'start' && u) {
    // Battle Prayers (WAP Empire p.17 / p.4, rules/armies/empire.js): one attempt per priest each turn (two with the Amber Fang)
    for (const c of [u, ...joinedOf(u)].filter(c => prayersOf(c).length && !c.status.fleeing && !c.status.removed)) {
      const key = `${game.round}:${game.active}`
      const done = c.status.prayedTurn === key
      ui.actions.push([`${c === u ? '' : c.name + ': '}Pray (Battle Prayers)${done ? ' - already prayed this turn' : ''}`, async () => {
        if (ui.busy) return
        ui.busy = true
        try {
          const picks = []
          for (let i = 0; i < prayerLimit(c); i++) {
            const left = prayersOf(c).filter(id => !picks.includes(id))
            const id = await ui.askAsync(`${c.name}: which Battle Prayer${prayerLimit(c) > 1 ? ` (${i + 1} of ${prayerLimit(c)})` : ''}? (Leadership test, 2D6 equal or under)`, [...left.map(x => [PRAYERS[x].name, x]), [i ? 'No more' : 'Cancel', null]], { side: c.side })
            if (!id) break
            picks.push(id)
          }
          if (picks.length) run({ type: 'empirePrayers', unit: c.id, picks })
        } finally { ui.busy = false }
        render(ui)
      }, done || !!ui.busy])
    }
    for (const c of [u, ...joinedOf(u)]) for (const it of commandItems(game, c)) ui.actions.push([it.why ? `${c.name}: ${it.name} — ${it.why}` : `${c === u ? '' : c.name + ': '}Use ${it.name}`, async () => {
      // (the Periapt of Soul Exchange: its player picks the friendly unit that gives up the models)
      let target = null
      if (it.id === 'periapt-of-soul-exchange') { const us = periaptUnits(game, c); target = us.length === 1 ? us[0] : await ui.askAsync(`${c.name}: the Periapt of Soul Exchange takes D3 models from which friendly unit?`, [...us.map(x => [x.name, x]), ['Cancel', null]], { side: c.side }); if (!target) return }
      run({ type: 'commandItem', unit: c.id, item: it.id, target: id(target) }); render(ui)
    }, !!it.why])
    // tow: special-rules__indiscriminate-hunger.md (rules/trolls.js)
    if (canHunger(game, u)) ui.actions.push([`${u.name}: Indiscriminate Hunger…`, async () => {
      if (ui.busy) return
      ui.busy = true
      try {
        const ts = hungerTargets(game, u)
        const t = ts.length === 1 ? ts[0] : await ui.askAsync('Indiscriminate Hunger: which enemy unit she is fighting?', [...ts.map(x => [x.name, x]), ['Cancel', null]], { side: u.side })
        if (t) run({ type: 'hunger', unit: u.id, target: t.id })
      } finally { ui.busy = false }
      render(ui)
    }, !!ui.busy])
    for (const c of [u, ...joinedOf(u)].filter(c => canCallWaaagh(game, c))) ui.actions.push([`${c.name}: call the WAR CRY!`, () => { run({ type: 'war-cry', unit: c.id }); render(ui) }])
  }
  // the WAP characters' own items used at the start of the Magic phase or of a Close Combat phase (rules/commandItems.js
  // activatedItems; the Start of Turn ones are in the list above)
  if (game.sub !== 'start' && u) for (const c of [u, ...joinedOf(u)]) for (const it of activatedItems(game, c)) ui.actions.push([it.why ? `${c.name}: ${it.name} — ${it.why}` : `${c === u ? '' : c.name + ': '}Use ${it.name}`, () => { run({ type: 'commandItem', unit: c.id, item: it.id }); render(ui) }, !!it.why])
  armyActions(ui, u)
  // spells: the selected Wizard, or a Wizard with the selected unit
  if (u) {
    // (WAP Rulebook p.7: spells are cast in the Magic phase only, not in Combat)
    const wizards = [u, ...joinedOf(u)].filter(w => w.wizard && w.side === game.active)
    for (const w of wizards) {
      for (const s of castable(game, w)) {
        ui.actions.push([`${w === u ? '' : w.name + ': '}Cast ${s.name} (${s.castingValue}+)`, () => startCast(ui, w, s), !!ui.busy, spellHelp(s)])
      }
    }
    // Bound spells from magic items (magic__bound-spells.md), anyone who carries one
    for (const c of [u, ...joinedOf(u)].filter(c => c.side === game.active)) {
      for (const b of boundCastable(game, c)) {
        const s = spellById(b.slug)
        ui.actions.push([`${c === u ? '' : c.name + ': '}Cast ${s.name} (Bound, ${itemName(b.item)}, Power Level ${b.power}; ${s.castingValue}+)`, () => startCast(ui, c, s, b), !!ui.busy, spellHelp(s)])
      }
    }
  }
  if (game.sub === 'charges' && mine) {
    ui.actions.push(['Charge…', () => ui.setMode(chargeMode(ui, u)), !anyChargeTarget(game, u)])
  }
  // tow: the-strategy-phase__rallied-units.md (rules/movement.js freeReform)
  if (game.sub === 'compulsory' && mine && canFreeReform(game, u)) ui.actions.push(['Free reform (it has rallied)…', () => ui.setMode(reformMode(ui, u, true))])
  if (game.sub === 'remaining' && mine) {
    // characters: join a unit, or leave one (characters__characters-and-units.md, leaving-a-unit.md)
    if (isCharacter(u) && !u.status.joinedTo) ui.actions.push(['Join a unit…', () => ui.setMode(joinMode(ui, u)), u.status.moved || u.status.engaged || u.status.fleeing])
    for (const c of joinedOf(u)) ui.actions.push([`${c.name}: leave the unit`, () => { const r = run({ type: 'leave', unit: c.id }); if (r.ok) ui.select(c); render(ui) }, !canLeave(game, c).ok])
    // WAP Rulebook p.79 (Garrisoning / Abandoning a Building): rules/buildings.js
    { const inB = buildingOf(game, u)
      if (inB) ui.actions.push(['Leave the building', () => { run({ type: 'leaveBuilding', unit: u.id }); render(ui) }, u.status.garrisonedOn === `${game.round}:${game.active}`])
      else { const b = (game.terrain || []).filter(f => canGarrison(game, u, f).ok)[0]; if (b) ui.actions.push(['Garrison the nearest building', () => { run({ type: 'garrison', unit: u.id, terrain: b.id }); render(ui) }]) } }
    const chk = checkMove(game, u, [])
    ui.actions.push(['Move…', () => ui.setMode(moveMode(ui, u, false)), !chk.ok])
    // tow: special-rules__steam-power.md / temperamental.md (rules/vehicles.js): instead of marching
    if (hasSteamPower(u)) ui.actions.push(['Steam Power… (2D6, keep the highest, added to its Movement)', async () => {
      if (ui.busy) return
      ui.busy = true
      try {
        const r = await run({ type: 'steamPower', unit: u.id })
        if (r.move) { ui.busy = false; ui.setMode(moveMode(ui, u, false)); return }
      } finally { ui.busy = false }
      render(ui)
    }, !chk.ok || !!u.status.steamBonus])
    // tow: forming-units__marching-column.md (Rulebook p.101): deeper than wide, a Close Order unit marches at TRIPLE
    // its Movement (rules/movement.js isMarchingColumn); the March button says which it is, and how far
    const col = isMarchingColumn(u)
    ui.actions.push([`March… (${movementOf(u) * (col ? 3 : 2)}"${col ? ', Marching Column: triple' : ''})`, () => {
      const m = run({ type: 'march', unit: u.id })
      if (m.allowed) ui.setMode(moveMode(ui, u, true))
      else render(ui)
    }, !chk.ok || u.status.marchTested === false])
    // tow: special-rules__fly.md: it may fly instead, with its Fly Movement, over units and terrain
    if (flyMovement(u)) {
      ui.actions.push([`Fly… (${flyMovement(u)}")`, () => ui.setMode(moveMode(ui, u, false, false, true)), !chk.ok])
      ui.actions.push([`Fly, marching… (${flyMovement(u) * (isMarchingColumn(u) ? 3 : 2)}")`, () => {
        const m = run({ type: 'march', unit: u.id, fly: true })
        if (m.allowed) ui.setMode(moveMode(ui, u, true, false, true))
        else render(ui)
      }, !chk.ok || u.status.marchTested === false])
    }
    ui.actions.push(['Reform…', () => ui.setMode(reformMode(ui, u)), !chk.ok])
    // tow: special-rules__guardian-of-the-sacred-sites.md (rules/movement.js greenStep)
    if (canGreenStep(game, u)) ui.actions.push(['Step into another wood, marsh or stream… (instead of moving)', async () => {
      const p = await pickPoint(ui, `${u.name}: click inside a different natural terrain feature.`, 'Cancel', { side: u.side })
      if (p) run({ type: 'greenStep', unit: u.id, point: { x: p.x, y: p.y } })
      render(ui)
    }])
    // magic-item__standard-of-the-fell-warrior.md (rules/movement.js fellRedress)
    if (canFellRedress(game, u)) ui.actions.push(['Free redress (Standard of the Fell Warrior, once)…', async () => {
      const f = filesOf(u)
      const n = await ui.askAsync(`${u.name}: redress to how many models wide (now ${f})?`, [...new Set([f - 2, f - 1, f + 1, f + 2].filter(x => x >= 1 && x <= modelCount(u)))].map(x => [`${x} wide`, x]).concat([['Cancel', null]]), { side: u.side })
      if (n) run({ type: 'fellRedress', unit: u.id, files: n })
      render(ui)
    }])
  }
  if (game.sub === 'shoot' && mine) {
    const c = canShoot(game, u)
    // a unit with more than one way to shoot (rules/specialShots.js): one button for each
    // tow: special-rules__reserve-move.md (rules/movement.js reserveMove): after its shooting
    // (while the move is being sized it counts as reserve-moving, for the checks; the action itself sets it)
    if (canReserveMove(game, u)) ui.actions.push(['Reserve move… (after shooting; no march)', () => { const was = u.status.reserveMoving; u.status.reserveMoving = true; const commit = plan => run({ type: 'reserveMove', unit: u.id, plan }); commit.leave = () => { u.status.reserveMoving = was }; ui.setMode(moveMode(ui, u, false, false, false, commit)) }])
    const ws = isWarMachine(u) ? [] : weaponChoices(u)
    if (ws.length > 1 && c.ok) for (const w of ws) ui.actions.push([`Shoot: ${w.name}…`, () => ui.setMode(shootMode(ui, u, w.id))])
    else ui.actions.push([c.ok ? 'Shoot…' : `Cannot shoot: ${c.reason}`, () => ui.setMode(shootMode(ui, u)), !c.ok])
  }
  if (game.sub === 'fight') {
    const list = combatsToFight(game)
    list.forEach((c, index) => {
      ui.actions.push([`Fight: ${c.label}`, async () => {
        if (ui.fighting) return
        ui.fighting = true
        ui.actions = []; ui.refresh()
        try { await run({ type: 'fight', index, label: c.label }, { refreshOnAnswer: true }) } catch (e) { showError(ui, e) } finally { ui.fighting = false }
        render(ui)
      }])
    })
    if (!list.length) ui.actions.push(['No combats left to fight', () => {}, true])
  }
  // (every button, in the side panel, the guide and the pips: nothing while an action is still being worked out)
  ui.actions = ui.actions.map(([label, fn, disabled, help]) => [label, whenFree(ui, fn), disabled, help])
}

// What unit `u` could do now: [label, fn, disabled] (the "What now?" guide, ui/guide.js). Nothing is done: the
// builders only check.
export function actionsFor (ui, u) {
  const saved = ui.actions
  ui.actions = []
  try {
    buildActions(ui, u)
    return ui.actions
  } finally { ui.actions = saved }
}

// keep the side panel right when a unit is clicked outside any mode
export function onSelect (ui) { render(ui) }

// ---------- charging ----------
// What a Charge pip says about the side it would hit (rules/charge.js chargeChance): a flank or the rear only when the charge
// can get there; a tie is marked as the dice's to decide.
function arcText (c) {
  const name = { front: 'front', left: 'left flank', right: 'right flank', rear: 'rear' }
  if (c.tied.length > 1) return c.reach.length ? `${c.reach.map(a => name[a]).join(' or ')} (dice decides) ` : ''
  return c.arc === 'front' ? '' : `${name[c.arc] || ''} `
}
function chargeMode (ui, u) {
  const game = ui.game
  return {
    cursor: 'sword',
    enter () {
      ui.ask(`${u.name}: click the enemy unit to charge. (Its maximum charge range is ${maxChargeRange(u, game)}".)`, [['Cancel', () => { ui.setMode(null); render(ui) }]], { side: u.side })
      const m = new Map()
      for (const t of onTable(game).filter(o => o.side !== u.side)) {
        m.set(t.id, canDeclareCharge(game, u, t).ok ? 0x7fe07f : 0x777777)
      }
      ui.board.setHighlights(m)
    },
    // a Charge pip over each unit it may charge (ui/pips.js), red (shared/pips.css .charge-target); pressing one is
    // clicking that unit
    pips () {
      // (only where it could arrive: a charge with no chance at all is still allowed by clicking the unit, but gets no pip)
      return onTable(game).filter(t => t.side !== u.side && canDeclareCharge(game, u, t).ok && (chargeChance(game, u, t)?.chance ?? 1) > 0)
        .map(t => {
          // the chance it arrives (rules/charge.js chargeChance: every way the dice can fall, bonuses left out)
          const c = chargeChance(game, u, t)
          const pct = c ? `${Math.round(c.chance * 100)}%` : ''
          return {
            key: `charge-${t.id}`,
            unit: t,
            // the side it would hit is set by where it stands now (WAP Rulebook p.13), shown on the pip
            label: c ? `Charge ${arcText(c)}${pct}` : 'Charge',
            className: 'charge-target',
            why: c
              ? `${u.name} declares a charge against ${t.name}: it needs ${c.needed.toFixed(1)}" and has Movement ${c.M}" + ${c.swift ? 'Swiftstride dice' : 'the highest of 2D6'} — ${pct} chance to arrive (WAP Rulebook p.11-13; D3 bonuses not counted). Otherwise a failed charge.`
              : `${u.name} declares a charge against ${t.name}.`,
            onPress: () => this.down(centre(t), t)
          }
        })
    },
    down (p, t) {
      if (!t || t.side === u.side) return
      const r = doAct(ui, { type: 'declareCharge', unit: u.id, target: t.id })
      if (!r.ok) return
      ui.board.setLines([{ from: centre(u), to: centre(t), colour: 0xffd34a, label: 'charge' }])
      ui.setMode(null)
      ui.clearAsk()
      render(ui)
    },
    right () { ui.setMode(null); ui.clearAsk(); render(ui) }
  }
}

// ---------- moving ----------
// The plan is built step by step; the mouse sets the size of the step being made.
// `random`: a Random Movement unit's move, up to what it rolled (forward and wheels only)
// `commit`: what Done does with the plan (a Vanguard move), instead of an ordinary makeMove
function moveMode (ui, u, march, randomMove = false, fly = false, commit = null) {
  const game = ui.game
  const random = randomMove ? u.status.randomMove.rolled : null
  const M = random ?? (fly ? flyMovement(u) : movementOf(u))
  const plan = []
  // Skirmishers move freely: a free move is their only kind (with Q / E to face)
  let kind = 'forward'
  let current = null
  let freeFacing = u.facing
  let freeTurned = false
  // a wheel turned with Q / E or the Wheel left / right pips (TylenRahl, 2026-12-06: "when wheeling have a pip to turn or use q
  // and e again"): then the mouse no longer sizes it, so reaching for a pip does not swing it back
  let wheelKeyed = false
  const WHEEL_STEP = Math.PI / 36 // 5 degrees a press
  const ghost = () => {
    const s = snapshot(u)
    for (const st of plan) applyStep(u, st, M)
    if (current) applyStep(u, current, M)
    const g = { ...u, pos: { ...u.pos }, files: u.files }
    restore(u, s)
    return g
  }
  // LEFT-CLICK HOLDS THE GHOST, then a pip offers the next step (Wheel and the rest). The step being sized is fixed and the ghost stays where it is while the
  // next step is chosen — from the pips over the ghost or the buttons in the side panel. Choosing
  // one (Wheel, Forward…) lets the mouse size it; a second left-click on the table carries on
  // with the same kind of step.
  let held = false
  // what each control does: the side panel's buttons and the pips over the ghost press the same ones
  const kindsNow = () => random != null || march ? ['forward', 'wheel'] : ['forward', 'wheel', 'back', 'side']
  // A lone model (monster, character on its own) pivots on the spot for nothing, even while marching (p.18); other units turn
  // only when not marching. Fast Cavalry and Skirmishers reform for nothing at the start and at the end of the move (p.43, p.50).
  const turnsAllowed = () => random == null && (pivotsFreely(u) || (!march && u.formation !== 'skirmish'))
  const reformsFree = () => random == null && hasFreeReform(u)
  // is step i of `all` one that costs no Movement? (these are drawn and pressed in the free colour, cyan)
  const isFreeAt = (all, i) => {
    const st = all[i]
    if (!st) return false
    if (st.type === 'reform') return freeReformSteps(u, all).has(i)
    return pivotsFreely(u) && (st.type === 'turn' || st.type === 'quickTurn' || st.type === 'pivot')
  }
  const FREE = 0x40e0ff
  const chooseKind = k => { if (current) plan.push(current); current = null; kind = k; held = false; wheelKeyed = false; status() }
  // one press of Q / E or a wheel pip: the wheel swings 5 degrees right (+) or left (-), within the movement left (p.12)
  const nudgeWheel = dir => {
    if (kind !== 'wheel' || held) return
    wheelKeyed = true
    const a = (current?.type === 'wheel' ? current.angle : 0) + dir * WHEEL_STEP
    current = { type: 'wheel', angle: Math.max(-Math.PI, Math.min(Math.PI, a)) }
    clampToAllowance(base().c)
    status()
  }
  const wheelStart = dir => { chooseKind('wheel'); nudgeWheel(dir) }
  const turn = q => { if (current) plan.push(current); current = null; plan.push({ type: 'turn', quarters: q }); held = true; status() }
  const quickTurn = () => { if (current) plan.push(current); current = { type: 'quickTurn', angle: 0 }; kind = 'quickTurn'; held = false; status() }
  const redress = () => { if (current) plan.push(current); current = { type: 'redress', files: filesOf(u) }; kind = 'redress'; held = false; status() }
  const freeReform = () => {
    if (current) plan.push(current)
    const g = ghost()
    current = { type: 'reform', facing: g.facing, files: filesOf(g), formation: g.formation }
    kind = 'reform'; held = false; status()
  }
  // a lone model faces any way it likes, as often as it likes, for nothing (WAP p.18): the mouse points it, Q / E nudge it
  const pivotFree = () => {
    if (current) plan.push(current)
    current = { type: 'pivot', facing: base().facing }
    kind = 'pivot'; held = false; status()
  }
  const undo = () => { if (current) current = null; else plan.pop(); held = true; status() }
  // WHAT THE NEXT STEP COULD BE: a button for an action the unit cannot take (a wheel, say) is greyed out. Each step is tried a hair's breadth after the steps so far; one the rules refuse — no movement
  // left, a unit in the way, a second manoeuvre — is greyed, its reason on hover. null: it can be taken.
  const opts = { march, random: randomMove, fly }
  // (a step refused only for its inches says how many are left, not the rounded "needs 4.0" and has 4"")
  let leftNow = 0
  const whyNot = (all, ...tries) => {
    let r = null
    for (const t of tries) { const k = checkMove(game, u, [...all, t], opts); if (k.ok) return null; r = r || k.reason }
    if (/^it needs/.test(r || '')) return leftNow < 0.05 ? 'no movement left' : `only ${leftNow.toFixed(1)}" of movement left`
    return r || 'not possible now'
  }
  const nextSteps = all => { const k0 = checkMove(game, u, all, opts); leftNow = Math.max(0, k0.allowance - k0.used); return nextStepsFrom(all) }
  const nextStepsFrom = all => ({
    forward: whyNot(all, { type: 'forward', d: 0.05 }),
    back: whyNot(all, { type: 'back', d: 0.05 }),
    side: whyNot(all, { type: 'side', d: 0.05 }, { type: 'side', d: -0.05 }),
    wheel: whyNot(all, { type: 'wheel', angle: 0.01 }, { type: 'wheel', angle: -0.01 }),
    free: null,
    reform: whyNot(all, { type: 'reform', facing: u.facing, files: filesOf(u) }),
    pivot: pivotsFreely(u) ? whyNot(all, { type: 'pivot', facing: u.facing + 0.3 }) : 'only a single model pivots freely',
    turnL: whyNot(all, { type: 'turn', quarters: -1 }),
    turnR: whyNot(all, { type: 'turn', quarters: 1 }),
    about: whyNot(all, { type: 'turn', quarters: 2 }),
    quickTurn: whyNot(all, { type: 'quickTurn', angle: 0.1 }, { type: 'quickTurn', angle: -0.1 }),
    redress: whyNot(all, { type: 'redress', files: filesOf(u) + 1 }, { type: 'redress', files: Math.max(1, filesOf(u) - 1) })
  })
  let can = {}
  // THE MOVE GUIDES (view/board.js drawGuides): the inches left as a falling bar beside the ghost; while a wheel is
  // being sized, the arc each front corner can still swing through on what is left
  const guides = (chk, all) => {
    const g = ghost()
    const cs = corners(g)
    const gauge = { at: { x: Math.max(...cs.map(q => q.x)) + 0.8, y: cs.reduce((a, q) => a + q.y, 0) / 4 }, left: Math.max(0, chk.allowance - chk.used), of: chk.allowance }
    const arcs = []
    if (kind === 'wheel' && !held) {
      const before = checkMove(game, u, plan, opts)
      const b = base()
      const w = Math.hypot(b.cs[1].x - b.cs[0].x, b.cs[1].y - b.cs[0].y)
      const most = w > 0 ? Math.min(Math.PI, Math.max(0, before.allowance - before.used) / w) : 0
      if (most > 0.001) {
        const a0 = angleOf(sub(b.cs[0], b.cs[1])); const a1 = angleOf(sub(b.cs[1], b.cs[0]))
        arcs.push({ centre: b.cs[1], r: w, from: a0, to: a0 + most }) // wheeling right: the left corner swings forward
        arcs.push({ centre: b.cs[0], r: w, from: a1, to: a1 - most }) // wheeling left: the right corner
      }
    }
    return { gauge, arcs }
  }
  const status = () => {
    const all = current ? [...plan, current] : plan
    const chk = checkMove(game, u, all, opts)
    can = nextSteps(all)
    const freeNow = isFreeAt(all, all.length - 1)
    ui.board.setGhosts([{ unit: ghost(), ok: chk.ok, free: freeNow }])
    const marks = []
    if (kind === 'reform' && current) {
      const cs = corners(ghost()); const mid = { x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 }
      marks.push({ from: cs[0], to: cs[1], colour: FREE }, { from: mid, to: { x: mid.x + Math.cos(current.facing) * 3, y: mid.y + Math.sin(current.facing) * 3 }, colour: FREE, label: 'FRONT' })
    }
    // THE 1" RULE SHOWN (TylenRahl, 2026-12-23: "if you do get within 1 inch of ... impassable etc I would like to show it"): every impassable
    // feature the unit could reach this move carries a 1" ring (a thin line, the outline pushed 1" outward); the one a refused plan came
    // too close to, or the unit it came too close to, is outlined in red.
    const ring = (poly, colour, label) => {
      const c = poly.reduce((a, q) => ({ x: a.x + q.x / poly.length, y: a.y + q.y / poly.length }), { x: 0, y: 0 })
      const out = poly.map(q => { const d = Math.hypot(q.x - c.x, q.y - c.y) || 1; return { x: q.x + (q.x - c.x) / d, y: q.y + (q.y - c.y) / d } })
      return out.map((q, i) => ({ from: q, to: out[(i + 1) % out.length], colour, ...(i === 0 && label ? { label } : {}) }))
    }
    const hit = chk.ok ? null : chk.near
    const reachNow = (chk.allowance || movementOf(u)) * 2 + 6
    if (!randomMove && !fly) {
      for (const f of terrainOf(game)) {
        if (!f.poly || !kindOf(f).impassable) continue
        if (polyDist(corners(u), f.poly) > reachNow) continue
        if (hit && hit.kind === 'terrain' && hit.id === f.id) continue
        marks.push(...ring(f.poly, 0xb08a50))
      }
      if (hit?.kind === 'terrain') {
        const p = hit.poly
        marks.push(...p.map((q, i) => ({ from: q, to: p[(i + 1) % p.length], colour: 0xff4040 })), ...ring(p, 0xff4040, 'within 1" — too close'))
      }
    }
    ui.board.setLines(marks)
    ui.board.setHighlights?.(hit?.kind === 'unit' ? new Map([[hit.id, 0xff4040]]) : new Map())
    ui.board.setGuides(guides(chk, all))
    const box = document.getElementById('prompt')
    const column = march && isMarchingColumn(u) ? ' (Marching Column: triple its Movement)' : ''
    box.replaceChildren(el('div', { className: 'q', textContent: `${u.name} ${fly ? 'FLIES' : ''}${march ? (fly ? ', MARCHING' : 'MARCHES') : (fly ? '' : 'MOVES')}${column} — ${chk.used.toFixed(1)}" of ${chk.allowance}" used, ${Math.max(0, chk.allowance - chk.used).toFixed(1)}" left.${held ? ` Held: choose the next step${kind === 'wheel' && !can.wheel ? ' (Q / E wheel again)' : ''}.` : ''}${kind === 'wheel' && !held ? ` WHEEL ${current?.type === 'wheel' ? Math.abs(Math.round(current.angle * 180 / Math.PI)) : 0}°: Wheel left / Wheel right (or Q / E) turn it 5° a press; Hold fixes it, then wheel again or move on, as long as there is Movement left. The dashed arcs end where the movement runs out.` : ''}${kind === 'redress' && current ? (isMarchingColumn(ghost()) ? ' Now a MARCHING COLUMN (deeper than wide, p.101): triple its Movement when it marches, no Rank Bonus, no charging.' : ' Narrower than deep makes a Marching Column (triple when marching, p.101).') : ''} ${chk.ok ? '' : 'Not allowed: ' + chk.reason + '.'}` }))
    const names = { free: 'Free move (Q / E to face)', forward: 'Forward', wheel: 'Wheel', back: 'Backwards (half rate)', side: 'Sideways (half rate)' }
    const button = (text, why, onclick) => el('button', { textContent: text, disabled: !!why, title: why ? `Not now: ${why}.` : '', onclick })
    for (const k of kindsNow()) {
      // (no plain Wheel: Wheel left and Wheel right start a wheel that way, 5 degrees a press, as often as there is Movement left)
      if (k === 'wheel') { box.append(button('◀ Wheel left', can.wheel, () => wheelStart(-1)), button('Wheel right ▶', can.wheel, () => wheelStart(1))); continue }
      box.append(button((k === kind && !held ? '▶ ' : '') + names[k], k === kind && !held ? null : can[k], () => chooseKind(k)))
    }
    if (turnsAllowed()) {
      const lone = pivotsFreely(u)
      const mark = b => { if (lone) { b.classList.add('free-step'); b.title = b.title || 'Free: a lone model pivots on the spot as often as it likes, using no Movement (p.18).' } return b }
      for (const [lbl, q, key] of [['Turn left', -1, 'turnL'], ['Turn right', 1, 'turnR'], ['About face', 2, 'about']]) box.append(mark(button(lbl + (lone ? ' (free)' : ''), can[key], () => turn(q))))
      if (lone) box.append(mark(button((kind === 'pivot' && !held ? '▶ ' : '') + 'Pivot to face any way (free)', kind === 'pivot' && !held ? null : can.pivot, pivotFree)))
      if (!march) {
        if (u.formation === 'open' || isLumbering(u)) box.append(button(u.formation === 'open' ? 'Quick turn (Open Order)' : 'Pivot (Lumbering)', can.quickTurn, quickTurn))
        box.append(button('Redress ranks ([ / ])', can.redress, redress))
      }
    }
    if (reformsFree()) {
      const b = button((kind === 'reform' && !held ? '▶ ' : '') + 'Free reform (first or last, no Movement used)', kind === 'reform' && !held ? null : can.reform, freeReform)
      b.classList.add('free-step'); box.append(b)
    }
    box.append(el('br'))
    const undoB = el('button', { textContent: 'Undo step' })
    undoB.onclick = undo
    const done = el('button', { className: 'primary', textContent: 'Done (right-click)' })
    done.onclick = finish
    const cancel = el('button', { textContent: 'Cancel' })
    // (a Vanguard move cancelled goes back to the Vanguard question)
    cancel.onclick = cancelMove
    box.append(undoB, done, cancel)
    box.append(el('div', { className: 'rules', textContent: 'Move the mouse to size the step — it stops at the unit\'s maximum. Left-click fixes the step and HOLDS the ghost: then choose the next step from the pips over it (Wheel, Forward…) or the buttons here, or left-click again to carry on the same way. Right-click confirms the move.' }))
    ui.renderPips?.()
  }
  const base = () => { const s = snapshot(u); for (const st of plan) applyStep(u, st, M); const r = { pos: { ...u.pos }, facing: u.facing, cs: corners(u), c: centre(u) }; restore(u, s); return r }
  // The step being sized stops at the unit's allowance instead of running past it, as the 40k
  // game's cappedAim does: the largest part of
  // the step that still fits. A move refused for another reason (a unit in the way) still shows red.
  const clampToAllowance = from => {
    if (!current || !['forward', 'back', 'side', 'wheel', 'free'].includes(current.type)) return
    const fits = st => { const k = checkMove(game, u, [...plan, st], { march, random: randomMove, fly }); return k.used <= k.allowance + 1e-6 }
    if (fits(current)) return
    const c = current
    const part = t => c.type === 'wheel' ? { ...c, angle: c.angle * t } : c.type === 'free' ? { ...c, to: { x: from.x + (c.to.x - from.x) * t, y: from.y + (c.to.y - from.y) * t } } : { ...c, d: c.d * t }
    let lo = 0; let hi = 1
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (fits(part(mid))) lo = mid; else hi = mid }
    current = part(lo)
  }
  // right-click, or Done: make the move (the steps fixed so far, and the one being sized)
  const finish = () => {
    if (current) { plan.push(current); current = null }
    // (the action says in the log why a move is refused)
    const r = commit ? commit(plan) : doAct(ui, { type: 'move', unit: u.id, plan: plan.map(st => ({ ...st })), march, random: randomMove, fly })
    // (refused while another action is worked out, or undone by an error: nothing more here)
    if (r.busy || r.undone || ui.dead) return
    if (!r.ok) { status(); return }
    ui.setMode(null); ui.clearAsk(); if (commit) commit.after?.(); else render(ui)
  }
  const cancelMove = () => { ui.setMode(null); ui.clearAsk(); if (commit?.after) commit.after(); else render(ui) }
  return {
    enter: status,
    move (p) {
      if (held) return
      const b = base()
      const f = dirOf(b.facing); const r = rightOf(b.facing)
      const rel = sub(p, b.pos)
      if (kind === 'pivot' && current) {
        if (Math.hypot(p.x - b.c.x, p.y - b.c.y) > 0.3) current = { ...current, facing: angleOf(sub(p, b.c)) }
      } else if (kind === 'reform' && current) {
        current = { ...current, facing: angleOf(sub(p, b.c)) }
      } else if (kind === 'free') {
        // its centre goes to the mouse; it faces the way it travelled unless turned with Q / E
        const c0 = centre(u)
        if (!freeTurned) freeFacing = Math.hypot(p.x - c0.x, p.y - c0.y) > 0.2 ? angleOf(sub(p, c0)) : u.facing
        current = { type: 'free', to: p, facing: freeFacing }
      } else if (kind === 'forward') current = { type: 'forward', d: Math.max(0, dot(rel, f)) }
      else if (kind === 'back') current = { type: 'back', d: Math.max(0, -dot(rel, f)) }
      else if (kind === 'side') current = { type: 'side', d: dot(rel, r) }
      else if (kind === 'wheel') {
        if (wheelKeyed) return
        // the mouse to the unit's right wheels right (pivot on the front-right corner), to its
        // left wheels left; the front swings round to point at the mouse
        const right = dot(rel, r) > 0
        const pivot = right ? b.cs[1] : b.cs[0]
        let a = normAngle(angleOf(sub(p, pivot)) - b.facing)
        a = right ? Math.max(0, Math.min(Math.PI, a)) : Math.min(0, Math.max(-Math.PI, a))
        current = { type: 'wheel', angle: a }
      } else if (kind === 'quickTurn') {
        current = { type: 'quickTurn', angle: normAngle(angleOf(sub(p, centre(ghost()))) - b.facing) }
      } else if (kind === 'redress') return
      clampToAllowance(b.c)
      status()
    },
    down () {
      if (held) { held = false; wheelKeyed = false; status(); return }
      if (current) { plan.push(current); current = null; held = true; wheelKeyed = false; status() }
    },
    // THE MOVE PIPS, over the ghost, while it is held (ui/pips.js): the steps in the row nearest
    // it, with Done; turning, redressing, Undo and Cancel in a grey row above. While ranks are
    // being redressed: Narrower, Wider and Hold. Each presses the same thing as its side-panel button.
    pips () {
      // (TylenRahl, 2026-12-23: "the forward button pip ... needs to be seen the whole time as soon as you press march": while a forward
      // step is being sized the pips stand where the unit is, not following the step's far end, and show at once)
      const sizing = !held && kind === 'forward'
      const g = sizing ? (() => { const sn = snapshot(u); for (const st of plan) applyStep(u, st, M); const copy = { ...u, pos: { ...u.pos }, files: u.files }; restore(u, sn); return copy })() : ghost()
      const c = centre(g)
      const top = Math.min(...corners(g).map(q => q.y))
      // both rows of pips stand ABOVE the unit's top edge, never over it (TylenRahl, 2026-12-05: "the pips ... cover the
      // unit"): the main row just over the edge, the grey row one pip's height (about 34 screen pixels) higher
      const row = 34 / (ui.board?.ppi || 10)
      const near = { x: c.x, y: top - 0.2 }
      const above = { x: c.x, y: top - 0.2 - row }
      const pip = (key, label, onPress, at, extra = {}) => ({ key: `mv-${key}`, label, onPress, at, ...extra })
      if (kind === 'redress' && current && !held) {
        return [
          pip('narrow', 'Narrower', () => this.key({ key: '[' }), near),
          pip('wide', 'Wider', () => this.key({ key: ']' }), near),
          pip('hold', 'Hold', () => this.down(), near),
          pip('done', 'Done', finish, near, { why: 'Make the move as it stands (the same as a right-click).' })
        ]
      }
      // while a wheel is being sized: swing it 5 degrees a press (as Q / E), then Hold fixes it
      if (kind === 'wheel' && !held) {
        return [
          pip('wl', '◀ Wheel left', () => nudgeWheel(-1), near, { why: 'Swing the front 5° to the left (or Q).' }),
          pip('wr', 'Wheel right ▶', () => nudgeWheel(1), near, { why: 'Swing the front 5° to the right (or E).' }),
          pip('whold', 'Hold', () => this.down(), near, { why: 'Fix the wheel here and choose the next step (or left-click).' }),
          pip('done', 'Done', finish, near, { why: 'Make the move with the wheel as it stands (the same as a right-click).' }),
          pip('wcancel', 'Cancel', cancelMove, { x: near.x, y: near.y - row }, { className: 'normal-pip', why: 'Give up this move.' })
        ]
      }
      if (kind === 'pivot' && current && !held) {
        const fp = { className: 'free-pip' }
        return [
          pip('pleft', '◀ Pivot left', () => this.key({ key: 'q', pivot: -1 }), near, fp),
          pip('pright', 'Pivot right ▶', () => this.key({ key: 'e', pivot: 1 }), near, fp),
          pip('phold', 'Hold', () => this.down(), near, { ...fp, why: 'Fix this facing and choose the next step (or left-click).' }),
          pip('done', 'Done', finish, near, { why: 'Make the move as it stands (the same as a right-click).' }),
          pip('pcancel', 'Cancel', cancelMove, above, { className: 'normal-pip', why: 'Give up this move.' })
        ]
      }
      if (kind === 'reform' && current && !held) {
        const fp = { className: 'free-pip' }
        const list = [
          pip('rnarrow', 'Narrower', () => this.key({ key: '[' }), near, fp),
          pip('rwide', 'Wider', () => this.key({ key: ']' }), near, fp),
          pip('rhold', 'Hold', () => this.down(), near, { ...fp, why: 'Fix the free reform here and choose the next step (or left-click).' })
        ]
        if (formationsOf(u).length > 1) list.push(pip('rform', `Formation: ${FORMATION_NAMES[current.formation]}`, () => this.key({ key: 'f' }), near, fp))
        list.push(pip('done', 'Done', finish, near, { why: 'Make the move as it stands (the same as a right-click).' }), pip('rcancel', 'Cancel', cancelMove, above, { className: 'normal-pip', why: 'Give up this move.' }))
        return list
      }
      if (!held && !sizing) return []
      const words = { free: 'Free move', forward: 'Forward', wheel: 'Wheel', back: 'Back', side: 'Sideways' }
      const why = { free: 'Move freely: the centre follows the mouse (Q / E to face).', forward: 'Straight ahead, sized with the mouse.', wheel: 'Wheel: the mouse to the right or left swings the front round.', back: 'Backwards at half rate.', side: 'Sideways at half rate.' }
      // (a step the rules refuse now is greyed, its reason on hover: `can`, worked out in status())
      const off = (key, extra = {}) => can[key] ? { ...extra, state: 'off', why: `Not now: ${can[key]}.` } : extra
      const press = (key, fn) => () => { if (!can[key]) fn() }
      const list = kindsNow().flatMap(k => k === 'wheel'
        ? [pip('wl', '◀ Wheel left', press('wheel', () => wheelStart(-1)), near, off('wheel', { why: 'Wheel left: 5° a press (or Q), as often as there is Movement left.' })),
          pip('wr', 'Wheel right ▶', press('wheel', () => wheelStart(1)), near, off('wheel', { why: 'Wheel right: 5° a press (or E), as often as there is Movement left.' }))]
        : [pip(k, (sizing && k === 'forward' ? '▶ ' : '') + words[k], press(k, () => chooseKind(k)), near, off(k, { why: why[k] }))])
      list.push(pip('done', 'Done', finish, near, { why: 'Make the move (or right-click).' }))
      const grey = { className: 'normal-pip' }
      if (turnsAllowed()) {
        const tg = pivotsFreely(u) ? { className: 'free-pip', why: 'Free: a lone model pivots on the spot as often as it likes, using no Movement (p.18).' } : grey
        list.push(pip('tl', 'Turn left', press('turnL', () => turn(-1)), above, off('turnL', tg)), pip('tr', 'Turn right', press('turnR', () => turn(1)), above, off('turnR', tg)), pip('about', 'About face', press('about', () => turn(2)), above, off('about', tg)))
        if (!march) {
          if (u.formation === 'open' || isLumbering(u)) list.push(pip('qt', u.formation === 'open' ? 'Quick turn' : 'Pivot', press('quickTurn', quickTurn), above, off('quickTurn', grey)))
          list.push(pip('redress', 'Redress', press('redress', redress), above, off('redress', { ...grey, why: 'Change the frontage: Narrower / Wider, or [ and ].' })))
        }
      }
      if (pivotsFreely(u) && random == null) list.push(pip('pivotfree', 'Pivot (free)', press('pivot', pivotFree), above, off('pivot', { className: 'free-pip', why: 'A single model faces any way it likes, as often as it likes, for nothing (p.18).' })))
      if (reformsFree()) list.push(pip('freeref', 'Free reform', press('reform', freeReform), above, off('reform', { className: 'free-pip', why: 'Fast Cavalry and Skirmishers reform for nothing, once before moving and once at the end (p.43, p.50).' })))
      list.push(pip('undo', 'Undo', undo, above, grey), pip('cancel', 'Cancel', cancelMove, above, grey))
      return list
    },
    key (e) {
      // Ctrl+Z takes back the last step of the move being made (the Undo step button)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault?.(); undo(); return }
      // (TylenRahl, 2026-12-23: "i can only wheel once": after a wheel is held, Q / E start the next wheel at once)
      if (kind === 'wheel' && held && !can.wheel && (isKey(e, 'turnLeft') || isKey(e, 'turnRight'))) { wheelStart(isKey(e, 'turnLeft') ? -1 : 1); return true }
      if (kind === 'wheel' && !held && (isKey(e, 'turnLeft') || isKey(e, 'turnRight'))) {
        nudgeWheel(isKey(e, 'turnLeft') ? -1 : 1)
        return true // (used: the battle screen does not zoom with it)
      }
      if (kind === 'free' && (isKey(e, 'turnLeft') || isKey(e, 'turnRight'))) {
        freeTurned = true
        freeFacing += (isKey(e, 'turnLeft') ? -1 : 1) * Math.PI / 12
        if (current) current = { ...current, facing: freeFacing }
        status()
        return true // (used: the battle screen does not zoom with it)
      }
      if (kind === 'pivot' && current && !held && (e.pivot || isKey(e, 'turnLeft') || isKey(e, 'turnRight'))) {
        const dir = e.pivot || (isKey(e, 'turnLeft') ? -1 : 1)
        current = { ...current, facing: current.facing + dir * Math.PI / 36 }
        status()
        return true // (used: the battle screen does not zoom with it)
      }
      if (kind === 'reform' && current) {
        if (e.key === '[') current.files = Math.max(1, current.files - 1)
        if (e.key === ']') current.files = Math.min(modelCount(u), current.files + 1)
        if (e.key === 'f' || e.key === 'F') { const fs = formationsOf(u); current.formation = fs[(fs.indexOf(current.formation) + 1) % fs.length] }
        status()
      }
      if (kind === 'redress' && current) {
        if (e.key === '[') current.files = Math.max(filesOf(u) - 5, Math.max(1, current.files - 1))
        if (e.key === ']') current.files = Math.min(filesOf(u) + 5, Math.min(modelCount(u), current.files + 1))
        status()
      }
    },
    // right-click confirms the move, as in the 40k game; with nothing planned it cancels
    right () { if (current || plan.length) finish(); else cancelMove() },
    leave () { ui.board.setGhosts([]); ui.board.setGuides(null); ui.board.setLines([]); ui.board.setHighlights?.(new Map()); commit?.leave?.() }
  }
}

// A reform: the whole move; face the mouse, [ and ] set the frontage.
function reformMode (ui, u, free = false) {
  // (free: the reform on rallying, which is not its move)
  const commit = st => doAct(ui, { type: 'reform', unit: u.id, step: { ...st }, free })
  const game = ui.game
  let step = { type: 'reform', facing: u.facing, files: filesOf(u), formation: u.formation }
  // left-click holds the facing (the mouse no longer turns it; click again to free it), right-click confirms — as a move
  let held = false
  const confirm = () => { const r = commit(step); if (!r.ok) return; ui.setMode(null); ui.clearAsk(); render(ui) }
  const status = () => {
    const chk = checkMove(game, u, [step])
    const s = snapshot(u); applyStep(u, step, movementOf(u)); const g = { ...u, pos: { ...u.pos } }; restore(u, s)
    ui.board.setGhosts([{ unit: g, ok: chk.ok }])
    // WHERE THE FRONT WILL BE (TylenRahl, 2026-12-05: "needs to be more clear where the front is"): the new front edge in
    // gold and a gold line out from its middle marked FRONT, pointing the way the unit will face
    const cs = corners(g)
    const mid = { x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 }
    const ahead = { x: mid.x + Math.cos(step.facing) * 3, y: mid.y + Math.sin(step.facing) * 3 }
    ui.board.setLines([{ from: cs[0], to: cs[1], colour: 0xffd34a }, { from: mid, to: ahead, colour: 0xffd34a, label: 'FRONT' }])
    // tow: forming-units__marching-column.md (Rulebook p.101): say when the new frontage makes a Marching Column
    const col = isMarchingColumn(g) ? ` — MARCHING COLUMN (deeper than wide): next turn it may march at triple its Movement (${movementOf(u) * 3}"), but no Rank Bonus and no charging` : ` — narrower than it is deep would make a Marching Column (triple distance when marching)`
    ui.ask(`${u.name} REFORMS (its whole move): point with the mouse, [ and ] change the frontage (${step.files} wide${(g.formation === 'close' || g.formation === 'open') ? col : ''})${formationsOf(u).length > 1 ? `, F the formation (${FORMATION_NAMES[step.formation]})` : ''}. Left-click holds the facing${held ? ' (held — click again to free it)' : ''}; right-click confirms. ${chk.ok ? '' : 'Not allowed: ' + chk.reason}`, [
      ['Confirm (right-click)', confirm],
      ['Cancel', () => { ui.setMode(null); render(ui) }]
    ], { side: u.side })
    ui.renderPips?.()
  }
  return {
    enter: status,
    move (p) { if (held) return; step = { ...step, facing: angleOf(sub(p, centre(u))) }; status() },
    down () { held = !held; status() },
    // the reform's pips over the ghost while the facing is held (ui/pips.js): the same as the keys and buttons
    pips () {
      if (!held) return []
      const s = snapshot(u); applyStep(u, step, movementOf(u)); const g = { ...u, pos: { ...u.pos } }; restore(u, s)
      const c = centre(g)
      const top = Math.min(...corners(g).map(q => q.y))
      // both rows of pips stand ABOVE the unit's top edge, never over it (TylenRahl, 2026-12-05: "the pips ... cover the
      // unit"): the main row just over the edge, the grey row one pip's height (about 34 screen pixels) higher
      const row = 34 / (ui.board?.ppi || 10)
      const near = { x: c.x, y: top - 0.2 }
      const above = { x: c.x, y: top - 0.2 - row }
      const grey = { className: 'normal-pip' }
      const list = [
        { key: 'rf-ok', label: 'Confirm', at: near, onPress: confirm, why: 'Make the reform (or right-click).' },
        { key: 'rf-narrow', label: 'Narrower', at: near, onPress: () => this.key({ key: '[' }) },
        { key: 'rf-wide', label: 'Wider', at: near, onPress: () => this.key({ key: ']' }) }
      ]
      if (formationsOf(u).length > 1) list.push({ key: 'rf-form', label: `Formation: ${FORMATION_NAMES[step.formation]}`, at: near, onPress: () => this.key({ key: 'f' }) })
      list.push({ key: 'rf-free', label: 'Turn again', at: above, onPress: () => this.down(), why: 'Free the facing: the mouse turns it again.', ...grey })
      list.push({ key: 'rf-cancel', label: 'Cancel', at: above, onPress: () => { ui.setMode(null); render(ui) }, ...grey })
      return list
    },
    key (e) {
      if (e.key === '[') step.files = Math.max(1, step.files - 1)
      if (e.key === ']') step.files = Math.min(modelCount(u), step.files + 1)
      if (e.key === 'f' || e.key === 'F') { const fs = formationsOf(u); step.formation = fs[(fs.indexOf(step.formation) + 1) % fs.length] }
      status()
    },
    right: confirm,
    leave () { ui.board.setGhosts([]) }
  }
}

// ---------- shooting ----------
function shootMode (ui, u, weapon = null) {
  const game = ui.game
  const cursor = 'cross'
  // the target whose Multiple Shots choice is open, kept on the screen (the quick Shoot pips make this mode afresh each draw)
  const choosing = () => ui.shootChoice?.unit === u.id && ui.game.sub === 'shoot' ? ui.shootChoice.target : null
  const setChoosing = id => { ui.shootChoice = id == null ? null : { unit: u.id, target: id }; ui.renderPips?.() }
  return {
    cursor,
    enter () {
      const ts = shootingTargets(game, u)
      ui.board.setHighlights(new Map(ts.map(t => [t.unit.id, 0x7fe07f])))
      ui.ask(`${u.name}: click a target${isWarMachine(u) && machineWeapon(u)?.kind === 'cannon' ? ' unit (aims 5" short of it) or click the ground to aim at that point' : ''}. ${ts.length ? ts.map(t => `${t.unit.name} ${t.distance.toFixed(1)}"${t.long ? ' (long range)' : ''}`).join(', ') : 'No target in range and in sight.'}`, [['Cancel', () => { ui.setMode(null); render(ui) }]], { side: u.side })
    },
    // a Shoot pip over each target in range and in sight (ui/pips.js); pressing one is clicking that unit
    pips () {
      // each pip says what the shot needs (rules/shooting.js shotPreview: the Ballistic Skill and every modifier,
      // WAP Rulebook p.26-27), so the sums are seen before choosing; pressing it shoots at once. A weapon with Multiple
      // Shots gets two pips per target, "×2" and "×1", each with its own score, so that question is answered by the
      // pip pressed, not in a box afterwards.
      const needWords = n => n >= 10 ? 'cannot hit' : n > 6 ? `${n}+ (6 then ${n - 3}+)` : `${Math.max(2, n)}+`
      const out = []
      for (const t of shootingTargets(game, u)) {
        const dist = `${t.distance.toFixed(1)}"`
        const pv = shotPreview(game, u, t.unit, weapon)
        if (!pv) {
          // a unit of assorted weapons: each weapon's score on the hover (rules/shooting.js crewShotPreview)
          const cw = weapon == null ? crewShotPreview(game, u, t.unit) : null
          const lines = cw?.length ? ': ' + cw.map(x => `${x.weapon} hits on ${needWords(x.need)}${x.mods.length ? ` (${x.mods.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ')})` : ''}`).join('; ') : ''
          out.push({ key: `shoot-${t.unit.id}`, unit: t.unit, label: cw?.length ? `Shoot · ${cw.length} weapons · ${dist}` : `Shoot ${dist}`, why: `${u.name} shoots at ${t.unit.name}, ${dist} away${lines}.`, onPress: () => this.down(centre(t.unit), t.unit) })
          continue
        }
        // (Multiple Shots: ONE Shoot pip over the target; pressing it gives, over that target, the choice of firing every shot or
        // one, each with its score, or Cancel — TylenRahl, 2026-12-06: "keep the original shoot so it goes above them then it gives
        // you options for 2 shot 1 or cancel")
        if (pv.multipleShots && choosing() !== t.unit.id) {
          if (choosing() != null) continue // (while another target's choice is open, only that one's pips)
          out.push({ key: `shoot-${t.unit.id}`, unit: t.unit, label: `Shoot · ${dist}`, why: `${u.name} shoots ${pv.weapon} at ${t.unit.name}, ${dist} away. It has Multiple Shots: press to choose ×${pv.multipleShots} or ×1.`, onPress: () => { setChoosing(t.unit.id) } })
          continue
        }
        if (choosing() != null && choosing() !== t.unit.id) continue
        if (pv.multipleShots) out.push({ key: `shoot-${t.unit.id}-cancel`, unit: t.unit, label: 'Cancel', className: 'ready-pip', why: 'Choose another target.', onPress: () => { setChoosing(null) } })
        const choices = pv.multipleShots ? [true, false] : [null]
        for (const many of choices) {
          const p2 = many ? shotPreview(game, u, t.unit, weapon, { multiple: true }) : pv
          const mods = p2.mods.length ? p2.mods.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ') : 'no modifiers'
          const times = many === true ? `×${p2.multipleShots} shots · ` : many === false ? '×1 shot · ' : ''
          out.push({
            key: `shoot-${t.unit.id}-${many}`,
            unit: t.unit,
            label: `Shoot ${times}hits on ${needWords(p2.need)} · ${dist}`,
            why: `${u.name} shoots ${p2.weapon}${many === true ? ` ${p2.multipleShots} times each (Multiple Shots)` : many === false ? ' once each' : ''} at ${t.unit.name}, ${dist} away: ${p2.models} model${p2.models === 1 ? '' : 's'} in range, BS${p2.bs} hits on ${p2.first}+, ${mods}: needs ${needWords(p2.need)} (WAP Rulebook p.26). Press to shoot.`,
            onPress: () => this.down(centre(t.unit), t.unit, many)
          })
        }
      }
      return out
    },
    async down (p, t, multiple = null) {
      ui.shootChoice = null
      // a cannon may aim at a point on the ground (war-machines__cannon-fire.md): click the ground
      // and it fires at that point, towards the enemy unit nearest to it (the action finds that unit)
      const cannon = (isWarMachine(u) || weapon === 'machine') && machineWeapon(u)?.kind === 'cannon'
      const point = !t && cannon ? { x: p.x, y: p.y } : null
      if (!point && (!t || t.side === u.side)) return
      if (point && !onTable(game).some(o => o.side !== u.side)) return
      ui.setMode(null)
      ui.clearAsk()
      // A Sniper may take its shot as a Sniper shot (-1 To Hit; the hits may be put on a character, WAP Rulebook p.82), and any
      // shooter may pick out a joined character that is harder or different from its unit as a separate target (p.63):
      // the action asks; shoot() decides whether the choice is allowed.
      ui.busy = true
      try {
        await doAct(ui, { type: 'shoot', unit: u.id, target: point ? null : t.id, point, weapon, ...(multiple != null ? { multiple } : {}) })
        // the arrows and the breath land before the casualties are taken off the table (view/shotFx.js)
        await ui.board?.settle?.()
        const ls = game.lastShot
        // a flame template (Breath Weapon): its outline
        if (ls?.kind === 'flame') ui.board.setLines(ls.poly.map((q, i) => ({ from: q, to: ls.poly[(i + 1) % ls.poly.length], colour: 0xff8040 })))
        if (ls?.kind === 'cannon') ui.board.setLines([{ from: ls.from, to: ls.strike, colour: 0xffffff, label: 'shot' }, { from: ls.strike, to: ls.end, colour: 0xff8040, label: 'bounce' }])
        if (ls?.kind === 'template') ui.board.setCircles([{ at: ls.at, r: ls.r, colour: 0xff8040 }])
        game.lastShot = null
      } catch (e) { showError(ui, e) } finally { ui.busy = false }
      render(ui)
    },
    right () { ui.setMode(null); ui.clearAsk(); render(ui) }
  }
}

// THE SHOOT PIPS STRAIGHT AWAY: a selected unit that can shoot, with one way of shooting, shows a Shoot pip over every
// target as soon as it is picked (ui/pips.js), each saying what it needs to hit; pressing one fires at once, with no
// Shoot button and no "click a target" box first. The same pips as shootMode's.
export function quickShootPips (ui, u) {
  if (ui.game.sub !== 'shoot' || u.side !== ui.game.active || !canShoot(ui.game, u).ok) return []
  if (!isWarMachine(u) && weaponChoices(u).length > 1) return []
  if (isWarMachine(u) && machineWeapon(u)?.kind === 'cannon') return [] // a cannon may aim at the ground: through Shoot…
  return shootMode(ui, u).pips()
}

// ---------- a character joining a unit ----------
// JOINING A UNIT, as clear as a charge: every friendly unit it may join is lit green with a gold Join pip over it and a
// button in the panel; the others are greyed, and the panel says why the nearest of them cannot be joined
// (rules/joining.js canJoin: troop types, Movement, the unit's state). WAP Rulebook: a character joins by moving into base
// contact in the Movement phase (Main Rulebook p.99).
function joinMode (ui, c) {
  const game = ui.game
  const friends = () => onTable(game).filter(h => h.side === c.side && h !== c && !h.status.joinedTo)
  const joinable = () => friends().filter(h => canJoin(game, c, h).ok)
  return {
    enter () {
      const ok = joinable()
      const m = new Map(friends().map(h => [h.id, ok.includes(h) ? 0x7fe07f : 0x777777]))
      ui.board.setHighlights(m)
      // the nearest unit it may not join, and why (so a player sees what stands in the way)
      const near = friends().filter(h => !ok.includes(h)).sort((a, b) => distanceBetween(c, a) - distanceBetween(c, b))[0]
      const why = near ? ` (${near.name}: ${canJoin(game, c, near).reason})` : ''
      const text = ok.length
        ? `${c.name} (Movement ${movementOf(c)}"): pick a unit to join — a gold Join pip over each one it can reach, or a button below. Once joined, neither may move again this phase.`
        : `${c.name} cannot join any unit now${why}.`
      ui.ask(text, [...ok.map(h => [`Join ${h.name} (${distanceBetween(c, h).toFixed(1)}")`, () => this.down(centre(h), h)]), ['Cancel', () => { ui.setMode(null); render(ui) }]], { side: c.side })
    },
    // a Join pip over each unit it may join (ui/pips.js), gold (shared/pips.css .join-target); pressing one joins it
    pips () {
      return joinable().map(h => ({ key: `join-${h.id}`, unit: h, label: 'Join', className: 'join-target', why: `${c.name} joins ${h.name}.`, onPress: () => this.down(centre(h), h) }))
    },
    leave () { ui.board.setHighlights(new Map()) },
    down (p, host) {
      if (!host || host === c) return
      const r = doAct(ui, { type: 'join', unit: c.id, host: host.id })
      if (!r.ok) return
      ui.setMode(null); ui.clearAsk(); ui.select(host)
    },
    right () { ui.setMode(null); ui.clearAsk(); render(ui) }
  }
}

// A spell's explanation for its Cast button (ui/battle.js shows it beside the button): its type, casting value, range
// and the army book's own words for what it does (data/wap/lores.js).
function spellHelp (s) {
  const head = [s.spellType && s.spellType.charAt(0).toUpperCase() + s.spellType.slice(1), s.castingValue != null && `casting value ${s.castingValue}+`, s.range && `range ${s.range}`, s.remainsInPlay && 'remains in play'].filter(Boolean).join(' · ')
  return { title: s.name + (s.loreName ? ` (${s.loreName})` : ''), lines: [head, s.text || ''].filter(Boolean) }
}

// ---------- casting a spell ----------
// `bound`: a Bound spell from a magic item (magic.js castBound), not a Wizard's own
function startCast (ui, w, s, bound = null) {
  const game = ui.game
  if (ui.busy) return
  // a magnified range belongs to this one attempt (magic__channelling-the-winds-of-magic.md): given up, it is gone
  const clearRange = () => { if (w.wizard) doAct(ui, { type: 'clearRange', unit: w.id }) }
  // the cast itself, at a unit, a point or nothing (rules/actions.js 'cast': the dispel and the other questions on the way)
  const go = async target => {
    ui.setMode(null); ui.clearAsk()
    ui.busy = true
    const at = target && target.id == null ? { x: target.x, y: target.y } : null
    try {
      await doAct(ui, { type: 'cast', unit: w.id, spell: s.slug, target: target?.id ?? null, point: at, bound: bound ? { ...bound } : null, towered: s._towered === 'yes' })
    } catch (e) { showError(ui, e) } finally { ui.busy = false }
    render(ui)
  }
  if (/self/i.test(s.range)) return go(null)
  // WAP Rulebook p.21: "Some unique spells do not have a type – their text will contain any casting restrictions that
  // apply". A summoning or untyped spell whose effect the engine cannot read (it is applied by hand from its text,
  // which the roll log prints) is cast with no target to click.
  if (!s.category && !typeRules(s.spellType) && !needsPoint(s) && s.effect?.kind === 'manual') return go(null)
  // magic__channelling-the-winds-of-magic.md, Range Magnification: before choosing a target, one
  // Channelling die rolled adds that many inches to the spell's range
  // (Assailment is an earlier-edition spell category with no WAP equivalent: no WAP spell carries it)
  if (game.options?.channelling && w.wizard && !bound && (w.wizard.channel || 0) > 0 && s.category !== 'Assailment' && !s._asked) {
    clearRange()
    ui.ask(`${w.name}: spend a Channelling die (${w.wizard.channel} left) to add a D6 inches to ${s.name}'s range (${s.range}) before choosing its target?`, [
      ['Magnify the range', () => { doAct(ui, { type: 'magnifyRange', unit: w.id }); startCast(ui, w, { ...s, _asked: true }) }],
      ['No', () => startCast(ui, w, { ...s, _asked: true })],
      ['Cancel', () => { ui.setMode(null); render(ui) }]
    ], { side: w.side })
    return
  }
  // a click the rules refuse before anything is cast: said in the roll log (the 'note' action, so every copy of the battle has it)
  const refuse = text => doAct(ui, { type: 'note', kind: 'bad', text })
  // template and fixed-point spells (WAP Rulebook p.8, p.92): click the point on the table; the template or comet goes there
  if (needsPoint(s) && s.category !== 'Magical Vortex') {
    const from = hostOf(game, w) || w
    const range = baseRange(s) + (w.wizard?.rangeBonus || 0) // 0 = "any point"
    const cancel = () => { clearRange(); ui.setMode(null); ui.clearAsk(); render(ui) }
    ui.setMode({
      cursor: 'wand',
      // (a Cancel pip over the Wizard, so the step can be left with the What now? panel hidden)
      pips: () => [{ key: 'cast-cancel', unit: from, label: 'Cancel', className: 'ready-pip', why: 'Give up this spell.', onPress: cancel }],
      enter () { ui.ask(`${w.name}: click the point for ${s.name}${range ? ` (within ${range}" of ${w.name})` : ' (anywhere on the table)'}.`, [['Cancel', cancel]], { side: w.side }); if (range) ui.board.setCircles([{ at: centre(from), r: range, colour: 0x80c0ff }]) },
      down (p) {
        if (range && Math.hypot(p.x - centre(from).x, p.y - centre(from).y) > range) { refuse(`Not there: more than ${range}" away.`); return }
        go(p)
      },
      right: cancel
    })
    return
  }
  // WAP Rulebook p.21 (Magical Vortexes): every WAP vortex spell carries the Magical Vortex category (data/wap/lores.js)
  if (s.category === 'Magical Vortex') {
    const from = hostOf(game, w) || w
    const first = vortexPointOk(game, w, s, centre(from))
    const range = first.range
    const cancel = () => { clearRange(); ui.setMode(null); ui.clearAsk(); render(ui) }
    ui.setMode({
      cursor: 'wand',
      pips: () => [{ key: 'cast-cancel', unit: from, label: 'Cancel', className: 'ready-pip', why: 'Give up this spell.', onPress: cancel }],
      enter () {
        // (a vortex with no range goes touching the caster, its centre in the front arc: the click says which way)
        ui.ask(first.frontArc ? `${w.name}: click in front of ${w.name}, the way the ${s.name} goes: its template is put touching ${w.name}'s base on that line (not touching a friendly or engaged model).` : `${w.name}: click where the ${s.name} template goes (its centre within ${range}" of ${w.name}; not on any model).`, [['Cancel', cancel]], { side: w.side })
        if (range) ui.board.setCircles([{ at: centre(from), r: range, colour: 0x80c0ff }])
      },
      down (p) {
        const ok = vortexPointOk(game, w, s, p)
        if (!ok.ok) { refuse(`Not there: ${ok.reason}.`); return }
        go(ok.point || p)
      },
      right: cancel
    })
    return
  }
  // magic__towering-conjuration.md (ploy), before the target is chosen
  // (offered only when it would reach a unit the spell could not otherwise; spent when that unit is chosen)
  // (Assailment: an earlier-edition category with no WAP equivalent, as above)
  if (game.options?.arcane && canPloy(game, w.side, 'towering') && !s._towered && !/self/i.test(s.range) && s.category !== 'Assailment' &&
      spellTargets(game, w, s, { anywhere: true }).length > spellTargets(game, w, s).length) {
    ui.ask(`${sideName(game, w.side)}: play Towering Conjuration for ${s.name}? (any target, whatever its range or line of sight)`, [
      ['Play Towering Conjuration', () => startCast(ui, w, { ...s, _towered: 'yes', _asked: true }, bound)],
      ['No', () => startCast(ui, w, { ...s, _towered: 'no', _asked: true }, bound)],
      ['Cancel', () => { ui.setMode(null); render(ui) }]
    ], { side: w.side })
    return
  }
  const ts = spellTargets(game, w, s, { anywhere: s._towered === 'yes' })
  const giveUp = () => { clearRange(); ui.setMode(null); ui.clearAsk(); render(ui) }
  if (!ts.length) { clearRange(); refuse(`${s.name}: no target in range and in ${w.name}'s vision arc.`); return }
  ui.setMode({
    cursor: 'wand',
    // A PIP OVER EACH TARGET and a Cancel pip over the Wizard (TylenRahl, 2026-12-07: soft-locked casting Flock of Doom with the What
    // now? panel hidden: "add some pips in its place"); pressing a target is clicking it
    pips: () => [...ts.map(t => ({ key: `cast-${t.id}`, unit: t, label: `${s.name}`, className: 'spell-pip', why: `${w.name} casts ${s.name} at ${t.name}.`, onPress: () => go(t) })),
      { key: 'cast-cancel', unit: hostOf(game, w) || w, label: 'Cancel', className: 'ready-pip', why: 'Give up this spell.', onPress: giveUp }],
    enter () {
      ui.board.setHighlights(new Map(ts.map(t => [t.id, 0x80c0ff])))
      ui.ask(`${w.name}: click the target for ${s.name} (${s.range}${w.wizard?.rangeBonus ? ` + ${w.wizard.rangeBonus}" magnified` : ''}). ${ts.map(t => t.name).join(', ')}`, [['Cancel', giveUp]], { side: w.side })
    },
    down (p, t) {
      if (!t || !ts.includes(t)) return
      // (Towering Conjuration is spent, when it was needed for this target, by the cast: rules/actions.js)
      go(t)
    },
    right: giveUp
  })
}

// Release a Fanatic: click where it lands, within 3" of its mob.
function releaseMode (ui, mob) {
  const game = ui.game
  ui.setMode({
    enter () {
      ui.board.setCircles([{ at: centre(mob), r: 3 + Math.hypot(mob.base.w * filesOf(mob), mob.base.d) / 2, colour: 0xffa040 }])
      ui.ask(`${mob.name}: click where the Fanatic lands (its base within 3" of the mob, touching no other model).`, [['Cancel', () => { ui.setMode(null); render(ui) }]], { side: mob.side })
    },
    down (p) {
      const r = doAct(ui, { type: 'releaseFanatic', unit: mob.id, point: { x: p.x, y: p.y } })
      if (!r.ok) return
      ui.setMode(null); ui.clearAsk(); ui.select(mob); render(ui)
    },
    right () { ui.setMode(null); ui.clearAsk(); render(ui) },
    leave () { ui.board.setCircles([]) }
  })
}

// The Vanguard moves after deployment (rules/vanguard.js): each player in turn picks a Vanguard
// unit and moves it (no march), or lets it stay; `done` is called when no Vanguard move is left.
export function vanguardStage (ui, done) {
  const game = ui.game
  const step = () => {
    if (!game.vanguard) { ui.vanguardPips = null; done(); return }
    const side = game.vanguard.turn
    const us = vanguardUnits(game, side)
    const move = u => () => {
      ui.vanguardPips = null
      ui.select(u)
      const commit = plan => doAct(ui, { type: 'vanguardMove', unit: u.id, plan: plan.map(st => ({ ...st })) })
      commit.after = step
      ui.setMode(moveMode(ui, u, false, false, false, commit))
    }
    const stay = u => () => { ui.vanguardPips = null; doAct(ui, { type: 'vanguardPass', unit: u.id }); step() }
    // (the same two choices as pips over each Vanguard unit, ui/pips.js: TylenRahl, 2026-12-06 "pips for vanguard")
    ui.vanguardPips = !extraOn('vanguardPips') ? null : us.flatMap(u => [
      { key: `vg-move-${u.id}`, unit: u, label: 'Vanguard move', why: `${u.name}: its Vanguard move, up to 6" (12" with Swiftstride), no march (WAP Rulebook p.50-51).`, onPress: move(u) },
      { key: `vg-stay-${u.id}`, unit: u, label: 'Stay', className: 'ready-pip', why: `${u.name} makes no Vanguard move.`, onPress: stay(u) }
    ])
    ui.ask(`${sideName(game, side)}: a Vanguard move (no march). Which unit?`, us.flatMap(u => [
      [`Move ${u.name}`, move(u)],
      [`${u.name}: stay`, stay(u)]
    ]), { side })
    ui.refresh()
  }
  step()
}

// A point clicked on the table, or null. (A point the rules refuse is refused by the action that asked, rules/actions.js
// makePickPoint: "Not there.", and it asks again.)
// `side`: the player who clicks it, named on the question.
function pickPoint (ui, question, cancelLabel = 'Do not move it', { side = null } = {}) {
  return new Promise(resolve => {
    // (a mode refused — the screen closed, or a question that cannot be taken away still open — is no point)
    const taken = ui.setMode({
      // (online: the side whose click this is may click the table even while an action is being worked out, ui/battle.js)
      pickSide: side,
      enter () { ui.ask(question, [[cancelLabel, () => { ui.setMode(null); resolve(null) }]], { side }) },
      // (answer first: leaving the mode would otherwise answer 'no point' before the click counts)
      down (p) { resolve(p); ui.setMode(null); ui.clearAsk() },
      right () { ui.setMode(null); ui.clearAsk(); resolve(null) },
      // if anything else takes over the table, the question is answered "do not move it"
      leave () { resolve(null) }
    })
    if (!taken) resolve(null)
  })
}

// ---------- army and scenario actions ----------
// Buttons for the rules that only some armies or scenarios have. Each button only asks the player and calls the engine
// function; the engine says whether it works and writes the dice to the log.
function armyActions (ui, u) {
  const game = ui.game
  const side = game.active
  const guard = fn => async () => { if (ui.busy) return; ui.busy = true; try { await fn() } finally { ui.busy = false }; render(ui) }
  const run = action => doAct(ui, action)
  const team = u ? [u, ...joinedOf(u)] : []

  // Ratmen Smoke Bombs: in the Close Combat phase, a unit with them that is in combat may slip away (resolved at the end of the phase)
  if (game.phase === 'combat') for (const c of team.filter(c => hasSmoke(c) && c.status.engaged && !c.status.removed)) {
    ui.actions.push([`${c.name}: throw Smoke Bombs (disengage at the end of the phase)${c.status.smokeDeclared ? ' - declared' : ''}`, () => { run({ type: 'smokeBombs', unit: c.id }); render(ui) }, !!c.status.smokeDeclared])
  }
  // Dwarf Rotor Craft Dive Bomb, in Remaining Moves
  if (game.sub === 'remaining') for (const c of team.filter(c => c.side === side && hasRule(c, 'Dive Bomb') && !c.status.removed)) {
    const ts = onTable(game).filter(t => t.side !== side && !t.status.engaged)
    ui.actions.push([`${c.name}: Dive Bomb (once a game: an enemy it flew over)${c.status.diveBombed ? ' - used' : ''}`, guard(async () => {
      const t = ts.length === 1 ? ts[0] : await ui.askAsync('Dive Bomb which enemy unit?', [...ts.map(x => [x.name, x]), ['Cancel', null]], { side: c.side })
      if (t) run({ type: 'diveBomb', unit: c.id, target: t.id })
    }), !!c.status.diveBombed || !ts.length || !!ui.busy])
  }
  // Hidden models: reveal at the start of your Movement phase or in any Close Combat phase
  for (const m of game.units.filter(x => x.status.hiddenIn != null && !x.status.removed && (x.side === side || game.phase === 'combat'))) {
    const c = canReveal(game, m)
    if (c.ok || game.sub === 'start' || game.sub === 'remaining') ui.actions.push([c.ok ? `Reveal ${m.name} (hidden in a unit)` : `${m.name} (hidden): ${c.reason}`, () => { run({ type: 'reveal', unit: m.id }); render(ui) }, !c.ok])
  }
  // Wyrding Well: a unit within 3" may drink at the end of its Movement phase (the engine drinks when the phase ends)
  if (game.sub === 'remaining' && u && u.side === side && (game.terrain || []).some(f => f.feature === 'wyrding-well' && polyDist(corners(u), f.poly) <= 3) && !u.status.engaged) {
    ui.actions.push([u.status.drinkWell ? `${u.name}: will drink at the Wyrding Well (click to cancel)` : `${u.name}: drink at the Wyrding Well (when the phase ends)`, () => { run({ type: 'drinkWell', unit: u.id }); render(ui) }])
  }
  // Reserves: scenario reserves and Dwarf Miners come on in Remaining Moves
  if (game.sub === 'remaining') for (const r of game.units.filter(x => x.side === side && x.reserve && !x.placed && !x.status.removed)) {
    if (hasRule(r, 'Underground Advance')) {
      ui.actions.push([`${r.name}: Underground Advance (click the marker point)`, guard(async () => {
        const p = await pickPoint(ui, `${r.name}: click where the underground marker goes. Scatter and artillery dice are rolled for it.`, 'Not now', { side: r.side })
        if (p) run({ type: 'underground', unit: r.id, point: { x: p.x, y: p.y }, facing: side === 0 ? -Math.PI / 2 : Math.PI / 2 })
      }), !!ui.busy])
    } else if (r.status.scenarioReserve) {
      ui.actions.push([`Bring on reserves: ${r.name} (from its table edge)`, () => runStep(ui, { type: 'bringReserves', unit: r.id }), !!ui.busy])
    }
  }
  // Prayers of the other armies: one button per prayer for each priest in the selection, at the start of the turn
  if (game.sub === 'start') for (const c of team.filter(c => c.side === side && !c.status.fleeing && !c.status.removed)) {
    const name = c === u ? '' : c.name + ': '
    const mk = (label, list, army) => list.forEach(([text, id]) => ui.actions.push([`${name}${label}: ${text} (Leadership test)`, guard(async () => { run({ type: 'prayer', unit: c.id, army, id }) }), !!ui.busy]))
    if (hasRule(c, 'Battle Prayers of The One') || hasRule(c, 'Clerics of the One')) mk('Prayer', ARABY_PRAYERS.map(x => [x, x]), 'araby')
    if (hasRule(c, 'Battle Prayers of Bearfather')) mk('Prayer', Object.entries(FROSTLAND_PRAYERS).map(([id, p]) => [p.name, id]), 'frostland')
    if (hasRule(c, 'Prayers of the Deva')) mk('Prayer', [['Wrath of Shidra', 'wrath'], ['Shield of Vishyana', 'shield'], ['Creation of Brahambhu', 'creation']], 'ind')
    if (hasRule(c, 'Battle Prayers of Victory')) mk('Prayer', ESTALIA_PRAYERS.map(x => [x, x]), 'estalia')
    if (hasRule(c, 'Prayers of the Kami')) mk('Prayer', Object.keys(NIPPON_PRAYERS).map(x => [x, x]), 'nippon')
  }
}
