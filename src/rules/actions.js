import { gearPreBattle } from './gearMagic.js'
// The players' actions: every thing a player does to the battle goes through act(game, action), and the battle can
// be played again from its list of actions (replay). Pure rules, no rendering.
//
// Used by the battle screen (ui/battle.js, ui/phases.js) for every button, click and answer that changes the game,
// by the test match film (ui/film.js), and by online play: both copies of a battle are made from the same createGame
// options and run the same actions, so they stay the same battle.
//
// An action is plain JSON: { type, ...fields }. Units are named by their id (u.id), terrain by its id, points as
// { x, y } in inches, choices as numbers or strings. act() looks the units up, calls the engine function, writes the
// action to game.actions and returns what the engine function returned (a promise for the ones that roll through
// questions: shooting, casting, combat, charges...).
//
// QUESTIONS. Many rules ask a player something part-way through (`await ask(question, [[label, value]])`). The ask
// handed to the rules is wrapped (makeAsk): the screen is asked, and the answer is kept on the action as the INDEX of
// the button pressed, in action.answers (e.g. answers: [2, 0]). A point clicked on the table part-way through
// (makePickPoint) is kept there as { x, y }, or null for "no point". Replaying an action gives the rules the kept
// answers, in order, instead of asking anyone.
//
// ONE AT A TIME. An action that waits for an answer is still being worked out: no other action may start until it is
// done (act refuses it, { ok: false, busy: true }), so the order of game.actions is the order things happened, and a
// replay does them in that order. An action is written to game.actions only when it has been worked out: one that
// fails part-way (an error) is not kept. An error is never swallowed here: the screen shows it and puts the battle
// back as it was before that action (rebuild: the kept actions played again), and a replay or an online copy that
// cannot follow the kept answers says so.

import { TABLE } from './table.js'
import { setCurrentGame } from './knightland.js'
import { createGame, say, deployUnit, holdInReserve, rollOff, whoDeploys, startBattle, sideName, firstTurnDice, firstTurnWinner, strategist, onTable } from './game.js'
import { beginTurn, nextStep } from './turn.js'
import { enterStep, bringReserves, withUndo, undoMove } from './steps.js'
import { checkVictory } from './victory.js'
import { syncJoined, join, leave, joinedOf, hostOf } from './joining.js'
import { itemFlag, itemName, itemWith } from './items.js'
import { d3, d6 } from './dice.js'
import { applyWounds } from './damage.js'
import { hasRule, distanceBetween, unitLabel, centre } from './units.js'
import { makeMove, tryMarch, freeReform, reserveMove, greenStep, fellRedress } from './movement.js'
import { declareCharge } from './charge.js'
import { callWaaagh } from './strategy.js'
import { shoot } from './shooting.js'
import { combatsToFight, fightCombat } from './combat.js'
import { castSpell, castBound, magnifyRange, spellTargets, wizardLevel, setSpells } from './magic.js'
import { offerPloy, usePloy } from './ploys.js'
import { spellById } from '../data/wap/lores.js'
import { effects as spellEffects, addEffect, spellHits, grantRulesFor } from './spells.js'
import { vanguardMove, vanguardPass, startVanguard } from './vanguard.js'
import { scenarioFirstTurn } from './scenarios.js'
import { arrowOfKurnous, skaryn, soundHorn } from './woodelves.js'
import { canPray, pray } from './armies/knightland.js'
import { rollRandomMove, randomMoveIntoContact, randomMoveStay, randomMovers } from './randomMovement.js'
import { isWarMachine } from './warMachines.js'
import { separateTargetOk } from './characterHits.js'
import { releaseFanatic } from './fanatics.js'
import { steamPowerRoll, temperamental } from './vehicles.js'
import { setGrudgestone } from './dwarfs.js'
import { gaze } from './chaos.js'
import { invokeNehek, wailingDirge } from './vampires.js'
import { primevalRoar } from './lizardmen.js'
import { goad } from './darkelves.js'
import { hunger } from './trolls.js'
import { useCommandItem } from './commandItems.js'
import { usePrayers } from './armies/empire.js'
import { leaveBuilding, garrison } from './buildings.js'
import { findEntry } from './roster.js'
import { commandRange, leadershipTest } from './leadership.js'
import { useSmokeBombs } from './armies/skavenRules.js'
import { diveBomb, undergroundEmerge } from './armies/dwarfs.js'
import { revealHidden } from './hidden.js'
import { battlePrayer as arabyPrayer } from './armies/araby.js'
import { battlePrayer as kislevPrayer } from './armies/frostland.js'
import { usePrayer as indPrayer } from './armies/kingdoms-of-ind.js'
import { pray as estaliaPray } from './armies/estalia.js'
import { prayer as nipponPrayer } from './armies/nippon.js'

// ---- the questions ----
// The ask the rules are given during `action`. With a screen (`uiAsk`, the battle screen's askAsync) the question
// is put to the player and the index of the answer is kept in action.answers; replaying (no uiAsk, or `replay`) the
// kept answers are given back in order.
// A question may be taken off the screen before it is answered (ui/battle.js askAsync: another question or a step
// took its place) only when it has a cancel answer. An answer can say so outright, with a third part:
// ['Keep marching', null, { cancel: true }]; that one is taken first. Otherwise it is the first answer whose label
// begins with the whole word Cancel, No, None, Hold, Leave, or the words Do not or Not now ("Hold it", "No change";
// not "Nonesuch", "Holdfast", "Leaves fall"). Such a question comes back as null, kept as null, and counts as that
// cancel answer. A null value alone does not make a cancel answer ("The unit (Spearmen)" in the shooting question
// below is a real choice), and a question with no cancel answer (Pray or Roll off, Bang! or Phweee!, Use it now...)
// cannot be taken away: the screen keeps it open until it is answered, because any answer picked for the player
// would do something they did not choose.
// cancelIndex: the index of the cancel answer, or -1 when the question has none.
const CANCEL_LABEL = /^(cancel|no|none|hold|leave|do not|not now)\b/i
export function cancelIndex (options) {
  const marked = options.findIndex(o => o?.[2]?.cancel === true)
  if (marked >= 0) return marked
  return options.findIndex(([label]) => CANCEL_LABEL.test(String(label)))
}
export const canCancel = options => cancelIndex(options) >= 0
// (a null answer to a question that has no cancel answer: an error, not a guess)
function cancelAnswer (options, question) {
  const c = cancelIndex(options)
  if (c < 0) throw new Error(`the question "${question}" has no cancel answer, so it cannot be left unanswered`)
  return options[c][1]
}

