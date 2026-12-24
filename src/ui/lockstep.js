// LOCKSTEP: how an online battle stays the same battle in both players' browsers. Each browser has its own copy of
// the game, made by rules/game.js createGame from the same setup (the host's settings, both lists, the dice seed agreed
// by net/seed.js). Nothing but the players' choices crosses the network: every action (rules/actions.js act) and every
// answer to a question. Pure: no screen, no DOM. The battle screen (ui/battle.js) and the tests
// (ui/lockstep.test.js, two copies driven over a fake pair of transports) use it.
//
// WHO MAY ACT. At any moment exactly one side may start an action: controllerOf(game) below, worked out from the
// game itself, so both copies agree on it without asking. During the battle it is the side whose turn it is; before
// it, the side that deploys next, the winner of a roll-off choosing, the side making a Vanguard move, and otherwise the
// host (side 0: the deployment roll-off at the start, Start battle once every unit is down). An action from the friend
// at any other moment is refused.
//
// AN ACTION. The player in control acts: the action is sent ('action' message, plain JSON, no answers yet) and then
// worked out on this copy with act(). The friend's copy receives it, checks it (checkAction, and that the friend is
// in control there too) and works out the same action with act(). Both copies hit the same questions in the same
// order. Each question names the side that answers it (io.answerFor(side, ...), io.pickPoint(..., { side })):
//   - a question for this player's side is asked on this screen, and the answer is sent ('answer' { side, i } or
//     { side, p }) so the other copy can give its own act() the same answer;
//   - a question for the friend's side is not shown: this copy waits for the friend's 'answer' message, which must be
//     for that side and fit that question (an index among its answers, null only when it may be left unanswered, a
//     point for a point). The answers come in the order the questions are asked; the game channel keeps that order.
// Everything the friend sends goes through one queue, in order: an 'action' is taken only when no action is being
// worked out, an 'answer' only while a question is waiting for one. Anything else is refused; MAX_STRIKES refusals
// stop the battle.
//
// FINGERPRINTS. After each action both copies send 'hash' { n, h }: the number of actions kept and stateHash. When the
// two differ for the same n the battle is stopped on both ("Your games no longer match..."). Nothing is fixed by itself.
//
// STOPPING. An action that hits an error is not rolled back online (the friend's copy would not know): the battle is
// stopped on this copy and the friend's copy is told with a 'stop' message { n, reason } — n the actions kept here,
// reason 'error' (an action hit an error), 'mismatch' (the fingerprints differed) or 'strikes' (too many refused
// moves) — and stops too, saying why. The host's End battle sends 'end' {} before it closes; the guest's copy takes it
// as "the host ended the battle". An 'end' from the guest is refused (net/channel.js drops it; here it is a strike).
//
// CARRYING ON. A saved battle's actions reach the guest before the battle screen opens, in 'moves' messages of up to
// MAX_BATCH actions (net/messages.js; resumeBatches makes them, takeMoves takes them, used by ui/online.js), at most
// MAX_RESUME_MOVES in all. A 'moves' message during the battle is refused.

import { act, checkAction, stateHash, isTablePoint } from '../rules/actions.js'
import { whoDeploys } from '../rules/game.js'
import { MAX_BATCH, MAX_MESSAGE } from '../net/messages.js'

export const MAX_STRIKES = 3
export const MAX_RESUME_MOVES = 20000
// a batch's text is kept this far under the message limit (the type and the brackets around the actions)
const BATCH_TEXT = MAX_MESSAGE - 1024

// A saved battle's actions in batches for 'moves' messages: arrays of at most MAX_BATCH actions whose JSON stays
// under the message limit. Throws when one action alone is too long to send, or there are more than MAX_RESUME_MOVES.
export function resumeBatches (actions) {
  if (actions.length > MAX_RESUME_MOVES) throw new Error(`the battle has more than ${MAX_RESUME_MOVES} moves, too many to carry on online`)
  const batches = []
  let batch = []
  let size = 0
  for (const a of actions) {
    const n = JSON.stringify(a).length + 1
    if (n > BATCH_TEXT) throw new Error('one of the battle\'s moves is too long to send')
    if (batch.length && (batch.length >= MAX_BATCH || size + n > BATCH_TEXT)) { batches.push(batch); batch = []; size = 0 }
    batch.push(a)
    size += n
  }
  if (batch.length) batches.push(batch)
  return batches
}

