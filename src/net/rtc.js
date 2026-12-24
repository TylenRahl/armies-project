// The connection between the two players' browsers: one WebRTC peer connection with two data channels, made by
// swapping two codes by hand (net/codes.js) — no server of any kind. The connection is made with NO ICE servers
// (iceServers: []): no STUN server to learn a public address, no TURN server to relay through. So the browsers can
// only reach each other over the local network or a private network such as Tailscale, and nobody outside ever sees
// the players or their game. The data is encrypted end to end by the browsers (DTLS); the safety words
// (net/words.js) let the players check that nobody in the middle swapped a code. Once connected, the path the
// browser chose is checked too (routeProblem, from pc.getStats()): both ends must be the computers themselves on a
// private network address, never a relay or an address learned from an outside server; anything else is closed
// (reason 'protocol').
//
//   host:  const h = createHostPeer();  const invite = await h.createInvite()   → give the invite code to the friend
//   guest: const g = createGuestPeer(); const reply = await g.acceptInvite(invite) → give the reply code back
//   host:  await h.acceptReply(reply)   → connected;   guest: await g.connected
//   both:  peer.words (the eight safety words), peer.transport (for net/channel.js), peer.close()
//
// Two channels, both agreed beforehand ("negotiated", ids 0 and 1), so neither side can open any other:
//   'game'   ordered and reliable: actions, answers, hellos, the dice seed, fingerprints
//   'cursor' unordered, never resent (maxRetransmits 0): the live pointer, where a lost one does not matter
// ONE PEER ONLY: a host's invite answers one reply; a guest's peer takes one invite; a channel the other side tries
// to open is closed at once; once connected nothing more is accepted, and close() tears everything down. A code is
// worked on by one call at a time (the state is set to busy before anything is awaited), and an invite or reply is
// used up only once the browser has taken it (setRemoteDescription): a damaged or changed code that the browser
// refuses leaves the invite as it was, so the right code can still be pasted.
//
// Used by net/channel.js (connectHost, connectGuest). Needs a browser (RTCPeerConnection) to connect; the pure parts
// are in net/codes.js and net/words.js, and routeProblem below, tested in node (net/net.test.js, which also drives
// this file over a stand-in RTCPeerConnection).

import { makeCode, readCode, checkInvite, checkReply, minimiseSdp, withAddress, checkOwnAddress, safetyWords, newSessionId, isCandidateAddress } from './codes.js'

// The player's own Tailscale address, entered once and kept in this browser (why it is needed: net/codes.js,
// withAddress). Checked again whenever it is read, so a stored value that is not a Tailscale address is ignored.
export const ADDRESS_KEY = 'wap-net-address'
export function loadAddress () {
  let text = null
  try { text = localStorage.getItem(ADDRESS_KEY) } catch {}
  const r = checkOwnAddress(text)
  return r.ok ? r.address : null
}
// Keep `text` as this player's address ('' forgets it): { ok: true, address } or { ok: false, reason }.
export function saveAddress (text) {
  if (typeof text === 'string' && text.trim() === '') {
    try { localStorage.removeItem(ADDRESS_KEY) } catch {}
    return { ok: true, address: null }
  }
  const r = checkOwnAddress(text)
  if (!r.ok) return r
  try { localStorage.setItem(ADDRESS_KEY, r.address) } catch { return { ok: false, reason: 'This browser would not keep the address (private window?).' } }
  return r
}
// a browser's description as it goes into a code: cut down, with copies on the player's own address
const codeSdp = sdp => withAddress(minimiseSdp(sdp), loadAddress())

export const GATHER_MS = 5000
export const CONNECT_MS = 30000
// the cursor channel is skipped when this much is waiting to go (a slow link: positions would only arrive stale)
const CURSOR_BACKLOG = 16 * 1024
const EARLY_MAX = 100

// the invites this page has answered (single use; a page that is reloaded forgets, but the host's own check —
// one reply per invite — still holds), and those being answered just now
const answeredInvites = new Set()
const answeringInvites = new Set()

