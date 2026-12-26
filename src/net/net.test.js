// Tests of the connection layer's pure parts in node (no WebRTC here): the invite and reply codes (net/codes.js),
// the safety words (net/words.js), the message checks (net/messages.js), the dice seed's commit and reveal
// (net/seed.js), and the message layer (net/channel.js) run over a fake pair of transports. The real two-browser
// connection is checked by the headless two-tab harness instead.

import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCode, readCode, checkInvite, checkReply, minimiseSdp, checkSdp, fingerprintOf, safetyWords, deflate, toBase64Url, PREFIX, MAX_CODE, INVITE_LIFE, newSessionId, withAddress, checkOwnAddress, isCandidateAddress, MAX_CANDIDATES } from './codes.js'
import { wordsFor, WORDS, WORD_COUNT } from './words.js'
import { checkMessage, readMessage, MAX_MESSAGE, MAX_SETUP, PART_SIZE, MAX_PARTS, MAX_BATCH } from './messages.js'
import { makeSecret, commitFor, checkReveal, seedFrom } from './seed.js'
import { createChannel, versionMismatch, RATE, MAX_BAD } from './channel.js'
import { createHostPeer, createGuestPeer, routeProblem } from './rtc.js'
import { VERSION } from '../rules/savedBattle.js'
import { DEFAULT_LISTS } from '../rules/defaultLists.js'

// a description as Chrome writes one for a data channel, with the extras a code leaves out
const fp = n => 'sha-256 ' + Array.from({ length: 32 }, (_, i) => ((i * 7 + n) % 256).toString(16).padStart(2, '0').toUpperCase()).join(':')
const chromeSdp = ({ setup = 'actpass', fingerprint = fp(1), candidates = 2 } = {}) => [
  'v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed', 'a=msid-semantic: WMS',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  ...Array.from({ length: candidates }, (_, i) => `a=candidate:${1000 + i} 1 udp 2113937151 0b1c2d3e-4f50-4617-8899-aabbccddeef${i}.local 5${i}123 typ host generation 0 network-cost 999`),
  'a=candidate:3 1 tcp 1518280447 192.168.1.20 9 typ host tcptype active generation 0',
  'a=ice-ufrag:AbCd', 'a=ice-pwd:abcdefghijklmnopqrstuvwx', 'a=ice-options:trickle', `a=fingerprint:${fingerprint}`, `a=setup:${setup}`,
  'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''
].join('\r\n')

// a code made by hand from any JSON text (to make the bad ones a changed copy could send)
const rawCode = async text => PREFIX + toBase64Url(await deflate(new TextEncoder().encode(text)))

test('minimiseSdp keeps the lines a data channel needs and passes its own check', () => {
  const s = minimiseSdp(chromeSdp())
  assert.ok(!s.includes('extmap') && !s.includes('msid') && !s.includes('trickle') && !s.includes('tcp') && !s.includes('generation'))
  assert.equal((s.match(/a=candidate:/g) || []).length, 2)
  assert.equal(checkSdp(s, ['actpass']), null)
  assert.equal(fingerprintOf(s), fp(1))
})

test('an invite and a reply code round-trip', async () => {
  const sid = newSessionId()
  const sdp = minimiseSdp(chromeSdp())
  const code = await makeCode({ kind: 'invite', sid, at: 1000, sdp })
  assert.ok(code.startsWith('WAP1-') && /^WAP1-[A-Za-z0-9_-]+$/.test(code) && code.length < 1200)
  const r = await readCode(code, 'invite')
  assert.deepEqual(r, { ok: true, kind: 'invite', sid, at: 1000, sdp })
  // spaces and line breaks from copying are ignored
  assert.equal((await readCode(code.slice(0, 20) + '\n ' + code.slice(20), 'invite')).ok, true)
  const reply = await makeCode({ kind: 'reply', sid, at: 2000, sdp: minimiseSdp(chromeSdp({ setup: 'active', fingerprint: fp(2) })) })
  const rr = await readCode(reply, 'reply')
  assert.equal(rr.ok, true)
  assert.equal(rr.sid, sid)
  // an invite where a reply is wanted, and the other way round
  assert.equal((await readCode(code, 'reply')).ok, false)
  assert.equal((await readCode(reply, 'invite')).ok, false)
})

test('a changed, damaged, oversize or strange code is refused', async () => {
  const sid = newSessionId()
  const sdp = minimiseSdp(chromeSdp())
  const code = await makeCode({ kind: 'invite', sid, at: 1000, sdp })
  const no = async (text, why) => { const r = await readCode(text, 'invite'); assert.equal(r.ok, false, why); assert.equal(typeof r.reason, 'string') }
  await no('WAP2-' + code.slice(5), 'another prefix')
  await no(code.slice(5), 'no prefix')
  await no(code.slice(0, 40) + '!' + code.slice(41), 'a letter base64url does not have')
  await no(code.slice(0, code.length - 30), 'cut short')
  await no(code.slice(0, 30) + (code[30] === 'A' ? 'B' : 'A') + code.slice(31), 'one letter changed')
  await no(PREFIX + 'A'.repeat(MAX_CODE), 'longer than 16 KB')
  await no(123, 'not text')
  // a small code that would unpack to a megabyte
  await no(await rawCode(JSON.stringify({ k: 'i', s: sid, at: 1, sdp: 'v=0\r\n' + 'x'.repeat(1 << 20) })), 'a deflate bomb')
  const good = { k: 'i', s: sid, at: 1000, sdp }
  await no(await rawCode(JSON.stringify({ ...good, extra: 1 })), 'an extra field')
  await no(await rawCode(JSON.stringify(good).replace('{', '{"__proto__":{"x":1},')), 'a __proto__ key')
  await no(await rawCode(JSON.stringify({ ...good, s: 'abc' })), 'a bad session id')
  await no(await rawCode(JSON.stringify({ ...good, at: 1.5 })), 'a bad time')
  await no(await rawCode('not json'), 'not JSON')
  // an SDP with a relay (a server) candidate, a line of another type, no fingerprint, two fingerprints
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp.replace('typ host', 'typ relay raddr 1.2.3.4 rport 5') })), 'a relay candidate')
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp + 'a=tls-id:abc\r\n' })), 'an unexpected line')
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp.replace(/a=fingerprint:.*\r\n/, '') })), 'no fingerprint')
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp + `a=fingerprint:${fp(9)}\r\n` })), 'two fingerprints')
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp.replace(/a=candidate:.*\r\n/g, '') })), 'no address')
  await no(await rawCode(JSON.stringify({ ...good, sdp: sdp.replace('a=setup:actpass', 'a=setup:active') })), 'an answer\'s setup in an invite')
})