// The guest's side of carrying on: `carry` { count, setup, actions } (what the host's resume said, the setup once
// in, the actions so far) takes a 'moves' message's actions. A sentence why not (nothing is taken), or null. Only
// while the battle is being received: after the resume and the setup, before the last of `count` actions, and never
// more than MAX_RESUME_MOVES. Each action is checked again here (net/messages.js has already done so).
export function takeMoves (carry, actions) {
  if (!carry) return 'moves when no battle is being carried on'
  if (!carry.setup) return 'moves before the battle\'s setup'
  if (!Number.isInteger(carry.count) || carry.count > MAX_RESUME_MOVES) return `a battle of more than ${MAX_RESUME_MOVES} moves`
  if (!Array.isArray(actions) || !actions.length || actions.length > MAX_BATCH) return `a batch of more than ${MAX_BATCH} moves`
  if (carry.actions.length + actions.length > carry.count) return 'more moves than the battle has'
  for (const a of actions) { const bad = checkAction(a); if (bad) return `a move that is not one: ${bad}` }
  carry.actions.push(...actions)
  return null
}

// The side that may start an action now (0 or 1), or null when the battle is over.
export function controllerOf (game) {
  if (game.phase === 'over') return null
  if (game.phase !== 'deploy') return game.active
  if (game.vanguard) return game.vanguard.turn
  const last = game.lastAction
  // (the winner of the deployment roll-off chooses who deploys first; the winner of the first-turn roll-off, or the
  // scenario's chooser, chooses who goes first)
  if (last?.type === 'deployRollOff' && (last.result === 0 || last.result === 1)) return last.result
  if (last?.type === 'beginBattle' && last.result) {
    const c = last.result.winner ?? last.result.chooser
    if (c === 0 || c === 1) return c
  }
  const d = whoDeploys(game)
  return d === 0 || d === 1 ? d : 0
}

