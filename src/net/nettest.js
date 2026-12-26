// A test hook for the connection layer, for the headless two-tab check (no game screens use it). Loaded only when
// the page is opened with ?nettest=1 (main.js), never from the menu, and only in a development build or one built
// with VITE_NETTEST=1: the ordinary build leaves it out. It puts window.__net on the page: a harness
// in one tab makes an invite, passes it to a second tab, passes the reply back, and checks what each side sees.
// It shows the state and the safety words on the page as text (textContent) — never anything received as HTML.

import { connectHost, connectGuest, createChannel } from './channel.js'
import { loadAddress, saveAddress } from './rtc.js'
import { VERSION } from '../rules/savedBattle.js'

const box = document.createElement('pre')
box.id = 'nettest'
box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;background:#000c;color:#fff;padding:8px;font:14px monospace;white-space:pre-wrap;max-width:60vw'
document.body.appendChild(box)
// the player's own Tailscale address (net/codes.js withAddress), to try the Tailscale copies by hand
const form = document.createElement('form')
form.style.cssText = 'position:fixed;right:8px;top:8px;z-index:99;background:#000c;color:#fff;padding:8px;font:14px monospace'
const label = document.createElement('label')
label.textContent = 'Your Tailscale address '
const field = document.createElement('input')
field.id = 'nettest-address'
field.placeholder = '100.x.y.z'
field.value = loadAddress() || ''
const saveButton = document.createElement('button')
saveButton.textContent = 'Keep'
label.append(field)
form.append(label, saveButton)
form.onsubmit = e => { e.preventDefault(); const r = saveAddress(field.value); show(r.ok ? `address: ${r.address || 'none'}` : `address refused: ${r.reason}`) }
document.body.appendChild(form)
const lines = []
const show = text => { lines.push(text); box.textContent = lines.slice(-20).join('\n') }

let side = null // connectHost / connectGuest result
let ch = null
const received = []
const closes = []
const watch = c => {
  ch = c
  for (const t of ['action', 'answer', 'cursor', 'hash', 'setup', 'resume']) c.on(t, m => { received.push(m); if (t !== 'cursor') show(`received ${t}`) })
  c.onClose(info => { closes.push(info); show(`closed: ${info.message}`) })
  show(`connected to ${c.peer.name} (version ${c.peer.version}); safety words: ${c.words.join(' ')}`)
}
const fail = e => ({ error: String(e?.message || e) })

window.__net = {
  version: VERSION,
  // host: an invite code. `ageMs` makes it as if made that long ago (the stale invite check)
  async hostInvite ({ name = 'Host', version, ageMs = 0 } = {}) {
    ch = null
    side = connectHost({ name, version, now: () => Date.now() - ageMs })
    try { const code = await side.createInvite(); show(`invite made (${code.length} characters)`); return { code } } catch (e) { return fail(e) }
  },
  // host: take the reply; resolves when the hellos are done (or with the error sentence)
  async hostAccept (reply) {
    try { const c = await side.acceptReply(reply); watch(c); return { words: c.words, peer: c.peer } } catch (e) { show(`refused: ${e.message}`); return { ...fail(e), words: side?.words || null } }
  },
  // the same host taking a reply a second time (single use)
  async hostAcceptAgain (reply) {
    try { await side.peer.acceptReply(reply); return { error: null } } catch (e) { return fail(e) }
  },
  // guest: the reply code for an invite
  async guestAccept (code, { name = 'Guest', version } = {}) {
    ch = null
    side = connectGuest({ name, version })
    try { const reply = await side.acceptInvite(code); show(`reply made; safety words: ${side.words.join(' ')}`); return { reply, words: side.words } } catch (e) { show(`refused: ${e.message}`); return fail(e) }
  },
  // guest: wait to be connected
  async guestConnected () {
    try { const c = await side.connected(); watch(c); return { words: c.words, peer: c.peer } } catch (e) { show(`refused: ${e.message}`); return fail(e) }
  },
  // a fresh guest trying an invite this page has used already
  async guestAgain (code) {
    try { await connectGuest({ name: 'Again' }).acceptInvite(code); return { error: null } } catch (e) { return fail(e) }
  },
  send (type, fields) { try { return { sent: ch.send(type, fields) } } catch (e) { return fail(e) } },
  // text sent as it is, past the channel's own checks: what a changed copy of the game could send
  sendRaw (channel, text) { const t = side.peer.transport; return channel === 'cursor' ? t.sendCursor(text) : t.sendGame(text) },
  async seed () { try { return { seed: await ch.agreeSeed() } } catch (e) { return fail(e) } },
  state () { return { status: ch?.status || side?.peer.state || 'none', stats: ch?.stats || null, closes, received, words: ch?.words || side?.words || null, page: box.textContent } },
  // what the connection runs over: the servers it was given (none) and the kinds of the two ends' addresses
  async iceInfo () {
    const pc = side?.peer.conn?.pc
    if (!pc) return null
    const stats = [...(await pc.getStats()).values()]
    const pair = stats.find(s => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded')
    const cand = id => stats.find(s => s.id === id)
    const l = cand(pair?.localCandidateId)
    const r = cand(pair?.remoteCandidateId)
    return { iceServers: pc.getConfiguration().iceServers.length, local: l?.candidateType, remote: r?.candidateType, localAddress: `${l?.address}:${l?.port}`, remoteAddress: `${r?.address}:${r?.port}`, game: side.peer.conn.game.ordered, cursorRetransmits: side.peer.conn.cursor.maxRetransmits, cursorOrdered: side.peer.conn.cursor.ordered }
  },
  // keep (or with '' forget) this player's Tailscale address, as the field does
  setAddress (text) { const r = saveAddress(text); if (r.ok) field.value = r.address || ''; return r },
  address: () => loadAddress(),
  // the largest message the data channel will carry (from the friend's max-message-size)
  sctpMax: () => side?.peer.conn?.pc.sctp?.maxMessageSize ?? null,
  close () { if (ch) ch.close(); else side?.close() },
  createChannel
}
show(`net test page, version ${VERSION}`)
