// The message layer of online play, on top of the connection (net/rtc.js): what the game screens will use to talk to
// the friend's copy of the game. Every message goes out and comes in as JSON { t: type, ...fields } (the types and
// their checks: net/messages.js).
//
//   const host = connectHost({ name })              const guest = connectGuest({ name })
//   const invite = await host.createInvite()        const reply = await guest.acceptInvite(invite)
//   const ch = await host.acceptReply(reply)        const ch = await guest.connected()
//   ch.words → the eight safety words, the same on both screens
//   ch.peer  → { name, version } of the friend (show the name with textContent only)
//   ch.send('action', { action })  ch.on('action', m => ...)  ch.onClose(info => ...)  ch.status  ch.close()
//   const seed = await ch.agreeSeed()  → the same fair dice seed on both sides (net/seed.js); if the friend has not
//                                         finished it within SEED_MS, the connection is closed (reason 'seed')
//
// SAFETY. Everything received is untrusted and goes through, in order: the size cap (MAX_MESSAGE; MAX_SETUP for a
// setup), a rate limit per channel (RATE: extras dropped; a flood that goes on, or one far over the limit, closes
// the connection), JSON read with prototype keys refused, and the check of its type (net/messages.js). A message
// that fails is dropped and counted, and too many bad ones (MAX_BAD) close the connection. The first message each way must be hello, with the
// same game version on both sides; if the versions differ, both sides close with the sentence the screen shows.
// What this side sends is checked the same way first, so it never sends what the other side would refuse. A setup
// longer than MAX_MESSAGE goes as 'part' messages, one after another on the game channel; the pieces are joined (to
// MAX_SETUP characters at most, in order, nothing else between them) and the whole must be a setup, checked again.
//
// status: 'connecting' (until both hellos) | 'open' | 'closed'. Close info, to handlers of onClose:
//   { reason, message }  reason one of 'version', 'left' (the friend said bye), 'lost' (the connection dropped),
//   'flood', 'bad' (too many bad messages), 'protocol' (a message out of turn, or the connection's path was not a
//   direct one: net/rtc.js), 'seed' (a dice seed reveal that did not match its commit, a commit that was a copy of
//   ours, or a seed not finished in time), 'local' (this side closed).
// An 'end' (the host ended the battle) is only taken from the host: the host's channel drops one from the guest, and
// the guest's channel will not send one.
//
// Used by the online screens (step 6, to come) and the test page hook (net/nettest.js). createChannel takes any
// transport with the shape net/rtc.js makes, so the tests (net/net.test.js) run it in node over a fake pair.

import { VERSION } from '../rules/savedBattle.js'
import { readMessage, checkMessage, channelOf, maxLengthOf, MAX_MESSAGE, MAX_SETUP, PART_SIZE } from './messages.js'
import { makeSecret, commitFor, checkReveal, seedFrom } from './seed.js'
import { createHostPeer, createGuestPeer } from './rtc.js'

// messages per second allowed in, on each channel
export const RATE = { game: 50, cursor: 30 }
// seconds in a row over the limit, or a single second this many times over it, before the connection is closed
const FLOOD_SECONDS = 3
const FLOOD_TIMES = 4
export const MAX_BAD = 20
// how long the friend has to finish the dice seed once this side has asked for it (agreeSeed)
export const SEED_MS = 20000
// types only this file sends (send() refuses them)
const INTERNAL = new Set(['hello', 'commit', 'reveal', 'bye', 'part'])

export const versionMismatch = (theirs, ours) => `Your friend has version ${theirs}, you have ${ours} — both need the same version`

// A counter for one channel: allow(t) says whether one more message may pass at time t (ms), and whether the flood
// has gone on long enough to close.
export function rateLimiter (perSecond) {
  let windowStart = -Infinity
  let count = 0
  let overRun = 0
  return {
    // 'ok' | 'drop' | 'close'
    take (t) {
      if (t - windowStart >= 1000) {
        overRun = count > perSecond ? overRun + 1 : 0
        if (t - windowStart >= 2000) overRun = 0
        windowStart = t
        count = 0
      }
      count++
      if (count <= perSecond) return 'ok'
      if (count > perSecond * FLOOD_TIMES || overRun + 1 >= FLOOD_SECONDS) return 'close'
      return 'drop'
    }
  }
}

