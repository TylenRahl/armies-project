// The invite and reply codes of online play: what the two players copy to each other (by chat, mail, whatever they
// use) to connect their browsers. A code is one line of text, "WAP1-" and then base64url of the deflate-compressed
// JSON { k, s, at, sdp }:
//   k    'i' for an invite (made by the host), 'r' for a reply (made by the guest from an invite)
//   s    the session id: 128 random bits as 32 hex digits, made with the invite; the reply carries the same one
//   at   when the code was made (milliseconds since 1970, the maker's clock)
//   sdp  the browser's WebRTC session description, cut down to the lines a data channel needs (minimiseSdp)
//
// A CODE IS UNTRUSTED: it is pasted in from outside, and anybody may have written it. readCode checks it strictly
// before anything is made from it: the prefix, at most MAX_CODE characters, base64url only, the compressed data
// inflating to no more than MAX_INFLATED bytes (a small code cannot unpack into a huge one), JSON read with keys that
// could reach an object's prototype refused, exactly the expected fields, and an SDP of only the line types listed in
// SDP_LINES below, each matching its pattern, with exactly one data channel section and only "host" candidates whose
// address is on a private network (isCandidateAddress: a browser's name.local, a private or Tailscale IPv4, a
// link-local or private IPv6 — never a public address, no relay, no outside server). Expiry: an invite older than INVITE_LIFE is
// refused (checkInvite), and so is a reply for another session or for an invite already used (checkReply).
//
// Pure: no RTCPeerConnection here, only CompressionStream, TextEncoder, crypto (all in node too), so the tests
// (net/net.test.js) run it in node. Used by net/rtc.js.

import { wordsFor } from './words.js'

export const PREFIX = 'WAP1-'
export const MAX_CODE = 16 * 1024
export const MAX_INFLATED = 32 * 1024
export const INVITE_LIFE = 15 * 60 * 1000
// how far ahead of this computer's clock a friend's clock may be (a code "made in the future" by more is refused)
export const CLOCK_SKEW = 5 * 60 * 1000
// at most 24 addresses from the browser, and as many copies again with the player's own address (withAddress)
export const MAX_GATHERED = 24
export const MAX_CANDIDATES = 48

const HEX32 = /^[0-9a-f]{32}$/

// a new session id: 128 random bits as hex
export function newSessionId () {
  const b = crypto.getRandomValues(new Uint8Array(16))
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('')
}