// WHO ANSWERS. Every question says which side answers it: `ask(question, options, { side })`, side 0 or 1 (and a
// point on the table the same: `pickPoint(question, ok, cancelLabel, { side })`). Online, the question goes to the
// screen of that side's player and the other copy waits for the answer; in hotseat the question box says whose it is.
// A question that names no side is the acting side's (game.active); every question for the other side names it
// (rules/askSide.test.js looks for asks that do not). The answer is kept with the side that gave it: { side, i }, i
// the index of the button pressed (null: taken away, its cancel answer), or { side, p } for a point ({ x, y } or
// null). A replay checks that the side the rules name now is the side that answered then, and refuses it otherwise.
export function askingSide (game, o) {
  const side = o?.side ?? game.active
  if (side !== 0 && side !== 1) throw new Error(`a question for side ${JSON.stringify(side)}: there are only sides 0 and 1`)
  return side
}
const keepAnswer = (action, entry) => { (action.answers ||= []).push(entry) }

export function makeAsk (game, action, uiAsk, { replay = false, cursor } = {}) {
  return async (question, options, o) => {
    if (!Array.isArray(options) || !options.length) throw new Error(`the question "${question}" has no answers to choose from`)
    const side = askingSide(game, o)
    let i
    if (replay || !uiAsk) {
      i = nextAnswer(action, cursor, question, side, 'i')
      if (i === null) return cancelAnswer(options, question)
      if (typeof i !== 'number' || !options[i]) throw new Error(`replay: the answer kept for "${question}" (${JSON.stringify(i)}) is not one of its ${options.length} answers`)
    } else {
      // (the screen is told who answers, and whether this question may be taken away unanswered)
      i = await uiAsk(question, options.map(([label], k) => [label, k]), { cancellable: canCancel(options), side })
      setCurrentGame(game)
      if (i == null) i = null
      else if (typeof i !== 'number' || !options[i]) throw new Error(`the answer to "${question}" (${JSON.stringify(i)}) is not one of its ${options.length} answers`)
      // (checked before it is kept: a null the question cannot take is never written down)
      if (i === null) { const v = cancelAnswer(options, question); keepAnswer(action, { side, i: null }); return v }
      keepAnswer(action, { side, i })
    }
    return options[i][1]
  }
}
// The same for a point on the table. Each click is kept, a refused one too ("Not there.", as the screen said it).
// `uiNotice(text)`: a short message on the screen (not the roll log), for a click it ignores.
export function makePickPoint (game, action, uiPick, { replay = false, cursor, uiNotice = null } = {}) {
  return async (question, ok = () => true, cancelLabel, o) => {
    const side = askingSide(game, o)
    for (;;) {
      let p
      if (replay || !uiPick) {
        p = nextAnswer(action, cursor, question, side, 'p')
        if (p !== null && (typeof p !== 'object' || typeof p.x !== 'number' || typeof p.y !== 'number')) throw new Error(`replay: the answer kept for "${question}" is not a point`)
      } else {
        const q = await uiPick(question, cancelLabel, { side })
        setCurrentGame(game)
        p = q ? { x: q.x, y: q.y } : null
        // (a click far off the table, possible with the view zoomed out, is ignored and asked again before it is
        // kept: a kept answer must pass checkAction, or the battle could not be saved and loaded again). The screen
        // says so, not the log: nothing happened to the battle. (It waits a moment before asking again, so a picker
        // that answers at once with the same point cannot spin the page.)
        if (p && !isTablePoint(p)) {
          try { uiNotice?.('Not there.') } catch (e) { console.error(e) }
          await nextTick()
          setCurrentGame(game)
          continue
        }
        keepAnswer(action, { side, p })
      }
      if (p && !ok(p)) { say(game, 'bad', 'Not there.'); continue }
      return p
    }
  }
}
// the next kept answer ({ side, i } or { side, p }: `key`), given by `side`
function nextAnswer (action, cursor, question, side, key) {
  const k = cursor.n++
  if (!action.answers || k >= action.answers.length) throw new Error(`replay: no answer kept for "${question}" (action ${action.type})`)
  const a = action.answers[k]
  if (!a || typeof a !== 'object' || !(key in a)) throw new Error(`replay: the answer kept for "${question}" (${JSON.stringify(a)}) is not ${key === 'p' ? 'a point' : 'an answer'} with its side`)
  if (a.side !== side) throw new Error(`replay: the answer kept for "${question}" was given by side ${JSON.stringify(a.side)}, but side ${side} answers it`)
  return a[key]
}

// ---- the dispatcher ----
// `io`: { answerFor, pickPoint, notice, fx, replay } from the screen; the questions and points are wrapped so the answers are
// kept. answerFor(side, question, answers, cancellable) puts a question to `side`'s player and resolves with the
// answer (in hotseat the one screen; online the network layer sends a remote side's questions to the other copy and
// waits). A plain io.ask(question, answers, { cancellable, side }) does the same (the tests' players). notice(text): a short message on the screen.
// fx: the screen's hooks (rules/steps.js lists them); none when replaying.
export function act (game, action, io = {}) {
  if (!action || typeof action.type !== 'string' || !Object.hasOwn(HANDLERS, action.type)) throw new Error(`act: no such action ${action?.type}`)
  // one action at a time (above): another is still waiting for its answers. (A replay never overlaps: it waits.)
  if (game.acting > 0) {
    if (io.replay) throw new Error(`replay: action ${action.type} started while another was still being worked out`)
    return { ok: false, busy: true, reason: 'another action is still being worked out' }
  }
  setCurrentGame(game)
  const cursor = { n: 0 }
  const rio = {
    fx: io.replay ? null : io.fx,
    ask: makeAsk(game, action, io.answerFor ? (q, a, o) => io.answerFor(o.side, q, a, o.cancellable) : io.ask, { replay: io.replay, cursor }),
    pickPoint: makePickPoint(game, action, io.pickPoint, { replay: io.replay, cursor, uiNotice: io.notice })
  }
  const U = id => {
    if (id == null) return null
    const u = game.units.find(x => x.id === id)
    if (!u) throw new Error(`act ${action.type}: no unit ${id}`)
    return u
  }
  game.acting = (game.acting || 0) + 1
  // (after each action of the battle, as the screen's redraw always did: joined characters follow their units)
  const done = () => { game.acting--; setCurrentGame(game); if (game.phase !== 'deploy' && game.phase !== 'over') syncJoined(game) }
  // (kept once it has been worked out; a failed one is not)
  const keep = v => { (game.actions ||= []).push(action); game.lastAction = { type: action.type, result: v } }
  // Worked out: it is kept FIRST, then the tidying up in done() runs (an error there cannot un-keep an action that happened).
  const ok = v => { keep(v); done(); return v }
  // Failed: the tidying up still runs, but an error of its own never hides the action's error. The game is now
  // half-changed (dice rolled, lines in the log): the screen rebuilds it from game.actions (rebuild below).
  // game.onError (not when replaying) is the hook for online play, to tell the other copy.
  const failed = e => {
    try { done() } catch (e2) { if (e && typeof e === 'object') e.alsoFailed = e2 }
    if (!io.replay) { try { game.onError?.(e, action) } catch (e3) { console.error(e3) } }
    throw e
  }
  let r
  try { r = HANDLERS[action.type](game, action, rio, U) } catch (e) { failed(e) }
  if (r && typeof r.then === 'function') return r.then(ok, failed)
  return ok(r)
}