// The message layer over `transport` ({ sendGame, sendCursor, listen, close }, net/rtc.js). `role` 'host' or
// 'guest' (who is which in the dice seed), `name` this player's name, `version` this copy's (the game's own unless a
// test says otherwise), `now` a clock (tests).
export function createChannel (transport, { role, name, version = VERSION, words = null, now = Date.now, seedMs = SEED_MS } = {}) {
  if (role !== 'host' && role !== 'guest') throw new Error('a channel is the host\'s or the guest\'s')
  const handlers = new Map()
  const closers = new Set()
  const limits = { game: rateLimiter(RATE.game), cursor: rateLimiter(RATE.cursor) }
  let readyResolve, readyReject
  const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject })
  ready.catch(() => {})

  const ch = {
    status: 'connecting',
    role,
    words,
    peer: null,
    closeInfo: null,
    stats: { received: 0, dropped: 0, bad: 0, lastBad: null },
    // resolves when both hellos are in (rejects with the close info's message if it closes first)
    ready,
    on (type, fn) {
      if (!handlers.has(type)) handlers.set(type, new Set())
      handlers.get(type).add(fn)
      return () => handlers.get(type)?.delete(fn)
    },
    onClose (fn) { closers.add(fn); return () => closers.delete(fn) },
    // Send a message of `type` with `fields`. Throws when it is not a message the other side would accept; for the
    // cursor, returns false when it was not sent (too many this second, or a slow link) — just send the next one.
    send (type, fields = {}) {
      if (INTERNAL.has(type)) throw new Error(`${type} messages are sent by the channel itself`)
      if (ch.status !== 'open') throw new Error('not connected')
      if (type === 'end' && role !== 'host') throw new Error('only the host ends the battle')
      return out(type, fields)
    },
    agreeSeed,
    close (reason = 'local', message = 'You left the game.') {
      if (ch.status === 'closed') return
      if (reason === 'local' || reason === 'version') { try { transport.sendGame(JSON.stringify({ t: 'bye', reason })) } catch {} }
      finish(reason, message)
    }
  }
  const sentThisSecond = { cursor: rateLimiter(RATE.cursor) }

  function out (type, fields) {
    // (the type first, then the fields: the other side's length check looks at how a long message starts,
    // net/messages.js readMessage; a field named t is overwritten in place)
    const msg = { t: type, ...fields }
    msg.t = type
    const channel = channelOf(type)
    const bad = checkMessage(msg, channel || 'game')
    if (bad) throw new Error(`not sent: ${bad}`)
    const text = JSON.stringify(msg)
    if (text.length > maxLengthOf(type)) throw new Error('not sent: the message is too long')
    if (channel === 'cursor') return sentThisSecond.cursor.take(now()) === 'ok' && transport.sendCursor(text) !== false
    // (a long setup goes in pieces: a browser's data channel carries at most 256 KB in one message)
    if (text.length > MAX_MESSAGE) {
      const of = Math.ceil(text.length / PART_SIZE)
      for (let n = 0; n < of; n++) transport.sendGame(JSON.stringify({ t: 'part', n, of, d: text.slice(n * PART_SIZE, (n + 1) * PART_SIZE) }))
      return true
    }
    transport.sendGame(text)
    return true
  }

  function finish (reason, message) {
    if (ch.status === 'closed') return
    ch.status = 'closed'
    ch.closeInfo = { reason, message }
    readyReject(new Error(message))
    if (round?.reject) round.reject(new Error(message))
    if (round?.timer) clearTimeout(round.timer)
    round = null
    try { transport.close(reason) } catch {}
    for (const fn of closers) { try { fn(ch.closeInfo) } catch (e) { console.error(e) } }
    handlers.clear()
    closers.clear()
  }

  function dropBad (reason) {
    ch.stats.bad++
    ch.stats.lastBad = reason
    if (ch.stats.bad > MAX_BAD) finish('bad', 'Your friend\'s game sent too many messages that are not right, so the connection was closed.')
  }

  function emit (type, msg) {
    for (const fn of [...(handlers.get(type) || [])]) { try { fn(msg) } catch (e) { console.error(e) } }
  }

  function receive (channel, data) {
    if (ch.status === 'closed') return
    if (channel !== 'game' && channel !== 'cursor') return
    const rate = limits[channel].take(now())
    if (rate === 'close') return finish('flood', 'Your friend\'s game sent far too many messages, so the connection was closed.')
    if (rate === 'drop') { ch.stats.dropped++; return }
    take(channel, data, false)
  }

  // the pieces of a long message so far ({ of, pieces, length }), or null
  let partial = null
  function takePart (msg) {
    if (msg.n === 0) {
      if (partial) dropBad('a long message started before the last one was finished')
      partial = { of: msg.of, pieces: [], length: 0 }
    } else if (!partial || msg.n !== partial.pieces.length || msg.of !== partial.of) {
      partial = null
      return dropBad('a piece of a long message out of order')
    }
    partial.pieces.push(msg.d)
    partial.length += msg.d.length
    if (partial.length > MAX_SETUP) { partial = null; return dropBad(`a long message over ${MAX_SETUP} characters`) }
    if (partial.pieces.length < partial.of) return
    const text = partial.pieces.join('')
    partial = null
    take('game', text, true)
  }

  // a message's text, checked and acted on. `joined`: put together from pieces (then it must be a setup)
  function take (channel, data, joined) {
    const r = readMessage(data, channel)
    if (!r.ok) return dropBad(r.reason)
    const msg = r.msg
    if (joined && msg.t !== 'setup') return dropBad('a long message that is not a setup')
    ch.stats.received++
    if (!ch.peer) {
      // the first message must be hello (a pointer that races ahead of it is simply ignored)
      if (msg.t === 'cursor') return
      if (msg.t !== 'hello') return finish('protocol', 'Your friend\'s game did not start by saying hello, so the connection was closed.')
      if (msg.version !== version) {
        ch.peer = { name: msg.name, version: msg.version }
        return ch.close('version', versionMismatch(msg.version, version))
      }
      ch.peer = { name: msg.name, version: msg.version }
      ch.status = 'open'
      readyResolve(ch)
      return emit('hello', msg)
    }
    if (msg.t === 'hello') return dropBad('a second hello')
    if (msg.t === 'part') return takePart(msg)
    // (while a long message is coming in pieces, nothing else is sent in between)
    if (partial && channel === 'game') { partial = null; dropBad('a long message broken off') }
    if (msg.t === 'bye') return finish('left', msg.reason === 'version' ? 'Your friend\'s game has another version, so the connection was closed.' : 'Your friend left the game.')
    if (msg.t === 'end' && role === 'host') return dropBad('an end from the guest (only the host ends the battle)')
    if (msg.t === 'commit' || msg.t === 'reveal') { seedWork = seedWork.then(() => seedMessage(msg)).catch(e => console.error(e)); return }
    emit(msg.t, msg)
  }

  // ---- the dice seed (commit and reveal, net/seed.js) ----
  // One round at a time: { secret, commit (ours), theirCommit, theirSecret, revealed, timer, promise, resolve, reject }.
  // A round starts when this side calls agreeSeed or the friend's commit arrives, whichever is first; our secret is
  // sent only once we hold the friend's commit, and the round ends when the friend's secret matches its commit.
  let round = null
  let seedWork = Promise.resolve()
  const newRound = () => {
    const r = { secret: null, commit: null, theirCommit: null, theirSecret: null, revealed: false, timer: null }
    r.promise = new Promise((resolve, reject) => { r.resolve = resolve; r.reject = reject })
    r.promise.catch(() => {})
    return r
  }
  function seedFail () {
    finish('seed', 'Your friend\'s dice seed did not match what it promised, so the connection was closed.')
  }
  // (a friend's commit that is our own sent back: they would then "reveal" our secret, and the seed would be
  // theirs to know in advance)
  function seedEcho () {
    finish('seed', 'Your friend\'s game sent back this game\'s own dice seed promise, so the connection was closed.')
  }
  async function seedStep () {
    const r = round
    if (!r || !r.secret) return
    if (r.theirCommit && !r.revealed) { r.revealed = true; out('reveal', { secret: r.secret }) }
    if (r.revealed && r.theirSecret) {
      const seed = role === 'host' ? await seedFrom(r.secret, r.theirSecret) : await seedFrom(r.theirSecret, r.secret)
      if (round === r) round = null
      clearTimeout(r.timer)
      r.resolve(seed)
    }
  }
  async function seedMessage (msg) {
    if (ch.status === 'closed') return
    if (msg.t === 'commit') {
      if (!round) round = newRound()
      if (round.theirCommit) return finish('protocol', 'Your friend\'s game sent two dice seed promises at once, so the connection was closed.')
      if (round.commit && msg.hash === round.commit) return seedEcho()
      round.theirCommit = msg.hash
    } else {
      if (!round?.theirCommit || round.theirSecret) return finish('protocol', 'Your friend\'s game showed a dice seed it had not promised, so the connection was closed.')
      if (!(await checkReveal(msg.secret, round.theirCommit))) return seedFail()
      round.theirSecret = msg.secret
    }
    await seedStep()
  }
  // The fair dice seed: resolves with the same whole number on both sides once both have called it.
  function agreeSeed () {
    if (ch.status !== 'open') return Promise.reject(new Error('not connected'))
    if (!round) round = newRound()
    const r = round
    if (!r.secret) {
      r.secret = makeSecret()
      r.timer = setTimeout(() => {
        if (round === r && ch.status !== 'closed') finish('seed', 'Your friend did not finish the dice set-up in time, so the connection was closed.')
      }, seedMs)
      seedWork = seedWork.then(async () => {
        r.commit = await commitFor(r.secret)
        if (ch.status === 'closed') return
        if (r.theirCommit === r.commit) return seedEcho()
        out('commit', { hash: r.commit })
        if (round === r) await seedStep()
      }).catch(e => { console.error(e); r.reject(e) })
    }
    return r.promise
  }

  // (hello goes out before anything is read: the friend's hello may be waiting already, and a version mismatch
  // found in it sends bye, which must come after our hello for the friend to see the versions too)
  out('hello', { version, name })
  transport.listen(receive, reason => finish(reason === 'local' ? 'local' : 'lost', 'The connection to your friend was lost.'))
  return ch
}

// The host's side, start to finish: createInvite() → the code to send; acceptReply(code) → the open channel (after
// the hellos; rejects with a sentence for the screen, e.g. the version one). `name`: this player's name.
export function connectHost ({ name, version, now } = {}) {
  const peer = createHostPeer({ now })
  return {
    peer,
    get words () { return peer.words },
    createInvite: () => peer.createInvite(),
    async acceptReply (code) {
      await peer.acceptReply(code)
      const ch = createChannel(peer.transport, { role: 'host', name, version, words: peer.words, now })
      return ch.ready
    },
    close: () => peer.close('local')
  }
}

// The guest's side: acceptInvite(code) → the reply code to send back (and the safety words, words); connected() →
// the open channel once the host has taken the reply.
export function connectGuest ({ name, version, now } = {}) {
  const peer = createGuestPeer({ now })
  return {
    peer,
    get words () { return peer.words },
    acceptInvite: code => peer.acceptInvite(code),
    async connected () {
      await peer.connected
      const ch = createChannel(peer.transport, { role: 'guest', name, version, words: peer.words, now })
      return ch.ready
    },
    close: () => peer.close('local')
  }
}
