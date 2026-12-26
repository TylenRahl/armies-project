// The lockstep of online play (ui/lockstep.js), in node: two copies of one battle, a host (side 0) and a guest
// (side 1), each with its own game and its own message channel (net/channel.js) over a fake pair of transports. Two
// scripted players play deployment and the first rounds: each acts only on its own copy, when it is in control; the
// questions are answered on the copy of the side they are put to (a charge reaction, a dispel: the other player's) and
// sent across. After every action the two boards must have the same fingerprint. A move sent out of turn is refused,
// and enough of them stop the battle.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from '../rules/defaultLists.js'
import { createGame, whoDeploys, deployable, deployUnit, onTable, unitsOf } from '../rules/game.js'
import { stateHash } from '../rules/actions.js'
import { canReserve } from '../rules/ambush.js'
import { checkMove, movementOf } from '../rules/movement.js'
import { canDeclareCharge, anyChargeTarget } from '../rules/charge.js'
import { canShoot, shootingTargets } from '../rules/shooting.js'
import { spellTargets } from '../rules/magic.js'
import { spellById } from '../data/wap/lores.js'
import { combatsToFight } from '../rules/combat.js'
import { distanceBetween, centre, isDead } from '../rules/units.js'
import { vanguardUnits } from '../rules/vanguard.js'
import { randomMovers } from '../rules/randomMovement.js'
import { createChannel } from '../net/channel.js'
import { createLockstep, controllerOf, MAX_STRIKES, resumeBatches, takeMoves, MAX_RESUME_MOVES } from './lockstep.js'
import { MAX_BATCH, MAX_MESSAGE } from '../net/messages.js'
import { replay } from '../rules/actions.js'

// two ends: what one sends arrives at the other a moment later, in order (as net/net.test.js fakes it)
function fakePair () {
  const ends = [0, 1].map(() => ({ onmessage: null, onclose: null, closed: false }))
  const make = (me, other) => ({
    listen (m, c) { me.onmessage = m; me.onclose = c },
    sendGame (text) { if (me.closed) throw new Error('closed'); setImmediate(() => !other.closed && other.onmessage?.('game', text)) },
    sendCursor (text) { if (me.closed) return false; setImmediate(() => !other.closed && other.onmessage?.('cursor', text)); return true },
    close () { if (me.closed) return; me.closed = true; setImmediate(() => { if (!other.closed) { other.closed = true; other.onclose?.('lost') } }) }
  })
  return [make(ends[0], ends[1]), make(ends[1], ends[0])]
}
const tick = () => new Promise(r => setImmediate(r))

// one player at one copy: answers each question put to its side with the next answer in turn (never Cancel)
function player (side, log) {
  let n = 0
  const answerFor = async (s, q, options) => {
    assert.equal(s, side, `a question for side ${s} was put to side ${side}'s screen: ${q}`)
    log.push({ side, q })
    const ok = options.map((o, i) => i).filter(i => !/^Cancel$/.test(options[i][0]))
    return options[ok[n++ % ok.length]][1]
  }
  const pickPoint = async () => null
  return { answerFor, pickPoint, notice: () => {} }
}

async function twoCopies (seed = 3) {
  const [ta, tb] = fakePair()
  // (a clock that moves on 40 ms at each look: the channel's rate limit, 50 messages a second, is never reached by
  // a script that plays far faster than people do)
  let t = 0
  const now = () => (t += 40)
  const hostCh = createChannel(ta, { role: 'host', name: 'Anna', now })
  const guestCh = createChannel(tb, { role: 'guest', name: 'Ben', now })
  await Promise.all([hostCh.ready, guestCh.ready])
  const setup = { lists: DEFAULT_LISTS, seed }
  const copies = [0, 1].map(side => {
    const game = createGame(JSON.parse(JSON.stringify(setup)))
    const asked = []
    const io = player(side, asked)
    const notices = []
    const stops = []
    const ls = createLockstep({ game, channel: side === 0 ? hostCh : guestCh, mySide: side, friendName: side === 0 ? 'Ben' : 'Anna' })
    ls.attach({ io: () => io, afterRemote: () => {}, changed: () => {}, waiting: () => {}, notice: t => notices.push(t), stopped: t => stops.push(t) })
    return { side, game, ls, io, asked, notices, stops }
  })
  // until both copies have worked out everything sent and the fingerprints have crossed
  const settle = async () => {
    for (let k = 0; k < 400; k++) {
      await tick()
      if (copies.every(c => c.ls.idle()) && copies[0].game.actions.length === copies[1].game.actions.length && k > 4) return
    }
    throw new Error(`the two copies did not settle: ${JSON.stringify(copies.map(c => [c.ls.idle(), c.game.acting, c.ls.waitingForAnswer, c.game.actions.length, c.stops, c.game.actions.at(-1)?.type]))}`)
  }
  return { copies, hostCh, guestCh, settle, ta, tb }
}