// The battle made again from its options and the actions kept so far (an action that failed is not among them): what
// the screen puts in place of a game an error left half-changed. Returns the new game (a promise).
export function rebuild (game) { return replay(game.setup, game.actions || []) }

// Play a battle again from its options and its actions (each with its kept answers). Returns the game (a promise).
// `opts` is the first copy's game.setup (rules/game.js createGame): without it there is no battle to play again.
// A long list of actions does not hold up the page: every YIELD_EVERY actions the replay waits for the browser to
// draw and answer clicks (a zero timeout), and `onProgress(done, total)` is told how far it has got.
const YIELD_EVERY = 100
const nextTick = () => new Promise(resolve => setTimeout(resolve, 0))
export async function replay (opts, actions, { onProgress = null } = {}) {
  if (!opts || !Array.isArray(opts.lists)) throw new Error('replay: the battle\'s setup (game.setup, the createGame options) is missing: the same battle cannot be made again')
  const game = createGame(opts)
  for (let k = 0; k < actions.length; k++) {
    await act(game, actions[k], { replay: true })
    if ((k + 1) % YIELD_EVERY === 0 && k + 1 < actions.length) {
      onProgress?.(k + 1, actions.length)
      await nextTick()
      setCurrentGame(game)
    }
  }
  onProgress?.(actions.length, actions.length)
  return game
}

// ---- what each action does ----
const pt = p => p ? { x: p.x, y: p.y } : null


// BEFORE THE FIRST TURN, whatever decides who goes first (a roll-off, or a scenario's fixed or chosen first player): the
// choices and rolls items make "at the start of the game" (each guarded, so a second call does nothing)
// (flag vanguardGift: before deployment, a D3 — that many friendly units of its player's choice gain Vanguard — the Eye of the
// Old Ones, WAP Lizardmen p.41. Asked here, after deployment but before the Vanguard moves it is for)
async function preVanguardItems (game, io) {
  for (const u of game.units.filter(x => !x.status.removed && itemFlag(x, 'vanguardGift', { personal: true }) && !x.status.vanguardGiftDone)) {
    u.status.vanguardGiftDone = true
    const n = d3(game.rng)
    say(game, 'roll', `${u.name}'s ${itemName(itemWith(u, 'vanguardGift'))}: D3 = ${n} friendly unit${n === 1 ? '' : 's'} gain Vanguard.`)
    let pool = game.units.filter(c => c.side === u.side && c.placed && !c.status.removed && !c.status.joinedTo && !hasRule(c, 'Vanguard'))
    for (let k = 0; k < n && pool.length; k++) {
      const id = pool.length > 1 ? await io.ask(`${sideName(game, u.side)}: ${itemName(itemWith(u, 'vanguardGift'))} — unit ${k + 1} of ${n} to gain Vanguard?`, pool.map(c => [unitLabel(c, pool), c.id]), { side: u.side }) : pool[0].id
      const c = pool.find(x => x.id === id) || pool[0]
      pool = pool.filter(x => x !== c); c.special.add('Vanguard'); say(game, '', `${c.name} gains Vanguard.`)
    }
  }
}
async function preBattleItems (game, io) {
  await gearPreBattle(game, io)
  // (flag river-city: at the beginning of the battle its bearer gives the potion to a friendly character or drinks it; a D6 — on a 1
  // a Wound with no saves, on 2+ that many characteristics +1, its player's choice, not Leadership, each once — the Potion of
  // River City, WAP Dogs of War p.47)
  for (const u of game.units.filter(x => !x.status.removed && itemFlag(x, 'riverCity', { personal: true }) && !x.status.pavonaDone)) {
    u.status.pavonaDone = true
    const chars = game.units.filter(c => c.side === u.side && !c.status.removed && (c.troopType || []).includes('Character'))
    const id = chars.length > 1 ? await io.ask(`${sideName(game, u.side)}: who drinks the ${itemName(itemWith(u, 'riverCity'))}?`, chars.map(c => [unitLabel(c, chars), c.id]), { side: u.side }) : u.id
    const c = chars.find(x => x.id === id) || u
    const r = d6(game.rng)
    say(game, 'roll', `${c.name} drinks the ${itemName(itemWith(u, 'riverCity'))}: D6 = ${r}${r === 1 ? ' — a Wound with no saves' : ` — ${r} characteristics +1`}.`)
    if (r === 1) { applyWounds(game, c, 1, 'the Potion of River City, no saves'); continue }
    let left = ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A'].filter(k => typeof c.models[0]?.profile?.[k] === 'number')
    for (let k = 0; k < r && left.length; k++) {
      const st = await io.ask(`${sideName(game, u.side)}: ${c.name} — characteristic ${k + 1} of ${r} to raise by 1?`, left.map(x => [x, x]), { side: u.side }) || left[0]
      left = left.filter(x => x !== st)
      for (const m of c.models) { m.profile = { ...m.profile, [st]: Math.min(10, (m.profile[st] ?? 0) + 1) }; if (st === 'W') { m.startW = (m.startW || m.wounds) + 1; m.wounds += 1 } }
      say(game, '', `${c.name}: +1 ${st}.`)
    }
  }
  // NOMINATED ENEMIES, after deployment, before the first turn: a weapon "against one enemy character or monster nominated
  // at the start of the game" (the Grudge Rune, WAP Dwarfs p.7, on Slayer Prince's and Slayer Heir's axes; Imperial Champion's
  // Sword of Justice, WAP Empire): its player picks the enemy (combat.js reads u.status.nominated: +1 To Hit, failed To
  // Wound re-rolled against it)
  for (const u of game.units.filter(x => !x.status.removed && (itemFlag(x, 'grudgeRune') || itemFlag(x, 'nominateFoe')) && x.status.nominated == null)) {
    const cs = game.units.filter(c => c.side !== u.side && !c.status.removed && ((c.troopType || []).includes('Character') || /Monster/.test((c.troopType || []).join(' '))))
    if (cs.length > 1) u.status.nominated = await io.ask(`${sideName(game, u.side)}: ${u.name} nominates an enemy character or monster for ${itemName(itemWith(u, 'grudgeRune') || itemWith(u, 'nominateFoe'))} (+1 To Hit, failed To Wound re-rolled against it)?`, cs.map(c => [unitLabel(c, cs) + (c.isGeneral ? ' (General)' : ''), c.id]), { side: u.side })
    else if (cs.length) u.status.nominated = cs[0].id
    const t = game.units.find(c => c.id === u.status.nominated)
    if (t) say(game, '', `${u.name} nominates ${t.name}: +1 To Hit and failed To Wound rolls re-rolled against it in close combat.`)
  }
  // WAP Dogs of War p.47 (Poison Duchess, Phial of Poison): "Nominate D3 enemy characters at the beginning of the battle.
  // Roll a D6 for each; a roll of 4+ means that the character has been poisoned and starts the battle with one Wound less
  // than normal, with no saves allowed. This has no effect against models with the Immunity (Poisoned Attacks) or Daemonic
  // special rules."
  for (const u of game.units.filter(x => !x.status.removed && /phial of poison/i.test(x.equipmentText || '') && !x.status.phialDone)) {
    u.status.phialDone = true
    const n = d3(game.rng)
    let cs = game.units.filter(c => c.side !== u.side && !c.status.removed && (c.troopType || []).includes('Character'))
    say(game, 'roll', `${u.name}'s Phial of Poison: D3 = ${n} enemy character${n === 1 ? '' : 's'} to nominate (WAP Dogs of War p.47).`)
    for (let k = 0; k < n && cs.length; k++) {
      const id = cs.length > 1 ? await io.ask(`${sideName(game, u.side)}: Phial of Poison — nominate enemy character ${k + 1} of ${n}.`, cs.map(c => [unitLabel(c, cs) + (c.isGeneral ? ' (General)' : ''), c.id]), { side: u.side }) : cs[0].id
      const c = cs.find(x => x.id === id) || cs[0]
      cs = cs.filter(x => x !== c)
      const r = d6(game.rng)
      const immune = hasRule(c, 'Immunity (Poisoned Attacks)') || hasRule(c, 'Daemonic')
      say(game, 'roll', `Phial of Poison on ${c.name}: D6 = ${r}, needs 4+ — ${immune ? 'no effect (Immunity (Poisoned Attacks) or Daemonic)' : r >= 4 ? 'poisoned: it starts the battle one Wound down, no saves' : 'not poisoned'}.`)
      if (!immune && r >= 4) applyWounds(game, c, 1, 'Phial of Poison, no saves')
    }
  }
}

