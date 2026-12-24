// A battle saved to be carried on later: its options (game.setup), the actions played so far (game.actions, each with
// its kept answers) and the board's fingerprint (rules/actions.js stateHash). Loading it plays the actions again on a
// battle made from the same options (replay) and checks that the board comes out the same. Pure rules, no rendering:
// the screen keeps the saved battles in the browser and offers them as files (ui/savedBattles.js).
//
// A file to load is UNTRUSTED: it may come from anywhere. It is read with JSON.parse only (never run), refused when
// it is bigger than MAX_BYTES, and every part of it is checked before anything is made from it — the actions are
// checked field by field (rules/actions.js checkAction), the answers are answers, the names are text (the screen shows
// them as text only), and the battle's options (checkSetup below) are lists of real units of real armies, in numbers
// the army books allow, on a map with a sensible number of features on the table — nothing that would take the page
// minutes to set up. Keys that could reach an object's prototype (__proto__, constructor, prototype) are refused
// outright. The browser's own store of saved battles is read the same way (parseRecordText, ui/savedBattles.js).

import pkg from '../../package.json' with { type: 'json' }
import { replay, stateHash, checkAction, isTablePoint } from './actions.js'
import { PHASE_NAMES } from './game.js'
import { PLAYABLE, findEntry, unitCost } from './roster.js'
import { SCENARIOS } from './scenarios.js'
import { TERRAIN_KINDS } from './terrain.js'
import { ITEMS } from '../data/wap/items.js'
import { LORES } from '../data/wap/lores.js'

// the game's version (package.json): kept with each saved battle; online play will check it between the two copies
export const VERSION = pkg.version
export const MAX_BYTES = 5 * 1024 * 1024
export const MAX_ACTIONS = 20000
// the most units in one army list, the most models in one unit, the most features on a map, corners on one feature
export const MAX_LIST_UNITS = 60
export const MAX_COUNT = 200
const MAX_FEATURES = 200
const MAX_CORNERS = 200

// a name for the list of saved battles: who fights, and where the battle stands
export function battleName (game) {
  const who = `${game.sides[0].name} against ${game.sides[1].name}`
  if (game.phase === 'deploy') return `${who}, before the battle`
  if (game.phase === 'over') return `${who}, the battle over`
  return `${who}, round ${game.round}, ${game.sides[game.active].name}'s ${PHASE_NAMES[game.phase] || game.phase}`
}

// The record kept for `game` (plain JSON): { version, setup, actions, hash, savedAt, name }.
export function savedBattle (game, { now = new Date(), name = battleName(game) } = {}) {
  if (game.acting) throw new Error('a battle cannot be saved while an action is still being worked out')
  return JSON.parse(JSON.stringify({ version: VERSION, setup: game.setup, actions: game.actions || [], hash: stateHash(game), savedAt: now.toISOString(), name }))
}

const isPlain = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype
const isNum = v => typeof v === 'number' && Number.isFinite(v)
const absent = v => v === undefined || v === null
const isText = (v, n) => typeof v === 'string' && v.length <= n
const isWhole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
// an ISO date as Date.toISOString writes it: 2026-11-28T12:00:00.000Z
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/
export const isIsoDate = v => typeof v === 'string' && ISO_DATE.test(v) && !Number.isNaN(Date.parse(v))