test('lockstep: host and guest play deployment and two rounds; each question is answered by its own side, the boards stay the same', async () => {
  const { copies, settle } = await twoCopies(3)
  const did = { charge: 0, cast: 0, move: 0, shoot: 0, fight: 0 }
  const tried = new Set()
  const at = g => `${g.round}:${g.active}:${g.sub}`
  for (let step = 0; step < 2000; step++) {
    const g0 = copies[0].game
    if (g0.phase === 'over' || g0.round > 2) break
    const side = controllerOf(g0)
    const me = copies[side]
    const g = me.game
    assert.ok(me.ls.canAct(), `side ${side} may act`)
    // (the other player may not)
    assert.equal(copies[1 - side].ls.canAct(), false)
    const a = nextAction(g, tried, at, did)
    await me.ls.act(a, me.io)
    await settle()
    for (const c of copies) assert.deepEqual(c.stops, [], `nothing stopped (${c.stops[0]})`)
    assert.equal(stateHash(copies[1].game), stateHash(copies[0].game), `the same board after move ${g0.actions.length} (${a.type})`)
  }
  assert.ok(copies[0].game.round >= 2, `reached round ${copies[0].game.round}`)
  assert.ok(did.charge > 0 && did.cast > 0, JSON.stringify(did))
  // the charge reaction and the dispel were asked of the player who did not act, on that player's own copy
  const reactions = copies.flatMap(c => c.asked.filter(x => /ANSWERS A CHARGE/.test(x.q)))
  const dispels = copies.flatMap(c => c.asked.filter(x => /dispel/i.test(x.q)))
  assert.ok(reactions.length, 'a charge reaction was asked')
  assert.ok(dispels.length, 'a dispel was asked')
  // (each question appears on one copy only: the one whose side answers it)
  for (const c of copies) for (const x of c.asked) assert.equal(x.side, c.side)
  assert.equal(copies[0].game.actions.length, copies[1].game.actions.length)
  assert.deepEqual(JSON.parse(JSON.stringify(copies[1].game.actions)), JSON.parse(JSON.stringify(copies[0].game.actions)), 'both keep the same actions, answers and all')
})