const HANDLERS = {
  // a line for the roll log, from the screen (a click it refused before anything was done: "Not there")
  note (game, a) { say(game, a.kind || '', a.text) },

  // ---- before the battle ----
  // tow: battles__alternating-units.md: the winner of a roll-off chooses who deploys first
  deployRollOff (game) { return rollOff(game, 'to choose who deploys first') },
  deployFirst (game, a) { game.deploy.turn = a.side },
  // put a unit down (pos, facing, files, formation), or a character with a friendly unit (joinHost)
  deploy (game, a, io, U) {
    const u = U(a.unit)
    if (a.joinHost != null) return deployUnit(game, u, { joinHost: U(a.joinHost) })
    const was = u.formation
    if (a.formation != null) u.formation = a.formation
    const r = deployUnit(game, u, { pos: pt(a.pos), facing: a.facing, files: a.files })
    if (!r.ok) u.formation = was
    return r
  },
  // WAP Rulebook p.34: a Wizard's player chooses its spells again, before the battle
  setSpells (game, a, io, U) { return setSpells(game, U(a.unit), a.spells) },
  // tow: special-rules__ambushers.md
  reserve (game, a, io, U) { return holdInReserve(game, U(a.unit)) },
  // a placed unit picked up again once every unit is down: its side places it
  pickUp (game, a, io, U) { if (whoDeploys(game) == null) game.deploy.turn = U(a.unit).side },
  // deployment is over: the Vanguard moves, then the roll for the first turn (WAP Rulebook p.88-89 scenarios first).
  // Returns { vanguard: true } (Vanguard moves to make), { started: true }, { chooser, text } (a scenario's player
  // chooses who goes first) or { winner } (who won the roll-off and chooses).
  async beginBattle (game, a, io) {
    // WAP Rulebook p.50-51: the Vanguard moves come before the roll for the first turn, so the battle cannot begin while
    // any are left (rules/vanguard.js clears game.vanguard after the last one), as firstTurn below refuses too. Online,
    // a Start battle button left on the friend's screen once skipped their Vanguard moves this way.
    if (game.vanguard) return { ok: false, reason: 'the Vanguard moves are still to be made' }
    if (!game.vanguardStageDone) {
      await preVanguardItems(game, io)
      game.vanguardStageDone = true
      if (startVanguard(game)) return { vanguard: true }
    }
    await preBattleItems(game, io)
    const sft = scenarioFirstTurn(game)
    if (sft) {
      if (sft.side != null) { await firstTurn(game, sft.side, io); return { started: true } }
      return { chooser: sft.chooser, text: sft.text }
    }
    let winner = null
    // tow: special-rules__the-arrow-of-huntsfather.md: after deployment, before the roll-off (rules/woodelves.js)
    const arrowAsk = []
    for (const s of [0, 1]) {
      const gen = game.units.find(c => c.side !== s && c.isGeneral && c.placed && !c.status.removed)
      if (gen && game.units.some(x => x.side === s && x.placed && !x.status.removed && [x, ...(x.joined || [])].some(c => hasRule(c, 'The Arrow of Huntsfather')) && distanceBetween(x, gen) <= 36)) arrowAsk[s] = await io.ask(`${sideName(game, s)}: fire the Arrow of Huntsfather at ${gen.name} (a Strength 3 hit, no armour or Regeneration save)? ${game.sides[1 - s].name} would add +1 to the roll-off for the first turn.`, [['Fire it', true], ['Hold it', false]], { side: s })
    }
    const arrow = arrowOfKurnous(game, spellHits, distanceBetween, s => !!arrowAsk[s])
    // tow: special-rules__soul-reaper.md: after deployment, before the first turn, each Necrosphinx marks an enemy
    // character (rules/tombkings.js) (a Necrosphinx or a character still in reserve too: "a single enemy character")
    for (const u of game.units.filter(x => !x.status.removed && hasRule(x, 'Soul Reaper'))) {
      const cs = game.units.filter(c => c.side !== u.side && !c.status.removed && (c.troopType || []).includes('Character'))
      if (cs.length > 1) u.status.soulMark = await io.ask(`${sideName(game, u.side)}: ${u.name}'s Soul Reaper — which enemy character is marked?`, cs.map(c => [unitLabel(c, cs) + (c.isGeneral ? ' (General)' : '') + (c.placed ? '' : ' (in reserve)'), c.id]), { side: u.side })
      else if (cs.length) u.status.soulMark = cs[0].id
    }
    // tow: special-rules__blessings-of-the-lady.md: instead of the roll-off, a Knightly army may kneel and pray; its
    // opponent then counts as having won the roll-off (rules/knightland.js)
    for (const s of [0, 1]) {
      if (winner != null || !canPray(game, s)) continue
      if (await io.ask(`${sideName(game, s)}: kneel and pray for the Blessings of the Lady (a 6+ Ward, 5+ against Strength 5 or more)? ${game.sides[1 - s].name} would then count as having won the roll-off for the first turn.`, [['Pray', true], ['Roll off as usual', false]], { side: s })) { pray(game, s); winner = 1 - s }
    }
    game.firstTurnRoll = { rounds: [] }
    while (winner == null) {
      const dice = firstTurnDice(game)
      const mods = [0, 0]
      for (const s of [0, 1]) {
        if (!strategist(game, s)) continue
        mods[s] = await io.ask(`${sideName(game, s)}: the roll for the first turn is ${game.sides[0].name} ${dice.a}, ${game.sides[1].name} ${dice.b}. Strategic Mastery (Hans von Löwenhacke): modify your roll?`, [['No change', 0], ['+1', 1], ['-1', -1]], { side: s })
      }
      winner = firstTurnWinner(game, dice, mods, arrow)
    }
    return { winner }
  },
  // the first turn: `side` takes it; its Start of Turn is entered. Not before the Vanguard moves are made (WAP Rulebook
  // p.88-89: deployment, the Vanguard moves, then the roll for the first turn), nor once the battle has begun.
  firstTurn (game, a, io) {
    if (game.phase !== 'deploy') return { ok: false, reason: 'the battle has begun already' }
    if (game.vanguard) return { ok: false, reason: 'the Vanguard moves are still to be made' }
    if (a.side !== 0 && a.side !== 1) return { ok: false, reason: `no side ${JSON.stringify(a.side)}` }
    return firstTurn(game, a.side, io)
  },
  // a Vanguard move (rules/vanguard.js), or letting the unit stay
  vanguardMove (game, a, io, U) { const u = U(a.unit); const r = vanguardMove(game, u, a.plan); if (!r.ok) say(game, 'bad', `${u.name} cannot move like that: ${r.reason}.`); return r },
  vanguardPass (game, a, io, U) { return vanguardPass(game, U(a.unit)) },

  // ---- the turn ----
  // the End button: the next step (and what happens by itself as it begins)
  async advance (game, a, io) {
    // tow: special-rules__random-movement.md: each must roll for its move (it may then stay)
    const rm = game.sub === 'compulsory' ? randomMovers(game).filter(x => !x.status.randomMove) : []
    if (rm.length) { say(game, 'bad', `Roll the Random Movement of ${rm.map(x => x.name).join(', ')} first.`); return { ok: false } }
    if (game.sub === 'fight' && combatsToFight(game).length) { say(game, 'bad', 'Every combat must be fought before the phase ends.'); return { ok: false } }
    if (checkVictory(game)) return { ok: true }
    nextStep(game)
    if (game.phase === 'over') { checkVictory(game, true); return { ok: true } }
    await enterStep(game, io)
    return { ok: true }
  },
  // a battle set up already in the middle of a turn (the labs): the step it stands in is entered
  resume (game, a, io) { return enterStep(game, io) },
  undoMove (game) { return undoMove(game) },

  // ---- movement ----
  // `undo: false`: not kept for Undo (the test match film's moves, ui/film.js)
  move (game, a, io, U) {
    const u = U(a.unit)
    const doIt = () => makeMove(game, u, a.plan, { march: !!a.march, random: !!a.random, fly: !!a.fly })
    const r = a.undo === false ? doIt() : withUndo(game, u, doIt)
    if (!r.ok) say(game, 'bad', `${u.name} cannot move like that: ${r.reason}.`)
    return r
  },
  // a reform (its whole move), or the free reform of a unit that rallied (`free`)
  reform (game, a, io, U) {
    const u = U(a.unit)
    const r = a.free ? freeReform(game, u, a.step) : withUndo(game, u, () => makeMove(game, u, [a.step]))
    if (!r.ok) say(game, 'bad', `Cannot reform: ${r.reason}.`)
    return r
  },
  // the march test (or its leave to march); a unit that may not march has not moved
  march (game, a, io, U) { const u = U(a.unit); const m = tryMarch(game, u, a.fly ? { fly: true } : undefined); if (!m.allowed) u.status.moved = false; return m },
  // tow: special-rules__steam-power.md / temperamental.md: { move: true } when it may now move
  async steamPower (game, a, io, U) {
    const u = U(a.unit)
    const r = steamPowerRoll(game, u)
    const choice = r.ones === 1 && hasRule(u, 'Temperamental') ? await io.ask(`${u.name}: a natural 1 on the Steam Power roll. Bang! (lose a Wound) or Phweee! (halt for the turn)?`, [['Bang! (lose a Wound)', 'bang'], ['Phweee! (halt)', 'phweee']], { side: u.side }) : 'bang'
    if (!temperamental(game, u, r.ones, choice) && !u.status.removed) { u.status.steamBonus = r.kept; return { move: true } }
    return { move: false }
  },
  // tow: special-rules__reserve-move.md
  reserveMove (game, a, io, U) { const u = U(a.unit); const r = reserveMove(game, u, a.plan); if (!r.ok) say(game, 'bad', `${u.name} cannot move like that: ${r.reason}.`); return r },
  greenStep (game, a, io, U) { const u = U(a.unit); const r = greenStep(game, u, pt(a.point)); if (!r.ok) say(game, 'bad', `${u.name} cannot go there: ${r.reason}.`); return r },
  fellRedress (game, a, io, U) { const r = fellRedress(game, U(a.unit), a.files); if (!r.ok) say(game, 'bad', r.reason); return r },
  join (game, a, io, U) { const c = U(a.unit); const host = U(a.host); const r = join(game, c, host); if (!r.ok) say(game, 'bad', `${c.name} cannot join ${host.name}: ${r.reason}.`); return r },
  leave (game, a, io, U) { const c = U(a.unit); const r = leave(game, c); if (!r.ok) say(game, 'bad', `${c.name} cannot leave: ${r.reason}.`); return r },
  // WAP Rulebook p.79 (Garrisoning / Abandoning a Building): rules/buildings.js; it leaves towards the nearest enemy
  leaveBuilding (game, a, io, U) {
    const u = U(a.unit)
    const foe = onTable(game).filter(e => e.side !== u.side).sort((p, q) => distanceBetween(u, p) - distanceBetween(u, q))[0]
    const r = leaveBuilding(game, u, { toward: foe ? foe.pos : null })
    if (!r.ok) say(game, 'bad', `${u.name} cannot leave: ${r.reason}.`)
    return r
  },
  garrison (game, a, io, U) { const u = U(a.unit); const r = garrison(game, u, game.terrain.find(f => f.id === a.terrain)); if (!r.ok) say(game, 'bad', `${u.name} cannot garrison: ${r.reason}.`); return r },
  // Ambushers and scenario reserves called on in Remaining Moves (their edge clicked)
  bringReserves (game, a, io, U) { return bringReserves(game, U(a.unit), io) },
  // tow: special-rules__random-movement.md
  rollRandomMove (game, a, io, U) { return rollRandomMove(game, U(a.unit)) },
  randomContact (game, a, io, U) { const k = randomMoveIntoContact(game, U(a.unit), U(a.target)); if (!k.ok) say(game, 'bad', `It cannot: ${k.reason}.`); return k },
  randomStay (game, a, io, U) { return randomMoveStay(game, U(a.unit)) },
  // special-rules__release-the-fanatics.md
  releaseFanatic (game, a, io, U) { const r = releaseFanatic(game, U(a.unit), pt(a.point)); if (!r.ok) say(game, 'bad', `Not there: ${r.reason}.`); return r },
  declareCharge (game, a, io, U) {
    const u = U(a.unit); const t = U(a.target)
    const r = declareCharge(game, u, t)
    if (!r.ok) say(game, 'bad', `${u.name} cannot charge ${t.name}: ${r.reason}.`)
    return r
  },

  // ---- the Start of Turn ----
  grudgestone (game, a, io, U) { return setGrudgestone(game, U(a.unit)) },
  gaze (game, a, io, U) { return gaze(game, U(a.unit), addEffect) },
  skaryn (game, a, io, U) { return skaryn(game, U(a.unit), U(a.target), spellHits) },
  nehek (game, a, io, U) { const c = U(a.unit); return invokeNehek(game, c, U(a.target), Math.max(1, wizardLevel(c)) /* (magic-item__dark-acolyte.md: a Level 1 Wizard for it) */, x => findEntry(x.army, x.entryId)?.maximum || 0) },
  dirge (game, a, io, U) { return wailingDirge(game, U(a.unit), U(a.target), leadershipTest, spellHits) },
  roar (game, a, io, U) { return primevalRoar(game, U(a.unit), distanceBetween, addEffect, grantRulesFor) },
  goad (game, a, io, U) { return goad(game, U(a.unit), U(a.target)) },
  horn (game, a, io, U) { return soundHorn(game, U(a.unit), commandRange, distanceBetween) },
  // Battle Prayers (WAP Empire p.17): the prayers chosen, in order
  empirePrayers (game, a, io, U) { const c = U(a.unit); c.status.prayerChoice = [...a.picks]; c.status.prayedTurn = `${game.round}:${game.active}`; return usePrayers(game, c) },
  commandItem (game, a, io, U) { const r = useCommandItem(game, U(a.unit), a.item, { target: U(a.target) }); if (!r.ok) say(game, 'bad', r.reason); return r },
  hunger (game, a, io, U) { const r = hunger(game, U(a.unit), U(a.target)); if (!r.ok) say(game, 'bad', r.reason); return r },
  warCry (game, a, io, U) { return callWaaagh(game, U(a.unit)) },
  // the prayers of the other armies (one button per prayer): `army` says whose
  prayer (game, a, io, U) {
    const c = U(a.unit)
    if (a.army === 'araby') return arabyPrayer(game, c, c, a.id)
    if (a.army === 'frostland') { const r = kislevPrayer(game, c, hostOf(game, c), a.id); if (r.used) say(game, r.passed ? 'good' : 'bad', `${c.name}: ${r.name}, 2D6 ${r.dice.join('+')}=${r.total} against Leadership ${r.needed}: ${r.passed ? 'answered' : 'unanswered'}.`); return r }
    if (a.army === 'ind') return indPrayer(game, c, a.id)
    if (a.army === 'estalia') return estaliaPray(game, c, a.id)
    if (a.army === 'nippon') return nipponPrayer(game, c, a.id)
    throw new Error(`act prayer: no such army ${a.army}`)
  },

  // ---- army and scenario actions ----
  smokeBombs (game, a, io, U) { const c = U(a.unit); const r = useSmokeBombs(game, c); if (!r) say(game, 'bad', `${c.name} cannot use Smoke Bombs.`); else say(game, 'h', `${c.name} will throw Smoke Bombs at the end of the phase.`); return r },
  diveBomb (game, a, io, U) { return note(game, diveBomb(game, U(a.unit), U(a.target))) },
  reveal (game, a, io, U) { return note(game, revealHidden(game, U(a.unit))) },
  underground (game, a, io, U) { return note(game, undergroundEmerge(game, U(a.unit), pt(a.point), a.facing)) },
  // Wyrding Well: drink (or not) when the Movement phase ends
  drinkWell (game, a, io, U) { const u = U(a.unit); u.status.drinkWell = !u.status.drinkWell },

  // ---- magic ----
  // magic__channelling-the-winds-of-magic.md, Range Magnification: a Channelling die adds a D6 inches to the range
  magnifyRange (game, a, io, U) { return magnifyRange(game, U(a.unit)) },
  // a magnified range belongs to the one attempt: gone when it is given up (or before it is asked)
  clearRange (game, a, io, U) { const w = U(a.unit); if (w.wizard) w.wizard.rangeBonus = 0 },
  // a spell cast: `spell` its slug, `target` a unit id or `point` a point, `bound` the bound spell (magic.js
  // boundCastable), `towered` whether Towering Conjuration was played for it
  async cast (game, a, io, U) {
    const w = U(a.unit)
    const bound = a.bound || null
    const s = spellById(a.spell)
    const target = a.point ? pt(a.point) : U(a.target)
    // Towering Conjuration is spent only when it was needed for this target
    if (a.towered && target?.id && !spellTargets(game, w, s).includes(target)) usePloy(game, w.side, 'towering', `${w.name}'s ${s.name} strikes at ${target.name}, beyond its range or sight`)
    if (target?.id) target._woundsBefore = target.status.woundsTaken || 0
    const ctx = {
      ...spellEffects,
      // a WAP lore spell (magic.js finishCast, structured effects) is drawn through this
      castFx: (caster, spell, tg) => io.fx?.castSpellFx?.({ caster, spell, target: tg, perfect: false }),
      // (a spell dispelled: drawn gathering at the caster and broken by the dispel — TylenRahl, 2026-12-06)
      dispelFx: (caster, spell, tg, by) => io.fx?.dispelSpellFx?.({ caster, spell, target: tg, by }),
      fizzleFx: (caster, spell) => io.fx?.fizzleSpellFx?.({ caster, spell }),
      // (the spell is drawn first, view/spellFx.js, and worked out as it strikes: the dead fall when it lands)
      resolve: async (g, caster, spell, tg, c) => {
        await io.fx?.castSpellFx?.({ caster, spell, target: tg, perfect: !!c?.perfect })
        // (a point a spell asks for is clicked by its caster's player: the opponent's, for a Lost Concentration spell)
        return spellEffects.resolve(g, caster, spell, tg, { ...c, pickPoint: (q, ok, cl, o) => io.pickPoint(q, ok, cl, { side: caster.side, ...o }) })
      }
    }
    // (an error is not caught here: a replay with a wrong kept answer must say so, and the screen shows it)
    let r = bound ? await castBound(game, w, bound, target, io.ask, ctx) : await castSpell(game, w, s.slug, target, io.ask, ctx)
    // magic__duplicitous-duplication.md (ploy): after a successful casting (even dispelled), cast it again at
    // once (here at the same target), not counting as an attempt (the target is a unit, or a point for a Vortex)
    const targetGone = target?.status && target.status.removed
    if ((r?.cast || r?.dispelled) && !w.status.removed && !targetGone && !w.wizard?.noMoreThisTurn && await offerPloy(game, w.side, 'duplication', io.ask, `${w.name} cast ${s.name}.`)) {
      const r2 = bound ? await castBound(game, w, { ...bound, singleUse: false }, target, io.ask, ctx, { again: true }) : await castSpell(game, w, s.slug, target, io.ask, ctx, { free: true })
      r = { cast: r?.cast || r2?.cast }
    }
    // wounds from an Assailment spell count in that combat's result (as Stand & Shoot wounds do)
    // (Assailment is an earlier-edition category with no WAP equivalent: no WAP spell carries it, so this never applies to them)
    if (r?.cast && s.category === 'Assailment' && target?.status) target.status.standShootWounds = (target.status.standShootWounds || 0) + (target.status.woundsTaken || 0) - (target._woundsBefore || 0)
    return r
  },

  // ---- shooting ----
  // `target` a unit id, or `point` for a cannon aimed at the ground (it fires towards the enemy nearest that point);
  // a Sniper's player is asked whether it takes a Sniper shot, and a character that may be picked out as a separate
  // target is asked about (WAP Rulebook p.63, p.82)
  async shoot (game, a, io, U) {
    const u = U(a.unit)
    const point = pt(a.point)
    let t = U(a.target)
    if (!t && point) t = onTable(game).filter(o => o.side !== u.side).sort((p, q) => Math.hypot(centre(p).x - point.x, centre(p).y - point.y) - Math.hypot(centre(q).x - point.x, centre(q).y - point.y))[0]
    if (!t || t.side === u.side) return null
    let sniper = false; let targetCharacter = null
    if (!point && hasRule(u, 'Sniper') && !isWarMachine(u)) sniper = await io.ask(`${u.name}: a Sniper shot at ${t.name}? (-1 To Hit; hits may be put on a character)`, [['Normal shot', false], ['Sniper shot', true]], { side: u.side })
    const chars = !sniper ? joinedOf(t).filter(c => separateTargetOk(t, c)) : []
    if (chars.length && !point) targetCharacter = await io.ask(`${t.name} has a character that may be shot at separately (p.63). Target?`, [[`The unit (${t.name})`, null], ...chars.map(c => [`${c.name} (separate target)`, c])], { side: u.side })
    // `multiple`: the Multiple Shots choice already made on the Shoot pip (ui/phases.js shootMode), so it is not asked
    return shoot(game, u, t, io.ask, { point, weapon: a.weapon ?? null, sniper, targetCharacter, multiple: a.multiple ?? null })
  },

  // ---- combat ----
  // `index`: which of the combats still to fight (combat.js combatsToFight), `label` its name as the button said
  async fight (game, a, io) {
    const list = combatsToFight(game)
    const c = list.find(x => x.label === a.label) || list[a.index]
    if (!c) throw new Error(`act fight: no combat ${a.label}`)
    const r = await fightCombat(game, c, io.ask)
    checkVictory(game)
    return r
  }
}