test('an invite expires after 15 minutes and is single use; a reply must be for this host\'s invite', () => {
  const now = 10 * INVITE_LIFE
  const inv = { sid: 'a'.repeat(32), at: now - 60000 }
  assert.equal(checkInvite(inv, now), null)
  assert.match(checkInvite({ ...inv, at: now - INVITE_LIFE - 1 }, now), /15 minutes old/)
  assert.match(checkInvite({ ...inv, at: now + 6 * 60000 }, now), /future/)
  assert.match(checkInvite(inv, now, new Set([inv.sid])), /used already/)
  const session = { sid: inv.sid, at: now - 60000, used: false }
  assert.equal(checkReply({ sid: inv.sid, at: now }, session, now), null)
  assert.match(checkReply({ sid: 'b'.repeat(32), at: now }, session, now), /another invite/)
  assert.match(checkReply({ sid: inv.sid, at: now }, { ...session, used: true }, now), /answered already/)
  assert.match(checkReply({ sid: inv.sid, at: now }, { ...session, at: now - INVITE_LIFE - 1 }, now), /15 minutes old/)
  assert.match(checkReply({ sid: inv.sid, at: now }, null, now), /invite first/)
})

test('safety words: eight of 256 different words (64 bits), bound to the session; the same for both sides; different for different fingerprints or sessions', async () => {
  assert.equal(WORDS.length, 256)
  assert.equal(new Set(WORDS).size, 256)
  assert.ok(WORDS.every(w => /^[a-z]{3,8}$/.test(w)))
  assert.equal(WORD_COUNT, 8)
  const sid = 'a1'.repeat(16)
  const a = await wordsFor(fp(1), fp(2), sid)
  assert.equal(a.length, 8)
  assert.ok(a.every(w => WORDS.includes(w)))
  assert.deepEqual(await wordsFor(fp(2), fp(1), sid), a)
  assert.notDeepEqual(await wordsFor(fp(1), fp(3), sid), a)
  assert.notDeepEqual(await wordsFor(fp(4), fp(2), sid), a)
  // the same fingerprints in another session: other words (work against one invite is no use against the next)
  const b = await wordsFor(fp(1), fp(2), 'b2'.repeat(16))
  assert.notDeepEqual(b, a)
  // the eight are the first eight bytes of SHA-256 over the session id and the sorted fingerprints
  const { createHash } = await import('node:crypto')
  const h = createHash('sha256').update(`WAP safety words v2\n${sid}\n${[fp(1), fp(2)].map(f => f.toUpperCase()).sort().join('\n')}`).digest()
  assert.deepEqual(a, [...h.subarray(0, 8)].map(x => WORDS[x]))
  // no session id, or a malformed one: refused
  await assert.rejects(wordsFor(fp(1), fp(2)), /session id/)
  await assert.rejects(wordsFor(fp(1), fp(2), 'xyz'), /session id/)
  // from the descriptions, as host and guest each work them out
  const inv = minimiseSdp(chromeSdp({ fingerprint: fp(1) }))
  const rep = minimiseSdp(chromeSdp({ setup: 'active', fingerprint: fp(2) }))
  assert.deepEqual(await safetyWords(inv, rep, sid), a)
  assert.deepEqual(await safetyWords(rep, inv, sid), a)
})

// ---- the player's own (Tailscale) address ----
const candidatesOf = sdp => sdp.split('\r\n').filter(l => l.startsWith('a=candidate:'))
const sdpWith = lines => minimiseSdp(chromeSdp({ candidates: 0 }).replace('a=ice-ufrag:', lines.map(l => l + '\r\n').join('') + 'a=ice-ufrag:'))

test('own address: only a Tailscale address is taken, written the standard way', () => {
  assert.deepEqual(checkOwnAddress('100.74.5.53'), { ok: true, address: '100.74.5.53' })
  assert.deepEqual(checkOwnAddress(' 100.127.255.255\n'), { ok: true, address: '100.127.255.255' })
  assert.deepEqual(checkOwnAddress('FD7A:115C:A1E0:0:0:0:0:5'), { ok: true, address: 'fd7a:115c:a1e0::5' })
  assert.deepEqual(checkOwnAddress('fd7a:115c:a1e0:ab12:4843:cd96:6258:b240'), { ok: true, address: 'fd7a:115c:a1e0:ab12:4843:cd96:6258:b240' })
  for (const bad of ['', 'localhost', '127.0.0.1', '192.168.0.196', '10.0.0.1', '8.8.8.8', '100.63.255.255', '100.128.0.1', '100.074.5.53',
    '100.74.5', '100.74.5.53.1', '100.74.5.256', '100.74.5.53/32', '100.74.5.53:41641', 'fd7a:115c:a1e1::1', 'fd00::1', 'fe80::1', '2001:db8::1',
    'fd7a:115c:a1e0::1::2', 'fd7a:115c:a1e0:1:2:3:4:5:6', 'fd7a:115c:a1e0::1%eth0', '::ffff:100.74.5.53', '<b>100.74.5.53</b>', null, 123]) {
    const r = checkOwnAddress(bad)
    assert.equal(r.ok, false, String(bad))
    assert.equal(typeof r.reason, 'string')
  }
})

test('candidate addresses: names, private and Tailscale addresses pass; public and loopback are refused', () => {
  for (const a of ['0b1c2d3e-4f50-4617-8899-aabbccddeef0.local', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.0.196', '100.64.0.1',
    '100.74.5.53', 'fd7a:115c:a1e0::1', 'fe80::1c2:3ff:fe4:5', 'fd12:3456::1']) assert.equal(isCandidateAddress(a), true, a)
  for (const a of ['8.8.8.8', '172.32.0.1', '192.169.0.1', '100.128.0.1', '127.0.0.1', '0.0.0.0', '169.254.1.1', '2001:db8::1',
    '2a00:1450:4009::200e', '::1', 'example.local', 'host.example.com']) assert.equal(isCandidateAddress(a), false, a)
})