// the scripted player's next action, on its own copy `g` (as rules/actions.test.js playBattle plays)
function nextAction (g, tried, at, did) {
  if (g.phase === 'deploy') {
    const last = g.lastAction
    if (!g.actions.length && g.deploy.fixedFirst == null) return { type: 'deployRollOff' }
    if (last?.type === 'deployRollOff') return { type: 'deployFirst', side: last.result }
    if (g.vanguard) { const u = vanguardUnits(g, g.vanguard.turn)[0]; return { type: 'vanguardPass', unit: u.id } }
    if (last?.type === 'beginBattle' && last.result && (last.result.winner ?? last.result.chooser) != null) return { type: 'firstTurn', side: last.result.winner ?? last.result.chooser }
    const side = whoDeploys(g)
    if (side == null) return { type: 'beginBattle' }
    const u = deployable(g, side)[0]
    if (canReserve(u) && !tried.has('r' + u.id)) { tried.add('r' + u.id); return { type: 'reserve', unit: u.id } }
    const facing = side === 0 ? -Math.PI / 2 : Math.PI / 2
    for (let k = 0; k < 900; k++) {
      const pos = { x: 3 + (k % 66), y: (side === 0 ? 34 : 14) + (side === 0 ? 1 : -1) * Math.floor(k / 66) * 2.5 }
      if (deployUnit(g, u, { pos, facing, files: u.files, dry: true }).ok) return { type: 'deploy', unit: u.id, pos, facing, files: u.files, formation: u.formation }
    }
    throw new Error(`${u.name} could not be deployed`)
  }
  const mine = unitsOf(g, g.active).filter(u => u.placed && !u.status.removed && !isDead(u) && !u.status.joinedTo)
  const enemies = u => onTable(g).filter(o => o.side !== u.side)
  const nearest = (u, list) => list.slice().sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
  const once = (u, what) => { const k = `${at(g)}:${what}:${u.id}`; if (tried.has(k)) return false; tried.add(k); return true }
  if (g.sub === 'charges') {
    for (const u of mine) {
      if (u.status.engaged || u.status.fleeing || !anyChargeTarget(g, u) || !once(u, 'charge')) continue
      const t = nearest(u, enemies(u).filter(t => canDeclareCharge(g, u, t).ok))
      if (t && distanceBetween(u, t) <= movementOf(u) + 7) { did.charge++; return { type: 'declareCharge', unit: u.id, target: t.id } }
    }
  }
  if (g.sub === 'compulsory') {
    for (const u of randomMovers(g)) {
      if (!u.status.randomMove) return { type: 'rollRandomMove', unit: u.id }
      if (!u.status.randomMove.done) return { type: 'randomStay', unit: u.id }
    }
  }
  if (g.sub === 'remaining') {
    for (const u of mine) {
      if (u.status.moved || u.status.engaged || u.status.fleeing || u.status.charged || !once(u, 'move')) continue
      const t = nearest(u, enemies(u))
      if (!t) continue
      const c = centre(u); const tc = centre(t)
      let turn = Math.atan2(tc.y - c.y, tc.x - c.x) - u.facing
      turn = Math.max(-0.45, Math.min(0.45, Math.atan2(Math.sin(turn), Math.cos(turn))))
      for (let d = movementOf(u); d >= 0.5; d -= 0.5) {
        const plan = [...(Math.abs(turn) > 0.05 ? [{ type: 'wheel', angle: turn }] : []), { type: 'forward', d }]
        if (checkMove(g, u, plan).ok) { did.move++; return { type: 'move', unit: u.id, plan } }
      }
    }
  }
  if (g.sub === 'shoot' && did.cast < 2) {
    for (const u of unitsOf(g, g.active).filter(x => x.wizard?.spells?.length && x.placed && !x.status.removed)) {
      if (!once(u, 'cast')) continue
      const s = spellById(u.wizard.spells[0])
      const ts = spellTargets(g, u, s)
      if (ts.length) { did.cast++; return { type: 'cast', unit: u.id, spell: s.slug, target: ts[0].id } }
    }
  }
  if (g.sub === 'shoot') {
    for (const u of mine) {
      if (!canShoot(g, u).ok || !once(u, 'shoot')) continue
      const ts = shootingTargets(g, u)
      if (ts.length) { did.shoot++; return { type: 'shoot', unit: u.id, target: ts[0].unit.id } }
    }
  }
  if (g.sub === 'fight' && combatsToFight(g).length) { did.fight++; const c = combatsToFight(g)[0]; return { type: 'fight', index: 0, label: c.label } }
  return { type: 'advance' }
}

test('lockstep: a move from the guest out of turn is refused; enough of them stop the battle', async () => {
  const { copies, guestCh, settle } = await twoCopies(5)
  const host = copies[0]; const guest = copies[1]
  // the battle opens with the host's roll-off: the guest may not act
  assert.equal(controllerOf(host.game), 0)
  const r = guest.ls.act({ type: 'deployRollOff' }, guest.io)
  assert.equal(r.notYours, true)
  assert.equal(guest.game.actions.length, 0)
  // a changed copy of the game sends one anyway: refused on the host's copy, nothing done
  guestCh.send('action', { action: { type: 'deployRollOff' } })
  await settle()
  assert.equal(host.game.actions.length, 0)
  assert.equal(host.ls.strikes, 1)
  assert.equal(host.stops.length, 0)
  // an answer nobody asked for is refused too
  guestCh.send('answer', { side: 1, i: 0 })
  await settle()
  assert.equal(host.ls.strikes, 2)
  // the host still plays on
  await host.ls.act({ type: 'deployRollOff' }, host.io)
  await settle()
  assert.equal(stateHash(host.game), stateHash(guest.game))
  // an answer for the host's side, from the guest: refused, and that is the last straw
  guestCh.send('answer', { side: 0, i: 0 })
  await settle()
  assert.equal(host.ls.strikes, MAX_STRIKES)
  assert.match(host.stops[0] || '', /not theirs to make/)
  // the guest's copy is told (a 'stop' with reason 'strikes') and stops too
  assert.match(guest.stops[0] || '', /refused moves from this one/)
  // nothing more is played on the stopped copy
  assert.equal(host.ls.act({ type: 'note', text: 'x' }, host.io).notYours, true)
})