// ---- the SDP ----
// The lines kept, and the pattern each must match. Anything else is left out when making a code (minimiseSdp) and
// refused when reading one (checkSdp). A candidate is kept only up to "typ host" (the extras after it — generation,
// network id, cost — are not needed) and only for UDP.
const TOKEN = '[A-Za-z0-9+/=._-]'
const SDP_LINES = [
  ['v', /^v=0$/],
  ['o', new RegExp(`^o=${TOKEN}{1,64} \\d{1,20} \\d{1,20} IN IP[46] [0-9A-Fa-f.:]{1,45}$`)],
  ['s', /^s=-$/],
  ['t', /^t=0 0$/],
  ['group', /^a=group:BUNDLE( [A-Za-z0-9_-]{1,8}){1,4}$/],
  ['m', /^m=application \d{1,5} UDP\/DTLS\/SCTP webrtc-datachannel$/],
  ['c', /^c=IN IP[46] [0-9A-Fa-f.:]{1,45}$/],
  ['ufrag', /^a=ice-ufrag:[A-Za-z0-9+/]{4,256}$/],
  ['pwd', /^a=ice-pwd:[A-Za-z0-9+/]{22,256}$/],
  ['fingerprint', /^a=fingerprint:sha-256 ([0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/],
  ['setup', /^a=setup:(actpass|active|passive)$/],
  ['mid', /^a=mid:[A-Za-z0-9_-]{1,8}$/],
  ['sctp', /^a=sctp-port:\d{1,5}$/],
  ['maxsize', /^a=max-message-size:\d{1,10}$/],
  // foundation, component 1, udp, priority, address (IPv4, IPv6 or a browser's private name.local), port, typ host
  ['candidate', /^a=candidate:[A-Za-z0-9+/]{1,32} 1 udp \d{1,10} ([0-9]{1,3}(\.[0-9]{1,3}){3}|[0-9A-Fa-f:]{2,39}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.local) \d{1,5} typ host$/],
  ['end', /^a=end-of-candidates$/]
]
const lineKind = line => SDP_LINES.find(([, re]) => re.test(line))?.[0] || null
// a candidate line's parts: foundation, priority, address, port (the line has matched the pattern above)
const candidateParts = line => {
  const [foundation, , , priority, address, port] = line.slice('a=candidate:'.length).split(' ')
  return { foundation, priority: Number(priority), address, port }
}
// (each kind at most once, but candidates)
const ONCE = new Set(['v', 'o', 's', 't', 'group', 'm', 'c', 'ufrag', 'pwd', 'fingerprint', 'setup', 'mid', 'sctp', 'maxsize', 'end'])
const NEEDED = ['v', 'o', 's', 't', 'm', 'ufrag', 'pwd', 'fingerprint', 'setup', 'candidate']

// A browser's description cut down to the lines above (a candidate trimmed after "typ host"; TCP ones dropped).
export function minimiseSdp (sdp) {
  const out = []
  for (let line of String(sdp).split(/\r?\n/)) {
    line = line.trim()
    if (line.startsWith('a=candidate:')) {
      const m = /^(a=candidate:\S+ \S+ \S+ \S+ \S+ \S+ typ host)( |$)/.exec(line)
      if (!m) continue
      line = m[1]
    }
    const kind = lineKind(line)
    if (!kind) continue
    if (ONCE.has(kind) && out.some(l => lineKind(l) === kind)) continue
    // (an address the other side would refuse — a public one — is left out rather than spoil the whole code)
    if (kind === 'candidate' && !isCandidateAddress(candidateParts(line).address)) continue
    if (kind === 'candidate' && out.filter(l => lineKind(l) === 'candidate').length >= MAX_GATHERED) continue
    out.push(line)
  }
  return out.join('\r\n') + '\r\n'
}

// What is wrong with `sdp` as a description from a code (a sentence), or null. `setup`: the a=setup values allowed
// (an invite offers 'actpass'; a reply answers 'active' or 'passive').
export function checkSdp (sdp, setups) {
  if (typeof sdp !== 'string' || sdp.length > MAX_INFLATED) return 'it has no connection details'
  const lines = sdp.split('\r\n')
  if (lines.pop() !== '') return 'its connection details do not end properly'
  const seen = {}
  for (const line of lines) {
    const kind = lineKind(line)
    if (!kind) return `its connection details have a line the game does not use (${line.slice(0, 30)})`
    seen[kind] = (seen[kind] || 0) + 1
    if (ONCE.has(kind) && seen[kind] > 1) return `its connection details have more than one ${kind} line`
    if (kind === 'candidate' && !isCandidateAddress(candidateParts(line).address)) return 'its connection details have an address outside a private network'
  }
  for (const k of NEEDED) if (!seen[k]) return `its connection details have no ${k} line`
  if (seen.candidate > MAX_CANDIDATES) return 'its connection details have too many addresses'
  if (lines[0] !== 'v=0') return 'its connection details do not start properly'
  const setup = lines.find(l => l.startsWith('a=setup:')).slice(8)
  if (!setups.includes(setup)) return 'its connection details are the wrong way round (an invite where a reply is wanted, or the other way)'
  return null
}

// ---- addresses ----
// WHY THE PLAYER'S OWN ADDRESS. Chrome does not put a computer's real network addresses in a description: it puts
// a made-up name (0b1c...-....local) for each and answers for that name by mDNS, which only reaches the same local
// network. mDNS does not cross Tailscale, so a friend on the far side of a tailnet cannot turn the name into an
// address and the connection fails. So each player may enter their own Tailscale address once (stored by
// net/rtc.js), and withAddress adds, beside each name (or private address) the browser gave, a copy of that
// candidate with the Tailscale address in its place: the same port, so whichever of the browser's sockets is
// listening there (Chrome, without camera permission, listens on all of the computer's networks) is reachable from
// the tailnet. The originals stay, for two players on the same Wi-Fi or the same computer.

// an IPv4 address written strictly (four numbers 0-255, no leading zeros) as its four numbers, or null
export function parseIPv4 (text) {
  if (typeof text !== 'string' || !/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(text)) return null
  const o = text.split('.').map(Number)
  return o.every(x => x <= 255) ? o : null
}
// an IPv6 address (hex groups, at most one "::", no zone and no IPv4 tail) as its eight 16-bit groups, or null
export function parseIPv6 (text) {
  if (typeof text !== 'string' || text.length > 39 || !/^[0-9A-Fa-f:]+$/.test(text)) return null
  const halves = text.split('::')
  if (halves.length > 2) return null
  const groups = h => h === '' ? [] : h.split(':')
  const head = groups(halves[0])
  const tail = halves.length === 2 ? groups(halves[1]) : []
  if (![...head, ...tail].every(g => /^[0-9A-Fa-f]{1,4}$/.test(g))) return null
  const fill = 8 - head.length - tail.length
  if (halves.length === 2 ? fill < 1 : fill !== 0) return null
  return [...head, ...Array(halves.length === 2 ? fill : 0).fill('0'), ...tail].map(g => parseInt(g, 16))
}
// eight groups written the short way (lower case, the longest run of two or more zero groups as "::")
function formatIPv6 (g) {
  let best = -1; let len = 0
  for (let i = 0; i < 8; i++) {
    let j = i
    while (j < 8 && g[j] === 0) j++
    if (j - i > len && j - i >= 2) { best = i; len = j - i }
  }
  const hex = x => x.toString(16)
  if (best < 0) return g.map(hex).join(':')
  return g.slice(0, best).map(hex).join(':') + '::' + g.slice(best + len).map(hex).join(':')
}
const MDNS = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.local$/
const isPrivateV4 = o => o[0] === 10 || (o[0] === 172 && (o[1] & 0xf0) === 16) || (o[0] === 192 && o[1] === 168)
const isTailscaleV4 = o => o[0] === 100 && (o[1] & 0xc0) === 64 // 100.64.0.0/10
const isTailscaleV6 = g => g[0] === 0xfd7a && g[1] === 0x115c && g[2] === 0xa1e0 // fd7a:115c:a1e0::/48
const isPrivateV6 = g => (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xfe00) === 0xfc00 // link-local fe80::/10, private fc00::/7

// Whether a candidate's address is one a code may carry: a browser's name.local, a private IPv4 (10/8, 172.16/12,
// 192.168/16), a Tailscale IPv4 (100.64/10), or a link-local or private IPv6 (which takes in Tailscale's
// fd7a:115c:a1e0::/48). Anything else — a public address, loopback — is refused, so no path over the internet.
export function isCandidateAddress (address) {
  if (MDNS.test(address)) return true
  const v4 = parseIPv4(address)
  if (v4) return isPrivateV4(v4) || isTailscaleV4(v4)
  const v6 = parseIPv6(address)
  return !!v6 && isPrivateV6(v6)
}

// The player's own address as they typed it, checked: { ok: true, address } (written the standard way) or
// { ok: false, reason }. Only a Tailscale address: an IPv4 in 100.64.0.0/10 or an IPv6 in fd7a:115c:a1e0::/48.
export function checkOwnAddress (text) {
  const no = { ok: false, reason: 'That is not a Tailscale address (it looks like 100.x.y.z, or fd7a:115c:a1e0:...): see "tailscale ip" or the Tailscale app.' }
  if (typeof text !== 'string') return no
  const t = text.trim()
  const v4 = parseIPv4(t)
  if (v4) return isTailscaleV4(v4) ? { ok: true, address: v4.join('.') } : no
  const v6 = parseIPv6(t)
  if (v6) return isTailscaleV6(v6) ? { ok: true, address: formatIPv6(v6) } : no
  return no
}

// A minimised description with, after each candidate whose address is a .local name or a private address (of the
// same kind, IPv4 or IPv6, as `address`), a copy with `address` in its place: the same port, component and protocol,
// a foundation of its own ("w" and the original's) and a priority a little lower than the original's, so the
// original is tried first. `address`: an already checked one (checkOwnAddress), or null for no change.
export function withAddress (sdp, address) {
  if (!address) return sdp
  const v4 = !!parseIPv4(address)
  const out = []
  const copies = new Set()
  for (const line of sdp.split('\r\n')) {
    out.push(line)
    if (lineKind(line) !== 'candidate') continue
    const c = candidateParts(line)
    if (c.address === address) continue
    const a4 = parseIPv4(c.address)
    const a6 = parseIPv6(c.address)
    const wanted = MDNS.test(c.address) || (v4 ? a4 && isPrivateV4(a4) : a6 && isPrivateV6(a6))
    if (!wanted || copies.has(c.port) || copies.size >= MAX_CANDIDATES - MAX_GATHERED) continue
    copies.add(c.port)
    const copy = `a=candidate:${('w' + c.foundation).slice(0, 32)} 1 udp ${Math.max(1, c.priority - 256)} ${address} ${c.port} typ host`
    if (lineKind(copy) === 'candidate') out.push(copy)
  }
  return out.join('\r\n')
}

// the DTLS fingerprint of a description ("sha-256 AB:CD:..."), or null
export function fingerprintOf (sdp) {
  const m = /^a=fingerprint:(sha-256 [0-9A-Fa-f:]+)$/m.exec(String(sdp).replace(/\r/g, ''))
  return m ? m[1] : null
}
// the eight safety words (net/words.js) for an invite's and a reply's descriptions and the session id they share
export const safetyWords = (sdpA, sdpB, sessionId) => wordsFor(fingerprintOf(sdpA), fingerprintOf(sdpB), sessionId)

// ---- base64url ----
export function toBase64Url (bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function fromBase64Url (text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length % 4 === 1) throw new Error('not base64url')
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - text.length % 4) % 4))
  const b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b
}