const note = (game, r) => { if (r && r.ok === false) say(game, 'bad', r.reason || 'It cannot.'); return r }

async function firstTurn (game, side, io) {
  startBattle(game, side)
  beginTurn(game)
  await enterStep(game, io)
}

// (for the tests and the screen: the action types there are)
export const ACTION_TYPES = Object.keys(HANDLERS)

// ---- checking an action from outside ----
// An action read from a saved battle file (rules/savedBattle.js), and later one sent by the other copy online, is
// UNTRUSTED: checkAction(action) says what is wrong with it (a sentence), or null when nothing is. Every field must be
// one this file's handlers read, of the kind they expect: unit ids like "u12", terrain ids, points on the table (or
// up to 10" off it), numbers that are finite and of a sensible size, short text, short lists. Nothing is looked up in
// a game here: whether the unit exists, or the move is allowed, the handler and the rules decide as usual.
export const MAX_ANSWERS = 200
export const MAX_PLAN_STEPS = 200
const OFF_TABLE = 10
const isPlainObject = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
const isFiniteNum = v => typeof v === 'number' && Number.isFinite(v)
const absent = v => v === undefined || v === null
const UNIT_ID = /^u\d{1,9}$/
const TERRAIN_ID = /^[A-Za-z][\w-]{0,80}$/
const shortText = n => v => typeof v === 'string' && v.length <= n
const wholeIn = (lo, hi) => v => Number.isInteger(v) && v >= lo && v <= hi
const numIn = lim => v => isFiniteNum(v) && Math.abs(v) <= lim
const orAbsent = f => v => absent(v) || f(v)
const flag = v => absent(v) || typeof v === 'boolean'
export const isTablePoint = p => isPlainObject(p) && isFiniteNum(p.x) && isFiniteNum(p.y) &&
  p.x >= -OFF_TABLE && p.x <= TABLE.w + OFF_TABLE && p.y >= -OFF_TABLE && p.y <= TABLE.h + OFF_TABLE