// One unit of an army list (roster.js newUnit): an entry of that army, `count` models within the entry's limits, and
// every choice an index into the entry's own lists.
function checkSelection (army, sel, where) {
  if (!isPlain(sel)) return `${where} is not a unit`
  // (a Herdstone is a terrain feature bought with the list, not an army book entry: rules/game.js createGame)
  if (sel.entryId === 'herdstone') return null
  if (!isText(sel.entryId, 120)) return `${where} has no army book entry`
  const entry = findEntry(army, sel.entryId)
  if (!entry) return `${where} is not an entry of that army (${sel.entryId.slice(0, 60)})`
  const most = Math.min(MAX_COUNT, entry.maximum > 0 ? entry.maximum : MAX_COUNT)
  if (!isWhole(sel.count, 1, most)) return `${where} (${entry.name}) has ${JSON.stringify(sel.count)?.slice(0, 20)} models: 1 to ${most} may be taken`
  const index = (v, list) => absent(v) || isWhole(v, 0, (list?.length || 0) - 1)
  const indexes = (v, list) => absent(v) || (Array.isArray(v) && v.length <= 100 && v.every(i => isWhole(i, 0, (list?.length || 0) - 1)))
  const numbered = (v, list, hi) => absent(v) || (isPlain(v) && Object.keys(v).length <= 100 && Object.entries(v).every(([k, n]) => /^\d{1,3}$/.test(k) && +k < (list?.length || 0) && (n === null || isWhole(n, 0, hi))))
  const texts = (v, n) => absent(v) || (Array.isArray(v) && v.length <= n && v.every(x => isText(x, 120)))
  if (!index(sel.equipment, entry.equipment) || !index(sel.armor, entry.armor) || !index(sel.mount, entry.mounts)) return `${where} (${entry.name}) has a choice of gear its entry does not offer`
  if (!indexes(sel.options, entry.options) || !indexes(sel.command, entry.command)) return `${where} (${entry.name}) has an option or command its entry does not offer`
  if (!numbered(sel.counts, entry.options, MAX_COUNT) || !numbered(sel.optionSub, entry.options, 100)) return `${where} (${entry.name}) has a bad count of an option`
  if (!texts(sel.items, 50) || !texts(sel.champItems, 20)) return `${where} (${entry.name}) has a bad list of magic items`
  if (!texts(sel.chosenSpells, 20)) return `${where} (${entry.name}) has a bad list of spells`
  // (each id is looked up in a plain object of the game's own: it must be one of its own keys, never a name every
  // object has, such as "constructor" or "toString", which would find a function instead of an item or a lore)
  for (const id of [...(sel.items || []), ...(sel.champItems || [])]) if (!Object.hasOwn(ITEMS, id)) return `${where} (${entry.name}) has a magic item the game does not have (${id.slice(0, 60)})`
  for (const k of ['lore', 'lore2', 'key', 'detachmentOf']) if (!absent(sel[k]) && !isText(sel[k], 120)) return `${where} (${entry.name}) has a bad ${k}`
  for (const k of ['lore', 'lore2']) if (!absent(sel[k]) && !Object.hasOwn(LORES, sel[k])) return `${where} (${entry.name}) has a lore the game does not have (${sel[k].slice(0, 60)})`
  if (!absent(sel.optionText) && !isText(sel.optionText, 2000)) return `${where} (${entry.name}) has a bad option text`
  for (const k of ['fanatics', 'netters']) if (!absent(sel[k]) && !isWhole(sel[k], 0, MAX_COUNT)) return `${where} (${entry.name}) has a bad number of ${k}`
  for (const k of ['ruse', 'ambushers']) if (!absent(sel[k]) && typeof sel[k] !== 'boolean') return `${where} (${entry.name}) has a bad ${k}`
  let cost
  try { cost = unitCost(entry, { ...sel, options: sel.options || [], command: sel.command || [] }).total } catch { cost = NaN }
  if (!isNum(cost) || cost < 0 || cost > 100000) return `${where} (${entry.name}) has no sensible points cost`
  return null
}
function checkList (list, side) {
  const where = `the ${side === 0 ? 'first' : 'second'} army list`
  if (!isPlain(list)) return `${where} is not a list`
  if (!isText(list.name, 200)) return `${where} has no name`
  if (!PLAYABLE.includes(list.army)) return `${where} is of no known army`
  if (!absent(list.points) && !isWhole(list.points, 0, 100000)) return `${where} has no sensible points limit`
  if (!absent(list.allies) && !(Array.isArray(list.allies) && list.allies.length <= 10 && list.allies.every(a => PLAYABLE.includes(a)))) return `${where} has an ally of no known army`
  if (!Array.isArray(list.units) || list.units.length > MAX_LIST_UNITS) return `${where} must have a list of at most ${MAX_LIST_UNITS} units`
  for (let k = 0; k < list.units.length; k++) {
    const bad = checkSelection(list.army, list.units[k], `unit ${k + 1} of ${where}`)
    if (bad) return bad
  }
  return null
}
// a map carried with the battle (rules/game.js createGame setup.mapData): its features, on the table
function checkMapData (m) {
  if (!isPlain(m)) return 'its map is not a map'
  if (!absent(m.id) && !isText(m.id, 120)) return 'its map has a bad id'
  if (!absent(m.name) && !isText(m.name, 200)) return 'its map has a bad name'
  if (!absent(m.points) && !isWhole(m.points, 0, 100000)) return 'its map has a bad size'
  if (!Array.isArray(m.features) || m.features.length > MAX_FEATURES) return `its map must have a list of at most ${MAX_FEATURES} features`
  for (const f of m.features) {
    if (!isPlain(f) || !Object.hasOwn(TERRAIN_KINDS, f.kind)) return 'its map has a feature of no known kind'
    if (!isTablePoint(f.at) || !isNum(f.size) || f.size < 0 || f.size > 100) return 'its map has a feature off the table'
    if (!Array.isArray(f.poly) || f.poly.length < 2 || f.poly.length > MAX_CORNERS || !f.poly.every(isTablePoint)) return 'its map has a feature whose outline is off the table'
  }
  return null
}
// The battle's options (rules/game.js createGame): what is wrong with them (a sentence), or null.
const SETUP_KEYS = new Set(['lists', 'seed', 'rounds', 'terrain', 'map', 'mapData', 'channelling', 'arcane', 'scenario', 'diagonal', 'computer'])
export function checkSetup (setup) {
  if (!isPlain(setup)) return 'its battle options are missing'
  for (const k of Object.keys(setup)) if (!SETUP_KEYS.has(k)) return `its battle options have an option "${k.slice(0, 40)}" the game does not have`
  if (!Array.isArray(setup.lists) || setup.lists.length !== 2) return 'its battle options (the two army lists) are missing'
  for (const side of [0, 1]) { const bad = checkList(setup.lists[side], side); if (bad) return bad }
  if (!absent(setup.seed) && !Number.isSafeInteger(setup.seed)) return 'its dice seed is not a whole number'
  if (!absent(setup.rounds) && !isWhole(setup.rounds, 1, 12)) return 'its number of rounds is not 1 to 12'
  for (const k of ['terrain', 'channelling', 'arcane']) if (!absent(setup[k]) && typeof setup[k] !== 'boolean') return `its ${k} option is not on or off`
  if (!absent(setup.map) && !isText(setup.map, 120)) return 'its map is not a map name'
  if (!absent(setup.scenario) && !Object.hasOwn(SCENARIOS, setup.scenario)) return 'its scenario is not one the game has'
  // (the side the computer plays, rules/computer.js; not a rule: it only says who chooses)
  if (!absent(setup.computer) && setup.computer !== 1) return 'its computer player is not the red side'
  if (!absent(setup.diagonal) && setup.diagonal !== 'up' && setup.diagonal !== 'down') return 'its diagonal is not up or down'
  if (!absent(setup.mapData)) return checkMapData(setup.mapData)
  return null
}