test('withAddress: a .local candidate gets a copy on the Tailscale address; the code passes readCode', async () => {
  const sdp = minimiseSdp(chromeSdp({ candidates: 2 }))
  const out = withAddress(sdp, '100.74.5.53')
  const c = candidatesOf(out)
  assert.equal(c.length, 4)
  // each original, then its copy: same port and component, a foundation of its own, a lower priority
  assert.equal(c[0], 'a=candidate:1000 1 udp 2113937151 0b1c2d3e-4f50-4617-8899-aabbccddeef0.local 50123 typ host')
  assert.equal(c[1], `a=candidate:w1000 1 udp ${2113937151 - 256} 100.74.5.53 50123 typ host`)
  assert.equal(c[3], `a=candidate:w1001 1 udp ${2113937151 - 256} 100.74.5.53 51123 typ host`)
  assert.equal(checkSdp(out, ['actpass']), null)
  const r = await readCode(await makeCode({ kind: 'invite', sid: newSessionId(), at: 1, sdp: out }), 'invite')
  assert.equal(r.ok, true, r.reason)
  assert.equal(r.sdp, out)
  // no address: unchanged; an IPv6 Tailscale address
  assert.equal(withAddress(sdp, null), sdp)
  assert.match(withAddress(sdp, 'fd7a:115c:a1e0::5'), /a=candidate:w1000 1 udp \d+ fd7a:115c:a1e0::5 50123 typ host/)
})

test('withAddress: private addresses of the same kind are copied; the address itself and other kinds are not', () => {
  const sdp = sdpWith([
    'a=candidate:1 1 udp 2122260223 192.168.0.196 40001 typ host',
    'a=candidate:2 1 udp 2122194687 100.74.5.53 40002 typ host',
    'a=candidate:3 1 udp 2122131711 fd12:3456::1 40003 typ host'
  ])
  const c = candidatesOf(withAddress(sdp, '100.74.5.53'))
  assert.deepEqual(c.map(l => l.split(' ').slice(4, 6).join(':')), ['192.168.0.196:40001', '100.74.5.53:40001', '100.74.5.53:40002', 'fd12:3456::1:40003'])
})

test('a public, loopback, srflx or relay candidate is left out of a code and refused in one; the cap holds', async () => {
  // minimiseSdp drops a public host candidate (and anything not "typ host"), keeping the private one
  const mixed = sdpWith([
    'a=candidate:1 1 udp 2122260223 192.168.0.196 40001 typ host',
    'a=candidate:2 1 udp 2122260223 8.8.8.8 40002 typ host',
    'a=candidate:3 1 udp 2122260223 2a00:1450:4009::200e 40003 typ host',
    'a=candidate:4 1 udp 2122260223 127.0.0.1 40004 typ host',
    'a=candidate:5 1 udp 1686052607 81.2.69.160 40005 typ srflx raddr 192.168.0.196 rport 40001',
    'a=candidate:6 1 udp 41885439 81.2.69.161 3478 typ relay raddr 81.2.69.160 rport 40005'
  ])
  assert.deepEqual(candidatesOf(mixed), ['a=candidate:1 1 udp 2122260223 192.168.0.196 40001 typ host'])
  // a code that carries one anyway (a changed copy of the game) is refused whole
  const good = { k: 'i', s: newSessionId(), at: 1000, sdp: mixed }
  const no = async (sdp, why) => { const r = await readCode(await rawCode(JSON.stringify({ ...good, sdp })), 'invite'); assert.equal(r.ok, false, why) }
  assert.equal((await readCode(await rawCode(JSON.stringify(good)), 'invite')).ok, true)
  const swap = line => mixed.replace(/a=candidate:.*\r\n/, line + '\r\n')
  await no(swap('a=candidate:2 1 udp 2122260223 8.8.8.8 40002 typ host'), 'a public IPv4')
  await no(swap('a=candidate:2 1 udp 2122260223 2a00:1450:4009::200e 40002 typ host'), 'a public IPv6')
  await no(swap('a=candidate:2 1 udp 2122260223 127.0.0.1 40002 typ host'), 'loopback')
  await no(swap('a=candidate:5 1 udp 1686052607 81.2.69.160 40005 typ srflx raddr 192.168.0.196 rport 40001'), 'srflx')
  await no(swap('a=candidate:5 1 udp 1686052607 192.168.0.196 40005 typ srflx'), 'srflx on a private address')
  await no(swap('a=candidate:6 1 udp 41885439 10.0.0.1 3478 typ relay'), 'relay')
  // 24 from the browser, 24 copies: 48 is the most a code may carry
  const full = withAddress(sdpWith(Array.from({ length: 30 }, (_, i) => `a=candidate:${i} 1 udp 2113937151 0b1c2d3e-4f50-4617-8899-aabbccdd${String(i).padStart(4, '0')}.local ${40000 + i} typ host`)), '100.74.5.53')
  assert.equal(candidatesOf(full).length, MAX_CANDIDATES)
  assert.equal(checkSdp(full, ['actpass']), null)
  await no(full.replace('a=ice-ufrag:', 'a=candidate:9 1 udp 1 10.0.0.9 9 typ host\r\na=ice-ufrag:'), 'a 49th candidate')
})

test('message checks: good messages pass', () => {
  const good = [
    [{ t: 'hello', version: '0.1.0', name: 'TylenRahl' }],
    [{ t: 'hello', version: '0.1.0', name: 'Zoë the Bold!' }],
    [{ t: 'commit', hash: 'ab'.repeat(32) }],
    [{ t: 'reveal', secret: 'cd'.repeat(16) }],
    [{ t: 'setup', setup: { lists: DEFAULT_LISTS, seed: 12345 } }],
    [{ t: 'action', action: { type: 'note', kind: 'move', text: 'Not there' } }],
    [{ t: 'answer', side: 1, i: 2 }],
    [{ t: 'answer', side: 0, i: null }],
    [{ t: 'answer', side: 0, p: { x: 10, y: 20 } }],
    [{ t: 'hash', n: 12, h: '0a1b2c3d' }],
    [{ t: 'resume', count: 40, hash: 'deadbeef' }],
    [{ t: 'moves', actions: [{ type: 'advance' }, { type: 'note', kind: 'move', text: 'x' }] }],
    [{ t: 'moves', actions: Array.from({ length: MAX_BATCH }, () => ({ type: 'advance' })) }],
    [{ t: 'end' }],
    [{ t: 'stop', n: 12, reason: 'error' }],
    [{ t: 'stop', n: 0, reason: 'mismatch' }],
    [{ t: 'stop', n: 3, reason: 'strikes' }],
    [{ t: 'bye', reason: 'left' }],
    [{ t: 'cursor', x: -9.5, y: 57 }, 'cursor']
  ]
  for (const [m, c] of good) assert.equal(checkMessage(m, c), null, JSON.stringify(m).slice(0, 80))
  assert.equal(readMessage(JSON.stringify({ t: 'cursor', x: 1, y: 2 }), 'cursor').ok, true)
})