// THE PATH. What is wrong with the path a connected peer connection uses (a sentence), or null. `stats`: the
// reports of pc.getStats() (anything iterable of report objects, or a Map of them). The selected candidate pair is
// the transport's selectedCandidatePairId (or, where a browser does not give that, the pair marked selected, or a
// nominated pair that succeeded). Its remote candidate must be 'host' or 'prflx' (the friend's computer itself, as
// it was listed or as it was seen arriving) and its local one must not be 'relay' or 'srflx' (a server between, or
// an address learned from a server); each address, where the browser shows it, must be one a code may carry
// (net/codes.js isCandidateAddress: a private network).
export function routeProblem (stats) {
  const reports = [...(stats instanceof Map || typeof stats?.values === 'function' ? stats.values() : stats || [])]
  const byId = new Map(reports.map(r => [r.id, r]))
  const transport = reports.find(r => r.type === 'transport' && r.selectedCandidatePairId)
  const pair = (transport && byId.get(transport.selectedCandidatePairId)) ||
    reports.find(r => r.type === 'candidate-pair' && r.selected === true) ||
    reports.find(r => r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded')
  if (!pair) return 'the connection\'s path could not be read'
  const local = byId.get(pair.localCandidateId)
  const remote = byId.get(pair.remoteCandidateId)
  if (!local || !remote) return 'the connection\'s path could not be read'
  if (remote.candidateType !== 'host' && remote.candidateType !== 'prflx') return `the friend's end of the connection is a ${remote.candidateType || 'unknown'} address, not their computer`
  if (local.candidateType !== 'host' && local.candidateType !== 'prflx') return `this end of the connection is a ${local.candidateType || 'unknown'} address, not this computer`
  for (const [c, whose] of [[remote, 'the friend\'s'], [local, 'this']]) {
    const address = c.address ?? c.ip
    if (address && !isCandidateAddress(address)) return `${whose} end of the connection is at an address outside a private network`
  }
  return null
}
const ROUTE_TRIES = 20

function newConnection () {
  if (typeof RTCPeerConnection === 'undefined') throw new Error('This browser cannot make a direct connection (no WebRTC).')
  const pc = new RTCPeerConnection({ iceServers: [], iceCandidatePoolSize: 0 })
  // (belt and braces: a browser that filled in servers of its own would break the promise above)
  if ((pc.getConfiguration().iceServers || []).length) { pc.close(); throw new Error('The connection would use an outside server: refused.') }
  const game = pc.createDataChannel('game', { negotiated: true, id: 0, ordered: true })
  const cursor = pc.createDataChannel('cursor', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 })
  // (only the two channels above: anything the other side opens is shut)
  pc.ondatachannel = e => { try { e.channel.close() } catch {} }
  return { pc, game, cursor }
}

