// The battle screen: the table, the side panel (the selected unit, what it can do, any
// question the rules are asking), the phase bar and the roll log.
//
// Interaction is a MODE at a time (`mode`): deploying a unit, moving one, picking a charge
// target, picking a shooting target... A mode gets the table's pointer events and draws its
// own ghosts and lines; leaving it clears them.
//
// ONLINE (`online` option, from ui/online.js): the same screen for one of the two players. Every action goes through
// the lockstep (ui/lockstep.js) instead of straight to act(): it is sent to the friend's copy, and only this player's
// moments are theirs. While it is the friend's moment this screen's buttons are disabled, the table only selects, and a
// banner says "Waiting for <friend>…". A question the rules put to the friend's side is not asked here: the banner
// says what the friend is answering. Only the host may save or end the battle; the guest has Disconnect. Each
// player's pointer over the table is drawn in their side's colour, and the friend's is shown live with their name
// ('cursor' messages, in table inches). An error, different fingerprints or the connection closing stop the battle
// (no roll-back online): a box says why, with Save battle for the host and Back to menu.

import { spellById, LORES } from '../data/wap/lores.js'
import { page, spellTicks, infoButton } from './spellPicker.js'
import { describeTerrain, terrainAt } from '../view/terrainHelp.js'
import { isKey, keyMap, keyLabel } from '../shared/keys.js'
import { statsBlock } from './unitStats.js'
import { renderGuide } from './guide.js'
import { showTutorial } from './tutorial.js'
import { showOptions } from './options.js'
import { canReserve } from '../rules/ambush.js'
import { createBoard } from '../view/board.js'
import { createPips } from './pips.js'
import { createQuestionCard } from './questionCard.js'
import { createRollOffCard } from './rollOffCard.js'
import { createDeployTray } from './deployTray.js'
import { deployLayout, extraOn, whatNowShown, setWhatNowShown } from '../shared/options.js'
import { face } from '../shared/dieFace.js'
import { createDiceStrip } from './diceStrip.js'
import { musicVolume, setMusicVolume, battleSoundVolume, setBattleSoundVolume } from '../shared/options.js'
import { battleSound } from '../view/battleSound.js'
import { PHASES, PHASE_NAMES, whoDeploys, deployUnit, sideName, unitsOf, onTable, deployable, deployZone } from '../rules/game.js'
import { modelCount, filesOf, ranksOf, isDead, formationsOf, FORMATION_NAMES } from '../rules/units.js'
import { isCharacter, canJoin } from '../rules/joining.js'
import { unitHelp } from '../view/unitHelp.js'
import { createComputer } from '../rules/computer.js'
import { controllerOf } from './lockstep.js'
import { phaseActions, onSelect, vanguardStage, resumeAt, doAct, showError, WAIT_TEXT, ioFor } from './phases.js'
import { castable, spellTargets, spellOptions } from '../rules/magic.js'
import { replay, rebuild, canCancel, cancelIndex, stateHash, isTablePoint } from '../rules/actions.js'
import { setCurrentGame } from '../rules/knightland.js'
import { savedBattle, checkSavedBattle, battleName } from '../rules/savedBattle.js'
import { storeBattle, downloadBattle } from './savedBattles.js'
import { wizardLine } from './wizardLine.js'
import { maxCastDice } from '../rules/winds.js'
import { itemName, bannersOf } from '../rules/items.js'
import { ployName } from '../rules/ploys.js'
import { RUSE_NAMES } from '../rules/ruses.js'
import { fightingWith } from './fightingWith.js'
import { canDeclareCharge } from '../rules/charge.js'
import { checkMove, movementOf } from '../rules/movement.js'
import { randomMovers } from '../rules/randomMovement.js'

const $ = id => document.getElementById(id)
// online: own pointer sent at most every CURSOR_EVERY_MS (20 a second); the friend's hidden after CURSOR_HIDE_MS without news
const CURSOR_EVERY_MS = 50
const CURSOR_HIDE_MS = 3000
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) e.append(k); return e }

// A message over the table, outside the roll log (the battle's log is the same in every copy of it; this is only
// this screen's): "wait", "that move was undone"... It goes by itself after a while unless `stay`; a click closes it.
// `button`: [label, fn] for a button in it (Back to menu when the battle is stopped).
export function screenNotice (text, { stay = false, button = null } = {}) {
  let box = document.getElementById('battle-notice')
  if (!box) {
    box = el('div', { id: 'battle-notice' })
    Object.assign(box.style, { position: 'absolute', top: '64px', left: '50%', transform: 'translateX(-50%)', zIndex: 50, maxWidth: 'min(640px, 90vw)', padding: '10px 16px', background: '#2a1410', color: '#ffe0c0', border: '2px solid #c0503a', borderRadius: '6px', font: '15px/1.35 sans-serif', boxShadow: '0 4px 16px rgba(0,0,0,.5)', cursor: 'pointer' })
    $('battle').append(box)
  }
  box.replaceChildren(el('div', { className: 'notice-text', textContent: text }))
  if (button) { const b = el('button', { textContent: button[0], className: 'primary' }); b.style.marginTop = '8px'; b.onclick = e => { e.stopPropagation(); box.remove(); button[1]() }; box.append(b) }
  box.hidden = false
  box.onclick = button ? null : () => box.remove()
  clearTimeout(box._timer)
  if (!stay) box._timer = setTimeout(() => box.remove(), 4000)
  return box
}