// ---- deflate ----
async function readAll (readable, cap) {
  const reader = readable.getReader()
  const parts = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    if (total > cap) { reader.cancel().catch(() => {}); throw new Error(`it unpacks to more than ${cap} bytes`) }
    parts.push(value)
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}
async function through (stream, bytes, cap) {
  const writer = stream.writable.getWriter()
  // (a write into a stream that fails — bad data — rejects here too: the reader below reports it, these are quietened)
  writer.write(bytes).catch(() => {})
  writer.close().catch(() => {})
  return readAll(stream.readable, cap)
}
export const deflate = bytes => through(new CompressionStream('deflate-raw'), bytes, MAX_CODE * 4)
export const inflate = (bytes, cap = MAX_INFLATED) => through(new DecompressionStream('deflate-raw'), bytes, cap)

// ---- the codes ----
// A code for { kind: 'invite' | 'reply', sid, at, sdp }.
export async function makeCode ({ kind, sid, at, sdp }) {
  const json = JSON.stringify({ k: kind === 'invite' ? 'i' : 'r', s: sid, at, sdp })
  const code = PREFIX + toBase64Url(await deflate(new TextEncoder().encode(json)))
  if (code.length > MAX_CODE) throw new Error('the connection details are too long for a code')
  return code
}

const isPlain = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])