test('message checks: bad messages are refused', () => {
  const bad = [
    [{ t: 'chat', text: 'hi' }, 'game', 'no chat'],
    [{ t: 'nope' }, 'game', 'unknown type'],
    [{ t: 'hello', version: '0.1.0', name: 'x'.repeat(25) }, 'game', 'long name'],
    [{ t: 'hello', version: '0.1.0', name: '' }, 'game', 'empty name'],
    [{ t: 'hello', version: '0.1.0', name: '<img src=x>' }, 'game', 'markup in a name'],
    [{ t: 'hello', version: '0.1.0', name: 'a‮b' }, 'game', 'a direction-changing character'],
    [{ t: 'hello', version: '0.1.0', name: 'a\nb' }, 'game', 'a line break'],
    [{ t: 'hello', version: '0.1.0', name: 'ok', admin: true }, 'game', 'an extra field'],
    [{ t: 'action', action: { type: 'launchMissiles' } }, 'game', 'bad action type'],
    [{ t: 'action', action: { type: 'note', evil: 1 } }, 'game', 'bad action field'],
    [{ t: 'setup', setup: { lists: [] } }, 'game', 'bad setup'],
    [{ t: 'answer', side: 2, i: 0 }, 'game', 'bad side'],
    [{ t: 'answer', side: 0, i: 0, p: null }, 'game', 'both i and p'],
    [{ t: 'answer', side: 0, p: { x: 500, y: 0 } }, 'game', 'a point off the table'],
    [{ t: 'hash', n: 1, h: 'xyz' }, 'game', 'bad hash'],
    [{ t: 'commit', hash: 'ab' }, 'game', 'short commit'],
    [{ t: 'moves', actions: [] }, 'game', 'no moves'],
    [{ t: 'moves', actions: Array.from({ length: MAX_BATCH + 1 }, () => ({ type: 'advance' })) }, 'game', 'too many moves'],
    [{ t: 'moves', actions: [{ type: 'advance' }, { type: 'launchMissiles' }] }, 'game', 'a bad move in a batch'],
    [{ t: 'moves', actions: { 0: { type: 'advance' } } }, 'game', 'moves not an array'],
    [{ t: 'end', why: 'x' }, 'game', 'an end with a field'],
    [{ t: 'stop', n: 1, reason: 'bored' }, 'game', 'a stop with a reason of no known kind'],
    [{ t: 'stop', n: -1, reason: 'error' }, 'game', 'a stop with a bad n'],
    [{ t: 'stop', n: 1 }, 'game', 'a stop without its reason'],
    [{ t: 'stop', n: 1, reason: '<b>error</b>' }, 'game', 'markup as a stop reason'],
    [{ t: 'cursor', x: NaN, y: 0 }, 'cursor', 'NaN cursor'],
    [{ t: 'cursor', x: Infinity, y: 0 }, 'cursor', 'infinite cursor'],
    [{ t: 'cursor', x: 83, y: 0 }, 'cursor', 'cursor beyond 10" off the table'],
    [{ t: 'cursor', x: 1, y: 1 }, 'game', 'cursor on the game channel'],
    [{ t: 'action', action: { type: 'note' } }, 'cursor', 'an action on the cursor channel'],
    [[], 'game', 'an array'],
    [null, 'game', 'null']
  ]
  for (const [m, c, why] of bad) assert.notEqual(checkMessage(m, c), null, why)
  const no = (text, c, why) => assert.equal(readMessage(text, c).ok, false, why)
  no(JSON.stringify({ t: 'bye', reason: 'x'.repeat(MAX_MESSAGE) }), 'game', 'oversize')
  no('{"t":"bye","reason":"x","__proto__":{"admin":true}}', 'game', '__proto__')
  no('{"t":"action","action":{"type":"note","constructor":{"x":1}}}', 'game', 'constructor')
  no('{"t":"cursor","x":NaN,"y":0}', 'cursor', 'NaN is not JSON')
  no('not json', 'game', 'not JSON')
  no(42, 'game', 'not text')
})

test('a setup may be up to 512 KB (a large custom map); other messages 64 KB; nothing larger', () => {
  // a map of many features with many corners, as a large custom map is
  const feature = n => ({ kind: 'wood', at: { x: 10, y: 10 }, size: 6, poly: Array.from({ length: 200 }, (_, i) => ({ x: 10 + (i * 0.123456789 + n) % 30, y: 10 + (i * 0.987654321) % 30 })) })
  const setupText = features => JSON.stringify({ t: 'setup', setup: { lists: DEFAULT_LISTS, seed: 1, mapData: { name: 'Big', features: Array.from({ length: features }, (_, n) => feature(n)) } } })
  const big = setupText(40)
  assert.ok(big.length > MAX_MESSAGE * 2 && big.length <= MAX_SETUP, `${big.length}`)
  const r = readMessage(big, 'game')
  assert.equal(r.ok, true, r.reason)
  // over 512 KB: refused
  const huge = setupText(120)
  assert.ok(huge.length > MAX_SETUP)
  assert.equal(readMessage(huge, 'game').ok, false)
  // another type over 64 KB is refused, even under 512 KB
  const longBye = JSON.stringify({ t: 'bye', reason: 'x' }).replace('"t"', `"pad":"${'y'.repeat(MAX_MESSAGE)}","t"`)
  assert.match(readMessage(longBye, 'game').reason, /longer than 65536/)
  const longAction = JSON.stringify({ t: 'action', action: { type: 'note', text: 'z'.repeat(MAX_MESSAGE) } })
  assert.match(readMessage(longAction, 'game').reason, /longer than 65536/)
  // a setup's type is read from the message itself, not from where "setup" appears in the text
  const fakeSetup = JSON.stringify({ x: '"t":"setup"', t: 'bye', reason: 'q'.repeat(MAX_MESSAGE) })
  assert.equal(readMessage(fakeSetup, 'game').ok, false)
  // a text that starts as a setup but is something else is still refused once read
  const notSetup = '{"t":"setup","setup":{"lists":[]},"pad":"' + 'p'.repeat(MAX_MESSAGE) + '"}'
  assert.equal(readMessage(notSetup, 'game').ok, false)
})

test('readMessage: text over 64 KB is refused before it is read as JSON, unless it starts as a setup or a piece', () => {
  // (not JSON at all: refused for its length, without being read — the reason says so)
  assert.match(readMessage('x'.repeat(MAX_MESSAGE + 1), 'game').reason, /longer than 65536/)
  assert.match(readMessage('[' + '1,'.repeat(MAX_MESSAGE) + '1]', 'game').reason, /longer than 65536/)
  // a setup written with its fields first (not how this game writes one) is refused for its length too
  const setup = { lists: DEFAULT_LISTS, seed: 1, mapData: { name: 'Pad', features: [] } }
  const padded = s => ({ ...s, mapData: { ...s.mapData, name: 'Pad' }, lists: s.lists })
  const fieldsFirst = JSON.stringify({ setup: padded(setup), t: 'setup' }).replace('"t":"setup"', '"t":"setup","x":"' + 'z'.repeat(MAX_MESSAGE) + '"')
  assert.match(readMessage(fieldsFirst, 'game').reason, /longer than 65536/)
  // at 64 KB or under, nothing changes: read and checked as before
  assert.equal(readMessage(JSON.stringify({ bye: 1, t: 'bye', reason: 'x' }).replace('"bye":1,', ''), 'game').ok, true)
  // over the setup maximum, even starting as a setup: refused
  assert.match(readMessage('{"t":"setup"' + ' '.repeat(MAX_SETUP), 'game').reason, /longer than 524288/)
  assert.match(readMessage('{"t":"part"' + ' '.repeat(MAX_SETUP), 'game').reason, /longer than 524288/)
})