test('lockstep: the host ends the battle with an end message; the guest sees it ended; the guest cannot end it', async () => {
  const { copies, guestCh, tb, settle } = await twoCopies(11)
  const host = copies[0]; const guest = copies[1]
  await host.ls.act({ type: 'deployRollOff' }, host.io)
  await settle()
  // the guest's channel will not send an end; a changed copy's raw one is dropped by the host's channel
  assert.throws(() => guestCh.send('end', {}), /only the host/)
  tb.sendGame('{"t":"end"}')
  await settle()
  assert.deepEqual(host.stops, [])
  // the host's End battle: both stopped, the guest told who ended it
  host.ls.end()
  await settle()
  assert.deepEqual(host.stops, ['You ended the battle.'])
  assert.deepEqual(guest.stops, ['Anna ended the battle.'])
  // a guest's own end() (its screen has no End battle) stops only its own copy
  const two = await twoCopies(12)
  two.copies[1].ls.end()
  await two.settle()
  assert.deepEqual(two.copies[1].stops, ['You ended the battle.'])
  assert.deepEqual(two.copies[0].stops, [])
})

test('lockstep: an end that reaches the host past its channel is a strike, not the end', () => {
  // (the host's channel drops a guest's end before this, net/net.test.js; here is the lockstep's own check)
  const game = createGame({ lists: DEFAULT_LISTS, seed: 1 })
  const handlers = {}
  const channel = { on: (t, fn) => { handlers[t] = fn; return () => {} }, send: () => {} }
  const ls = createLockstep({ game, channel, mySide: 0, friendName: 'Ben' })
  const stops = []
  ls.attach({ io: () => ({}), stopped: t => stops.push(t), notice: () => {} })
  handlers.end({ t: 'end' })
  assert.deepEqual(stops, [])
  assert.equal(ls.strikes, 1)
  // on the guest's copy the same message ends the battle
  const ls2 = createLockstep({ game: createGame({ lists: DEFAULT_LISTS, seed: 1 }), channel, mySide: 1, friendName: 'Anna' })
  const stops2 = []
  ls2.attach({ io: () => ({}), stopped: t => stops2.push(t), notice: () => {} })
  handlers.end({ t: 'end' })
  assert.deepEqual(stops2, ['Anna ended the battle.'])
})