// `restored`: this screen takes over from one whose action hit an error ({ message }): the battle `game` was made
// again from the actions kept before it (rules/actions.js rebuild), and play carries on from where it stands. A
// battle loaded from the menu (ui/savedBattles.js) comes the same way ({ message, loaded: true }): made again from
// its saved actions, carried on from there.
let keptComputer = null
export async function startBattleScreen (game, { onLeave, restored = null, online = null }) {
  // (online: { lockstep, channel, isHost, friendName }; the lockstep holds this player's side)
  const ls = online?.lockstep || null
  const friend = online?.friendName || 'your friend'
  // THE COMPUTER PLAYER (rules/computer.js): the side it plays, or null. `human`: the only side this screen's player
  // chooses for (online or against the computer), or null when both sit at it.
  const cpu = !ls && game.setup?.computer === 1 ? 1 : null
  // (a screen rebuilt after an error keeps the same player: it remembers what it tried, so the failed action is not
  // chosen again for ever)
  const computer = cpu == null ? null : (restored && !restored.loaded && keptComputer) || createComputer()
  keptComputer = computer
  const human = ls ? ls.mySide : cpu == null ? null : 1 - cpu
  // (the online screen's own state: kept here, at the top, as the table's handlers may run before the rest is set up)
  const olState = { offs: [], banner: null, friendCursor: null, friendAt: null, cursorAt: -Infinity, cursorTimer: null, waiting: null, observer: null, bye: null, board: null }
  // the roll log stays out of sight while the table loads so it does not flash up during
  // the brief load; it comes back once the board is drawn, below
  $('log-wrap').hidden = true
  const logBox = $('log')
  logBox.replaceChildren()
  const addLog = ({ kind, text }) => {
    logBox.append(el('div', { className: kind || '', textContent: text }))
    logBox.parentElement.scrollTop = logBox.parentElement.scrollHeight
  }
  game.log.forEach(addLog)
  game.listeners.add(addLog)
  // the dice behind the latest log line, bottom centre (ui/diceStrip.js)
  const diceStrip = createDiceStrip(game, $('dice-strip'))

  // THE TERRAIN HELP: resting the mouse on a piece of terrain shows what it is and what it does (view/terrainHelp.js),
  // in a small panel beside the pointer; off the terrain, or off the table, it goes.
  document.getElementById('terrain-help')?.remove()
  const terrainHelp = el('div', { id: 'terrain-help', hidden: true })
  document.body.append(terrainHelp)
  // (off the table the panel goes; the board reports moves over the table only)
  $('table').addEventListener('pointerleave', () => { if (buttonHelp) return; terrainHelp.hidden = true; helpFor = null })
  let helpFor = null
  let buttonHelp = false // (a button's explanation is showing: the table's pointer moves leave the panel alone)
  function showTerrainHelp (p, e) {
    if (buttonHelp) return
    const f = p ? terrainAt(game, p) : null
    if (!f || !e || ui.dead) { terrainHelp.hidden = true; helpFor = null; return }
    if (f !== helpFor) {
      const { title, lines } = describeTerrain(f)
      terrainHelp.replaceChildren(el('b', { textContent: title }), ...lines.map(t => el('div', { textContent: t })))
      helpFor = f
    }
    placeHelp(e.clientX, e.clientY)
  }
  // the panel shown beside screen point (x, y), kept on the screen
  function placeHelp (x, y) {
    terrainHelp.hidden = false
    const left = Math.min(x + 18, innerWidth - terrainHelp.offsetWidth - 8)
    const top = Math.min(y + 18, innerHeight - terrainHelp.offsetHeight - 8)
    terrainHelp.style.left = `${Math.max(8, left)}px`
    terrainHelp.style.top = `${Math.max(8, top)}px`
  }
  // THE SAME PANEL for a button's explanation (a spell's rules on its Cast button): `help` { title, lines }
  function helpOnHover (b, help) {
    b.classList.add('has-help')
    b.addEventListener('mouseenter', () => {
      helpFor = null
      buttonHelp = true
      terrainHelp.replaceChildren(el('b', { textContent: help.title }), ...help.lines.map(t => el('div', { textContent: t })))
      const r = b.getBoundingClientRect()
      placeHelp(r.left - terrainHelp.offsetWidth - 30, r.top - 10)
      // (to the left of the side panel's button, where the table is)
      const left = r.left - terrainHelp.offsetWidth - 12
      if (left > 8) terrainHelp.style.left = `${left}px`
    })
    b.addEventListener('mouseleave', () => { buttonHelp = false; terrainHelp.hidden = true })
  }
  let pips = null // (before the board: it draws, and asks for the pips, as it is made)
  const board = await createBoard($('table'), game, {
    down: (p, unit, e) => {
      // (while a question that cannot be taken away is open, a click only shows the unit clicked; online, the same
      // while it is the friend's moment)
      if (locked() || offline()) { if (unit) ui.select(unit); return }
      if (ui.mode?.down) return ui.mode.down(p, unit, e)
      if (unit) ui.select(unit)
    },
    move: (p, e) => { sendCursor(p); showTerrainHelp(p, e); ui.mode?.move?.(p, e) },
    up: (p, e) => ui.mode?.up?.(p, e),
    // (nor may a right-click dismiss it)
    right: (p, unit, e) => { if (locked() || offline()) return; ui.mode?.right?.(p, unit, e) },
    camera: () => { pips?.place(); placeFriendCursor() }
  })
  $('log-wrap').hidden = false

  // THE QUESTIONS. `waiting`: the askAsync question on the panel waiting for its answer, if any: { cancel, cancellable }.
  // A question with a cancel answer (rules/actions.js cancelIndex) is taken away by the next question, clearAsk or a
  // mode leaving, and answers null (its cancel). One with NO cancel answer cannot be: it stays on the panel until it is
  // answered, and whatever came meanwhile waits in `queued`, shown in turn once it is answered (a newer prompt that may
  // be dropped replaces an older one that may; one that cannot be dropped keeps its place).
  let waiting = null
  let queued = []
  // (true while a restored screen sets itself up: an error then is not rebuilt again, rollBack)
  let restoring = false
  const locked = () => !!waiting && !waiting.cancellable
  const cancelWaiting = () => { const w = waiting; waiting = null; qCard.hide(); w?.cancel() }
  const dropQueued = () => { const kept = []; for (const q of queued) { if (q.cancellable) q.cancel?.(); else kept.push(q) } queued = kept }
  const showNext = () => { if (locked() || ui.dead) return; const q = queued.shift(); q?.show() }
  // put a question on the panel; `w` its waiting entry when it is an askAsync one; `side` the player who answers it
  // (rules/actions.js askingSide), named at its head in that side's colour: "Empire (Blue) — Dispel Fireball?"
  function put (question, answers, w = null, side = null) {
    if (locked() && waiting !== w) {
      dropQueued()
      queued.push({ cancellable: w ? w.cancellable : true, cancel: w?.cancel, show: () => put(question, answers, w, side) })
      return
    }
    if (waiting !== w) cancelWaiting()
    const box = $('prompt')
    qCard.hide()
    // (a mode that re-asks on every mouse move — Reform's running total — must not rebuild the guide or scroll each time)
    const old = box.querySelector('.q')
    const fresh = (old?.dataset.q ?? old?.textContent) !== question && !(ui.mode && old)
    box.replaceChildren(questionLine(question, side))
    // (online: a question for the friend's side is theirs to answer, on their screen; here it is only shown)
    if (ls && side === ls.friendSide) { box.append(el('div', { className: 'rules', textContent: `Waiting for ${friend} to answer.` })); answers = [] }
    const press = fn => () => { box.replaceChildren(); qCard.hide(); fn(); renderGuide(ui) }
    for (const [label, fn] of answers) {
      const b = el('button', { textContent: label })
      b.onclick = press(fn)
      box.append(b)
    }
    // a decision (more than one answer, or one that is not only a cancel) is also put in the middle of the table; a
    // click on the table that has only a Cancel button is not
    // (the roll-off card has the winner's choice on it already)
    const rolling = document.getElementById('roll-off') && !document.getElementById('roll-off').hidden
    // (only a decision asked of a player — askAsync, `w` — not the prompt of a move, a reform or a shot, which re-asks on every mouse move)
    if (w && answers.length && extraOn('questionCard') && !rolling && !answers.every(([label]) => /^cancel\b/i.test(label))) {
      const asked = side === 0 || side === 1
      qCard.show({ side: asked ? side : null, name: asked ? sideName(game, side) : null, question, answers: answers.map(([label, fn]) => [label, press(fn)]) })
    }
    waiting = w
    // (the guide says a question is waiting; the panel scrolls up to it)
    if (fresh) { renderGuide(ui); $('side').scrollTop = 0 }
  }
  // the question's line: who answers it, in that side's colour, then the question. A question that starts with the
  // player's name already ("Empire (Blue): dispel...?") has that name coloured; any other gets it put in front.
  function questionLine (question, side) {
    const q = el('div', { className: 'q' })
    q.dataset.q = question
    if (side !== 0 && side !== 1) { q.textContent = question; return q }
    q.dataset.side = String(side)
    const tag = text => el('span', { className: `asked ${side === 0 ? 'side-blue' : 'side-red'}`, textContent: text })
    const named = [sideName(game, side), game.sides[side].name].find(n => question.startsWith(n))
    if (named) q.append(tag(named), question.slice(named.length))
    else q.append(tag(sideName(game, side)), ` — ${question}`)
    return q
  }
  const ui = {
    game,
    board,
    // (online: every action goes through the lockstep, ui/phases.js doAct)
    online: ls,
    mode: null,
    selected: null,
    // (true when the mode was taken; false when it was refused: the screen closed, or a question that cannot be taken away open)
    setMode (m) {
      if (ui.dead) return false
      // (no new mode while a question that cannot be taken away is open: it would take over the panel)
      if (m && locked()) { screenNotice('Answer the question in the side panel first.'); return false }
      ui.mode?.leave?.()
      ui.mode = m
      // THE POINTER FOLLOWS THE STEP: a wand choosing a spell's target, a crosshair choosing a shot's, a sword choosing a charge's
      // (TylenRahl, 2026-12-07); otherwise the red or blue arrow
      for (const k of ['wand', 'cross', 'sword']) $('battle').classList.toggle(`cur-${k}`, m?.cursor === k)
      board.clearOverlays()
      m?.enter?.()
      ui.refresh()
      return true
    },
    select (u) {
      if (ui.dead) return
      ui.selected = u
      board.select(u)
      if (game.phase !== 'deploy') onSelect(ui)
      else ui.refresh()
    },
    refresh () {
      if (ui.dead) return
      renderTop()
      renderCard()
      renderActions()
      renderGuide(ui)
      board.redraw()
      pips?.render()
      applyGate()
    },
    // a question in the side panel with one button per answer (`side`: the player it is put to, when it is one player's)
    ask (question, answers, { side = null } = {}) { if (!ui.dead) put(question, answers, null, side) },
    // (a question that cannot be taken away stays; only what was queued behind it goes)
    clearAsk () {
      if (ui.dead) return
      if (locked()) { dropQueued(); return }
      cancelWaiting(); $('prompt').replaceChildren(); qCard.hide(); renderGuide(ui)
    },
    // the same question, answered by a promise: answers are [label, value]. A question cleared before it is answered
    // (clearAsk, another question, a mode left) resolves with null, which the action layer keeps and takes as the
    // question's cancel answer (rules/actions.js makeAsk), as a point not clicked is null (ui/phases.js pickPoint) —
    // but only a question that has a cancel answer (`cancellable`, from the action layer, or worked out here from the
    // answers): one with none stays open until it is answered (above).
    // `side`: the player who answers it, named on the question (rules/actions.js askingSide).
    askAsync (question, answers, { cancellable = canCancel(answers), side = null } = {}) {
      return new Promise(resolve => {
        let open = true
        const w = { cancellable, cancel: () => answer(null) }
        const answer = v => { if (!open) return; open = false; if (waiting === w) waiting = null; resolve(v); if (!cancellable && !ui.dead) showNext() }
        put(question, answers.map(([label, value]) => [label, () => answer(value)]), w, side)
      })
    },
    // THE SEAM FOR ONLINE PLAY: a question the rules put to `side`'s player (rules/actions.js act, io.answerFor). In
    // hotseat both players sit at this screen, so it is asked here. Online, the network layer replaces this: a
    // question for the side played on the other copy is sent there, and this copy waits for its answer.
    answerFor (side, question, answers, cancellable) {
      // (the computer's own questions are answered by it, never put on the panel)
      if (side === cpu) return Promise.resolve(answers[computer.answer(question, answers.map(a => a[0]), cancellable ? cancelIndex(answers) : -1)][1])
      return ui.askAsync(question, answers, { cancellable, side })
    },
    computerSide: cpu,
    computerPoint: q => computer.point(game, cpu, q),
    offline: () => offline(),
    // (for the harness: is a question that cannot be taken away open?)
    questionLocked: () => locked(),
    log: e => { if (!ui.dead) addLog(e) },
    notice: (text, o) => { if (!ui.dead) screenNotice(text, o) },
    // An action hit an error (ui/phases.js doAct): the game is half-changed, so this screen is closed and a new one is
    // started on the battle made again from the actions kept before it (rules/actions.js rebuild). If that cannot be
    // done, the battle is stopped: a message and Back to menu, nothing more can be played.
    rollBack (e) {
      if (ui.dead) return
      // (online the friend's copy could not follow a roll-back: the lockstep has stopped the battle on both)
      if (ls) { ls.fail(e); return }
      const text = `That move hit an error and was undone: ${e?.message || e}`
      console.error(e)
      close()
      // (an error in what a restored screen does by itself, before anyone has clicked: rebuilding would only loop)
      if (restoring) { stopBattle(`${text}. It happened again straight after the ${restored?.loaded ? 'battle was loaded' : 'undo'}, so the battle is stopped.`); return }
      rebuild(game).then(g2 => {
        g2.onError = game.onError
        return startBattleScreen(g2, { onLeave, restored: { message: text } })
      }).catch(e2 => { console.error(e2); stopBattle(`${text}. The battle could not be made again (${e2?.message || e2}), so it is stopped.`) })
    }
  }
  // (closing this screen: as when leaving the battle, the board destroyed; nothing on it answers any more)
  function close () {
    ui.dead = true
    terrainHelp.remove()
    waiting = null; queued = []
    game.listeners.delete(addLog)
    diceStrip.stop()
    window.removeEventListener('keydown', onKey)
    rollCard.hide(); document.getElementById('roll-off')?.remove(); qCard.destroy(); dTray.destroy(); document.getElementById('magic-pool')?.remove()
    ui.offCtrl?.()
    ui.offAskWatch?.()
    onlineClose()
    // (the action pips: their layer, their tip and their window listeners, shared/actionPips.js)
    pips?.destroy()
    board.destroy()
    // (code still running for the old screen finds a board that does nothing)
    ui.board = new Proxy({}, { get: () => () => {} })
    document.getElementById('help-box')?.remove()
    for (const id of ['prompt', 'actions', 'phase-buttons']) $(id).replaceChildren()
  }
  function stopBattle (text) {
    window.__battleStopped = text
    screenNotice(text, { stay: true, button: ['Back to menu', () => onLeave()] })
  }

  // the deployment tray down the left (ui/deployTray.js)
  document.getElementById('deploy-tray')?.remove()
  const dTray = createDeployTray($('battle'))
  // the roll-off card in the middle of the table (ui/rollOffCard.js)
  document.getElementById('roll-off')?.remove()
  const rollCard = createRollOffCard($('battle'))
  { const show = rollCard.show; rollCard.show = (...a) => { qCard.hide(); return show(...a) } }
  // a question in the middle of the table (ui/questionCard.js)
  document.getElementById('question-card')?.remove()
  const qCard = createQuestionCard($('battle'))
  // the action pips over the table (ui/pips.js, the 40k game's src/ui/actionPips.js)
  pips = createPips(ui, { host: $('table'), canvas: $('table').querySelector('canvas'), toScreen: board.toScreen, onShown: v => $('b-pips').classList.toggle('off', !v) })
  // THE CORNER'S TOGGLES, next to the ? (TylenRahl, 2026-12-06: "have both as options icons next to the question mark"): the
  // action pips (also Space) and the unit names on the table (also a tap of Ctrl, not Space, so Space hides the pips alone)
  $('b-pips').onclick = () => pips.toggle()
  // THE SOUND SLIDERS by the ? (TylenRahl, 2026-12-06: "we need sliders for the sound"): the music and the battle sounds, the same
  // settings as the Options screen (shared/options.js); the music changes at once, a roll of dice plays on letting go
  $('b-sound').onclick = () => {
    const old = document.getElementById('sound-panel')
    if (old) { old.remove(); return }
    const row = (label, get, set, onLetGo) => {
      const v = el('span', { className: 'sound-val', textContent: `${get()}%` })
      const s = el('input', { type: 'range', min: 0, max: 100, step: 5, value: get() })
      s.oninput = () => { set(+s.value); v.textContent = `${s.value}%` }
      if (onLetGo) s.onchange = onLetGo
      return el('label', { className: 'sound-row' }, el('span', { textContent: label }), s, v)
    }
    const panel = el('div', { id: 'sound-panel', className: 'plate' },
      row('Music', musicVolume, setMusicVolume),
      row('Battle sounds', battleSoundVolume, setBattleSoundVolume, () => battleSound('dice', 3)))
    $('battle').append(panel)
  }
  const toggleNames = () => { board.setNamesHidden(!board.namesHidden); $('b-names').classList.toggle('off', board.namesHidden); board.redraw?.() }
  $('b-names').onclick = toggleNames
  $('b-pips').classList.toggle('off', false); $('b-names').classList.toggle('off', board.namesHidden)
  // (a tap of Ctrl alone: Ctrl+Z and the like, a key pressed while it is down, do not count)
  let ctrlTap = false
  const onCtrlDown = e => { if (e.key === 'Control') { if (!e.repeat) ctrlTap = true } else ctrlTap = false }
  const onCtrlUp = e => { if (e.key !== 'Control' || !ctrlTap) return; ctrlTap = false; if (e.target?.closest?.('input, textarea, select') || ui.dead) return; toggleNames() }
  window.addEventListener('keydown', onCtrlDown); window.addEventListener('keyup', onCtrlUp)
  ui.offCtrl = () => { window.removeEventListener('keydown', onCtrlDown); window.removeEventListener('keyup', onCtrlUp) }
  // (a mode that redraws only its ghost — a move being sized — asks for its pips again itself)
  ui.renderPips = () => { if (!ui.dead) pips.render() }

  // the controls, for anyone meeting this screen for the first time
  $('b-help').onclick = () => {
    const old = document.getElementById('help-box')
    if (old) { old.remove(); return }
    const box = el('div', { id: 'help-box' })
    box.innerHTML = `<h4>The table</h4><ul>
      <li>Mouse wheel or <b>Q</b> / <b>E</b> zoom in and out (Q and E turn a unit instead while you are placing or turning it, and swing a wheel 5° a press while you are wheeling); <b>W A S D</b> or the arrow keys, or right or middle drag, move the view; <b>Home</b> shows the whole table. (Options › Keyboard changes these keys.)</li>
      <li><b>Shift + drag</b> measures in inches.</li>
      <li>Click a unit to see its stat lines, kit and rules on the right.</li></ul>
      <h4>Deployment</h4><ul>
      <li>Pick a unit in the side panel, move the mouse into your zone, click to place it.</li>
      <li><b>Q / E</b> turn it, <b>[ / ]</b> change how many models wide, <b>1</b> to <b>6</b> put it in that many ranks. Right-click puts it back.</li>
      <li>A character clicked onto one of your units joins it.</li></ul>
      <h4>A turn</h4><ul>
      <li>The big gold button bottom right ends the current step.</li>
      <li><b>Pips</b>: the green tags over the selected unit (Charge, Move, March, Reform, Shoot…) and over each target do the same as the buttons on the right. <b>Space</b> (or the &#x25C8; button by the ?) hides and shows them. After deployment each Vanguard unit has a Vanguard move and a Stay pip.</li>
      <li><b>Unit names</b>: a tap of <b>Ctrl</b> (or the Aa button by the ?) hides and shows the names on the table.</li>
      <li><b>Charge…</b> then click the enemy. The other player answers each charge in the side panel.</li>
      <li><b>Move… / March…</b>: choose Forward, Wheel, Backwards or Sideways, move the mouse to size the step (it stops at the unit's maximum), <b>left-click</b> to fix it, <b>right-click</b> to confirm the move. <b>Reform…</b> uses the whole move: left-click holds the facing, right-click confirms.</li>
      <li><b>Shoot…</b> then click a target. A cannon may click the ground to aim at a point.</li>
      <li>Wizards show <b>Cast …</b> buttons in the phase their spells belong to.</li>
      <li>In the Combat phase press each <b>Fight:</b> button. Challenges, pursuit and the rest are asked in the side panel.</li></ul>
      <h4>The dice and the log</h4><ul><li>The latest dice are shown bottom centre, ringed green where they passed and red where they failed, with the line they belong to under them.</li><li>Every roll is also written in the log at the bottom: the dice, what was needed, what happened.</li></ul>
      <p><button id="help-rules" class="primary">How to Play — the rules, step by step</button> <i>(click anywhere else to close)</i></p>`
    box.onclick = e => {
      // the full tutorial over the battle (ui/tutorial.js); its own Close button
      if (e.target.id === 'help-rules') {
        box.replaceChildren()
        box.className = 'tut-overlay'
        const host = el('div')
        box.append(host)
        showTutorial(host, { onBack: () => box.remove() })
        box.onclick = null
        return
      }
      box.remove()
    }
    document.getElementById('battle').append(box)
  }
  // THE MENU (TylenRahl, 2026-12-22: "when you press menu it does not create a menu it appears to be a toast message"): a panel over the
  // battle with Resume, Save battle, the controls, How to Play, Options and Leave. Leaving asks inside the panel, not in the browser's own box.
  const leaveNow = () => { close(); document.getElementById('battle-notice')?.remove(); onLeave() }
  function closeMenu () { document.getElementById('battle-menu')?.remove() }
  function openMenu (confirming = false) {
    closeMenu()
    const box = el('div', { id: 'battle-menu', className: 'plate' })
    const row = (text, fn, cls = '') => { const b = el('button', { className: cls, textContent: text }); b.onclick = fn; return b }
    const over = game.phase === 'over'
    if (confirming) {
      box.append(el('h3', { textContent: 'Leave this battle?' }),
        el('p', { textContent: 'What was played since it was last saved (Save battle) is lost.' }),
        row('Stay and carry on', () => closeMenu(), 'primary'),
        row('Leave the battle', () => { closeMenu(); leaveNow() }))
    } else {
      box.append(el('h3', { textContent: 'MENU' }),
        row('Resume the battle', () => closeMenu(), 'primary'),
        row('Save battle', () => { closeMenu(); $('b-save').click() }),
        row('Controls', () => { closeMenu(); if (!document.getElementById('help-box')) $('b-help').click() }),
        row('How to Play', () => { closeMenu(); overlayOf(host => showTutorial(host, { onBack: () => host.parentNode.remove() })) }),
        row('Options', () => { closeMenu(); overlayOf(host => showOptions(host, { onBack: () => host.parentNode.remove() })) }),
        row(over ? 'Back to the main menu' : 'Leave the battle…', () => { if (ls) { closeMenu(); leaveOnlineAsked(); return } if (over) { closeMenu(); leaveNow() } else openMenu(true) }))
    }
    document.getElementById('battle').append(box)
  }
  function overlayOf (fill) {
    document.getElementById('battle-overlay')?.remove()
    const box = el('div', { id: 'battle-overlay', className: 'tut-overlay' })
    const host = el('div'); box.append(host)
    document.getElementById('battle').append(box)
    fill(host)
  }
  $('b-menu').onclick = () => { if (document.getElementById('battle-menu')) closeMenu(); else openMenu() }

  // SAVE BATTLE: the battle's options and its actions so far, with the board's fingerprint (rules/savedBattle.js),
  // kept in this browser (Load battle on the menu) and offered as a file. Only between actions: not while one is being
  // worked out or a question waits. The saved actions are played again at once on a copy, and the save is kept only
  // when that copy comes out as this board does (stateHash), so a saved battle is one that loads.
  let saving = false
  $('b-save').onclick = async () => {
    if (ui.dead || saving) return
    if (ls && !online.isHost) { screenNotice('Only the host can save the battle.'); return }
    if (ls?.stopped) { saveStopped(); return }
    if (game.acting || ui.busy || ui.fighting || waiting) { screenNotice(waiting ? 'Answer the question in the side panel first.' : WAIT_TEXT); return }
    // (a unit carried in deployment goes back as it was: its turned facing is not part of the battle. Any other open
    // mode — a move being planned, a reserve move that marks its unit as reserve-moving while it is sized, a point
    // being picked — is closed first, so what it set for itself is put back before the board is fingerprinted.)
    if (ui.mode?.deploy) ui.setMode(deployMode())
    else if (ui.mode) { ui.setMode(null); if (game.phase !== 'deploy') onSelect(ui) }
    saving = true
    try {
      const rec = savedBattle(game, savedName())
      // (the same checks a file gets when it is loaded: a battle that could not be loaded is not saved)
      const bad = checkSavedBattle(rec)
      if (bad) { screenNotice(`Not saved: this battle could not be loaded again (${bad}).`, { stay: true }); return }
      const copy = await replay(rec.setup, JSON.parse(JSON.stringify(rec.actions)))
      if (ui.dead) return
      if (stateHash(copy) !== rec.hash) { screenNotice(`Not saved: the battle played again from its actions does not come out as this board (${stateHash(copy)}, here ${rec.hash}).`, { stay: true }); return }
      const kept = storeBattle(rec)
      screenNotice(kept.ok ? `Saved: ${rec.name}. Load battle on the menu carries it on.` : `Not kept in this browser: ${kept.reason}`, { stay: true, button: ['Download the file', () => downloadBattle(rec)] })
    } catch (e) {
      console.error(e)
      screenNotice(`Not saved: ${e?.message || e}`, { stay: true })
    } finally {
      saving = false
      // (playing the copy made it the battle the rules look up where no game is passed: this one is again)
      if (!ui.dead) setCurrentGame(game)
    }
  }

  // Q zooms in and E out (held, it keeps zooming; or the keys chosen on the Options screen), unless the table's mode turns a unit with them: a unit in hand while
  // deploying, or a free move's facing (those modes' key() says it used the key by returning true).
  // (the keys are the Options screen's Keyboard choice, shared/keys.js)
  const zoomKey = e => {
    if (e.ctrlKey || e.altKey || e.metaKey || !(isKey(e, 'zoomIn') || isKey(e, 'zoomOut'))) return false
    board.zoomBy(isKey(e, 'zoomIn') ? 1.12 : 1 / 1.12)
    return true
  }
  // ALL THE PANELS AWAY AT ONCE (the 'panels' key, H unless changed), so the whole table is clear to set units down on;
  // the same key brings back what was showing. The table is fitted again, in case it was kept between the panels.
  const hidePanels = hidden => {
    $('battle').classList.toggle('panels-hidden', hidden)
    $('battle').classList.toggle('side-folded', hidden || !whatNowShown())
    $('battle').dataset.panelsNote = `Panels hidden \u2014 press ${keyLabel(keyMap().panels)} to bring them back`
    board.home()
  }
  $('battle').classList.remove('panels-hidden')
  const panelsKey = e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || !isKey(e, 'panels')) return false
    hidePanels(!$('battle').classList.contains('panels-hidden'))
    return true
  }
  const onKey = e => {
    if (e.target.tagName === 'INPUT') return
    // (online in the friend's moment only looking is allowed: Home and the zoom)
    if (offline()) { if (isKey(e, 'home')) board.home(); else zoomKey(e); return }
    // (not while How to Play is open over the table)
    if (document.querySelector('.tut-overlay')) return
    if (panelsKey(e)) return
    if (isKey(e, 'home')) board.home()
    // Ctrl+Z with no mode: take back the last move (ui/phases.js undoMove); in a move, its last step
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !ui.mode) { e.preventDefault(); ui.undoMove?.(); return }
    if (ui.mode?.key?.(e) === true) return
    zoomKey(e)
  }
  window.addEventListener('keydown', onKey)

  // The turn card (top left), the phase stepper under it, and the End button (bottom right).
  // The stepper only shows where the turn is: the four phases of the turn sequence
  // (rules/game.js PHASES), the current one with its step. It decides nothing.
  // The end screen's line: the percentage-chart result first, then the plain Victory Point difference (WAP Rulebook p.86; victory.js).
  // The full breakdown (per unit, standards, the General) is in the roll log.
  function resultLine () {
    const r = game.result
    if (!r) return 'The battle is over'
    const who = r.winner == null ? 'A draw' : `${game.sides[r.winner].name} wins`
    return `${who} — ${r.chart.label} (${r.chart.pct.toFixed(0)}%) · VP ${r.vp[0]} to ${r.vp[1]} (difference ${r.chart.diff})`
  }
  function renderTop () {
    const deploy = game.phase === 'deploy'
    const over = game.phase === 'over'
    $('phase-turn').textContent = deploy ? 'Before the battle' : over ? 'The end' : `Round ${game.round} · ${sideName(game, game.active)}`
    $('phase-name').textContent = deploy
      ? (whoDeploys(game) == null ? 'Deployment done' : `Deployment — ${sideName(game, whoDeploys(game))} places a unit`)
      : over ? resultLine() : `${PHASE_NAMES[game.phase]}${game.subName ? ' — ' + game.subName : ''}`
    // the unit card is out of the way while units are being deployed (TylenRahl, 2026-12-07)
    $('battle').classList.toggle('deploying', deploy)
    // the pointer's colour: online, my own side's; in hotseat, the side to act
    { const cs = ls ? ls.mySide : (deploy ? whoDeploys(game) : game.active); $('battle').classList.toggle('cur-blue', cs === 0); $('battle').classList.toggle('cur-red', cs === 1) }
    $('phase-state').className = 'plate' + (deploy || over ? '' : game.active === 0 ? ' side-blue' : ' side-red')
    // WHOSE TURN, big across the top (TylenRahl, 2026-12-05: "like void wars like whos turn it is"); in the Magic phase the
    // power and dispel dice still in the pools (rules/magic.js game.magic), so a player can see what is left to cast with
    const banner = $('turn-banner')
    const sideOf = s => (s === 0 ? 'BLUE' : 'RED')
    const turnSide = deploy ? whoDeploys(game) : game.active
    banner.hidden = over || turnSide == null
    if (!banner.hidden) {
      banner.className = 'plate ' + (turnSide === 0 ? 'side-blue' : 'side-red')
      const m = game.magic && game.magic.round === game.round && game.magic.active === game.active ? game.magic : null
      const parts = deploy
        ? [`${sideOf(turnSide)} DEPLOYS`, sideName(game, turnSide)]
        : [`${sideOf(turnSide)}'S TURN`, sideName(game, turnSide), `Round ${game.round}${game.rounds ? ` of ${game.rounds}` : ''}`, PHASE_NAMES[game.phase]]
      // (the magic dice in words when their panel below is turned off)
      if (!deploy && game.phase === 'magic' && m && !extraOn('magicPool')) parts.push(`Power dice ${m.power} · ${sideOf(1 - game.active)} dispel dice ${m.dispel}`)
      banner.replaceChildren(el('b', { textContent: parts[0] }), ...parts.slice(1).map(t => el('span', { textContent: t })))
    }
    // THE MAGIC DICE LEFT, under the banner in the Magic phase (TylenRahl, 2026-12-06: "we need a better way of displaying how
    // many magic dice each player has left"): the casting side's power dice and the other side's dispel dice, each a row of
    // dice in that side's colour with the number (rules/magic.js game.magic)
    {
      let pool = document.getElementById('magic-pool')
      if (!pool) { pool = el('div', { id: 'magic-pool', className: 'plate' }); $('battle').append(pool) }
      const m = game.magic && game.magic.round === game.round && game.magic.active === game.active ? game.magic : null
      pool.hidden = deploy || over || game.phase !== 'magic' || !m || !extraOn('magicPool')
      if (!pool.hidden) {
        const row = (side, what, n) => {
          const shown = Math.min(n, 12)
          const dice = el('span', { className: 'mp-dice' })
          dice.innerHTML = Array.from({ length: shown }, () => face(6, 'mp-die')).join('') + (n > shown ? `<span class="mp-more">+${n - shown}</span>` : '')
          return el('div', { className: `mp-row ${side === 0 ? 'side-blue' : 'side-red'}` },
            el('span', { className: 'mp-who', textContent: `${sideOf(side)} · ${what}` }), dice, el('b', { className: 'mp-n', textContent: String(n) }))
        }
        pool.replaceChildren(row(game.active, 'power dice', m.power), row(1 - game.active, 'dispel dice', m.dispel))
      }
    }
    const steps = $('stepper')
    steps.replaceChildren()
    const here = PHASES.indexOf(game.phase)
    if (!deploy && !over) {
      PHASES.forEach((ph, i) => {
        const state = i < here ? 'done' : i === here ? 'current' : 'todo'
        const li = el('li', { className: '' }, el('span', { className: 'n', textContent: PHASE_NAMES[ph] }))
        li.dataset.state = state
        li.firstChild.dataset.n = String(i + 1)
        if (state === 'current' && game.subName) li.append(el('span', { className: 'step', textContent: game.subName }))
        steps.append(li)
      })
    }
    const pb = $('phase-buttons')
    pb.replaceChildren()
    for (const b of ui.phaseButtons || []) pb.append(b)
  }

  // the roll log folds down to its tab; open by default, and remembered in this browser only
  const LOG_KEY = 'tow.logFolded'
  const foldLog = folded => {
    $('log-wrap').classList.toggle('folded', folded)
    try { localStorage.setItem(LOG_KEY, folded ? '1' : '0') } catch {}
  }
  let wasFolded = false
  try { wasFolded = localStorage.getItem(LOG_KEY) === '1' } catch {}
  foldLog(wasFolded)
  $('log-toggle').onclick = () => foldLog(!$('log-wrap').classList.contains('folded'))
  // (the roll log folded away takes the dice strip at the bottom with it: ow.css #battle.log-folded. The box of its newest
  // lines that stood under the corner buttons is gone — TylenRahl, 2026-12-06: "it has the same info as the roll log")
  // THE "WHAT NOW?" PANEL FOLDS AWAY TOO (TylenRahl, 2026-12-06: "the what now needs to be able to hide like the roll log"):
  // its tab slides the whole panel off the right edge and back, remembered in this browser; folded with a question waiting,
  // the tab glows so the question is not missed
  // (hidden until the player opens it: shared/options.js whatNowShown; only a press of the tab is remembered)
  const foldSide = folded => $('battle').classList.toggle('side-folded', folded)
  foldSide(!whatNowShown())
  // THE UNIT CARD HIDES TOO (TylenRahl, 2026-12-07: "have the unit model info to be able to hide"): its tab on the card's right
  // edge slides it off to the left; remembered in this browser
  const CARD_KEY = 'wap.unitCardHidden'
  const foldCard = hidden => { $('battle').classList.toggle('card-folded', hidden); try { localStorage.setItem(CARD_KEY, hidden ? '1' : '0') } catch {} }
  try { foldCard(localStorage.getItem(CARD_KEY) === '1') } catch { foldCard(false) }
  $('card-tab').onclick = () => foldCard(!$('battle').classList.contains('card-folded'))
  $('side-tab').onclick = () => { const open = $('battle').classList.contains('side-folded'); foldSide(!open); setWhatNowShown(open) }
  const askWatch = new MutationObserver(() => $('side-tab').classList.toggle('waiting', !!document.querySelector('#prompt button')))
  askWatch.observe($('prompt'), { childList: true, subtree: true })
  ui.offAskWatch = () => askWatch.disconnect()
  const syncFold = () => $('battle').classList.toggle('log-folded', $('log-wrap').classList.contains('folded'))
  syncFold()
  const foldLog0 = foldLog
  $('log-toggle').onclick = () => { foldLog0(!$('log-wrap').classList.contains('folded')); syncFold() }

  // the page for choosing a Wizard's spells before the battle: starting from what it knows, or from nothing
  function chooseSpellsFor (u) {
    const o = spellOptions(game, u)
    if (!o) return
    let picked = [...o.known]
    const body = el('div', { className: 'spell-choose' })
    const names = new Map([...o.taken].map(id => [id, game.units.find(x => x !== u && x.side === u.side && x.wizard?.spells.includes(id))?.name || 'another Wizard']))
    let close = () => {}
    const draw = () => {
      const keep = el('button', { className: 'act', textContent: 'Use these spells', disabled: picked.length !== o.count })
      keep.onclick = async () => {
        const r = await doAct(ui, { type: 'setSpells', unit: u.id, spells: picked })
        if (r?.busy || ui.dead) return
        if (r && !r.ok) { ui.log({ kind: 'bad', text: r.reason }); return }
        close(); ui.refresh()
      }
      const scratch = el('button', { className: 'act', textContent: 'Choose from scratch' })
      scratch.onclick = () => { picked = []; draw() }
      const read = el('div', { className: 'spell-buttons' }, ...o.lores.map(id => el('span', {}, `Read ${LORES[id].name} `, infoButton(id))))
      body.replaceChildren(spellTicks({ lores: o.lores, level: o.level, chosen: picked, taken: names, onChange: ids => { picked = ids; draw() } }), el('div', { className: 'spell-buttons' }, keep, scratch), read)
    }
    draw()
    close = page(`${u.name}: choose spells`, body)
  }

  function renderCard () {
    const u = ui.selected
    const card = $('unit-card')
    card.replaceChildren()
    if (!u) { card.append(el('div', { className: 'rules', textContent: 'Click a unit to see it.' })); return }
    card.append(el('h3', { textContent: u.name, className: u.side === 0 ? 'side-blue' : 'side-red' }))
    card.append(el('div', { textContent: `${modelCount(u)} models · ${filesOf(u)} wide, ${ranksOf(u)} deep · ${u.troopType.join(', ')} · ${FORMATION_NAMES[u.formation] || u.formation}` }))
    // stat lines, saves and weapons, as in the army builder (ui/unitStats.js)
    card.append(statsBlock(u))
    // (the spells in effect on it, as the star and skull to its left on the table show: view/board.js drawSpellMarks)
    { const ids = new Set([u.id, ...(u.joined || []).map(c => c.id), ...(u.status.joinedTo ? [u.status.joinedTo] : [])])
      const on = (game.effects || []).filter(e => e.spellName && ids.has(e.unitId))
      const names = kind => [...new Set(on.filter(e => kind ? e.side === u.side : e.side !== u.side).map(e => e.spellName))]
      if (names(true).length) card.append(el('div', { className: 'rules spell-on good', textContent: `\u2726 Enchanted: ${names(true).join(', ')}` }))
      if (names(false).length) card.append(el('div', { className: 'rules spell-on bad', textContent: `\u2620 Cursed: ${names(false).join(', ')}` }))
    }
    card.append(el('div', { className: 'rules', textContent: [u.equipment, u.armour, ...u.options].filter(Boolean).join(', ') }))
    // weapons, special rules and upgrades by name, each explained when the mouse rests on it (view/unitHelp.js)
    const uh = unitHelp(u)
    const helpLine = (label, items) => {
      if (!items.length) return
      const line = el('div', { className: 'rules help-line' }, el('b', { textContent: `${label}: ` }))
      items.forEach((it, i) => {
        const chip = el('span', { className: 'help-word', textContent: it.name })
        helpOnHover(chip, it.help)
        line.append(chip)
        if (i < items.length - 1) line.append(', ')
      })
      card.append(line)
    }
    helpLine('Weapons', uh.weapons)
    helpLine('Upgrades and items', uh.upgrades)
    helpLine('Special rules', uh.rules)
    if (u.regiment) card.append(el('div', { className: 'rules', textContent: `Detachment of ${u.regiment.name}: within 3" of it, it uses its Leadership if higher, shares its Frenzy, Hatred, Immune to Psychology and Stubborn, and may support it when it is charged.` }))
    if (u.detachments?.length) card.append(el('div', { className: 'rules', textContent: `Regiment, with ${u.detachments.map(d => d.name).join(' and ')}.` }))
    if (u.fanaticsHidden) card.append(el('div', { className: 'rules', textContent: `${u.fanaticsHidden} Fanatic${u.fanaticsHidden === 1 ? '' : 's'} hidden in the mob (released in its Start of Turn).` }))
    if (u.status.fanatic) card.append(el('div', { className: 'rules', textContent: 'A Fanatic: it spins 2D6" in each Compulsory Moves sub-phase, through anything in its way (D6 Strength 5, AP -3 hits). It cannot be charged.' }))
    // magic items: the bearer's own, and the magic standard its unit carries (used or broken ones marked)
    const its = [...(u.items || []), ...(u.banner ? [u.banner] : [])]
    if (its.length) card.append(el('div', { className: 'rules', textContent: 'Magic items: ' + its.map((id, k) => itemName(id) + ((u.status.spentItems || []).filter(x => x === id).length > its.slice(0, k).filter(x => x === id).length ? ' (used)' : '') + (id === u.banner && !bannersOf(u).includes(id) ? ' (lost with its bearer)' : '')).join('; ') }))
    if (u.wizard?.ruse) card.append(el('div', { className: 'rules', textContent: `Sorcerous Ruse: ${RUSE_NAMES[u.wizard.ruse]}${u.wizard.ruseUsed ? ' (used)' : ''}.` }))
    // the Arcane Magic ploys each player still holds (magic__mastering-arcane-magic.md)
    if (game.ploys) card.append(el('div', { className: 'rules', textContent: [0, 1].map(sd => `${game.sides[sd].name} ploys: ${game.ploys[sd].map(ployName).join(', ') || 'none left'}`).join(' · ') }))
    if (u.wizard) {
      card.append(el('div', { className: 'rules', textContent: wizardLine(u) }))
      const spellBar = el('div', { className: 'rules spell-buttons' })
      for (const id of [u.wizard.lore, u.lore2].filter(id => LORES[id])) spellBar.append(el('span', {}, `${LORES[id].name} `, infoButton(id)))
      // before the battle its player may choose its spells again, or from scratch (WAP Rulebook p.34)
      // (online, not while a roll-off winner still has to choose: that choice goes by the last action)
      if (game.phase === 'deploy' && spellOptions(game, u) && u.side !== cpu && (cpu == null || controllerOf(game) !== cpu) && (!ls || (ls.mySide === u.side && !['deployRollOff', 'beginBattle'].includes(game.actions.at(-1)?.type)))) {
        const b = el('button', { className: 'validate-btn', textContent: 'Choose spells' })
        b.onclick = () => chooseSpellsFor(u)
        spellBar.append(b)
      }
      card.append(spellBar)
      // ITS DICE (TylenRahl, 2026-12-05: "cannot see how much dice a wizard has left or even has"): the most power dice it
      // may put on one spell (its Level + 2, WAP Rulebook p.21), what is left in the pool this Magic phase, and the
      // spells it has already tried this turn (each spell once a turn, p.21)
      const m = game.phase === 'magic' && game.magic && game.magic.round === game.round && game.magic.active === game.active ? game.magic : null
      const tried = (u.wizard.castThisTurn || []).map(id => spellById(id)?.name || id)
      card.append(el('div', { className: 'rules wizard-dice' }, el('b', { textContent: 'Power dice: ' }),
        `up to ${maxCastDice(u.wizard.level)} on one spell (Level ${u.wizard.level} + 2)` +
        (m ? (u.side === game.active ? `; ${m.power} left in the power pool` : `; your side has ${m.dispel} dispel dice left`) : '; the pool is rolled at the start of each Magic phase (Winds of Magic)') +
        (tried.length ? `. Tried this turn: ${tried.join(', ')}.` : '.')))
      // what each spell does, in the army book's words (data/wap/lores.js text)
      for (const id of u.wizard.spells || []) {
        const sp = spellById(id)
        if (sp?.text) card.append(el('div', { className: 'rules spell-text' }, el('b', { textContent: `${sp.name}: ` }), sp.text))
      }
    }
    if ((u.joined || []).some(c => !c.status.removed)) card.append(el('div', { className: 'rules', textContent: 'With it: ' + u.joined.filter(c => !c.status.removed).map(c => c.name).join(', ') }))
    if (u.status.joinedTo) card.append(el('div', { className: 'rules', textContent: 'With: ' + (game.units.find(x => x.id === u.status.joinedTo)?.name || '') }))
    // Step 1.1 (rulebook p.213, More Than One Combat Weapon): the weapon chosen for this turn's combat, while it is current
    const fw = fightingWith(game, u)
    if (fw) card.append(el('div', { className: 'rules', textContent: `Fighting with: ${fw} (p.213)` }))
    const WORDS = { fleeing: 'fleeing', engaged: 'engaged in combat', charged: 'charged this turn', moved: 'has moved', marched: 'marched', shot: 'has shot', stupid: 'Stupid this turn', rallied: 'rallied this turn', disruptedUntilEndOfCombat: 'Disrupted' }
    const st = Object.entries(WORDS).filter(([k]) => u.status[k] === true).map(([, w]) => w)
    if (st.length) card.append(el('div', { className: 'rules', textContent: 'Now: ' + st.join(', ') }))
  }

  function renderActions () {
    const box = $('actions')
    box.replaceChildren()
    // (an action may carry a 4th part, its explanation { title, lines }: shown beside the button on hover, a spell's rules)
    for (const [label, fn, disabled, help] of ui.actions || []) {
      const b = el('button', { textContent: label, disabled: !!disabled })
      b.onclick = fn
      if (help) helpOnHover(b, help)
      box.append(b)
    }
  }

  // ---- deployment ----
  // Each placing, putting in reserve or picking up again is an action (rules/actions.js), the unit named by its id.
  // The unit in hand is turned, widened and re-formed by the keys as it is carried; put back unplaced, it is as it was.
  function deployMode () {
    let inHand = null
    let at = null
    let was = null
    // A CHARACTER IN HAND may be put WITH a unit instead of on its own (characters__characters-and-units.md, rules/game.js deployUnit joinHost): every
    // friendly unit on the table it may join is lit green, with a gold Join pip over it (ui/pips.js) and a button in the
    // side panel, as joinMode does in the Movement phase (ui/phases.js). `joins` holds those units while it is carried.
    let joins = []
    const showJoins = () => {
      joins = inHand && isCharacter(inHand)
        ? game.units.filter(h => h.placed && !h.status.removed && h !== inHand && canJoin(game, inHand, h, { deploying: true }).ok)
        : []
      ui.board.setHighlights(new Map(joins.map(h => [h.id, 0x7fe07f])))
      ui.actions = joins.map(h => [`Put ${inHand.name} with ${h.name}`, () => joinTo(h)])
    }
    const take = u => { drop(); inHand = u; was = u && { facing: u.facing, files: u.files, formation: u.formation }; showJoins() }
    const drop = () => { if (inHand && was) Object.assign(inHand, was); inHand = null; was = null; showJoins() }
    const placed = () => { inHand = null; was = null; showJoins() }
    // put the character in hand with unit `h` (an action, as placing it is)
    const joinTo = h => {
      const r = doAct(ui, { type: 'deploy', unit: inHand.id, joinHost: h.id })
      if (r.busy || ui.dead) return
      if (!r.ok) { ui.log({ kind: 'bad', text: `${inHand.name} cannot join ${h.name}: ${r.reason}.` }); return }
      placed()
      ui.board.setGhosts([])
      tray(); ui.refresh()
    }
    const ghostOf = u => ({ ...u, pos: at, placed: true })
    let lastMouse = null
    // the ghost where the mouse is, red where the unit cannot be put down (as in the 40k game)
    const showGhost = () => {
      if (!inHand) { ui.board.setGhosts([]); return }
      if (!at) at = lastMouse || zoneMiddle(inHand.side)
      const ok = deployUnit(game, inHand, { pos: at, facing: inHand.facing, files: inHand.files, dry: true }).ok
      ui.board.setGhosts([{ unit: ghostOf(inHand), ok }])
    }
    // (before the mouse has been over the table: the middle of the side's deployment zone, so Q / E show at once)
    const zoneMiddle = side => { const z = deployZone(game, side); return { x: z.reduce((a, p) => a + p.x, 0) / z.length, y: z.reduce((a, p) => a + p.y, 0) / z.length } }
    const tray = () => {
      const side = whoDeploys(game)
      ui.actions = []
      if (cpu != null && side === cpu) { dTray.hide(); return }
      if (inHand) showJoins()
      if (side == null) {
        dTray.hide()
        ui.phaseButtons = [el('button', { className: 'primary', textContent: 'Start battle', onclick: beginBattle })]
        ui.actions = []
        $('prompt').replaceChildren(el('div', { className: 'q', textContent: 'Every unit is on the table. Click a unit to pick it up and move it, or Start battle.' }))
        return
      }
      ui.phaseButtons = []
      const left = deployable(game, side)
      const pickUp = u => { take(u); at = lastMouse; u.facing = side === 0 ? -Math.PI / 2 : Math.PI / 2; ui.select(u); showGhost(); if (useTray) tray() }
      const reserveIt = u => { drop(); const x = doAct(ui, { type: 'reserve', unit: u.id }); if (x.busy || ui.dead) return; if (!x.ok) ui.log({ kind: 'bad', text: x.reason }); ui.board.setGhosts([]); tray(); ui.refresh() }
      // THE TRAY ON THE LEFT, when the Options say so (ui/deployTray.js, shared/options.js deployLayout): the units are cards
      // there and the side panel keeps only the instructions
      const useTray = deployLayout() === 'tray'
      if (useTray) {
        const still = s => game.units.filter(u => u.side === s && !u.placed && !u.status.removed && !u.reserve && !u.status.joinedTo)
        dTray.render({ side, sideName: sideName(game, side), units: still(side), may: left, inHand,
          why: 'Not yet: units go down one at a time in turn, all war machines as one turn, and characters last (when the rest are down).',
          waiting: [1 - side].map(o => ({ name: sideName(game, o), n: still(o).length })).filter(w => w.n),
          pictureUrl: u => ui.board.pictureUrl?.(u) || null, onPick: pickUp, onReserve: reserveIt, canReserve: u => canReserve(u),
          onPutBack: () => { drop(); ui.board.setGhosts([]); tray(); ui.refresh() } })
        $('prompt').replaceChildren(el('div', { className: 'q', textContent: `${sideName(game, side)}: pick a unit from the tray on the left, then click in your zone to place it. Q / E turn it, [ and ] change its frontage, 1 to 6 put it in that many ranks, F changes its formation where it may choose. Right-click puts it back. Characters come last — click a friendly unit to put a character WITH it.` }))
        const held = game.units.filter(u => u.side === side && u.reserve)
        if (held.length) $('prompt').append(el('div', { className: 'q', textContent: `In reserve: ${held.map(u => u.name).join(', ')}.` }))
        return
      }
      dTray.hide()
      const box = $('prompt')
      box.replaceChildren(el('div', { className: 'q', textContent: `${sideName(game, side)}: pick a unit, then click in your zone to place it. Q / E turn it, [ and ] change its frontage (models per rank), 1 to 6 put it in that many ranks, F changes its formation where it may choose. Right-click puts it back. Units go down one at a time in turn; all war machines are one turn; characters come last — click a friendly unit to put a character WITH it.` }))
      for (const u of left) {
        const b = el('button', { textContent: `${u.name} (${modelCount(u)})` })
        b.onclick = () => pickUp(u)
        box.append(b)
        // tow: special-rules__ambushers.md: held in reserve instead (rules/ambush.js)
        if (canReserve(u)) {
          const r = el('button', { textContent: `${u.name}: hold in reserve (Ambushers)` })
          r.onclick = () => reserveIt(u)
          box.append(r)
        }
      }
      const held = game.units.filter(u => u.side === side && u.reserve)
      if (held.length) box.append(el('div', { className: 'q', textContent: `In reserve: ${held.map(u => u.name).join(', ')}.` }))
    }
    return {
      deploy: true,
      enter: tray,
      // the gold Join pips over the units a carried character may join (ui/pips.js)
      pips: () => joins.map(h => ({ key: `join-${h.id}`, unit: h, label: 'Join', className: 'join-target', why: `Put ${inHand?.name} with ${h.name}.`, onPress: () => joinTo(h) })),
      // (a unit still in hand when the battle starts is put back as it was; the tray goes)
      leave: () => { drop(); dTray.hide() },
      move (p) {
        lastMouse = p
        if (!inHand) return
        at = p
        showGhost()
      },
      down (p, unit) {
        if (inHand && unit && unit.side === inHand.side && unit !== inHand && (inHand.troopType || []).includes('Character')) { joinTo(unit); return }
        if (inHand) {
          // (a spot the rules refuse is said in the panel's log and nothing is done: no action for it)
          const dry = deployUnit(game, inHand, { pos: p, facing: inHand.facing, files: inHand.files, dry: true })
          if (!dry.ok) { ui.log({ kind: 'bad', text: `Cannot place ${inHand.name} there: ${dry.reason}.` }); return }
          const r = doAct(ui, { type: 'deploy', unit: inHand.id, pos: { x: p.x, y: p.y }, facing: inHand.facing, files: inHand.files, formation: inHand.formation })
          if (r.busy || ui.dead) return
          if (!r.ok) { ui.log({ kind: 'bad', text: `Cannot place ${inHand.name} there: ${r.reason}.` }); return }
          placed()
          ui.board.setGhosts([])
          tray(); ui.refresh()
          return
        }
        if (unit) {
          ui.select(unit)
          if (unit.side === whoDeploys(game) || whoDeploys(game) == null) {
            // pick it up again (once every unit is down, its side places it)
            if (whoDeploys(game) == null) { const r = doAct(ui, { type: 'pickUp', unit: unit.id }); if (r?.busy || ui.dead) return }
            // it stays where it is (drawn there) until it is put down somewhere else
            take(unit); at = p
            showGhost()
            ui.refresh()
          }
        }
      },
      right () {
        if (inHand) { drop(); ui.board.setGhosts([]); tray(); ui.refresh() }
      },
      key (e) {
        if (!inHand) return
        // Q / E: turn it 15° (the 40k game's step: TURN_STEP in the 40k game's src/main.js); held down, it keeps turning. Only the ghost is
        // redrawn, not the side panel, so holding the key stays smooth.
        if (isKey(e, 'turnLeft') || isKey(e, 'turnRight')) {
          inHand.facing += (isKey(e, 'turnLeft') ? -1 : 1) * Math.PI / 12
          showGhost()
          return true // (used: the battle screen does not zoom with it, onKey)
        }
        // F: change formation, where its rules allow more than one (forming-units__formation-types.md)
        if (e.key === 'f' || e.key === 'F') {
          const fs = formationsOf(inHand)
          inHand.formation = fs[(fs.indexOf(inHand.formation) + 1) % fs.length]
          ui.log({ kind: '', text: `${inHand.name}: ${FORMATION_NAMES[inHand.formation]}.` })
        }
        if (e.key === '[') inHand.files = Math.max(1, inHand.files - 1)
        if (e.key === ']') inHand.files = Math.min(modelCount(inHand), inHand.files + 1)
        // 1 to 6: that many ranks — the frontage that gives it, the last rank
        // possibly short; a unit too small for that many ranks takes as many as it can
        if (/^[1-6]$/.test(e.key)) {
          const n = modelCount(inHand)
          const ranks = Math.min(Number(e.key), n)
          inHand.files = Math.max(1, Math.ceil(n / ranks))
          ui.log({ kind: '', text: `${inHand.name}: ${inHand.files} wide, ${Math.ceil(n / inHand.files)} rank${Math.ceil(n / inHand.files) === 1 ? '' : 's'} deep.` })
        }
        showGhost()
        ui.refresh()
      }
    }
  }

  // Deployment is over: the 'beginBattle' action makes the Vanguard moves start, or rolls for the first turn (after
  // the Arrow of Huntsfather, Soul Reaper, the Blessings of the Lady and Strategic Mastery questions: rules/actions.js).
  // The player who chooses then picks who goes first: the 'firstTurn' action (ui/phases.js phaseActions).
  async function beginBattle () {
    // deployment is over: no more picking units up, and the roll-off happens once
    ui.setMode(null)
    ui.phaseButtons = []
    let r
    ui.busy = true
    try { r = await doAct(ui, { type: 'beginBattle' }) } catch (e) { showError(ui, e) } finally { ui.busy = false }
    // (an error, or another action still being worked out: nothing more here)
    if (!r || r.busy || ui.dead || r.undone) { ui.refresh(); return }
    // (refused: the Vanguard moves are not all made, rules/actions.js beginBattle)
    if (r.ok === false) { ui.log({ kind: 'bad', text: `The battle cannot begin yet: ${r.reason}.` }); carryOn(); return }
    // Vanguard moves first (rules/vanguard.js), then the roll for the first turn
    if (r.vanguard) { vanguardStage(ui, beginBattle); return }
    // (a scenario that names the first player: the battle has begun)
    if (r.started) { ui.started = true; ui.setMode(null); phaseActions(ui); return }
    chooseFirstTurn(r)
  }
  // the player who chooses picks who takes the first turn (beginBattle's result: { winner } or { chooser, text })
  function chooseFirstTurn (r, { instant = false } = {}) {
    const go = side => { rollCard.hide(); ui.setMode(null); phaseActions(ui, side) }
    // WAP Rulebook p.88-89: some scenarios decide who chooses the first turn themselves (scenarios.js)
    const chooser = r.chooser ?? r.winner
    const options = [
      [`${game.sides[chooser].name} goes first`, () => go(chooser)],
      [`${game.sides[1 - chooser].name} goes first`, () => go(1 - chooser)]
    ]
    ui.ask(r.chooser != null ? `${r.text} ${sideName(game, chooser)}: who takes the first turn?` : `${sideName(game, chooser)} won the roll-off. Who takes the first turn?`, options, { side: chooser })
    // (the roll-off itself, in the middle of the table, with the same choice on it: ui/rollOffCard.js)
    const fr = game.firstTurnRoll?.rounds || []
    if (r.chooser == null && fr.length && extraOn('rollCard')) {
      const last = fr[fr.length - 1]
      rollCard.show({ heading: 'Roll-off for the first turn', names: [game.sides[0].name, game.sides[1].name], rounds: fr, instant,
        verdict: `${last.why[0]}, ${last.why[1]} — ${sideName(game, chooser)} wins and chooses who takes the first turn.`,
        options, canChoose: human == null || human === chooser, waiting: `Waiting for ${game.sides[chooser].name} to choose…` })
    }
    ui.refresh()
  }
  // the winner of the deployment roll-off picks who deploys first
  function chooseDeployFirst (w, { instant = false } = {}) {
    ui.setMode(null)
    const pick = side => { rollCard.hide(); if (doAct(ui, { type: 'deployFirst', side })?.busy) return; ui.setMode(deployMode()) }
    const options = [[`${game.sides[w].name} deploys first`, () => pick(w)], [`${game.sides[1 - w].name} deploys first`, () => pick(1 - w)]]
    ui.ask(`${sideName(game, w)} won the roll-off. Who deploys the first unit?`, options, { side: w })
    const lr = game.lastRollOff
    if (lr?.rounds?.length && extraOn('rollCard')) {
      const last = lr.rounds[lr.rounds.length - 1]
      rollCard.show({ heading: 'Roll-off: who deploys first', names: [game.sides[0].name, game.sides[1].name], rounds: lr.rounds, instant,
        verdict: `${game.sides[0].name} ${last[0]}, ${game.sides[1].name} ${last[1]} — ${sideName(game, w)} wins and chooses who deploys the first unit.`,
        options, canChoose: human == null || human === w, waiting: `Waiting for ${game.sides[w].name} to choose…` })
    }
  }

  // A restored screen (rollBack above) carries on where the rebuilt battle stands, without doing again what the
  // first screen did by itself (no 'resume', no new deployment roll-off): the turn's buttons; in deployment the
  // question or the mode the last kept action led to (game.lastAction, rules/actions.js).
  function carryOn () {
    if (game.phase !== 'deploy') { ui.started = true; phaseActions(ui); return }
    const last = game.lastAction
    // (past deployment, the deployment mode and its Start battle button go: online, the friend's screen comes here
    // after the host's Start battle, and a second press skipped the Vanguard moves)
    const leaveDeploy = () => { if (ui.mode?.deploy) ui.setMode(null); ui.phaseButtons = [] }
    if (game.vanguard) { leaveDeploy(); vanguardStage(ui, beginBattle); return }
    // (the last Vanguard move made, none left: the battle begins, as vanguardStage does when the last one is made)
    if (last?.type === 'vanguardMove' || last?.type === 'vanguardPass') { beginBattle(); return }
    if (last?.type === 'beginBattle' && last.result && (last.result.winner != null || last.result.chooser != null)) { leaveDeploy(); chooseFirstTurn(last.result, { instant: true }); return }
    if (last?.type === 'deployRollOff') { chooseDeployFirst(last.result, { instant: true }); return }
    ui.setMode(deployMode())
  }

  // ---- ONLINE (see the head of this file; the routing itself is ui/lockstep.js) ----
  // Whether this player's controls are off now: the friend's moment, or something still being worked out. A point
  // the rules ask this player to click (a pickPoint mode for their side) may be clicked even then.
  function offline () {
    if (cpu != null) return game.phase !== 'over' && controllerOf(game) === cpu && ui.mode?.pickSide !== human
    return !!ls && !ls.canAct() && ui.mode?.pickSide !== ls.mySide
  }
  // the buttons in the side panel, the guide and the End button, off while offline(); a question put to this player
  // (its line names their side) stays on. (Buttons the screen made disabled itself are left as they were.)
  function applyGate () {
    if (human == null || ui.dead) return
    const off = offline()
    $('battle').classList.toggle('ol-wait', off)
    const gate = (b, no) => {
      if (no) { if (!b.disabled) { b.disabled = true; b.dataset.olOff = '1' } } else if (b.dataset.olOff) { b.disabled = false; delete b.dataset.olOff }
    }
    for (const id of ['actions', 'phase-buttons', 'guide']) for (const b of $(id).querySelectorAll('button')) gate(b, off)
    const forMe = $('prompt').querySelector('.q')?.dataset.side === String(human)
    for (const b of $('prompt').querySelectorAll('button')) gate(b, off && !forMe)
    updateBanner()
  }
  function updateBanner () {
    const b = olState.banner
    if (!b || !ls) return
    let text = ''
    if (!ls.stopped && game.phase !== 'over') text = olState.waiting || (ls.myControl() ? '' : `Waiting for ${friend}…`)
    b.textContent = text
    b.hidden = !text
  }
  // the Save battle, End battle and Menu buttons in the corner: as in hotseat, or the host's and the guest's
  function setCorner () {
    const save = $('b-save'); const menuB = $('b-menu'); const end = $('b-end')
    const off = (b, title) => { b.setAttribute('aria-disabled', 'true'); b.classList.add('is-off'); b.title = title }
    save.removeAttribute('aria-disabled'); save.classList.remove('is-off')
    save.title = 'Keep the battle in this browser (and as a file) to carry on later: Load battle on the menu'
    menuB.textContent = 'Menu'; menuB.title = 'Leave the battle'
    if (end) end.hidden = true
    if (!ls) return
    if (online.isHost) { menuB.textContent = 'End battle'; menuB.title = 'End the battle for both of you'; return }
    off(save, 'Only the host can save the battle')
    if (end) { end.hidden = false; off(end, 'Only the host can end the battle'); end.onclick = () => screenNotice('Only the host can end the battle.') }
    menuB.textContent = 'Disconnect'; menuB.title = 'Leave this online battle'
  }
  setCorner()
  function savedName () { return ls ? { name: `${battleName(game)}, online with ${friend}` } : undefined }
  // End battle (the host) or Disconnect (the guest), asked first unless the battle has stopped already
  function leaveOnlineAsked () {
    if (online.isHost) {
      if (!ls.stopped && !window.confirm('End this battle for both of you? What was played since it was last saved (Save battle) is lost.')) return
      ls.end()
    } else if (!ls.stopped && !window.confirm(`Disconnect from ${friend}? The host keeps the battle and can carry it on later.`)) return
    leaveOnline()
  }
  function leaveOnline () {
    close()
    document.getElementById('battle-notice')?.remove()
    onLeave()
  }
  // (closing the screen online: the connection goes with it)
  function onlineClose () {
    if (!ls) { olState.observer?.disconnect(); olState.banner?.remove(); return }
    ls.detach()
    for (const off of olState.offs) { try { off() } catch {} }
    olState.observer?.disconnect()
    window.removeEventListener('pagehide', olState.bye)
    clearTimeout(olState.cursorTimer)
    for (const x of [olState.banner, olState.friendCursor, document.getElementById('online-stop')]) x?.remove()
    $('battle').classList.remove('ol-wait', 'ol-me-blue', 'ol-me-red', 'cur-blue', 'cur-red', 'cur-wand', 'cur-cross', 'cur-sword', 'deploying')
    try { online.channel.close() } catch {}
  }
  // The battle has stopped (an error, different fingerprints, the friend's game stopped, the connection lost or
  // closed): the reason, Save battle for the host, Back to menu.
  function showStopped (text) {
    if (ui.dead) return
    window.__battleStopped = text
    olState.waiting = null
    applyGate()
    document.getElementById('online-stop')?.remove()
    const msg = el('div', { className: 'ol-msg' })
    const box = el('div', { id: 'online-stop', className: 'plate' }, el('div', { className: 'notice-text', textContent: text }), msg)
    const buttons = el('div', { className: 'ol-buttons' })
    if (online.isHost) buttons.append(el('button', { className: 'primary', id: 'ol-stop-save', textContent: 'Save battle', onclick: () => saveStopped() }))
    buttons.append(el('button', { id: 'ol-stop-menu', textContent: 'Back to menu', onclick: leaveOnline }))
    box.append(buttons)
    $('battle').append(box)
  }
  // Save battle once stopped: the battle as its kept actions made it (an action left half-done is not among them)
  async function saveStopped () {
    const say = t => { const m = document.querySelector('#online-stop .ol-msg'); if (m) m.textContent = t; else screenNotice(t, { stay: true }) }
    try {
      const g = game.acting ? await rebuild(game) : game
      const rec = savedBattle(g, savedName())
      const bad = checkSavedBattle(rec)
      if (bad) { say(`Not saved: ${bad}`); return }
      const kept = storeBattle(rec)
      say(kept.ok ? `Saved: ${rec.name}. Load battle on the menu, then Continue online, carries it on.` : `Not kept in this browser: ${kept.reason}`)
    } catch (e) { console.error(e); say(`Not saved: ${e?.message || e}`) } finally { if (!ui.dead) setCurrentGame(game) }
  }
  // THE POINTERS. This player's own, over the table, in their side's colour (a CSS cursor, ui/online.css); the
  // friend's drawn over the table from 'cursor' messages, with their name, gone after CURSOR_HIDE_MS without news.
  function sendCursor (p) {
    if (!ls || ls.stopped || online.channel.status !== 'open') return
    const t = performance.now()
    if (t - olState.cursorAt < CURSOR_EVERY_MS) return
    const q = { x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 }
    if (!isTablePoint(q)) return
    olState.cursorAt = t
    try { online.channel.send('cursor', q) } catch {}
  }
  function placeFriendCursor () {
    const c = olState.friendCursor
    if (!c || !olState.friendAt || c.hidden || !olState.board) return
    const r = $('table').querySelector('canvas')?.getBoundingClientRect()
    if (!r) return
    const s = olState.board.toScreen(olState.friendAt)
    c.style.left = `${r.left + s.x}px`
    c.style.top = `${r.top + s.y}px`
  }
  // the moment the friend's action is worked out on this copy: this screen picks up from where the battle now stands
  function followFriend () { if (!ui.dead) carryOn() }
  if (ls) {
    olState.board = board
    const colour = s => s === 0 ? 'blue' : 'red'
    $('battle').classList.add(`ol-me-${colour(ls.mySide)}`)
    olState.banner = el('div', { id: 'online-banner', hidden: true })
    $('battle').append(olState.banner)
    // (the arrow is this file's own drawing; the friend's name goes in as text only)
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    arrow.setAttribute('viewBox', '0 0 16 22'); arrow.setAttribute('width', '18'); arrow.setAttribute('height', '24')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M1 1 L1 18 L5.5 13.5 L9 21 L12 19.5 L8.5 12.5 L15 12.5 Z')
    arrow.append(path)
    olState.friendCursor = el('div', { className: `ol-cursor ol-${colour(ls.friendSide)}`, id: 'friend-cursor', hidden: true }, arrow, el('span', { textContent: friend }))
    document.body.append(olState.friendCursor)
    olState.offs.push(online.channel.on('cursor', m => {
      if (ui.dead) return
      olState.friendAt = { x: m.x, y: m.y }
      olState.friendCursor.hidden = false
      placeFriendCursor()
      clearTimeout(olState.cursorTimer)
      olState.cursorTimer = setTimeout(() => { if (olState.friendCursor) olState.friendCursor.hidden = true }, CURSOR_HIDE_MS)
    }))
    olState.offs.push(online.channel.onClose(info => { if (!ui.dead) ls.stop(`Connection lost: ${info.message}`) }))
    // (a tab closed or reloaded says goodbye first, so the friend's screen knows at once)
    olState.bye = () => { try { online.channel.close() } catch {} }
    window.addEventListener('pagehide', olState.bye)
    // (whatever redraws the side panel, the gate is put back on it)
    let queuedGate = false
    olState.observer = new MutationObserver(() => { if (queuedGate) return; queuedGate = true; queueMicrotask(() => { queuedGate = false; applyGate() }) })
    for (const id of ['side', 'phase-buttons']) olState.observer.observe($(id), { childList: true, subtree: true })
    ls.attach({
      io: () => ioFor(ui),
      afterRemote: () => followFriend(),
      changed: () => applyGate(),
      waiting: t => { olState.waiting = t; updateBanner() },
      notice: t => { if (!ui.dead) screenNotice(t) },
      stopped: t => showStopped(t)
    })
    if (online.channel.status === 'closed') ls.stop(`Connection lost: ${online.channel.closeInfo?.message || 'the connection closed'}`)
  }

  // ---- THE COMPUTER'S TURN ----
  // Whenever it is the computer's moment and nothing is still happening, it takes its next action (rules/computer.js),
  // one at a time, slowly enough to be followed; then the screen picks up as it does after a friend's action.
  if (cpu != null) {
    olState.banner = el('div', { id: 'online-banner', hidden: true })
    $('battle').append(olState.banner)
    let thinking = false
    const banner = () => {
      const on = !ui.dead && game.phase !== 'over' && controllerOf(game) === cpu
      olState.banner.textContent = on ? (computer.failed > 2 ? 'The computer has stopped after errors. Save the battle and tell Claude.' : 'The computer is moving…') : ''
      olState.banner.hidden = !on
    }
    const take = async () => {
      banner()
      if (thinking || ui.dead || computer.failed > 2 || game.acting || ui.busy || ui.fighting || locked() || waiting?.cancellable === false) return
      if (board.gliding || board.shotsFlying || controllerOf(game) !== cpu) return
      thinking = true
      try {
        // (the roll-off is left on the table long enough to be read)
        if (rollCard.shown) await new Promise(r => setTimeout(r, 3000))
        if (ui.dead || game.acting || controllerOf(game) !== cpu) return
        const action = computer.next(game, cpu)
        if (!action) return
        rollCard.hide()
        ui.setMode(null)
        ui.clearAsk()
        applyGate()
        const r = await doAct(ui, action)
        if (r?.undone) computer.failed++
        if (ui.dead || r?.busy) return
        if (game.phase === 'deploy') carryOn()
        else { ui.started = true; phaseActions(ui) }
        ui.refresh()
      } catch (e) { computer.failed++; showError(ui, e) } finally { thinking = false; applyGate() }
    }
    const timer = setInterval(() => { if (ui.dead) { clearInterval(timer); return } take() }, 700)
    let queuedGate = false
    olState.observer = new MutationObserver(() => { if (queuedGate) return; queuedGate = true; queueMicrotask(() => { queuedGate = false; applyGate() }) })
    for (const id of ['side', 'phase-buttons']) olState.observer.observe($(id), { childList: true, subtree: true })
  }

  // the headless test harness's hook: page coordinates of a table point
  const screenAt = (x, y) => {
    const r = $('table').querySelector('canvas').getBoundingClientRect()
    const s = board.toScreen({ x, y })
    return { x: r.left + s.x, y: r.top + s.y }
  }
  // (act / replay: the action dispatcher, rules/actions.js — a harness plays through it and replays game.actions)
  // (castable / spellTargets: which spells a Wizard may cast now, and at whom — rules/magic.js)
  // (actWithFault: for the harness only — the action is done with dice that fail with an error at the `after`th roll,
  // to see the screen undo a half-done action: rollBack above)
  const actWithFault = (a, after = 1) => {
    const rng = game.rng; let n = 0
    game.rng = Object.assign((...x) => { const v = rng(...x); if (++n >= after) { game.rng = rng; throw new Error(`a test fault after dice roll ${n}`) } return v }, rng)
    let r
    try { r = doAct(ui, a) } finally { if (!(r && typeof r.then === 'function')) game.rng = rng }
    return r && typeof r.then === 'function' ? r.finally(() => { game.rng = rng }) : r
  }
  window.__probe = { online: ls ? { side: ls.mySide, isHost: !!online.isHost, canAct: () => ls.canAct(), myControl: () => ls.myControl(), stopped: () => ls.stopped, banner: () => olState.banner?.hidden ? '' : olState.banner?.textContent || '', friendCursor: () => olState.friendCursor && !olState.friendCursor.hidden ? { at: olState.friendAt, left: olState.friendCursor.style.left, top: olState.friendCursor.style.top, name: olState.friendCursor.textContent } : null, actions: () => game.actions.length, debug: () => ({ ...ls.debug(), ch: online.channel.status, stats: online.channel.stats }) } : null, game, ui, board, screenAt, act: a => doAct(ui, a), actWithFault, replay, stateHash: () => stateHash(game), canDeploy: (u, pos, facing) => deployUnit(game, u, { pos, facing, files: u.files, dry: true }).ok, whoDeploys: () => whoDeploys(game), unitsOf: s => unitsOf(game, s), onTable: () => onTable(game), isDead, castable: u => castable(game, u), spellTargets: (u, s) => spellTargets(game, u, s), canCharge: (u, t) => canDeclareCharge(game, u, t).ok, checkMove: (u, plan) => checkMove(game, u, plan).ok, movementOf, randomMovers: () => randomMovers(game), carryOn: () => carryOn() }
  // (the test match film, ui/film.js, waits for this rather than polling: the table is ready)
  window.dispatchEvent(new Event('ow-battle-ready'))
  if (restored) screenNotice(restored.message, { stay: !restored.loaded })
  // (a restored battle that had kept actions carries on; one undone back to nothing starts as a new one does)
  if (restored && game.actions.length) {
    restoring = true
    try { carryOn() } finally { restoring = false }
    return ui
  }
  // (a restored battle undone back to its very start begins again as a new one does; if what it does by itself then
  // fails again, the battle is stopped rather than rebuilt in a loop: `restoring` until that first step is done)
  if (!restored) { startFresh(); return ui }
  restoring = true
  try { await startFresh() } finally { restoring = false }
  return ui

  function startFresh () {
    // a battle set up already in the middle of a turn (the labs, lab/battleLab.js): no deployment, no spells to choose
    if (game.phase !== 'deploy') return resumeAt(ui)
    // (WAP Rulebook p.19-20: a Wizard's spells are picked as it deploys, pickSpells in rules/magic.js; nothing is asked here)
    ui.phaseButtons = []
    // tow: battles__alternating-units.md: the winner of a roll-off chooses who deploys first
    // (a scenario that fixes who deploys first has already rolled for it: scenarios.js)
    if (game.deploy.fixedFirst != null) { ui.setMode(deployMode()); return }
    // (online the host rolls; the guest's copy waits for that action: refused here, notYours)
    if (ls && (!online.isHost || game.actions.length)) { if (!game.actions.length) ui.setMode(deployMode()); return }
    const w = doAct(ui, { type: 'deployRollOff' })
    if (ui.dead || w?.busy) return
    chooseDeployFirst(w)
  }
}