test('commit and reveal: a matching reveal passes, a different one is refused, the seed is a safe whole number', async () => {
  const a = makeSecret()
  const b = makeSecret()
  assert.match(a, /^[0-9a-f]{32}$/)
  assert.notEqual(a, b)
  const ca = await commitFor(a)
  assert.match(ca, /^[0-9a-f]{64}$/)
  assert.equal(await checkReveal(a, ca), true)
  assert.equal(await checkReveal(b, ca), false)
  assert.equal(await checkReveal('zz', ca), false)
  const s = await seedFrom(a, b)
  assert.ok(Number.isSafeInteger(s) && s >= 0 && s < 2 ** 48)
  assert.equal(await seedFrom(a, b), s)
  assert.notEqual(await seedFrom(b, a), s)
})

// ---- the message layer over a fake pair of transports ----
// Two ends: what one sends arrives at the other a moment later (in order, as the game channel does).
function fakePair () {
  const ends = [0, 1].map(() => ({ onmessage: null, onclose: null, closed: false, sent: [] }))
  const make = (me, other) => ({
    listen (m, c) { me.onmessage = m; me.onclose = c },
    sendGame (text) { if (me.closed) throw new Error('closed'); me.sent.push(text); setImmediate(() => !other.closed && other.onmessage?.('game', text)) },
    sendCursor (text) { if (me.closed) return false; setImmediate(() => !other.closed && other.onmessage?.('cursor', text)); return true },
    close () {
      if (me.closed) return
      me.closed = true
      setImmediate(() => { if (!other.closed) { other.closed = true; other.onclose?.('lost') } })
    },
    end: me
  })
  return [make(ends[0], ends[1]), make(ends[1], ends[0])]
}
const tick = () => new Promise(r => setImmediate(r))
async function openPair (opts = {}) {
  const [ta, tb] = fakePair()
  const host = createChannel(ta, { role: 'host', name: 'Anna', ...opts.host })
  const guest = createChannel(tb, { role: 'guest', name: 'Ben', ...opts.guest })
  return { host, guest, ta, tb }
}

test('channel: hello both ways, then messages are delivered', async () => {
  const { host, guest } = await openPair()
  await Promise.all([host.ready, guest.ready])
  assert.equal(host.status, 'open')
  assert.deepEqual(host.peer, { name: 'Ben', version: VERSION })
  assert.deepEqual(guest.peer, { name: 'Anna', version: VERSION })
  const got = []
  guest.on('action', m => got.push(m.action))
  guest.on('cursor', m => got.push([m.x, m.y]))
  host.send('action', { action: { type: 'note', text: 'one' } })
  host.send('cursor', { x: 3, y: 4 })
  await tick(); await tick()
  assert.deepEqual(got, [{ type: 'note', text: 'one' }, [3, 4]])
  assert.throws(() => host.send('action', { action: { type: 'nope' } }), /not sent/)
  assert.throws(() => host.send('hello', { version: '1', name: 'x' }), /sent by the channel/)
  assert.throws(() => host.send('chat', { text: 'hi' }), /not sent/)
})

test('channel: the dice seed is the same on both sides; a reveal that does not match its commit is refused', async () => {
  const { host, guest } = await openPair()
  await Promise.all([host.ready, guest.ready])
  const [a, b] = await Promise.all([host.agreeSeed(), guest.agreeSeed()])
  assert.equal(a, b)
  assert.ok(Number.isSafeInteger(a))
  // a second round gives a new seed, still the same on both sides
  const [c, d] = await Promise.all([guest.agreeSeed(), host.agreeSeed()])
  assert.equal(c, d)
  assert.notEqual(a, c)

  // a cheat: commits to one secret, reveals another
  const [ta, tb] = fakePair()
  const honest = createChannel(ta, { role: 'host', name: 'Anna' })
  const s1 = makeSecret()
  tb.listen(async (chan, text) => {
    const m = JSON.parse(text)
    if (m.t === 'commit') { tb.sendGame(JSON.stringify({ t: 'commit', hash: await commitFor(s1) })) }
    if (m.t === 'reveal') tb.sendGame(JSON.stringify({ t: 'reveal', secret: makeSecret() }))
  }, () => {})
  tb.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Cheat' }))
  await honest.ready
  await assert.rejects(honest.agreeSeed(), /did not match/)
  assert.equal(honest.status, 'closed')
  assert.equal(honest.closeInfo.reason, 'seed')
})

test('channel: different versions close both sides with the same sentence', async () => {
  const { host, guest } = await openPair({ guest: { version: '0.0.9' } })
  await assert.rejects(host.ready, new RegExp(versionMismatch('0.0.9', VERSION)))
  await assert.rejects(guest.ready, new RegExp(versionMismatch(VERSION, '0.0.9')))
  assert.equal(host.closeInfo.reason, 'version')
  assert.equal(guest.closeInfo.reason, 'version')
  assert.equal(host.closeInfo.message, `Your friend has version 0.0.9, you have ${VERSION} — both need the same version`)
})

test('channel: the first message must be hello; bad ones are dropped and counted, too many close', async () => {
  // not hello first
  {
    const [ta, tb] = fakePair()
    const ch = createChannel(ta, { role: 'host', name: 'Anna' })
    tb.listen(() => {}, () => {})
    tb.sendGame(JSON.stringify({ t: 'action', action: { type: 'note' } }))
    await assert.rejects(ch.ready, /did not start by saying hello/)
  }
  const [ta, tb] = fakePair()
  const ch = createChannel(ta, { role: 'host', name: 'Anna' })
  tb.listen(() => {}, () => {})
  tb.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Ben' }))
  await ch.ready
  const got = []
  ch.on('action', m => got.push(m))
  for (const text of ['{"t":"action","action":{"type":"nope"}}', '{"t":"chat","text":"hi"}', '{"t":"bye","reason":"x","__proto__":{}}', 'x'.repeat(MAX_MESSAGE + 1)]) tb.sendGame(text)
  tb.sendCursor('{"t":"cursor","x":null,"y":0}')
  await tick(); await tick()
  assert.equal(ch.stats.bad, 5)
  assert.equal(got.length, 0)
  assert.equal(ch.status, 'open')
  for (let k = 0; k < MAX_BAD; k++) tb.sendGame('{"t":"nope"}')
  await tick(); await tick()
  assert.equal(ch.status, 'closed')
  assert.equal(ch.closeInfo.reason, 'bad')
})