test('lockstep: an error on one copy stops both with a stop message (reason error)', async () => {
  const { copies, settle } = await twoCopies(13)
  const host = copies[0]; const guest = copies[1]
  await host.ls.act({ type: 'deployRollOff' }, host.io)
  await settle()
  host.ls.fail(new Error('a test fault'))
  await settle()
  assert.match(host.stops[0] || '', /Your move hit an error on your game \(a test fault\)/)
  assert.match(guest.stops[0] || '', /^Anna's game hit an error after move 1, so the battle is stopped/)
})

test('lockstep: a saved battle\'s moves during the battle are refused', async () => {
  const { copies, guestCh, settle } = await twoCopies(14)
  const host = copies[0]
  guestCh.send('moves', { actions: [{ type: 'deployRollOff' }] })
  await settle()
  assert.equal(host.game.actions.length, 0)
  assert.equal(host.ls.strikes, 1)
})

test('carrying on: a saved battle goes in batches of at most 200 moves under the message limit, and is taken only while it is received', async () => {
  // a battle played some way (the first copy of the first test's script, deployment and a little more)
  const { copies, settle } = await twoCopies(3)
  const did = { charge: 0, cast: 0, move: 0, shoot: 0, fight: 0 }
  const tried = new Set()
  const at = g => `${g.round}:${g.active}:${g.sub}`
  for (let step = 0; step < 400 && copies[0].game.actions.length < 60; step++) {
    const side = controllerOf(copies[0].game)
    const me = copies[side]
    await me.ls.act(nextAction(me.game, tried, at, did), me.io)
    await settle()
  }
  const saved = JSON.parse(JSON.stringify(copies[0].game.actions))
  assert.ok(saved.length >= 60, `${saved.length} moves`)
  // 1000 moves: the saved ones over and over (only the batching is looked at here)
  const many = Array.from({ length: 1000 }, (_, i) => saved[i % saved.length])
  const batches = resumeBatches(many)
  assert.ok(batches.length >= 5 && batches.length <= 20, `${batches.length} batches`)
  assert.deepEqual(batches.flat(), many)
  for (const b of batches) {
    assert.ok(b.length >= 1 && b.length <= MAX_BATCH)
    assert.ok(JSON.stringify({ t: 'moves', actions: b }).length < MAX_MESSAGE)
  }
  // long actions: fewer to a batch, still under the limit
  const long = Array.from({ length: 50 }, () => ({ type: 'note', kind: 'move', text: 'x'.repeat(3000) }))
  for (const b of resumeBatches(long)) assert.ok(JSON.stringify({ t: 'moves', actions: b }).length < MAX_MESSAGE)
  assert.throws(() => resumeBatches(Array.from({ length: MAX_RESUME_MOVES + 1 }, () => ({ type: 'advance' }))), /too many/)

  // the guest takes them only while receiving: after the resume and the setup, never more than the count
  const setup = copies[0].game.setup
  assert.match(takeMoves(null, batches[0]), /no battle is being carried on/)
  const carry = { count: saved.length, hash: stateHash(copies[0].game), setup: null, actions: [] }
  assert.match(takeMoves(carry, saved.slice(0, 10)), /before the battle's setup/)
  carry.setup = setup
  assert.match(takeMoves({ ...carry, count: MAX_RESUME_MOVES + 1, actions: [] }, saved.slice(0, 1)), /more than 20000/)
  assert.match(takeMoves(carry, Array.from({ length: MAX_BATCH + 1 }, () => ({ type: 'advance' }))), /more than 200/)
  assert.match(takeMoves(carry, [{ type: 'launchMissiles' }]), /not one/)
  assert.equal(carry.actions.length, 0)
  for (const b of resumeBatches(saved)) assert.equal(takeMoves(carry, b), null)
  assert.equal(carry.actions.length, saved.length)
  assert.match(takeMoves(carry, saved.slice(0, 1)), /more moves than the battle has/)
  // and the battle made again from them is the same battle
  const again = await replay(JSON.parse(JSON.stringify(setup)), carry.actions)
  assert.equal(stateHash(again), carry.hash)
})

test('lockstep: different boards after the same move stop the battle on both copies', async () => {
  const { copies, settle } = await twoCopies(7)
  // the guest's copy is changed behind the lockstep's back (a different game build would do the same)
  copies[1].game.units[0].status.someFlag = true
  await copies[0].ls.act({ type: 'deployRollOff' }, copies[0].io)
  await settle()
  for (const c of copies) assert.match(c.stops[0] || '', /Your games no longer match \(after move 1\)/)
})

test('lockstep: in the Vanguard moves and the roll-off choices only the side whose move it is may act (TylenRahl, 2026-12-07: "the other player cannot choose for you")', async () => {
  const { copies, settle } = await twoCopies(7)
  const host = copies[0]; const guest = copies[1]
  // the Vanguard moves: it is the guest's (side 1) turn on both copies
  for (const c of copies) { c.game.phase = 'deploy'; c.game.vanguard = { turn: 1, order: [1, 0] } }
  assert.equal(controllerOf(host.game), 1)
  const u = vanguardUnits(host.game, 0)[0] || host.game.units.find(x => x.side === 0)
  const r = host.ls.act({ type: 'vanguardPass', unit: u.id }, host.io)
  assert.equal(r.notYours, true, 'the host may not make the guest\'s Vanguard move')
  assert.equal(host.game.actions.length, 0)
  // the roll-off choices: the winner (side 1 here) chooses who deploys first / who goes first; the other may not
  for (const c of copies) { c.game.vanguard = null; c.game.lastAction = { type: 'deployRollOff', result: 1 } }
  assert.equal(controllerOf(host.game), 1)
  assert.equal(host.ls.act({ type: 'deployFirst', side: 0 }, host.io).notYours, true, 'the loser may not choose who deploys first')
  for (const c of copies) c.game.lastAction = { type: 'beginBattle', result: { winner: 1 } }
  assert.equal(controllerOf(host.game), 1)
  assert.equal(host.ls.act({ type: 'firstTurn', side: 0 }, host.io).notYours, true, 'the loser may not choose who goes first')
  await settle()
  assert.equal(guest.stops.length + host.stops.length, 0)
})
