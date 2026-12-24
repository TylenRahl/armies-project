// The messages of online play, and the check every received one goes through before anything is done with it.
// A message is JSON text, an object { t: type, ...fields }. Everything the other browser sends is UNTRUSTED: it may
// be a changed copy of the game, or not the game at all. So a message is refused (dropped, and counted by
// net/channel.js) when it is longer than MAX_MESSAGE characters (MAX_SETUP for a setup, which may carry a large
// custom map), is not JSON, has a key that could reach an object's
// prototype (__proto__, constructor, prototype), is not of one of the types below, came on the wrong channel, or
// has any field missing, extra or not of its kind. Text in a message (a name, a reason) is only ever shown on the
// screen as text (textContent), never as HTML.
//
// The types (all on the 'game' channel but cursor):
//   hello   { version, name }   the first message each way: the game's version (package.json) and the player's name
//   commit  { hash }            the dice seed's commitment: 64 hex digits (net/seed.js)
//   reveal  { secret }          the dice seed's secret: 32 hex digits
//   setup   { setup }           the battle's options (rules/game.js createGame), checked by rules/savedBattle.js checkSetup
//   action  { action }          a player's action (rules/actions.js), checked by checkAction
//   answer  { side, i } or { side, p }   an answer to a question put to that side (rules/actions.js isAnswer)
//   hash    { n, h }            the board's fingerprint (rules/actions.js stateHash, 8 hex digits) after action n
//   resume  { count, hash }     "I have `count` actions and my board is `hash`": to pick a battle up again
//   moves   { actions }         1 to MAX_BATCH saved actions in a row, each checked by checkAction: how the host sends a
//                               saved battle's actions when carrying it on (ui/online.js; only taken while that is
//                               being received, ui/lockstep.js takeMoves), so a long battle arrives in seconds
//   end     {}                  the host ended the battle (only the host may send it: net/channel.js refuses one
//                               from the guest)
//   stop    { n, reason }       this side's copy stopped the battle after action n: reason 'error' (an action hit an
//                               error), 'mismatch' (the fingerprints differed) or 'strikes' (too many refused moves)
//   bye     { reason }          leaving: a short reason
//   part    { n, of, d }        piece n (from 0) of `of` of a message too long for one data channel message (a
//                               setup over MAX_MESSAGE: Chrome sends at most 256 KB at a time): d is PART_SIZE
//                               characters of its text; net/channel.js joins the pieces and checks the whole again
//   cursor  { x, y }            where the player's pointer is, in inches on the table (up to 10" off it); 'cursor' channel
// There is no chat, on purpose.
//
// Pure: used by net/channel.js and the tests (net/net.test.js).

import { checkAction, isAnswer, isTablePoint } from '../rules/actions.js'
import { checkSetup, parseRecordText } from '../rules/savedBattle.js'
import { isCommit, isSecret } from './seed.js'

export const MAX_MESSAGE = 64 * 1024
export const MAX_SETUP = 512 * 1024
// a long setup goes in pieces of this many characters (each piece's message stays under MAX_MESSAGE even with every
// character escaped), so at most MAX_PARTS of them
export const PART_SIZE = 30000
export const MAX_PARTS = Math.ceil(MAX_SETUP / PART_SIZE)
// the most characters a message of `type` may have
export const maxLengthOf = type => type === 'setup' ? MAX_SETUP : MAX_MESSAGE
export const MAX_NAME = 24
export const MAX_REASON = 200
const MAX_COUNT = 1000000
// the most actions in one 'moves' message
export const MAX_BATCH = 200
export const STOP_REASONS = Object.freeze(['error', 'mismatch', 'strikes'])

const HASH8 = /^[0-9a-f]{8}$/
const whole = v => Number.isInteger(v) && v >= 0 && v <= MAX_COUNT
// Plain text: letters, numbers, punctuation, symbols and ordinary spaces, nothing that could be read as markup and
// no control or direction-changing characters (which could make a name show as something else).
const PLAIN = /^[\p{L}\p{M}\p{N}\p{P}\p{S} ]*$/u
export const isPlainText = (v, max) => typeof v === 'string' && v.length <= max && PLAIN.test(v) && !/[<>&]/.test(v)
export const isName = v => isPlainText(v, MAX_NAME) && v.trim().length > 0
export const isVersion = v => typeof v === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(v)