// A pasted code read and checked: { ok: true, kind, sid, at, sdp } or { ok: false, reason } (a sentence for the
// screen). `want`: 'invite' or 'reply', the kind expected. Spaces and line breaks (from copying) are ignored.
export async function readCode (text, want) {
  const no = reason => ({ ok: false, reason })
  if (typeof text !== 'string') return no('That is not a code.')
  if (text.length > MAX_CODE * 2) return no('That code is far too long.')
  const code = text.replace(/\s+/g, '')
  if (!code.startsWith(PREFIX)) return no(`That is not a code from this game (it should start with ${PREFIX}).`)
  if (code.length > MAX_CODE) return no('That code is too long.')
  let bytes, json
  try { bytes = fromBase64Url(code.slice(PREFIX.length)) } catch { return no('That code has letters a code never has: was it copied whole?') }
  try { bytes = await inflate(bytes) } catch { return no('That code is damaged: was it copied whole?') }
  try {
    json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes), (k, v) => {
      if (FORBIDDEN.has(k)) throw new Error('forbidden key')
      return v
    })
  } catch { return no('That code is damaged: was it copied whole?') }
  if (!isPlain(json)) return no('That code is damaged.')
  const keys = Object.keys(json).sort().join(',')
  if (keys !== 'at,k,s,sdp') return no('That code is damaged.')
  if (json.k !== 'i' && json.k !== 'r') return no('That code is damaged.')
  const kind = json.k === 'i' ? 'invite' : 'reply'
  if (kind !== want) return no(want === 'invite' ? 'That is a reply code: the person who joins needs an invite code.' : 'That is an invite code: the host needs the reply code from the friend who joins.')
  if (typeof json.s !== 'string' || !HEX32.test(json.s)) return no('That code is damaged.')
  if (!Number.isSafeInteger(json.at) || json.at < 0) return no('That code is damaged.')
  const bad = checkSdp(json.sdp, kind === 'invite' ? ['actpass'] : ['active', 'passive'])
  if (bad) return no(`That code is not right: ${bad}.`)
  return { ok: true, kind, sid: json.s, at: json.at, sdp: json.sdp }
}

// Whether a read invite may be used now (the guest's check): null, or a sentence why not. `used`: a Set of session
// ids this page has already answered (an invite is single-use).
export function checkInvite (invite, now, used = null) {
  if (now - invite.at > INVITE_LIFE) return 'That invite is more than 15 minutes old: ask your friend for a new one.'
  if (invite.at - now > CLOCK_SKEW) return 'That invite says it was made in the future: check both computers\' clocks.'
  if (used?.has(invite.sid)) return 'That invite has been used already: ask your friend for a new one.'
  return null
}

// Whether a read reply answers the host's own invite (the host's check): null, or a sentence why not. `session`:
// { sid, at, used } of the invite this host made.
export function checkReply (reply, session, now) {
  if (!session) return 'Make an invite first.'
  if (session.used) return 'That invite has been answered already: make a new one to play someone else.'
  if (reply.sid !== session.sid) return 'That reply is for another invite.'
  if (now - session.at > INVITE_LIFE) return 'Your invite is more than 15 minutes old: make a new one.'
  if (Math.abs(reply.at - now) > INVITE_LIFE + CLOCK_SKEW) return 'That reply is too old.'
  return null
}