test('channel: over the rate limit messages are dropped; a flood that goes on closes', async () => {
  let t = 0
  const [ta, tb] = fakePair()
  const ch = createChannel(ta, { role: 'host', name: 'Anna', now: () => t })
  tb.listen(() => {}, () => {})
  tb.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Ben' }))
  await ch.ready
  let n = 0
  ch.on('cursor', () => n++)
  const burst = async count => { for (let k = 0; k < count; k++) tb.sendCursor('{"t":"cursor","x":1,"y":1}'); await tick(); await tick() }
  t = 1000; await burst(40)
  assert.equal(n, RATE.cursor)
  assert.equal(ch.stats.dropped, 40 - RATE.cursor)
  assert.equal(ch.status, 'open')
  t = 5000; await burst(10) // a quiet second: all through
  assert.equal(n, RATE.cursor + 10)
  // three seconds in a row over the limit: closed
  t = 7000; await burst(40)
  t = 8000; await burst(40)
  assert.equal(ch.status, 'open')
  t = 9000; await burst(40)
  assert.equal(ch.status, 'closed')
  assert.equal(ch.closeInfo.reason, 'flood')
  // far over the limit in one second: closed at once
  const [tc, td] = fakePair()
  const ch2 = createChannel(tc, { role: 'host', name: 'Anna', now: () => 0 })
  td.listen(() => {}, () => {})
  td.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Ben' }))
  await ch2.ready
  for (let k = 0; k < RATE.game * 5; k++) td.sendGame('{"t":"hash","n":1,"h":"00000000"}')
  await tick(); await tick()
  assert.equal(ch2.closeInfo?.reason, 'flood')
})

// a large custom map's setup (some 340 000 characters)
const bigSetup = (features = 40) => ({ lists: DEFAULT_LISTS, seed: 1, mapData: { name: 'Big', features: Array.from({ length: features }, (_, n) => ({ kind: 'wood', at: { x: 10, y: 10 }, size: 6, poly: Array.from({ length: 200 }, (_, i) => ({ x: 10 + (i * 0.123456789 + n) % 30, y: 10 + (i * 0.987654321) % 30 })) })) } })

test('channel: a long setup goes in pieces (each under 64 KB) and arrives whole; bad pieces are dropped', async () => {
  // (the guest's clock moves on a few seconds before each batch below, so the rate limit does not drop pieces)
  let clock = 0
  const { host, guest, ta } = await openPair({ guest: { now: () => clock } })
  await Promise.all([host.ready, guest.ready])
  const got = []
  guest.on('setup', m => got.push(m.setup))
  const setup = bigSetup()
  const before = ta.end.sent.length
  assert.equal(host.send('setup', { setup }), true)
  const pieces = ta.end.sent.slice(before)
  const whole = JSON.stringify({ t: 'setup', setup })
  assert.equal(pieces.length, Math.ceil(whole.length / PART_SIZE))
  assert.ok(pieces.length > 2 && pieces.every(p => p.length < MAX_MESSAGE && JSON.parse(p).t === 'part'))
  for (let i = 0; i < 4; i++) await tick()
  assert.equal(got.length, 1)
  assert.deepEqual(got[0], setup)
  assert.equal(guest.stats.bad, 0)
  // a short setup still goes as one message
  host.send('setup', { setup: { lists: DEFAULT_LISTS } })
  assert.equal(JSON.parse(ta.end.sent.at(-1)).t, 'setup')
  await tick(); await tick()
  assert.equal(got.length, 2)
  got.length = 1
  // part is the channel's own: not sent by hand
  assert.throws(() => host.send('part', { n: 0, of: 2, d: 'x' }), /sent by the channel itself/)
  // raw pieces, as a changed copy could send them
  const raw = obj => { clock += 100; ta.sendGame(JSON.stringify(obj)) }
  const piecesOf = text => Array.from({ length: Math.ceil(text.length / PART_SIZE) }, (_, n, a) => ({ t: 'part', n, of: Math.ceil(text.length / PART_SIZE), d: text.slice(n * PART_SIZE, (n + 1) * PART_SIZE) }))
  let bad = guest.stats.bad
  const p = piecesOf(whole)
  // out of order
  raw(p[0]); raw(p[2]); raw(p[1])
  await tick(); await tick()
  assert.ok(guest.stats.bad > bad && got.length === 1, 'out of order')
  // something else between the pieces
  bad = guest.stats.bad
  raw(p[0]); raw({ t: 'hash', n: 1, h: '0123abcd' }); for (const x of p.slice(1)) raw(x)
  await tick(); await tick()
  assert.ok(guest.stats.bad > bad && got.length === 1, 'broken off')
  // pieces that join into something other than a setup
  bad = guest.stats.bad
  for (const x of piecesOf(JSON.stringify({ t: 'action', action: { type: 'note', text: 'n'.repeat(PART_SIZE * 2) } }))) raw(x)
  await tick(); await tick()
  assert.equal(guest.stats.bad, bad + 1, 'not a setup')
  // pieces over 512 KB in all
  bad = guest.stats.bad
  for (let n = 0; n < MAX_PARTS; n++) raw({ t: 'part', n, of: MAX_PARTS, d: 'x'.repeat(PART_SIZE) })
  await tick(); await tick()
  assert.ok(guest.stats.bad > bad && got.length === 1, 'over 512 KB')
  // a piece claiming too many pieces, or too long a piece
  bad = guest.stats.bad
  raw({ t: 'part', n: 0, of: MAX_PARTS + 1, d: 'x' }); raw({ t: 'part', n: 0, of: 2, d: 'x'.repeat(PART_SIZE + 1) })
  await tick(); await tick()
  assert.equal(guest.stats.bad, bad + 2)
  assert.equal(guest.status, 'open')
  host.close(); await tick(); await tick()
})

test('channel: the type goes first in every message sent', async () => {
  const { host, guest, ta } = await openPair()
  await Promise.all([host.ready, guest.ready])
  host.send('action', { action: { type: 'note', text: 'x' } })
  host.send('setup', { setup: bigSetup() })
  host.send('end', {})
  assert.ok(ta.end.sent.every(t => t.startsWith('{"t":"')), ta.end.sent.map(t => t.slice(0, 12)).join(' '))
  host.close(); await tick(); await tick()
})