// (an angle in radians: a facing, a wheel; a few turns either way at most)
const angle = numIn(64)
const unitId = orAbsent(v => typeof v === 'string' && UNIT_ID.test(v))
const point = orAbsent(isTablePoint)
const files = orAbsent(wholeIn(1, 200))
const formation = orAbsent(shortText(40))
// A move's steps: no step longer than MAX_STEP inches, no wheel or pivot of more than a full circle, and the whole plan
// no longer than MAX_PLAN_INCHES (its steps forward, back and sideways added up). No unit moves anything like that
// far in one move; the limits keep a plan made to keep the rules busy (rules/movement.js checkMove walks each step a
// quarter inch at a time) from holding up the page.
export const MAX_STEP = 60
export const MAX_PLAN_INCHES = 120
const STEP_FIELDS = {
  type: v => ['forward', 'back', 'side', 'wheel', 'turn', 'redress', 'quickTurn', 'reform', 'free'].includes(v),
  d: orAbsent(numIn(MAX_STEP)),
  angle: orAbsent(numIn(2 * Math.PI)),
  quarters: orAbsent(wholeIn(-4, 4)),
  files,
  facing: orAbsent(angle),
  formation,
  to: point
}
const step = v => isPlainObject(v) && Object.keys(v).every(k => Object.hasOwn(STEP_FIELDS, k) && STEP_FIELDS[k](v[k]))
const FIELDS = {
  unit: unitId,
  spells: orAbsent(v => Array.isArray(v) && v.length <= 20 && v.every(shortText(120))),
  target: unitId,
  host: unitId,
  joinHost: unitId,
  terrain: orAbsent(v => typeof v === 'string' && TERRAIN_ID.test(v)),
  side: orAbsent(v => v === 0 || v === 1),
  pos: point,
  point,
  facing: orAbsent(angle),
  files,
  formation,
  plan: orAbsent(v => Array.isArray(v) && v.length <= MAX_PLAN_STEPS && v.every(step) && v.reduce((n, s) => n + Math.abs(s.d ?? 0), 0) <= MAX_PLAN_INCHES),
  step: orAbsent(step),
  march: flag,
  random: flag,
  fly: flag,
  free: flag,
  towered: flag,
  undo: flag,
  multiple: flag, // the Multiple Shots choice made on a Shoot pip (shoot)
  kind: orAbsent(v => typeof v === 'string' && /^[a-z]{0,20}$/.test(v)),
  text: orAbsent(shortText(2000)),
  picks: orAbsent(v => Array.isArray(v) && v.length <= 20 && v.every(x => shortText(80)(x) || wholeIn(0, 1000)(x))),
  item: orAbsent(shortText(80)),
  army: orAbsent(shortText(40)),
  id: orAbsent(v => shortText(80)(v) || wholeIn(0, 1000)(v)),
  spell: orAbsent(shortText(120)),
  bound: orAbsent(v => isPlainObject(v) && Object.keys(v).every(k => ['item', 'slug', 'power', 'singleUse'].includes(k)) &&
    (absent(v.item) || shortText(80)(v.item)) && shortText(120)(v.slug) && wholeIn(0, 20)(v.power) && flag(v.singleUse)),
  weapon: orAbsent(v => shortText(200)(v) || wholeIn(0, 100)(v)),
  index: orAbsent(wholeIn(0, 1000)),
  label: orAbsent(shortText(1000)),
  answers: orAbsent(v => Array.isArray(v) && v.length <= MAX_ANSWERS && v.every(answer))
}
// a kept answer: { side, i } (i the index of the button, or null) or { side, p } (a point, or null). Exported as
// isAnswer for online play (net/messages.js checks an answer sent by the other copy the same way).
export function isAnswer (x) { return answer(x) }
function answer (x) {
  if (!isPlainObject(x) || (x.side !== 0 && x.side !== 1)) return false
  const keys = Object.keys(x)
  if (keys.length !== 2) return false
  if (Object.hasOwn(x, 'i')) return x.i === null || wholeIn(0, 10000)(x.i)
  if (Object.hasOwn(x, 'p')) return x.p === null || (isTablePoint(x.p) && Object.keys(x.p).length === 2)
  return false
}
export function checkAction (action) {
  if (!isPlainObject(action)) return 'it is not an action'
  if (typeof action.type !== 'string' || !Object.hasOwn(HANDLERS, action.type)) return 'it is of no known type'
  for (const k of Object.keys(action)) {
    if (k === 'type') continue
    if (!Object.hasOwn(FIELDS, k)) return `it has a field "${String(k).slice(0, 40)}" no action has`
    if (!FIELDS[k](action[k])) return k === 'answers' ? 'it has an answer that is not an answer with its side, or too many' : `its ${k} is not one`
  }
  return null
}