// wait until the browser has found all its addresses (or GATHER_MS, then take what it has)
function gathered (pc, ms = GATHER_MS) {
  return new Promise(resolve => {
    if (pc.iceGatheringState === 'complete') return resolve()
    const done = () => { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', check); resolve() }
    const check = () => { if (pc.iceGatheringState === 'complete') done() }
    const timer = setTimeout(done, ms)
    pc.addEventListener('icegatheringstatechange', check)
  })
}

// Shared by both sides: the connection, its channels, the transport handed to net/channel.js, and closing.
function makePeer () {
  const peer = {
    state: 'new', // 'new' | 'busy' (a code being read) | 'waiting' (codes being swapped) | 'waiting-open' (the host, reply taken) | 'open' | 'closed'
    words: null,
    conn: null,
    transport: null,
    closeReason: null,
    close (reason = 'closed') {
      if (peer.state === 'closed') return
      peer.state = 'closed'
      peer.closeReason = reason
      const c = peer.conn
      if (c) {
        for (const ch of [c.game, c.cursor]) { ch.onmessage = ch.onclose = ch.onopen = null; try { ch.close() } catch {} }
        c.pc.onconnectionstatechange = c.pc.ondatachannel = null
        try { c.pc.close() } catch {}
      }
      const t = peer.transport
      if (t?.onclose) { const f = t.onclose; t.onclose = null; try { f(reason) } catch (e) { console.error(e) } }
    }
  }
  peer.start = () => {
    const c = peer.conn = newConnection()
    c.pc.onconnectionstatechange = () => { if (c.pc.connectionState === 'failed' || c.pc.connectionState === 'closed') peer.close('lost') }
    // the transport: text out on either channel; listen(onmessage(channel, text), onclose(reason)) for what comes in.
    // What arrives before anyone listens (the friend's hello can come a moment before this side has seen its own
    // channels open) is kept, up to EARLY_MAX messages, and handed over when listen is called.
    const early = []
    peer.transport = {
      onmessage: null,
      onclose: null,
      listen (onmessage, onclose) {
        peer.transport.onmessage = onmessage
        peer.transport.onclose = onclose
        for (const [name, data] of early.splice(0)) if (peer.state !== 'closed') onmessage(name, data)
      },
      sendGame (text) { if (peer.state === 'open' && c.game.readyState === 'open') c.game.send(text); else throw new Error('not connected') },
      sendCursor (text) { if (peer.state === 'open' && c.cursor.readyState === 'open' && c.cursor.bufferedAmount < CURSOR_BACKLOG) { c.cursor.send(text); return true } return false },
      close: reason => peer.close(reason)
    }
    for (const [name, ch] of [['game', c.game], ['cursor', c.cursor]]) {
      ch.onmessage = e => {
        if (peer.state === 'closed') return
        if (peer.transport.onmessage) return peer.transport.onmessage(name, e.data)
        if (early.length >= EARLY_MAX) return peer.close('flood')
        early.push([name, e.data])
      }
      ch.onclose = () => peer.close('lost')
    }
    return c
  }
  // resolves once both channels are open (CONNECT_MS at most) and the path is a direct one (routeProblem)
  peer.opened = () => new Promise((resolve, reject) => {
    const c = peer.conn
    const isOpen = () => c.game.readyState === 'open' && c.cursor.readyState === 'open'
    const timer = setTimeout(() => { clearInterval(poll); peer.close('timeout'); reject(new Error('Could not reach your friend\'s computer. Are you both on the same network (the same Wi-Fi, or Tailscale)?')) }, CONNECT_MS)
    const poll = setInterval(() => {
      if (peer.state === 'closed') { clearTimeout(timer); clearInterval(poll); reject(new Error('The connection closed before it opened.')) }
      else if (isOpen()) { clearTimeout(timer); clearInterval(poll); checkRoute(c.pc).then(() => { peer.state = 'open'; resolve() }, reject) }
    }, 50)
  })
  // (the selected pair can take a moment to show in the stats: a few tries, then it is refused)
  async function checkRoute (pc) {
    let bad = null
    for (let k = 0; k < ROUTE_TRIES; k++) {
      if (peer.state === 'closed') throw new Error('The connection closed before it opened.')
      try { bad = routeProblem(await pc.getStats()) } catch { bad = 'the connection\'s path could not be read' }
      if (!bad || !/could not be read/.test(bad)) break
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    if (!bad) return
    peer.close('protocol')
    throw new Error(`The connection was closed: ${bad}. Online play connects the two computers directly, on the same network or Tailscale, and nothing else.`)
  }
  // back to how it was before an invite was taken (a guest whose browser refused the invite): a new try may follow
  peer.reset = () => {
    const c = peer.conn
    if (c) {
      for (const ch of [c.game, c.cursor]) { ch.onmessage = ch.onclose = ch.onopen = null; try { ch.close() } catch {} }
      c.pc.onconnectionstatechange = c.pc.ondatachannel = null
      try { c.pc.close() } catch {}
    }
    peer.conn = null
    peer.transport = null
    if (peer.state !== 'closed') peer.state = 'new'
  }
  return peer
}

// The host's side: makes the invite, takes the one reply to it.
export function createHostPeer ({ now = Date.now } = {}) {
  const peer = makePeer()
  let session = null
  let localSdp = null
  peer.createInvite = async () => {
    if (peer.state !== 'new') throw new Error('This connection has made its invite already.')
    peer.state = 'waiting'
    const { pc } = peer.start()
    await pc.setLocalDescription(await pc.createOffer())
    await gathered(pc)
    localSdp = codeSdp(pc.localDescription.sdp)
    if (!localSdp.includes('a=candidate:')) { peer.close('no address'); throw new Error('No network address was found to connect on.') }
    session = { sid: newSessionId(), at: now(), used: false }
    return makeCode({ kind: 'invite', sid: session.sid, at: session.at, sdp: localSdp })
  }
  peer.acceptReply = async text => {
    if (peer.state !== 'waiting') throw new Error(peer.state === 'new' ? 'Make an invite first.' : peer.state === 'busy' ? 'A reply code is being read already.' : 'This invite has been answered already.')
    // (busy before anything is awaited: a second call meanwhile is refused above)
    peer.state = 'busy'
    const back = e => { if (peer.state === 'busy') peer.state = 'waiting'; throw e }
    let r
    try {
      r = await readCode(text, 'reply')
      if (!r.ok) throw new Error(r.reason)
      const bad = checkReply(r, session, now())
      if (bad) throw new Error(bad)
      if (peer.state !== 'busy') throw new Error('The connection was closed.')
      await peer.conn.pc.setRemoteDescription({ type: 'answer', sdp: r.sdp })
      if (peer.state !== 'busy') throw new Error('The connection was closed.')
    } catch (e) { back(e) }
    // (single use from here on, once the browser has taken it: a second reply, even a good one, is refused)
    session.used = true
    peer.state = 'waiting-open'
    peer.words = await safetyWords(localSdp, r.sdp, session.sid)
    await peer.opened()
  }
  return peer
}

// The guest's side: takes one invite, makes the reply, then waits to be connected (peer.connected).
export function createGuestPeer ({ now = Date.now } = {}) {
  const peer = makePeer()
  let connected = null
  peer.acceptInvite = async text => {
    if (peer.state !== 'new') throw new Error(peer.state === 'busy' ? 'An invite code is being read already.' : 'This connection has taken an invite already.')
    // (busy before anything is awaited: a second call meanwhile is refused above)
    peer.state = 'busy'
    let r = null
    let pc
    let holding = false
    try {
      r = await readCode(text, 'invite')
      if (!r.ok) throw new Error(r.reason)
      const bad = checkInvite(r, now(), answeredInvites)
      if (bad) throw new Error(bad)
      if (answeringInvites.has(r.sid)) throw new Error('That invite is being answered already.')
      if (peer.state !== 'busy') throw new Error('The connection was closed.')
      answeringInvites.add(r.sid)
      holding = true
      pc = peer.start().pc
      await pc.setRemoteDescription({ type: 'offer', sdp: r.sdp })
      if (peer.state !== 'busy') throw new Error('The connection was closed.')
    } catch (e) {
      // (a code the browser would not take does not use the invite up: this peer may take another code)
      if (holding) answeringInvites.delete(r.sid)
      peer.reset()
      throw e
    }
    answeringInvites.delete(r.sid)
    answeredInvites.add(r.sid)
    peer.state = 'waiting'
    await pc.setLocalDescription(await pc.createAnswer())
    await gathered(pc)
    const localSdp = codeSdp(pc.localDescription.sdp)
    if (!localSdp.includes('a=candidate:')) { peer.close('no address'); throw new Error('No network address was found to connect on.') }
    peer.words = await safetyWords(r.sdp, localSdp, r.sid)
    connected = peer.opened()
    connected.catch(() => {})
    return makeCode({ kind: 'reply', sid: r.sid, at: now(), sdp: localSdp })
  }
  Object.defineProperty(peer, 'connected', { get: () => connected || Promise.reject(new Error('Take an invite first.')) })
  return peer
}