test('channel: only the host may send end; an end from the guest is dropped by the host', async () => {
  const { host, guest, tb } = await openPair()
  await Promise.all([host.ready, guest.ready])
  const ends = { host: 0, guest: 0 }
  host.on('end', () => ends.host++)
  guest.on('end', () => ends.guest++)
  // the guest's own channel will not send one
  assert.throws(() => guest.send('end', {}), /only the host/)
  // a changed copy sends one anyway: dropped and counted by the host
  const bad = host.stats.bad
  tb.sendGame('{"t":"end"}')
  await tick(); await tick()
  assert.equal(ends.host, 0)
  assert.equal(host.stats.bad, bad + 1)
  assert.match(host.stats.lastBad, /only the host/)
  // the host's end reaches the guest
  host.send('end', {})
  await tick(); await tick()
  assert.equal(ends.guest, 1)
  // a stop goes either way
  const stops = []
  host.on('stop', m => stops.push(m))
  guest.send('stop', { n: 4, reason: 'mismatch' })
  await tick(); await tick()
  assert.deepEqual(stops, [{ t: 'stop', n: 4, reason: 'mismatch' }])
  host.close(); await tick(); await tick()
})

test('channel: a dice seed not finished within its time closes the connection (reason seed)', async () => {
  const [ta, tb] = fakePair()
  const ch = createChannel(ta, { role: 'host', name: 'Anna', seedMs: 60 })
  // the friend says hello and then never commits
  tb.listen(() => {}, () => {})
  tb.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Slow' }))
  await ch.ready
  const t0 = Date.now()
  await assert.rejects(ch.agreeSeed(), /did not finish the dice set-up in time/)
  assert.ok(Date.now() - t0 >= 50)
  assert.equal(ch.status, 'closed')
  assert.equal(ch.closeInfo.reason, 'seed')
  // a seed agreed in time leaves nothing waiting (no timer keeps the test running)
  const { host, guest } = await openPair({ host: { seedMs: 5000 }, guest: { seedMs: 5000 } })
  await Promise.all([host.ready, guest.ready])
  const [a, b] = await Promise.all([host.agreeSeed(), guest.agreeSeed()])
  assert.equal(a, b)
  host.close(); await tick(); await tick()
})