// each type: its channel, its fields, and a check of the whole message (which may say why it is bad)
const TYPES = {
  hello: { channel: 'game', fields: ['version', 'name'], ok: m => isVersion(m.version) && isName(m.name) },
  commit: { channel: 'game', fields: ['hash'], ok: m => isCommit(m.hash) },
  reveal: { channel: 'game', fields: ['secret'], ok: m => isSecret(m.secret) },
  setup: { channel: 'game', fields: ['setup'], ok: m => checkSetup(m.setup) },
  action: { channel: 'game', fields: ['action'], ok: m => checkAction(m.action) },
  answer: { channel: 'game', fields: null, ok: m => { const { t, ...a } = m; return isAnswer(a) } },
  hash: { channel: 'game', fields: ['n', 'h'], ok: m => whole(m.n) && HASH8.test(m.h) },
  resume: { channel: 'game', fields: ['count', 'hash'], ok: m => whole(m.count) && typeof m.hash === 'string' && HASH8.test(m.hash) },
  moves: { channel: 'game', fields: ['actions'], ok: m => checkBatch(m.actions) },
  end: { channel: 'game', fields: [], ok: () => true },
  stop: { channel: 'game', fields: ['n', 'reason'], ok: m => whole(m.n) && STOP_REASONS.includes(m.reason) },
  bye: { channel: 'game', fields: ['reason'], ok: m => isPlainText(m.reason, MAX_REASON) },
  part: { channel: 'game', fields: ['n', 'of', 'd'], ok: m => Number.isInteger(m.of) && m.of >= 2 && m.of <= MAX_PARTS && Number.isInteger(m.n) && m.n >= 0 && m.n < m.of && typeof m.d === 'string' && m.d.length >= 1 && m.d.length <= PART_SIZE },
  cursor: { channel: 'cursor', fields: ['x', 'y'], ok: m => isTablePoint({ x: m.x, y: m.y }) }
}
// what is wrong with `actions` as the actions of a 'moves' message (a sentence), or null
function checkBatch (actions) {
  if (!Array.isArray(actions) || actions.length < 1 || actions.length > MAX_BATCH) return `1 to ${MAX_BATCH} actions`
  for (let i = 0; i < actions.length; i++) {
    const bad = checkAction(actions[i])
    if (bad) return `action ${i}: ${bad}`
  }
  return null
}
export const MESSAGE_TYPES = Object.keys(TYPES)
export const channelOf = type => TYPES[type]?.channel || null

const isPlain = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype

// What is wrong with `msg` (an object) as a message arriving on `channel` ('game' or 'cursor'): a sentence, or null.
export function checkMessage (msg, channel = 'game') {
  if (!isPlain(msg)) return 'it is not a message'
  if (typeof msg.t !== 'string' || !Object.hasOwn(TYPES, msg.t)) return 'it is of no known type'
  const type = TYPES[msg.t]
  if (type.channel !== channel) return `a ${msg.t} message came on the ${channel} channel`
  if (type.fields) {
    const keys = Object.keys(msg).filter(k => k !== 't')
    if (keys.length !== type.fields.length || !type.fields.every(k => Object.hasOwn(msg, k))) return `a ${msg.t} message must have exactly ${type.fields.join(', ')}`
  }
  const r = type.ok(msg)
  // (a check from the rules answers with a sentence when something is wrong, or null; the others true or false)
  if (r === true || r === null) return null
  return typeof r === 'string' ? `a bad ${msg.t}: ${r}` : `a bad ${msg.t}`
}

// Received text read and checked: { ok: true, msg } or { ok: false, reason }. Text over MAX_MESSAGE characters is
// refused before it is read as JSON (reading costs time) unless it starts as a setup or a piece of one does: this
// game always writes the type first (net/channel.js), so its own long messages start like that.
export function readMessage (text, channel = 'game') {
  if (typeof text !== 'string') return { ok: false, reason: 'it is not text' }
  if (text.length > MAX_SETUP) return { ok: false, reason: `it is longer than ${MAX_SETUP} characters` }
  if (text.length > MAX_MESSAGE && !text.startsWith('{"t":"setup"') && !text.startsWith('{"t":"part"')) return { ok: false, reason: `it is longer than ${MAX_MESSAGE} characters` }
  const r = parseRecordText(text, MAX_SETUP)
  if (!r.ok) return { ok: false, reason: 'it is not JSON, or has a forbidden key' }
  // (only a setup may be longer than MAX_MESSAGE: anything else that long is refused once its type is known)
  if (text.length > MAX_MESSAGE && r.value?.t !== 'setup') return { ok: false, reason: `it is longer than ${MAX_MESSAGE} characters` }
  const bad = checkMessage(r.value, channel)
  return bad ? { ok: false, reason: bad } : { ok: true, msg: r.value }
}