// What is wrong with `rec` as a saved battle (a sentence), or null when nothing is.
export function checkSavedBattle (rec) {
  if (!isPlain(rec)) return 'it is not a saved battle'
  if (typeof rec.version !== 'string' || rec.version.length > 40) return 'it has no game version'
  if (typeof rec.name !== 'string' || rec.name.length > 300) return 'it has no name'
  if (!isIsoDate(rec.savedAt)) return 'it has no date'
  if (typeof rec.hash !== 'string' || !/^[0-9a-f]{8}$/.test(rec.hash)) return 'it has no board fingerprint'
  const badSetup = checkSetup(rec.setup)
  if (badSetup) return badSetup
  if (!Array.isArray(rec.actions)) return 'it has no list of actions'
  if (rec.actions.length > MAX_ACTIONS) return `it has more than ${MAX_ACTIONS} actions`
  for (let k = 0; k < rec.actions.length; k++) {
    const bad = checkAction(rec.actions[k])
    if (bad) return `action ${k + 1}${typeof rec.actions[k]?.type === 'string' ? ` (${rec.actions[k].type.slice(0, 40)})` : ''}: ${bad}`
  }
  return null
}

// JSON text read safely: no bigger than `max` characters, and no key that could reach an object's prototype.
// { ok: true, value } or { ok: false, reason }.
export function parseRecordText (text, max = MAX_BYTES) {
  if (typeof text !== 'string') return { ok: false, reason: 'it is not text' }
  // (a string's length in UTF-16 units: never less than a quarter of its size in bytes, so this bounds it too)
  if (text.length > max) return { ok: false, reason: `it is bigger than ${Math.round(max / 1024 / 1024)} MB` }
  try {
    return {
      ok: true,
      value: JSON.parse(text, (k, v) => {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw new Error(`a key named "${k}"`)
        return v
      })
    }
  } catch (e) { return { ok: false, reason: `it is not a saved battle (${e?.message || e})` } }
}

// A saved battle read from text (a file): { ok: true, record } or { ok: false, reason }.
export function readSavedBattle (text) {
  if (typeof text !== 'string') return { ok: false, reason: 'the file is not text' }
  if (text.length > MAX_BYTES) return { ok: false, reason: `the file is bigger than ${MAX_BYTES / 1024 / 1024} MB` }
  const r = parseRecordText(text)
  if (!r.ok) return { ok: false, reason: `the file ${r.reason.replace(/^it /, '')}` }
  const bad = checkSavedBattle(r.value)
  return bad ? { ok: false, reason: `the file is not a saved battle: ${bad}` } : { ok: true, record: r.value }
}

// Make the battle again from a checked record: { ok: true, game } with the battle where it was saved, or
// { ok: false, reason } when it cannot be played again or the board does not come out the same (another version of
// the rules, or a record changed by hand). `onProgress(done, total)`: how far the replay has got (rules/actions.js replay).
export async function loadSavedBattle (rec, { onProgress = null } = {}) {
  const bad = checkSavedBattle(rec)
  if (bad) return { ok: false, reason: `not a saved battle: ${bad}` }
  const other = rec.version !== VERSION ? ` It was saved by version ${rec.version}; this is version ${VERSION}.` : ''
  let game
  // (a copy: the replay keeps the actions it plays, and the record stays as it was)
  try { game = await replay(JSON.parse(JSON.stringify(rec.setup)), JSON.parse(JSON.stringify(rec.actions)), { onProgress }) } catch (e) {
    return { ok: false, reason: `the battle could not be played again from its actions (${e?.message || e}).${other}` }
  }
  const hash = stateHash(game)
  if (hash !== rec.hash) return { ok: false, reason: `the battle played again does not match the saved one (board ${hash}, saved ${rec.hash}), so it is not loaded.${other}` }
  return { ok: true, game }
}