test('channel: a dice seed commit that is a copy of our own is refused', async () => {
  // the friend sends our commit back (it would then reveal our own secret, and know the seed in advance)
  const [ta, tb] = fakePair()
  const honest = createChannel(ta, { role: 'host', name: 'Anna' })
  tb.listen((chan, text) => {
    const m = JSON.parse(text)
    if (m.t === 'commit') tb.sendGame(JSON.stringify({ t: 'commit', hash: m.hash }))
  }, () => {})
  tb.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Echo' }))
  await honest.ready
  await assert.rejects(honest.agreeSeed(), /sent back this game's own dice seed promise/)
  assert.equal(honest.closeInfo.reason, 'seed')
  // and so for a guest whose friend echoes: the same
  const [tc, td] = fakePair()
  const guest = createChannel(tc, { role: 'guest', name: 'Ben' })
  td.listen((chan, text) => {
    const m = JSON.parse(text)
    if (m.t === 'commit') td.sendGame(JSON.stringify({ t: 'commit', hash: m.hash }))
  }, () => {})
  td.sendGame(JSON.stringify({ t: 'hello', version: VERSION, name: 'Echo' }))
  await guest.ready
  await assert.rejects(guest.agreeSeed(), /own dice seed promise/)
  assert.equal(guest.closeInfo.reason, 'seed')
})

// ---- net/rtc.js over a stand-in RTCPeerConnection ----
// Enough of a browser's peer connection for rtc.js: descriptions as Chrome writes them, gathering done at once, the
// two channels open once both descriptions are in, and stats for the selected path (`FakePC.route`). A description
// with the ice-ufrag BAD0 is one "the browser" refuses (as Chrome refuses one it cannot use, though it passed the
// game's own check).
class FakePC {
  static route = 'host'
  static made = []
  constructor (config) { this.config = config; this.channels = []; this.iceGatheringState = 'complete'; this.closed = false; this.remote = null; FakePC.made.push(this) }
  getConfiguration () { return { iceServers: this.config.iceServers } }
  createDataChannel (label) { const c = { label, readyState: 'connecting', bufferedAmount: 0, sent: [], send (t) { this.sent.push(t) }, close () { this.readyState = 'closed' } }; this.channels.push(c); return c }
  async createOffer () { return { type: 'offer', sdp: chromeSdp() } }
  async createAnswer () { return { type: 'answer', sdp: chromeSdp({ setup: 'active', fingerprint: fp(2) }) } }
  async setLocalDescription (d) { this.localDescription = d; this.open() }
  async setRemoteDescription (d) {
    await new Promise(resolve => setTimeout(resolve, 5))
    if (/a=ice-ufrag:BAD0/.test(d.sdp)) throw new Error('Failed to set remote description')
    this.remote = d; this.open()
  }
  open () { if (this.localDescription && this.remote) for (const c of this.channels) c.readyState = 'open' }
  addEventListener () {}
  removeEventListener () {}
  close () { this.closed = true }
  async getStats () {
    const local = { id: 'L', type: 'local-candidate', candidateType: 'host', address: '192.168.0.196' }
    const remote = { id: 'R', type: 'remote-candidate', candidateType: 'host', address: '192.168.0.197' }
    if (FakePC.route === 'relay') remote.candidateType = 'relay'
    if (FakePC.route === 'srflx') local.candidateType = 'srflx'
    if (FakePC.route === 'public') remote.address = '8.8.8.8'
    return new Map([['T', { id: 'T', type: 'transport', selectedCandidatePairId: 'P' }], ['P', { id: 'P', type: 'candidate-pair', localCandidateId: 'L', remoteCandidateId: 'R', state: 'succeeded', nominated: true }], ['L', local], ['R', remote]])
  }
}
const withFakePC = async fn => {
  const before = globalThis.RTCPeerConnection
  globalThis.RTCPeerConnection = FakePC
  FakePC.route = 'host'
  try { return await fn() } finally { if (before) globalThis.RTCPeerConnection = before; else delete globalThis.RTCPeerConnection; FakePC.route = 'host' }
}
// a code as a changed copy of the game could make it (passes readCode; the description may be one the browser refuses)
const codeFrom = async (kind, sid, { bad = false, fingerprint = fp(kind === 'invite' ? 1 : 2) } = {}) => {
  let sdp = minimiseSdp(chromeSdp({ setup: kind === 'invite' ? 'actpass' : 'active', fingerprint }))
  if (bad) sdp = sdp.replace(/a=ice-ufrag:\S+/, 'a=ice-ufrag:BAD0')
  return makeCode({ kind, sid, at: Date.now(), sdp })
}

test('routeProblem: only a direct path between the two computers on private addresses passes', () => {
  const stats = ({ local = {}, remote = {}, pair = {}, transport = true } = {}) => [
    ...(transport ? [{ id: 'T', type: 'transport', selectedCandidatePairId: 'P' }] : []),
    { id: 'P', type: 'candidate-pair', localCandidateId: 'L', remoteCandidateId: 'R', state: 'succeeded', nominated: true, ...pair },
    { id: 'L', type: 'local-candidate', candidateType: 'host', address: '192.168.0.196', ...local },
    { id: 'R', type: 'remote-candidate', candidateType: 'host', address: '192.168.0.197', ...remote }
  ]
  assert.equal(routeProblem(stats()), null)
  assert.equal(routeProblem(new Map(stats().map(r => [r.id, r]))), null)
  // the friend seen arriving (prflx), a Tailscale address, a .local name, no address shown: all fine
  assert.equal(routeProblem(stats({ remote: { candidateType: 'prflx', address: '100.74.5.53' } })), null)
  assert.equal(routeProblem(stats({ remote: { address: '0b1c2d3e-4f50-4617-8899-aabbccddeef0.local' } })), null)
  assert.equal(routeProblem(stats({ remote: { address: undefined }, local: { address: '' } })), null)
  // a browser without selectedCandidatePairId: the pair marked selected, or a nominated pair that succeeded
  assert.equal(routeProblem(stats({ transport: false })), null)
  // refused: a relay or srflx at the friend's end, a relay or srflx at this end, a public or loopback address
  assert.match(routeProblem(stats({ remote: { candidateType: 'relay' } })), /relay/)
  assert.match(routeProblem(stats({ remote: { candidateType: 'srflx' } })), /srflx/)
  assert.match(routeProblem(stats({ local: { candidateType: 'relay' } })), /relay/)
  assert.match(routeProblem(stats({ local: { candidateType: 'srflx' } })), /srflx/)
  assert.match(routeProblem(stats({ remote: { address: '8.8.8.8' } })), /outside a private network/)
  assert.match(routeProblem(stats({ remote: { candidateType: 'prflx', address: '81.2.69.160' } })), /outside a private network/)
  assert.match(routeProblem(stats({ local: { address: '127.0.0.1' } })), /outside a private network/)
  // no selected path to be found
  assert.match(routeProblem([]), /could not be read/)
  assert.match(routeProblem(stats({ transport: false, pair: { nominated: false } })), /could not be read/)
})

test('rtc: a reply the browser refuses does not use up the host\'s invite; the right one still connects', () => withFakePC(async () => {
  const h = createHostPeer()
  const invite = await h.createInvite()
  const { sid } = await readCode(invite, 'invite')
  await assert.rejects(h.acceptReply(await codeFrom('reply', sid, { bad: true })), /Failed to set remote description/)
  assert.equal(h.state, 'waiting')
  // the right reply after it: taken, connected, eight words
  await h.acceptReply(await codeFrom('reply', sid))
  assert.equal(h.state, 'open')
  assert.equal(h.words.length, 8)
  // now the invite is used: another reply is refused
  await assert.rejects(h.acceptReply(await codeFrom('reply', sid)), /answered already/)
  h.close()
}))

test('rtc: two replies at once — the second is refused while the first is read', () => withFakePC(async () => {
  const h = createHostPeer()
  const { sid } = await readCode(await h.createInvite(), 'invite')
  const code = await codeFrom('reply', sid)
  const first = h.acceptReply(code)
  await assert.rejects(h.acceptReply(code), /being read already/)
  await first
  assert.equal(h.state, 'open')
  h.close()
}))

test('rtc: an invite the browser refuses is not used up; one guest peer takes it once; two at once are refused', () => withFakePC(async () => {
  const sid = newSessionId()
  const g = createGuestPeer()
  await assert.rejects(g.acceptInvite(await codeFrom('invite', sid, { bad: true })), /Failed to set remote description/)
  assert.equal(g.state, 'new')
  // the same peer takes the right invite after it: a reply for the same session, and the words of both fingerprints
  const reply = await g.acceptInvite(await codeFrom('invite', sid))
  const rr = await readCode(reply, 'reply')
  assert.equal(rr.sid, sid)
  assert.deepEqual(g.words, await wordsFor(fp(1), fp(2), sid))
  await g.connected
  assert.equal(g.state, 'open')
  g.close()
  // used now: another guest peer on this page refuses it
  await assert.rejects(createGuestPeer().acceptInvite(await codeFrom('invite', sid)), /used already/)
  // two calls at once on one peer: the second refused before anything is awaited
  const g2 = createGuestPeer()
  const code = await codeFrom('invite', newSessionId())
  const first = g2.acceptInvite(code)
  await assert.rejects(g2.acceptInvite(code), /being read already/)
  await first
  // two peers at once on one invite: the second refused while the first holds it
  const sid3 = newSessionId()
  const code3 = await codeFrom('invite', sid3)
  const p1 = createGuestPeer()
  const p2 = createGuestPeer()
  const both = await Promise.allSettled([p1.acceptInvite(code3), p2.acceptInvite(code3)])
  assert.deepEqual(both.map(x => x.status).sort(), ['fulfilled', 'rejected'])
  assert.match(both.find(x => x.status === 'rejected').reason.message, /being answered already|used already/)
  for (const p of [g2, p1, p2]) p.close()
}))

test('rtc: a path through a relay, from an outside server or to a public address is closed (reason protocol)', () => withFakePC(async () => {
  for (const route of ['relay', 'srflx', 'public']) {
    FakePC.route = route
    const h = createHostPeer()
    const { sid } = await readCode(await h.createInvite(), 'invite')
    await assert.rejects(h.acceptReply(await codeFrom('reply', sid)), /The connection was closed: .*directly/)
    assert.equal(h.state, 'closed', route)
    assert.equal(h.closeReason, 'protocol', route)
  }
}))

test('channel: bye closes the other side; close() tears down the transport', async () => {
  const { host, guest, ta } = await openPair()
  await Promise.all([host.ready, guest.ready])
  let info = null
  guest.onClose(i => { info = i })
  host.close()
  await tick(); await tick()
  assert.equal(host.status, 'closed')
  assert.equal(ta.end.closed, true)
  assert.equal(guest.status, 'closed')
  assert.equal(info.reason, 'left')
  assert.throws(() => host.send('cursor', { x: 1, y: 1 }), /not connected/)
})