// ---- the board's fingerprint ----
// stateHash(game): a short hash (FNV-1a, 32 bits, 8 hex digits) of what the battle stands at: EVERYTHING on the game
// object that the rules keep, except the few things listed in NOT_STATE below. So a field a rule adds to the game
// later (an army's once-a-battle ability, a scenario's marker) is in the fingerprint without anyone remembering to
// add it here. Each unit is written as its id, place, facing, files, formation, whether it is placed or in reserve,
// each model's wounds, all of its status and its Wizard's state; each terrain feature with all of its own fields (what
// a mysterious feature turned out to be, who holds a building...); the dice as the generator's state. Two copies of a
// battle that played the same actions have the same hash: a saved battle checks it when it is loaded
// (rules/savedBattle.js), the screen checks it before it saves, and online play will check it between the two copies.
//
// Everything goes through one canonical form (canonical below): keys in sorted order, a Set as a sorted list,
// functions left out (an effect's revert, a screen's callback), numbers to a thousandth, a unit met inside another
// thing written as "@" and its id (a challenge names its fighters, a status names a unit), a terrain feature likewise
// as "#" and its id — never as the object itself, so two copies whose objects are different but say the same thing
// hash the same. The screen's own notes (keys that start with "_") are left out everywhere.
//
// NOT_STATE: the game's keys that are not where the battle stands.
//   units, terrain  — written as above, one entry each, not walked as plain objects
//   rng             — the dice generator (a function): its state() is hashed instead
//   log             — the roll log, the words: the tests compare it line by line
//   actions         — the list of actions that made the battle: the fingerprint is of where they led
//   setup           — the options the battle was made from: the same for both copies by definition
//   lastAction      — the last action and what it returned, for the screen to pick up from
//   acting          — the count of actions still being worked out (Save refuses while there are any)
//   listeners       — the screen's roll-log listeners (a Set of functions)
//   onError, onShot — callbacks of the screen and of online play
//   lastShot        — where the last template or cannonball fell: drawn by the screen, which clears it itself
//   lastLine        — the last line spell's line: for drawing only, no rule reads it
const NOT_STATE = new Set(['units', 'terrain', 'rng', 'log', 'actions', 'setup', 'lastAction', 'acting', 'listeners', 'onError', 'onShot', 'lastShot', 'lastLine'])
const r3 = v => Math.round(v * 1000) / 1000
function canonical (game) {
  const units = new Set(game.units)
  const terrain = new Set(game.terrain || [])
  const walk = (v, path) => {
    if (v === null || v === undefined) return null
    if (typeof v === 'number') return Number.isFinite(v) ? r3(v) : String(v)
    if (typeof v === 'string' || typeof v === 'boolean') return v
    if (typeof v === 'bigint') return String(v)
    if (typeof v !== 'object') return undefined // (a function, a symbol)
    if (units.has(v)) return `@${v.id}`
    if (terrain.has(v)) return `#${v.id}`
    // (a loop back to something being written: named, not followed)
    if (path.includes(v)) return '^loop'
    if (path.length > 24) return '^deep'
    const inner = [...path, v]
    if (v instanceof Set) return [...v].map(x => walk(x, inner)).map(x => [JSON.stringify(x), x]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(x => x[1])
    if (v instanceof Map) return walk(Object.fromEntries([...v].map(([k, x]) => [units.has(k) ? `@${k.id}` : terrain.has(k) ? `#${k.id}` : String(k), x])), path)
    if (Array.isArray(v)) return v.map(x => { const w = walk(x, inner); return w === undefined ? null : w })
    return fields(v, inner)
  }
  // an object's own fields, in sorted order (`skip`: keys left out). A field that is null or undefined is written as
  // if it were not there: `game.result = undefined` and no game.result at all are the same board.
  const fields = (v, path, skip = null) => {
    const out = {}
    for (const k of Object.keys(v).sort()) {
      if (k.startsWith('_') || skip?.has(k) || v[k] === null || v[k] === undefined) continue
      const w = walk(v[k], path)
      if (w !== undefined) out[k] = w
    }
    return out
  }
  walk.fields = fields
  return walk
}
export function stateProjection (game) {
  const walk = canonical(game)
  const pos = p => p ? [walk(p.x, []), walk(p.y, [])] : null
  return {
    units: game.units.map(u => [u.id, pos(u.pos), walk(u.facing, []), u.files ?? null, u.formation ?? null, !!u.placed, !!u.reserve,
      (u.models || []).map(m => walk(m.wounds, [])), walk(u.status || {}, [u]), walk(u.wizard ?? null, [u])]),
    // (each feature's own fields: a feature met inside another thing is "#" and its id, but here it is the thing itself)
    terrain: (game.terrain || []).map(f => walk.fields(f, [f])),
    rng: typeof game.rng?.state === 'function' ? game.rng.state() : null,
    // everything else the game keeps (NOT_STATE above: what is left out)
    game: walk.fields(game, [game], NOT_STATE)
  }
}
export function fnv1a (text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return (h >>> 0).toString(16).padStart(8, '0')
}
export const stateHash = game => fnv1a(JSON.stringify(stateProjection(game)))