// `game` this copy's battle, `channel` the open channel (net/channel.js), `mySide` 0 or 1, `friendName` for the
// sentences. Messages are listened to at once and kept until attach(hooks) is called (the screen is still loading).
// hooks: { io () → the screen's io for an action of the friend's (rules/actions.js: answerFor, pickPoint, notice, fx),
//          afterRemote (action, result), changed (), waiting (text or null), notice (text), stopped (text) }
export function createLockstep ({ game, channel, mySide, friendName = 'your friend' }) {
  if (mySide !== 0 && mySide !== 1) throw new Error('lockstep: this player is side 0 or side 1')
  const friendSide = 1 - mySide
  const inbox = []
  let hooks = null
  let running = 0
  let waiter = null
  let stopped = null
  let strikes = 0
  const mine = new Map()
  const theirs = new Map()

  const offs = [
    channel.on('action', m => { inbox.push({ kind: 'action', action: m.action }); pump() }),
    channel.on('answer', m => { const { t, ...a } = m; inbox.push({ kind: 'answer', a }); pump() }),
    channel.on('hash', m => { if (stopped) return; theirs.set(m.n, m.h); compare(m.n) }),
    channel.on('end', () => {
      if (stopped) return
      // (only the host ends the battle)
      if (friendSide !== 0) return strike('an End battle, which only the host may send')
      stop(`${friendName} ended the battle.`)
    }),
    channel.on('stop', m => {
      if (stopped) return
      const why = {
        error: `${friendName}'s game hit an error after move ${m.n}, so the battle is stopped so nobody plays on wrong. You can save and compare.`,
        mismatch: `Your games no longer match (after move ${m.n}). The battle is stopped so nobody plays on wrong. You can save and compare.`,
        strikes: `${friendName}'s game refused moves from this one, so the battle is stopped (after move ${m.n}).`
      }
      stop(why[m.reason] || why.error)
    }),
    channel.on('moves', () => { inbox.push({ kind: 'moves' }); pump() })
  ]

  const send = (type, fields) => { try { channel.send(type, fields) } catch (e) { if (!stopped) stop(`The move could not be sent to ${friendName} (${e?.message || e}).`) } }

  function stop (text) {
    if (stopped) return
    stopped = text
    hooks?.waiting?.(null)
    try { hooks?.stopped?.(text) } catch (e) { console.error(e) }
  }
  function strike (why) {
    strikes++
    console.warn(`lockstep: refused from ${friendName}: ${why}`)
    hooks?.notice?.(`${friendName}'s game sent something that was refused: ${why}.`)
    if (strikes >= MAX_STRIKES) stopBoth('strikes', `${friendName}'s game sent moves that were not theirs to make (${why}), so the battle is stopped.`)
  }
  function compare (n) {
    if (!mine.has(n) || !theirs.has(n)) return
    if (mine.get(n) !== theirs.get(n)) { stopBoth('mismatch', `Your games no longer match (after move ${n}). The battle is stopped so nobody plays on wrong. You can save and compare.`); return }
    mine.delete(n); theirs.delete(n)
  }
  // the friend's copy is told why this one stopped (once, and only while nothing has stopped yet)
  function stopBoth (reason, text) {
    if (stopped) return
    // (a stop that cannot be sent — the connection gone — is not a reason of its own: the friend's copy sees it closed)
    try { channel.send('stop', { n: (game.actions || []).length, reason }) } catch {}
    stop(text)
  }
  // an action kept on this copy: its fingerprint out, and compared once the friend's is in
  function kept () {
    const n = (game.actions || []).length
    const h = stateHash(game)
    mine.set(n, h)
    send('hash', { n, h })
    compare(n)
  }
  function fail (e, whose) {
    console.error(e)
    stopBoth('error', `${whose === 'mine' ? 'Your move' : `${friendName}'s move`} hit an error on your game (${e?.message || e}). The battle is stopped so nobody plays on wrong. You can save and compare.`)
  }

  // ---- the questions, routed by the side that answers them ----
  function waitFor (expect) {
    hooks?.waiting?.(`Waiting for ${friendName} to answer: ${expect.question}`)
    return new Promise(resolve => {
      waiter = {
        take (item) {
          if (item.kind !== 'answer') return strike('an action while a question was waiting for their answer')
          const a = item.a
          if (a.side !== expect.side) return strike(`an answer for side ${a.side}, when side ${expect.side} answers`)
          if (expect.kind === 'i') {
            if (!Object.hasOwn(a, 'i')) return strike('a point where a button was to be pressed')
            if (a.i === null ? !expect.cancellable : !(Number.isInteger(a.i) && a.i >= 0 && a.i < expect.count)) return strike('an answer that is not one of the question\'s')
            waiter = null; hooks?.waiting?.(null); resolve(a.i)
          } else {
            if (!Object.hasOwn(a, 'p')) return strike('a button where a point was to be clicked')
            if (a.p !== null && !isTablePoint(a.p)) return strike('a point off the table')
            waiter = null; hooks?.waiting?.(null); resolve(a.p && { x: a.p.x, y: a.p.y })
          }
        }
      }
      pump()
    })
  }
  function routed (base = {}) {
    return {
      ...base,
      async answerFor (side, question, answers, cancellable) {
        if (side === mySide) {
          const i = await base.answerFor(side, question, answers, cancellable)
          if (!stopped) send('answer', { side, i: i ?? null })
          return i
        }
        return waitFor({ side, kind: 'i', count: answers.length, cancellable: !!cancellable, question })
      },
      async pickPoint (question, cancelLabel, o) {
        const side = o?.side ?? game.active
        if (side === mySide) {
          const q = await base.pickPoint(question, cancelLabel, o)
          const p = q ? { x: q.x, y: q.y } : null
          // (a click far off the table is not kept: the rules ask again, so it is not sent either)
          if (p && !isTablePoint(p)) return p
          if (!stopped) send('answer', { side, p })
          return p
        }
        return waitFor({ side, kind: 'p', question })
      }
    }
  }

  // ---- what the friend sent, in order ----
  function pump () {
    if (stopped || !hooks) return
    while (inbox.length) {
      if (stopped) return
      if (waiter) { waiter.take(inbox.shift()); continue }
      if (running || game.acting) return
      const item = inbox.shift()
      if (item.kind === 'moves') { strike('a saved battle\'s moves during the battle'); continue }
      if (item.kind !== 'action') { strike('an answer when no question was put to them'); continue }
      if (controllerOf(game) !== friendSide) { strike(`a move (${item.action?.type}) when it was not their turn`); continue }
      const bad = checkAction(item.action)
      if (bad) { strike(`a move that is not one: ${bad}`); continue }
      if (item.action.answers) { strike('a move with its answers already given'); continue }
      // (a Wizard's spells are chosen by its own player)
      if (item.action.type === 'setSpells' && game.units.find(u => u.id === item.action.unit)?.side !== friendSide) { strike('choosing spells for a Wizard that is not theirs'); continue }
      runRemote(item.action)
    }
  }
  function runRemote (action) {
    running++
    const done = v => { running--; if (stopped) return; kept(); try { hooks.afterRemote?.(action, v) } catch (e) { console.error(e) } hooks.changed?.(); pump() }
    const bad = e => { running--; fail(e, 'theirs') }
    let r
    try { r = act(game, action, routed(hooks.io?.() || {})) } catch (e) { bad(e); return }
    if (r && typeof r.then === 'function') r.then(done, bad)
    else done(r)
  }

  const ls = {
    mySide,
    friendSide,
    friendName,
    get stopped () { return stopped },
    get waitingForAnswer () { return !!waiter },
    get strikes () { return strikes },
    // (for the harnesses: what is queued and running)
    debug: () => ({ strikes, inbox: inbox.length, running, waiting: !!waiter, attached: !!hooks, acting: game.acting || 0, controller: controllerOf(game) }),
    // whether it is this player's moment (whatever is still being worked out)
    myControl: () => !stopped && controllerOf(game) === mySide,
    // whether this player may start an action now
    canAct: () => !stopped && !!hooks && !running && !game.acting && !waiter && !inbox.length && controllerOf(game) === mySide,
    // nothing being worked out or waiting
    idle: () => !running && !game.acting && !waiter && !inbox.length,
    attach (h) { hooks = h; pump() },
    // An action of this player's: refused ({ ok: false, busy: true, notYours: true }) when it is not their moment;
    // otherwise sent and worked out here, returning what act() returns (a promise for one that asks). An error stops
    // the battle (the friend is told) and is thrown on, for the screen.
    act (action, base) {
      if (stopped) return { ok: false, busy: true, notYours: true, reason: stopped }
      if (!ls.canAct()) {
        hooks?.notice?.(controllerOf(game) === mySide ? 'Wait — the last action is still being resolved.' : `Waiting for ${friendName}…`)
        return { ok: false, busy: true, notYours: true, reason: 'not your turn' }
      }
      const sent = JSON.parse(JSON.stringify(action))
      delete sent.answers
      const bad = checkAction(sent)
      if (bad) throw new Error(`this move cannot be sent: ${bad}`)
      send('action', { action: sent })
      if (stopped) return { ok: false, busy: true, notYours: true, reason: stopped }
      running++
      const done = v => { running--; if (!stopped) { kept(); hooks?.changed?.(); pump() } return v }
      const bad2 = e => { running--; fail(e, 'mine'); throw e }
      let r
      try { r = act(game, sent, routed(base)) } catch (e) { bad2(e) }
      if (r && typeof r.then === 'function') return r.then(done, bad2)
      return done(r)
    },
    // the screen's own reasons to stop (the connection closed, an error it caught): nothing more is played
    stop,
    // the host's End battle: the friend is told before the connection closes
    end () { if (!stopped) { if (mySide === 0) { try { channel.send('end', {}) } catch {} } stop('You ended the battle.') } },
    // an error the screen caught outside an action (its own roll-back hook)
    fail: e => fail(e, 'mine'),
    detach () { for (const off of offs) off(); hooks = null }
  }
  return ls
}
