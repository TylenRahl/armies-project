// The action dispatcher (rules/actions.js): a battle played through act() — deployment, moves, charges with their
// reactions, shooting, casting with its dispel, combat with its questions, several steps into round 2 — then played
// again from game.actions by replay(), with no one to ask: the two battles must be the same (every unit, the log,
// the dice). The actions also survive JSON (online play sends them as text).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame, whoDeploys, deployable, deployUnit, onTable, unitsOf } from './game.js'
import { act, replay, rebuild, ACTION_TYPES, makeAsk, makePickPoint, cancelIndex, canCancel, stateHash, checkAction } from './actions.js'
import { savedBattle, readSavedBattle, loadSavedBattle, checkSavedBattle, MAX_BYTES, VERSION } from './savedBattle.js'
import { sideName } from './game.js'
import { castable, castPhase } from './magic.js'
import { SPELLS_BY_ID } from '../data/wap/lores.js'
import { setCustomMaps, MAPS } from './maps.js'
import { newPiece, featuresOf } from './customMaps.js'
import { canReserve } from './ambush.js'
import { checkMove, movementOf } from './movement.js'
import { canDeclareCharge, anyChargeTarget } from './charge.js'
import { canShoot, shootingTargets } from './shooting.js'
import { spellTargets } from './magic.js'
import { spellById } from '../data/wap/lores.js'
import { combatsToFight } from './combat.js'
import { distanceBetween, centre, isDead } from './units.js'
import { undoableMove } from './steps.js'
import { vanguardUnits } from './vanguard.js'
import { randomMovers } from './randomMovement.js'

// A plain picture of a battle: every unit's place, models' wounds and status; whose turn; the dice; the log.
// (a reference to another unit is written as its id)
function picture (game) {
  const seen = new Set(game.units)
  const plain = (k, v) => {
    if (typeof v === 'function') return undefined
    if (v && typeof v === 'object' && seen.has(v)) return `@${v.id}`
    if (v instanceof Set) return [...v]
    return v
  }
  const units = game.units.map(u => JSON.stringify({ id: u.id, name: u.name, pos: u.pos, facing: u.facing, files: u.files, formation: u.formation, placed: u.placed, reserve: u.reserve, wounds: (u.models || []).map(m => m.wounds), status: u.status, wizard: u.wizard, engagedWith: u.engagedWith }, plain))
  return { units, turn: [game.round, game.active, game.phase, game.sub], rng: game.rng.state(), log: game.log.map(l => `${l.kind}|${l.text}`) }
}

// The players: each question gets the next answer in turn (never Cancel), and every question is noted.
function players (onAsk = null) {
  const asked = []
  // (the side each question was put to, in the same order)
  const sides = []
  let n = 0
  const ask = async (q, options, o) => {
    onAsk?.(q)
    const ok = options.map((o, i) => i).filter(i => !/^Cancel$/.test(options[i][0]))
    const pick = ok[n++ % ok.length]
    asked.push(q)
    sides.push(o?.side)
    return options[pick][1]
  }
  const pickPoint = async () => null
  return { asked, sides, io: { ask, pickPoint } }
}

// Deploy every unit in a row along each side's zone, then play turns: march at the nearest enemy, charge what is in
// reach, shoot, cast, fight every combat, End each step.
async function playBattle (seed, untilRound = 2, { onAsk = null } = {}) {
  const opts = { lists: DEFAULT_LISTS, seed }
  const game = createGame(opts)
  const { asked, sides, io } = players(onAsk && (q => onAsk(game, q)))
  const w = act(game, { type: 'deployRollOff' }, io)
  act(game, { type: 'deployFirst', side: w }, io)
  for (let i = 0; i < 300; i++) {
    const side = whoDeploys(game)
    if (side == null) break
    const u = deployable(game, side)[0]
    if (canReserve(u) && act(game, { type: 'reserve', unit: u.id }, io).ok) continue
    const facing = side === 0 ? -Math.PI / 2 : Math.PI / 2
    let done = false
    for (let k = 0; k < 900 && !done; k++) {
      const pos = { x: 3 + (k % 66), y: (side === 0 ? 34 : 14) + (side === 0 ? 1 : -1) * Math.floor(k / 66) * 2.5 }
      if (!deployUnit(game, u, { pos, facing, files: u.files, dry: true }).ok) continue
      done = act(game, { type: 'deploy', unit: u.id, pos, facing, files: u.files, formation: u.formation }, io).ok
    }
    assert.ok(done, `${u.name} could not be deployed`)
  }
  let r = await act(game, { type: 'beginBattle' }, io)
  if (r.vanguard) {
    // (the first Vanguard unit moves straight ahead 2", the rest stay)
    let first = true
    for (let k = 0; k < 40 && game.vanguard; k++) {
      const u = vanguardUnits(game, game.vanguard.turn)[0]
      if (first && act(game, { type: 'vanguardMove', unit: u.id, plan: [{ type: 'forward', d: 2 }] }, io).ok) { first = false; continue }
      act(game, { type: 'vanguardPass', unit: u.id }, io)
    }
    r = await act(game, { type: 'beginBattle' }, io)
  }
  if (!r.started) await act(game, { type: 'firstTurn', side: r.winner ?? r.chooser }, io)
  const enemies = u => onTable(game).filter(o => o.side !== u.side)
  const nearest = (u, list) => list.slice().sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
  const did = { move: 0, charge: 0, shoot: 0, cast: 0, fight: 0, undo: 0 }
  for (let steps = 0; steps < 200 && game.phase !== 'over' && game.round <= untilRound; steps++) {
    const mine = () => unitsOf(game, game.active).filter(u => u.placed && !u.status.removed && !isDead(u) && !u.status.joinedTo)
    if (game.sub === 'charges') {
      for (const u of mine()) {
        if (u.status.engaged || u.status.fleeing || !anyChargeTarget(game, u)) continue
        const t = nearest(u, enemies(u).filter(t => canDeclareCharge(game, u, t).ok))
        if (t && distanceBetween(u, t) <= movementOf(u) + 7 && act(game, { type: 'declareCharge', unit: u.id, target: t.id }, io).ok) did.charge++
      }
    }
    // Random Movement (special-rules__random-movement.md): rolled, then it stays where it is
    if (game.sub === 'compulsory') {
      for (const u of randomMovers(game)) {
        if (!u.status.randomMove) act(game, { type: 'rollRandomMove', unit: u.id }, io)
        if (!u.status.randomMove?.done) act(game, { type: 'randomStay', unit: u.id }, io)
      }
    }
    if (game.sub === 'remaining') {
      for (const u of mine()) {
        if (u.status.moved || u.status.engaged || u.status.fleeing || u.status.charged) continue
        const t = nearest(u, enemies(u))
        if (!t) continue
        const c = centre(u); const tc = centre(t)
        let turn = Math.atan2(tc.y - c.y, tc.x - c.x) - u.facing
        turn = Math.max(-0.45, Math.min(0.45, Math.atan2(Math.sin(turn), Math.cos(turn))))
        for (let d = movementOf(u); d >= 0.5; d -= 0.5) {
          const plan = [...(Math.abs(turn) > 0.05 ? [{ type: 'wheel', angle: turn }] : []), { type: 'forward', d }]
          if (!checkMove(game, u, plan).ok) continue
          if (act(game, { type: 'move', unit: u.id, plan }, io).ok) did.move++
          break
        }
        // the first move with no dice: taken back, and made again
        if (!did.undo && undoableMove(game)) {
          assert.ok(act(game, { type: 'undoMove' }, io).ok)
          did.undo++
        }
      }
    }
    // A spell cast, with its dispel question: played here, as the Shooting phase opens (the cast action does not
    // check the phase), at the first enemy the spell can reach.
    if (game.sub === 'shoot' && did.cast < 2) {
      for (const u of unitsOf(game, game.active).filter(x => x.wizard?.spells?.length && x.placed)) {
        const s = spellById(u.wizard.spells[0])
        const ts = spellTargets(game, u, s)
        if (!ts.length) continue
        await act(game, { type: 'cast', unit: u.id, spell: s.slug, target: ts[0].id }, io)
        did.cast++
      }
    }
    if (game.sub === 'shoot') {
      for (const u of mine()) {
        if (!canShoot(game, u).ok) continue
        const ts = shootingTargets(game, u)
        if (!ts.length) continue
        await act(game, { type: 'shoot', unit: u.id, target: ts[0].unit.id }, io)
        did.shoot++
      }
    }
    if (game.sub === 'fight') {
      for (let k = 0; k < 20 && combatsToFight(game).length; k++) {
        const c = combatsToFight(game)[0]
        await act(game, { type: 'fight', index: 0, label: c.label }, io)
        did.fight++
      }
    }
    await act(game, { type: 'advance' }, io)
  }
  return { opts, game, asked, sides, did }
}

test('a battle played through act() is played again the same by replay()', async () => {
  // (seed 6: the 1" rule (WAP p.17, 2026-12-22) changed where the scripted units stop; seed 4 no longer had a cast)
  const { opts, game, asked, did } = await playBattle(6)
  // the script did what it set out to do
  assert.ok(game.round >= 2 || game.phase === 'over', `reached round ${game.round}`)
  for (const k of ['move', 'charge', 'shoot', 'cast', 'fight', 'undo']) assert.ok(did[k] > 0, `the battle had a ${k} (${JSON.stringify(did)})`)
  assert.ok(asked.some(q => /ANSWERS A CHARGE/.test(q)), 'a charge reaction was asked')
  assert.ok(asked.some(q => /dispel/i.test(q)), 'a dispel was asked')
  assert.ok(game.log.some(l => / casts /.test(l.text)), 'a spell was cast')
  assert.ok(game.actions.some(a => a.type === 'fight' && a.answers?.length), 'a combat asked a question')
  assert.ok(game.actions.some(a => a.type === 'advance' && a.answers?.length), 'a step asked a question (the reactions)')
  // every action is plain data with a known type
  for (const a of game.actions) assert.ok(ACTION_TYPES.includes(a.type), a.type)
  const again = await replay(opts, game.actions)
  const p = picture(game); const q = picture(again)
  assert.deepEqual(q.turn, p.turn)
  assert.equal(q.rng, p.rng, 'the same dice')
  assert.deepEqual(q.log, p.log, 'the same log')
  assert.deepEqual(q.units, p.units, 'the same units')
  assert.equal(again.actions.length, game.actions.length)
  // the fingerprint (which leaves the log out) is the same for the battle played and the battle played again
  assert.equal(stateHash(again), stateHash(game), 'the same fingerprint')
  // every action the battle kept passes the check an action from a file or the other copy gets
  for (const a of JSON.parse(JSON.stringify(game.actions))) assert.equal(checkAction(a), null, JSON.stringify(a).slice(0, 200))
})

test('the actions survive JSON: sent as text, they replay the same battle', async () => {
  const { opts, game } = await playBattle(8, 2)
  const sent = JSON.parse(JSON.stringify(game.actions))
  assert.deepEqual(sent, game.actions, 'the actions are plain JSON')
  const again = await replay(JSON.parse(JSON.stringify(opts)), sent)
  const p = picture(game); const q = picture(again)
  assert.equal(q.rng, p.rng)
  assert.deepEqual(q.log, p.log)
  assert.deepEqual(q.units, p.units)
})

test('replay with an answer missing says so', async () => {
  const { opts, game } = await playBattle(3, 1)
  const cut = JSON.parse(JSON.stringify(game.actions))
  const k = cut.findIndex(a => a.answers?.length)
  assert.ok(k >= 0)
  cut[k].answers = []
  await assert.rejects(replay(opts, cut), /no answer kept/)
})

// WAP Rulebook p.21: "Some unique spells do not have a type – their text will contain any casting restrictions that
// apply": the conveyance, summoning and untyped spells are cast in the Magic phase like the rest.
test('every WAP spell with a casting value is cast in the Magic phase; conveyance and summoning spells are castable there', () => {
  for (const s of Object.values(SPELLS_BY_ID)) if (s.castingValue != null) assert.equal(castPhase(s), 'magic', `${s.id} (${s.spellType})`)
  // (the one army book that prints "magical missile" reads as a magic missile)
  assert.equal(SPELLS_BY_ID['dogs-of-war-battle-magic-gleaming-arrow'].spellType, 'magic missile')
  assert.equal(SPELLS_BY_ID['dogs-of-war-battle-magic-gleaming-arrow'].category, 'Magic Missile')
  // the categories the older spell rules read come from the spell type; direct damage and summoning have none
  assert.equal(SPELLS_BY_ID['beastmen-wild-bestial-surge'].category, 'Conveyance')
  assert.equal(SPELLS_BY_ID['death-the-purple-sun-of-xereus'].category, 'Magical Vortex')
  assert.equal(SPELLS_BY_ID['wood-elves-elder-forest-madrigal-of-greening'].category, undefined)
  for (const s of Object.values(SPELLS_BY_ID)) if (s.spellType === 'hex') assert.equal(s.category, 'Hex')
  for (const s of Object.values(SPELLS_BY_ID)) if (s.spellType === 'augment') assert.equal(s.category, 'Enchantment')

  const game = createGame({ lists: DEFAULT_LISTS, seed: 4 })
  const w = game.units.find(u => u.wizard)
  assert.ok(w, 'a wizard in the default lists')
  w.placed = true
  w.wizard.spells = ['beastmen-wild-bestial-surge', 'wood-elves-elder-forest-madrigal-of-greening', 'lizardmen-geomancy-tectonic-shift']
  Object.assign(game, { phase: 'magic', sub: 'magic', active: w.side, round: 1 })
  const ids = castable(game, w).map(s => s.id)
  assert.ok(ids.includes('beastmen-wild-bestial-surge'), 'a conveyance spell is castable')
  assert.ok(ids.includes('wood-elves-elder-forest-madrigal-of-greening'), 'a summoning spell is castable')
  assert.ok(ids.includes('lizardmen-geomancy-tectonic-shift'), 'a spell of no type is castable')
  game.sub = 'shoot'
  assert.equal(castable(game, w).length, 0, 'not outside the Magic phase')
})

test('replay with an answer tampered with inside a cast says so (the error is not swallowed)', async () => {
  const { opts, game } = await playBattle(8, 1)
  const cut = JSON.parse(JSON.stringify(game.actions))
  const k = cut.findIndex(a => a.type === 'cast' && a.answers?.length)
  assert.ok(k >= 0, 'a cast asked a question')
  cut[k].answers[0] = { ...cut[k].answers[0], i: 99 }
  await assert.rejects(replay(opts, cut), /is not one of its/)
  // a bare number (not an answer with its side) is refused too
  const bare = JSON.parse(JSON.stringify(game.actions))
  bare[k].answers[0] = 0
  await assert.rejects(replay(opts, bare), /not an answer with its side/)
  // and one cut short inside the cast
  const short = JSON.parse(JSON.stringify(game.actions))
  short[k].answers = []
  await assert.rejects(replay(opts, short), /no answer kept/)
})

test('an action that fails is not kept, nor one started while another waits for its answer', async () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 5 })
  const n = game.actions.length
  assert.throws(() => act(game, { type: 'reserve', unit: 99999 }), /no unit/)
  await assert.rejects(act(game, { type: 'cast', unit: game.units[0].id, spell: 'no-such-spell' }))
  assert.equal(game.actions.length, n, 'neither failed action was kept')
  assert.ok(!game.acting, 'nothing is left being worked out')
  // another action while a question waits: refused, not kept, and the battle replays the same
  let tried = null
  const { opts, game: g } = await playBattle(3, 1, { onAsk: (gm, q) => { if (!tried) tried = { q, r: act(gm, { type: 'note', kind: '', text: 'overlap' }) } } })
  assert.ok(tried, 'a question was asked')
  assert.equal(tried.r.ok, false); assert.equal(tried.r.busy, true)
  assert.ok(!g.actions.some(a => a.type === 'note' && a.text === 'overlap'), 'the refused action was not kept')
  assert.ok(!g.log.some(l => l.text === 'overlap'), 'nor done')
  const again = await replay(opts, g.actions)
  assert.equal(again.rng.state(), g.rng.state())
  assert.deepEqual(picture(again).units, picture(g).units)
})

test('a question taken away before it is answered counts as its cancel answer, kept as null', async () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 6 })
  const action = { type: 'note' }
  const told = []
  const ask = makeAsk(game, action, async (q, a, o) => { told.push(o?.cancellable); return null })
  assert.equal(await ask('Fire it?', [['Fire it', true], ['Hold it', false]]), false)
  assert.equal(await ask('Dispel?', [['Wizardly dispel', 'w'], ['No dispel', null]], { side: 1 }), null)
  assert.deepEqual(told, [true, true], 'the screen is told these may be taken away')
  assert.deepEqual(action.answers, [{ side: game.active, i: null }, { side: 1, i: null }], 'kept as null, with the side that was asked')
  const again = makeAsk(game, action, null, { replay: true, cursor: { n: 0 } })
  assert.equal(await again('Fire it?', [['Fire it', true], ['Hold it', false]]), false)
  assert.equal(await again('Dispel?', [['Wizardly dispel', 'w'], ['No dispel', null]], { side: 1 }), null)
  // a null value alone is not a cancel answer: the shooting question's "The unit" is a real choice (rules/actions.js shoot)
  assert.equal(canCancel([['The unit (Spearmen)', null], ['Captain (separate target)', 'c']]), false)
  await assert.rejects(ask('Target?', [['The unit (Spearmen)', null], ['Captain (separate target)', 'c']]), /no cancel answer/)
  // "None" is a cancel answer, "Nonesuch" is not
  assert.equal(canCancel([['None', null], ['Two', 2]]), true)
  assert.equal(canCancel([['Nonesuch', 1], ['Two', 2]]), false)
  // a question with no answers at all is an error
  await assert.rejects(ask('Nothing?', []), /no answers/)
})

test('a cancel answer: the whole word at the start, or marked { cancel: true }', () => {
  // (the whole word: Hold, Leave, Cancel, No, None, Do not, Not now)
  assert.equal(cancelIndex([['Go', 1], ['Hold it', 0]]), 1)
  assert.equal(cancelIndex([['Go', 1], ['Leave it', 0]]), 1)
  assert.equal(cancelIndex([['Go', 1], ['Cancel', null]]), 1)
  assert.equal(cancelIndex([['Holdfast Regiment', 1], ['Leaves of Elder Forest', 2], ['Cancellation fee', 3]]), -1)
  assert.equal(cancelIndex([['Do nothing', 1]]), -1)
  // a marked answer is the cancel answer, before any whose label reads like one
  assert.equal(cancelIndex([['No change', 0], ['Keep marching', 'm', { cancel: true }]]), 1)
  assert.equal(canCancel([['Charge', 'c'], ['Stay where it is', null, { cancel: true }]]), true)
  assert.equal(cancelIndex([['Stay', null, { cancel: false }], ['Go', 1]]), -1)
})

test('act refuses an action type that is only a property every object has (constructor, toString)', () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 2 })
  for (const type of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) {
    assert.throws(() => act(game, { type }), /no such action/, type)
    assert.match(checkAction({ type }), /no known type/, type)
  }
  assert.equal(game.actions.length, 0)
})

// A question with no cancel answer (Pray or Roll off, Bang! or Phweee!, Use it now...) is never answered for the
// player: the screen is told it cannot be taken away, and a null for it is an error, never its first answer.
test('a question with no cancel answer cannot be cancelled: never its first answer, never kept as null', async () => {
  assert.equal(cancelIndex([['Pray', true], ['Roll off as usual', false]]), -1)
  assert.equal(canCancel([['Bang! (lose a Wound)', 'bang'], ['Phweee! (halt)', 'phweee']]), false)
  assert.equal(canCancel([['Use it now', true], ['Keep it', false]]), false)
  assert.equal(canCancel([['Fire it', true], ['Hold it', false]]), true)
  const game = createGame({ lists: DEFAULT_LISTS, seed: 6 })
  const action = { type: 'note' }
  const told = []
  const ask = makeAsk(game, action, async (q, a, o) => { told.push(o?.cancellable); return null })
  await assert.rejects(ask('Kneel and pray?', [['Pray', true], ['Roll off as usual', false]]), /no cancel answer/)
  assert.deepEqual(told, [false], 'the screen is told this one stays open')
  assert.equal(action.answers, undefined, 'nothing was kept for it')
  // answered, it is kept as usual and replays the same
  const ask2 = makeAsk(game, action, async () => 1)
  assert.equal(await ask2('Kneel and pray?', [['Pray', true], ['Roll off as usual', false]]), false)
  assert.deepEqual(action.answers, [{ side: game.active, i: 1 }])
  assert.equal(await makeAsk(game, action, null, { replay: true, cursor: { n: 0 } })('Kneel and pray?', [['Pray', true], ['Roll off as usual', false]]), false)
  // a null kept for it (a tampered or old record) is refused in a replay too, not read as Pray
  const bad = { type: 'note', answers: [{ side: game.active, i: null }] }
  await assert.rejects(makeAsk(game, bad, null, { replay: true, cursor: { n: 0 } })('Kneel and pray?', [['Pray', true], ['Roll off as usual', false]]), /no cancel answer/)
})

// An action that throws part-way leaves the game half-changed (dice rolled): rebuild() makes the battle again from
// the kept actions, which is what the screen puts in its place (ui/battle.js rollBack); game.onError is told.
test('a throwing action leaves the game equal to the replay of the kept actions (rebuild)', async () => {
  const { game } = await playBattle(3, 1)
  const before = picture(game)
  const kept = game.actions.length
  const told = []
  game.onError = (e, a) => told.push([e.message, a.type])
  // the dice fail with an error at the second roll: the roll-off has rolled once already
  const rng = game.rng; let n = 0
  game.rng = Object.assign(() => { const v = rng(); if (++n >= 2) throw new Error('fault after a roll'); return v }, rng)
  assert.throws(() => act(game, { type: 'deployRollOff' }), /fault after a roll/)
  game.rng = rng
  assert.equal(game.actions.length, kept, 'the failed action is not kept')
  assert.ok(!game.acting, 'nothing is left being worked out')
  assert.deepEqual(told, [['fault after a roll', 'deployRollOff']], 'the hook for online play was told')
  assert.notEqual(game.rng.state(), before.rng, 'the failed action had rolled a die: the game is half-changed')
  const again = await rebuild(game)
  const q = picture(again)
  assert.equal(q.rng, before.rng, 'the rebuilt game has the dice as they were before the failed action')
  assert.deepEqual(q.log, before.log)
  assert.deepEqual(q.units, before.units)
  assert.deepEqual(q.turn, before.turn)
  assert.equal(again.actions.length, kept)
  // an asynchronous action that fails later (in its promise) is not kept either, and the hook is told
  const g2 = createGame({ lists: DEFAULT_LISTS, seed: 5 })
  g2.onError = (e, a) => told.push([e.message, a.type])
  await assert.rejects(act(g2, { type: 'cast', unit: g2.units[0].id, spell: 'no-such-spell' }))
  assert.equal(g2.actions.length, 0)
  assert.equal(told.length, 2)
  assert.equal(told[1][1], 'cast')
})

// The success path: kept before the tidying up (syncJoined) runs; an error in the tidying up never hides the action's own
test('an action is kept before its tidying up; a failed one keeps its own error', async () => {
  const { game } = await playBattle(3, 1)
  assert.notEqual(game.phase, 'deploy', 'the tidying up (syncJoined) runs after each action of the battle')
  const kept = game.actions.length
  // the unit list made to fail when the tidying up walks it (syncJoined), and when an action looks a unit up (find)
  const units = game.units
  const trap = { walk: false, find: false }
  game.units = new Proxy(units, {
    get (t, k) {
      if (trap.walk && k === Symbol.iterator) throw new Error('tidy-up fault')
      if (trap.find && k === 'find') throw new Error('the action fault')
      return Reflect.get(t, k)
    }
  })
  try {
    trap.walk = true
    assert.throws(() => act(game, { type: 'note', kind: '', text: 'kept first' }), /tidy-up fault/)
    assert.equal(game.actions.length, kept + 1, 'the action that happened is kept although its tidying up failed')
    assert.equal(game.actions[kept].text, 'kept first')
    assert.ok(!game.acting, 'and it is no longer being worked out')
    // an action that fails, and its tidying up fails too: the action's own error is the one thrown
    trap.find = true
    assert.throws(() => act(game, { type: 'reserve', unit: units[0].id }), /the action fault/)
    assert.equal(game.actions.length, kept + 1, 'the failed action is not kept')
    assert.ok(!game.acting)
  } finally { game.units = units }
})

test('an action refused while another waits for its answer is not recorded, nor are its answers', async () => {
  let seen = null
  const { game: g } = await playBattle(3, 1, {
    onAsk: (gm, q) => {
      if (seen) return
      const n = gm.actions.length
      const r = act(gm, { type: 'deployRollOff' })
      seen = { n, after: gm.actions.length, r, rng: gm.rng.state() }
    }
  })
  assert.ok(seen, 'a question was asked')
  assert.deepEqual(seen.r, { ok: false, busy: true, reason: 'another action is still being worked out' })
  assert.equal(seen.after, seen.n, 'nothing was recorded')
  assert.ok(!g.actions.some(a => a.type === 'deployRollOff' && g.actions.indexOf(a) > 0), 'the refused roll-off is not among the actions')
})

test('the first turn is refused while the Vanguard moves are still to be made', () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 7 })
  game.vanguard = { turn: 0 }
  const r = act(game, { type: 'firstTurn', side: undefined })
  assert.equal(r.ok, false)
  assert.match(r.reason, /Vanguard/)
  assert.equal(game.phase, 'deploy')
})

test('a battle on a player\'s own map replays where that map was never saved; no setup, no replay', async () => {
  const record = { id: 'custom-test-map', name: 'Test Ford', points: 2000, mirror: true, pieces: [newPiece('wood', { x: 14, y: 20 }), newPiece('hill', { x: 30, y: 36 }), newPiece('building', { x: 50, y: 22 })] }
  setCustomMaps([record], featuresOf)
  try {
    const game = createGame({ lists: DEFAULT_LISTS, seed: 9, map: record.id })
    assert.equal(game.terrain.length, 6)
    assert.ok(game.setup.mapData?.features?.length === 6, 'the map goes with the setup')
    const sent = JSON.parse(JSON.stringify(game.setup))
    setCustomMaps([], featuresOf) // (the other copy has no such map)
    assert.equal(MAPS[record.id], undefined)
    const again = await replay(sent, game.actions)
    assert.deepEqual(again.terrain, game.terrain, 'the same table')
    assert.deepEqual(again.log, game.log)
  } finally { setCustomMaps([], featuresOf) }
  await assert.rejects(replay(null, []), /setup/)
  assert.throws(() => createGame({ lists: DEFAULT_LISTS, seed: 1, junk: 1n }), /plain data/)
})

// WAP Rulebook p.21 (Magical Vortexes): the template goes in base contact with the caster, its centre in the front arc
test('a WAP vortex is placed touching its caster, in its front arc, the way the click says', async () => {
  const { vortexPointOk } = await import('./magic.js')
  const game = createGame({ lists: DEFAULT_LISTS, seed: 4, terrain: false })
  const w = game.units.find(u => u.wizard && !u.status.joinedTo)
  Object.assign(w, { placed: true, pos: { x: 36, y: 24 }, facing: -Math.PI / 2 })
  for (const u of game.units) if (u !== w) u.placed = false
  const s = SPELLS_BY_ID['death-the-purple-sun-of-xereus']
  const c = centre(w)
  const ahead = vortexPointOk(game, w, s, { x: c.x, y: c.y - 10 })
  assert.ok(ahead.ok, ahead.reason)
  assert.ok(ahead.frontArc)
  const cs = (await import('./units.js')).corners(w)
  const { pointSegDist } = await import('./geometry.js')
  const gap = Math.min(...cs.map((q, i) => pointSegDist(ahead.point, q, cs[(i + 1) % cs.length])))
  assert.ok(Math.abs(gap - 1.5) < 0.01, `the 3" template touches the base (centre ${gap.toFixed(3)}" from it)`)
  assert.equal(vortexPointOk(game, w, s, { x: c.x, y: c.y + 10 }).ok, false, 'not behind it')
})

// The engine checks a vortex point itself (magic.js castSpellInner, vortexPointOk): one behind the caster or on a
// friend is refused cleanly, whatever sent it (the screen, a replay, the other copy online), before any die is rolled.
test('a vortex point behind the caster or touching a friend is refused by the cast action', async () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 4, terrain: false })
  const w = game.units.find(u => u.wizard && !u.status.joinedTo)
  Object.assign(w, { placed: true, pos: { x: 36, y: 24 }, facing: -Math.PI / 2 })
  for (const u of game.units) if (u !== w) u.placed = false
  Object.assign(game, { phase: 'magic', sub: 'magic', active: w.side, round: 1 })
  const s = SPELLS_BY_ID['death-the-purple-sun-of-xereus']
  w.wizard.spells = [s.id]
  const c = centre(w)
  const rng = game.rng.state(); const attempts = w.wizard.attempts
  const r = await act(game, { type: 'cast', unit: w.id, spell: s.id, point: { x: c.x, y: c.y + 10 } })
  assert.equal(r.cast, false)
  assert.equal(r.refused, 'vortex-point')
  assert.match(game.log.at(-1).text, /cannot cast .* there: .*front arc/)
  assert.equal(game.rng.state(), rng, 'no die was rolled')
  assert.equal(w.wizard.attempts, attempts, 'no attempt was spent')
  // a friendly unit just in front of the caster: the template would touch it
  const f = game.units.find(u => u.side === w.side && u !== w && !u.status.joinedTo && !(u.troopType || []).includes('Character'))
  Object.assign(f, { placed: true, pos: { x: c.x, y: c.y - 6 }, facing: -Math.PI / 2 })
  const ahead = { x: c.x, y: c.y - 10 }
  const r2 = await act(game, { type: 'cast', unit: w.id, spell: s.id, point: ahead })
  assert.equal(r2.refused, 'vortex-point', `refused on a friend (${game.log.at(-1).text})`)
  assert.match(game.log.at(-1).text, /friendly/)
  assert.equal(game.rng.state(), rng)
  assert.equal(w.wizard.attempts, attempts)
})

// WHO ANSWERS (rules/actions.js askingSide): every question is put to a side, kept with its answer, and checked on replay.
test('every question says which side answers it: kept with the answer, checked when the battle is played again', async () => {
  // (whose turn it was as each question was asked)
  const actives = []
  const { opts, game, asked, sides } = await playBattle(6, 2, { onAsk: g => actives.push(g.active) })
  assert.ok(sides.every(s => s === 0 || s === 1), 'every question was put to side 0 or 1')
  // a question that names its player at its start ("Orcs & Goblins (Red): dispel...?") is put to that player
  const named = asked.map((q, k) => [q, sides[k]]).filter(([q]) => [0, 1].some(s => q.startsWith(sideName(game, s) + ':') || q.startsWith(game.sides[s].name + ':')))
  assert.ok(named.length > 0, 'questions name their player')
  for (const [q, side] of named) assert.ok(q.startsWith(sideName(game, side) + ':') || q.startsWith(game.sides[side].name + ':'), `"${q}" was put to side ${side}`)
  // the charge reactions and the dispels go to the side whose turn it is not
  const kept = game.actions.flatMap(a => (a.answers || []).map(x => ({ type: a.type, ...x })))
  assert.ok(kept.length && kept.every(x => (x.side === 0 || x.side === 1) && ('i' in x || 'p' in x)), 'each kept answer is { side, i } or { side, p }')
  const other = re => asked.map((q, k) => k).filter(k => re.test(asked[k]))
  assert.ok(other(/ANSWERS A CHARGE/).length, 'a charge reaction was asked')
  for (const k of other(/ANSWERS A CHARGE/)) assert.equal(sides[k], 1 - actives[k], 'a charge reaction is answered by the side charged')
  assert.ok(other(/: dispel /).length, 'a dispel was asked')
  for (const k of other(/: dispel /)) assert.equal(sides[k], 1 - actives[k], 'a dispel is answered by the side the spell is cast at')
  assert.ok(new Set(kept.map(x => x.side)).size === 2, 'both sides answered questions')
  // a kept answer whose side is changed is refused by the replay
  const k = game.actions.findIndex(a => a.answers?.length)
  const cut = JSON.parse(JSON.stringify(game.actions))
  cut[k].answers[0].side = 1 - cut[k].answers[0].side
  await assert.rejects(replay(opts, cut), /was given by side \d, but side \d answers it/)
  // and the untouched record replays
  await replay(opts, JSON.parse(JSON.stringify(game.actions)))
})

test('stateHash: the same for a battle and its replay, different once a unit moves', async () => {
  const { opts, game } = await playBattle(8, 1)
  const h = stateHash(game)
  assert.match(h, /^[0-9a-f]{8}$/)
  const again = await replay(opts, game.actions)
  assert.equal(stateHash(again), h, 'the replay has the same fingerprint')
  assert.equal(stateHash(game), h, 'asking twice changes nothing')
  // a unit moved (by hand here) changes it, and so does a unit a thousandth of an inch away... only past the rounding
  const u = again.units.find(x => x.placed && !x.status.removed)
  u.pos = { x: u.pos.x + 1, y: u.pos.y }
  assert.notEqual(stateHash(again), h, 'a moved unit changes the fingerprint')
  u.pos = { x: u.pos.x - 1, y: u.pos.y }
  assert.equal(stateHash(again), h)
  u.models[0].wounds -= 1
  assert.notEqual(stateHash(again), h, 'a lost wound changes it')
  u.models[0].wounds += 1
  assert.equal(stateHash(again), h)
  // a line in the log alone does not (the log is compared line by line in the tests, not hashed)
  again.log.push({ kind: '', text: 'a line more' })
  assert.equal(stateHash(again), h)
})

test('stateHash covers the pools, the effects, the challenges, the Vanguard, deployment, the result and object statuses', async () => {
  const { game } = await playBattle(8, 1)
  const h = stateHash(game)
  const changes = h2 => assert.notEqual(stateHash(game), h, h2)
  const back = () => assert.equal(stateHash(game), h)
  // only the dispel pool
  const was = game.magic
  game.magic = { ...(was || { round: game.round, active: game.active, power: 3 }), dispel: ((was?.dispel) ?? 0) + 1 }
  changes('a dispel pool changes it')
  game.magic = was; back()
  // only a lasting spell effect (its revert, a function, is left out; its numbers are not)
  const effects = game.effects
  const e = { kind: 'statMod', side: 0, unitId: game.units[0].id, mods: { S: 1 }, until: 'endOfTurn', revert: () => {} }
  game.effects = [...(effects || []), e]
  changes('an effect changes it')
  e.mods.S = 2
  const withTwo = stateHash(game)
  e.mods.S = 1
  assert.notEqual(stateHash(game), withTwo, 'the effect\'s own numbers count')
  e.revert = () => 1
  e.mods.S = 2
  assert.equal(stateHash(game), withTwo, 'a function in it does not')
  game.effects = effects; back()
  // a status that is an object, a list or a Set
  const u = game.units.find(x => x.placed && !x.status.removed)
  u.status.hashProbe = { n: 1 }; changes('an object status')
  u.status.hashProbe = [1, 2]; const a12 = stateHash(game)
  u.status.hashProbe = [2, 1]; assert.notEqual(stateHash(game), a12, 'a list in its order')
  u.status.hashProbe = new Set(['a', 'b']); const sab = stateHash(game)
  u.status.hashProbe = new Set(['b', 'a']); assert.equal(stateHash(game), sab, 'a Set in any order')
  u.status.hashProbe = game.units[1]; changes('a unit named in a status')
  delete u.status.hashProbe; back()
  // a challenge, the Vanguard, deployment, the result
  const ch = game.challenges
  game.challenges = { c1: { a: { host: game.units[0] }, b: { host: game.units[1] }, refused: false } }; changes('a challenge')
  if (ch === undefined) delete game.challenges; else game.challenges = ch
  back()
  const v = game.vanguard; game.vanguard = { turn: 1 }; changes('the Vanguard'); game.vanguard = v; back()
  game.deploy.turn = 1 - (game.deploy.turn || 0); changes('deployment'); game.deploy.turn = 1 - game.deploy.turn; back()
  const r = game.result; game.result = { vp: [100, 0], winner: 0 }; changes('a result')
  game.result.vp[1] = 50; assert.notEqual(stateHash(game), h); game.result = r; back()
  // a Wizard's state
  const w = game.units.find(x => x.wizard)
  if (w) { const c = w.wizard.channel; w.wizard.channel = (c || 0) + 1; changes('a Wizard\'s channelling dice'); w.wizard.channel = c; back() }
})

test('a saved battle: written, read back, played again to the same board; a corrupted file is refused', async () => {
  const { game } = await playBattle(3, 1)
  const rec = savedBattle(game, { now: new Date('2026-11-28T12:00:00Z') })
  assert.equal(rec.version, VERSION)
  assert.equal(rec.hash, stateHash(game))
  assert.equal(rec.actions.length, game.actions.length)
  assert.ok(rec.name.includes(game.sides[0].name))
  const text = JSON.stringify(rec)
  const read = readSavedBattle(text)
  assert.ok(read.ok, read.reason)
  const loaded = await loadSavedBattle(read.record)
  assert.ok(loaded.ok, loaded.reason)
  assert.equal(stateHash(loaded.game), rec.hash, 'the board matches')
  assert.deepEqual(picture(loaded.game).units, picture(game).units)
  assert.equal(loaded.game.actions.length, game.actions.length)
  // refused: not JSON, too big, a prototype key, an unknown action, a bad answer, no lists, a changed hash, a changed side
  const bad = (t, why) => { const r = readSavedBattle(t); assert.equal(r.ok, false, why); return r.reason }
  bad('{not json', 'not JSON')
  bad(' '.repeat(MAX_BYTES + 1), 'too big')
  assert.match(bad(text.replace('{"version"', '{"__proto__":{"x":1},"version"'), 'a prototype key'), /__proto__/)
  const edit = fn => { const r = JSON.parse(text); fn(r); return JSON.stringify(r) }
  assert.match(bad(edit(r => { r.actions[0].type = 'eval' }), 'unknown type'), /no known type/)
  assert.match(bad(edit(r => { r.actions.find(a => a.answers?.length).answers[0] = 1 }), 'a bare answer'), /not an answer with its side/)
  assert.match(bad(edit(r => { r.actions.find(a => a.answers?.length).answers[0].side = 2 }), 'side 2'), /not an answer with its side/)
  bad(edit(r => { r.setup.lists = [] }), 'no lists')
  bad(edit(r => { r.actions = 'x' }), 'no actions')
  bad(edit(r => { r.name = { text: 'x' } }), 'a name that is not text')
  bad(JSON.stringify([rec]), 'not an object')
  const wrongHash = readSavedBattle(edit(r => { r.hash = r.hash === '00000000' ? '00000001' : '00000000' }))
  assert.ok(wrongHash.ok, 'a well-formed record')
  const l2 = await loadSavedBattle(wrongHash.record)
  assert.equal(l2.ok, false); assert.match(l2.reason, /does not match/)
  const flipped = readSavedBattle(edit(r => { const a = r.actions.find(a => a.answers?.length); a.answers[0].side = 1 - a.answers[0].side }))
  const l3 = await loadSavedBattle(flipped.record)
  assert.equal(l3.ok, false); assert.match(l3.reason, /could not be played again/)
  const cutShort = readSavedBattle(edit(r => { r.actions.pop() }))
  assert.equal((await loadSavedBattle(cutShort.record)).ok, false, 'an action taken out: the board does not match')
})

// A saved battle file is untrusted: one made to freeze the page is refused by the checks, at once, before anything
// is made from it.
test('a saved battle built to freeze the page is refused quickly', async () => {
  const { game } = await playBattle(3, 1)
  const text = JSON.stringify(savedBattle(game, { now: new Date('2026-11-28T12:00:00Z') }))
  const edit = fn => { const r = JSON.parse(text); fn(r); return JSON.stringify(r) }
  const refused = (t, why, re) => {
    const t0 = Date.now()
    const r = readSavedBattle(t)
    const ms = Date.now() - t0
    assert.equal(r.ok, false, why)
    if (re) assert.match(r.reason, re, why)
    assert.ok(ms < 1000, `${why}: refused in ${ms} ms`)
  }
  refused(edit(r => { r.setup.lists[0].units[3].count = 1e9 }), 'a unit of a billion models', /models/)
  refused(edit(r => { r.setup.lists[0].units[3].count = 2.5 }), 'half a model', /models/)
  refused(edit(r => { r.setup.lists[1].units = Array.from({ length: 61 }, () => r.setup.lists[1].units[0]) }), 'too many units', /at most 60 units/)
  refused(edit(r => { r.setup.lists[0].units[0].entryId = 'no-such-entry' }), 'an entry the army does not have', /not an entry/)
  refused(edit(r => { r.setup.lists[0].army = 'atlantis' }), 'an army there is not', /no known army/)
  refused(edit(r => { r.setup.lists[0].units[0].options = [999] }), 'an option out of range', /option/)
  refused(edit(r => { r.setup.seed = 'x' }), 'a seed that is text', /seed/)
  refused(edit(r => { r.setup.seed = 1.5 }), 'a seed with a fraction', /seed/)
  refused(edit(r => { r.setup.rounds = 1e6 }), 'a million rounds', /rounds/)
  refused(edit(r => { r.setup.scenario = 'toString' }), 'a scenario that is a property name', /scenario/)
  refused(edit(r => { r.setup.lists[0].points = 1e12 }), 'absurd points', /points/)
  refused(edit(r => { r.setup.cheat = true }), 'an option the game does not have', /option "cheat"/)
  refused(edit(r => { r.setup.mapData = { id: 'x', name: 'x', features: Array.from({ length: 201 }, () => ({ kind: 'hill', at: { x: 1, y: 1 }, size: 2, poly: [{ x: 0, y: 0 }, { x: 1, y: 1 }] })) } }), 'a map of 201 features', /features/)
  refused(edit(r => { r.setup.mapData = { id: 'x', name: 'x', features: [{ kind: 'hill', at: { x: 1e9, y: 1 }, size: 2, poly: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }] } }), 'a feature off the table', /off the table/)
  refused(edit(r => { r.setup.mapData = { id: 'x', name: 'x', features: [{ kind: 'lava', at: { x: 1, y: 1 }, size: 2, poly: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }] } }), 'a feature of no known kind', /kind/)
  refused(edit(r => { r.actions = Array.from({ length: 30000 }, () => ({ type: 'note', kind: '', text: 'x' })) }), '30000 actions', /more than 20000 actions/)
  refused(edit(r => { r.actions[r.actions.length - 1] = { type: 'move', unit: 'u1', plan: Array.from({ length: 1e5 }, () => ({ type: 'forward', d: 0.01 })) } }), 'a plan of 100000 steps', /plan/)
  refused(edit(r => { r.actions[0] = { type: 'constructor' } }), 'an action type constructor', /no known type/)
  refused(edit(r => { r.actions[0] = { type: 'toString' } }), 'an action type toString', /no known type/)
  refused(edit(r => { r.actions[0] = { type: 'move', unit: 'u1; alert(1)', plan: [] } }), 'a unit id that is not one', /unit/)
  refused(edit(r => { r.actions[0] = { type: 'deploy', unit: 'u1', pos: { x: 1e300, y: 0 } } }), 'a point off the table', /pos/)
  refused(edit(r => { r.actions[0] = { type: 'deploy', unit: 'u1', pos: { x: 1, y: 1 }, facing: 1e300 } }), 'a facing of no sensible size', /facing/)
  refused(edit(r => { r.actions[0] = { type: 'note', kind: '', text: 'x', extra: 1 } }), 'a field no action has', /field "extra"/)
  refused(edit(r => { r.actions[0] = { type: 'cast', unit: 'u1', spell: 'x', bound: { slug: 'x', power: 1e9 } } }), 'a bound spell of absurd power', /bound/)
  refused(edit(r => { r.actions[0] = { type: 'fight', index: 0, answers: Array.from({ length: 201 }, () => ({ side: 0, i: 0 })) } }), '201 answers', /answer/)
  refused(edit(r => { r.actions[0] = { type: 'fight', index: 0, answers: [{ side: 0, p: { x: 1, y: 1, z: 1 } }] } }), 'a point answer with more in it', /answer/)
  refused(edit(r => { r.savedAt = 'yesterday' }), 'a date that is not an ISO date', /date/)
  refused(edit(r => { r.savedAt = '2026-13-45T99:00:00Z' }), 'an impossible date', /date/)
  // and the good one still loads
  const ok = readSavedBattle(text)
  assert.ok(ok.ok, ok.reason)
  assert.equal(checkSavedBattle(ok.record), null)
})

test('a long replay lets the page breathe: it waits for the event loop as it goes, and says how far it has got', async () => {
  const opts = { lists: DEFAULT_LISTS, seed: 4 }
  const actions = Array.from({ length: 450 }, (_, k) => ({ type: 'note', kind: '', text: `line ${k}` }))
  let ticks = 0
  const timer = setInterval(() => { ticks++ }, 0)
  const progress = []
  try {
    const game = await replay(opts, actions, { onProgress: (done, total) => progress.push([done, total]) })
    assert.equal(game.actions.length, 450)
  } finally { clearInterval(timer) }
  assert.ok(ticks >= 2, `timers ran during the replay (${ticks})`)
  assert.deepEqual(progress.map(p => p[0]), [100, 200, 300, 400, 450])
  assert.ok(progress.every(p => p[1] === 450))
})

// A move plan from a file or the other copy is untrusted. checkMove walks each step a quarter inch at a time, looking
// for units and terrain in the way, so a plan of many long steps could keep it busy for seconds: checkAction keeps
// each step and the whole plan to a sensible length, and checkMove stops walking once the plan has used more
// Movement than the unit could have. A move within its Movement comes out as it always did.
test('a move plan of the longest steps there may be is refused, or worked out, at once', () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  game.phase = 'movement'; game.sub = 'remaining'; game.round = 1; game.active = 0
  const u = game.units.find(x => x.side === 0 && x.name.includes('Halberdiers'))
  Object.assign(u, { placed: true, pos: { x: 36, y: 30 }, facing: -Math.PI / 2 })
  const M = movementOf(u)
  // the limits on one step and on the whole plan
  const plan200 = Array.from({ length: 200 }, () => ({ type: 'forward', d: 60 }))
  assert.match(checkAction({ type: 'move', unit: u.id, plan: plan200 }), /plan/, 'two hundred 60" steps: too far in all')
  assert.match(checkAction({ type: 'move', unit: u.id, plan: [{ type: 'forward', d: 61 }] }), /plan/, 'one step longer than 60"')
  assert.match(checkAction({ type: 'move', unit: u.id, plan: [{ type: 'wheel', angle: 2 * Math.PI + 0.01 }] }), /plan/, 'a wheel of more than a full circle')
  // the longest plan checkAction lets through: 120" forward and 198 full-circle wheels
  const longest = [{ type: 'forward', d: 60 }, { type: 'forward', d: 60 }, ...Array.from({ length: 198 }, (_, k) => ({ type: 'wheel', angle: (k % 2 ? -2 : 2) * Math.PI }))]
  assert.equal(checkAction({ type: 'move', unit: u.id, plan: longest }), null)
  const wheels = Array.from({ length: 200 }, (_, k) => ({ type: 'wheel', angle: (k % 2 ? -2 : 2) * Math.PI }))
  for (const [plan, what] of [[longest, 'the longest plan an action may carry'], [wheels, '200 full-circle wheels'], [plan200, '200 steps of 60" (straight to the rules)']]) {
    const t0 = performance.now()
    const r = checkMove(game, u, plan)
    const ms = performance.now() - t0
    assert.equal(r.ok, false, what)
    assert.match(r.reason, /^it needs .* and has /, `${what}: refused for its distance (${r.reason})`)
    assert.ok(ms < 200, `${what}: worked out in ${ms.toFixed(0)} ms`)
  }
  // a move within its Movement is as before: allowed, its inches counted in full; one a little over is refused
  const ok = checkMove(game, u, [{ type: 'forward', d: M }])
  assert.ok(ok.ok, ok.reason); assert.equal(ok.used, M)
  const over = checkMove(game, u, [{ type: 'forward', d: M / 2 }, { type: 'forward', d: M / 2 + 0.5 }])
  assert.equal(over.ok, false); assert.match(over.reason, new RegExp(`^it needs ${(M + 0.5).toFixed(1)}" and has ${M}"`))
})

test('stateHash covers every field the rules keep on the game, and leaves out the screen\'s and the record\'s own', async () => {
  const { opts, game } = await playBattle(8, 1)
  const h = stateHash(game)
  const again = await replay(JSON.parse(JSON.stringify(opts)), JSON.parse(JSON.stringify(game.actions)))
  assert.equal(stateHash(again), h, 'two copies of the same battle: the same fingerprint, though none of their objects are the same')
  // (each field set to something else, then put back as it was: there or not there)
  const changes = (why, key, value, on = game) => {
    const had = Object.hasOwn(on, key); const was = on[key]
    on[key] = typeof value === 'function' ? value(was) : value
    assert.notEqual(stateHash(game), h, why)
    if (had) on[key] = was; else delete on[key]
    assert.equal(stateHash(game), h, `${why}: put back`)
  }
  changes('a War Cry! used', 'waaaghUsed', [true, true, 'probe'])
  changes('a ploy used', 'ployUsed', { probe: 1 })
  changes('trophies taken', 'trophies', ['probe'])
  changes('the spells taken', 'spellsTaken', [['probe'], []])
  changes('who went first', 'first', v => 1 - v)
  changes('the next unit id', 'nextUnitId', v => v + 1)
  changes('the Vanguard stage done', 'vanguardStageDone', v => !v)
  changes('the last shooter (a unit, named by its id)', 'lastShooter', game.units[3])
  if (game.terrain.length) changes('a terrain feature\'s own state', 'hashProbe', 2, game.terrain[0])
  // a field that is null or undefined is the same as no field
  game.hashProbeA = undefined; game.hashProbeB = null; assert.equal(stateHash(game), h); delete game.hashProbeA; delete game.hashProbeB
  // left out: the log, the actions, the options, the screen's callbacks and notes, what only the view draws
  const left = { log: [...game.log, { kind: '', text: 'x' }], actions: [], setup: { other: 1 }, lastAction: { type: 'x' }, acting: 3, listeners: new Set([() => 1]), onError: () => 1, onShot: () => 1, lastShot: { kind: 'flame' }, lastLine: { from: 1 }, _note: 1 }
  const was = {}
  for (const k of Object.keys(left)) { was[k] = game[k]; game[k] = left[k] }
  try { assert.equal(stateHash(game), h, 'none of the left-out keys counts') } finally { for (const k of Object.keys(left)) { if (was[k] === undefined) delete game[k]; else game[k] = was[k] } }
  assert.equal(stateHash(game), h)
})

test('a saved battle naming a magic item or lore every object has (toString, constructor) is refused', async () => {
  const { game } = await playBattle(3, 1)
  const text = JSON.stringify(savedBattle(game, { now: new Date('2026-11-28T12:00:00Z') }))
  const edit = fn => { const r = JSON.parse(text); fn(r); return JSON.stringify(r) }
  assert.match(readSavedBattle(edit(r => { r.setup.lists[0].units[0].items = ['toString'] })).reason, /magic item the game does not have/)
  assert.match(readSavedBattle(edit(r => { r.setup.lists[0].units[0].champItems = ['constructor'] })).reason, /magic item the game does not have/)
  assert.match(readSavedBattle(edit(r => { r.setup.lists[0].units[0].lore = 'hasOwnProperty' })).reason, /lore the game does not have/)
  assert.equal(spellById('constructor'), null, 'no spell named constructor')
  assert.ok(readSavedBattle(text).ok)
})

test('a point picked far off the table is ignored: the screen says "Not there." (not the log), and it waits before asking again', async () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 2 })
  const action = { type: 'note' }
  const notices = []
  let picks = 0
  let ticks = 0
  const timer = setInterval(() => { ticks++ }, 0)
  // a picker that answers at once: twice far off the table, then on it
  const uiPick = async () => (++picks <= 2 ? { x: 500, y: 500 } : { x: 10, y: 10 })
  const logBefore = game.log.length
  try {
    const p = await makePickPoint(game, action, uiPick, { cursor: { n: 0 }, uiNotice: t => notices.push(t) })('Where?')
    assert.deepEqual(p, { x: 10, y: 10 })
  } finally { clearInterval(timer) }
  assert.deepEqual(notices, ['Not there.', 'Not there.'])
  assert.equal(game.log.length, logBefore, 'nothing in the roll log')
  assert.deepEqual(action.answers, [{ side: game.active, p: { x: 10, y: 10 } }], 'only the point on the table is kept')
  assert.ok(ticks >= 1, `the page had its turn between the clicks (${ticks})`)
})

// WAP Rulebook p.50-51: the roll for the first turn comes after the Vanguard moves. A second beginBattle while any are
// left (online: a Start battle button left on the friend's screen) is refused: kept as a refused action, the board unchanged.
test('beginBattle is refused while Vanguard moves are left', async () => {
  const game = createGame({ lists: DEFAULT_LISTS, seed: 7 })
  const { io } = players()
  const w = act(game, { type: 'deployRollOff' }, io)
  act(game, { type: 'deployFirst', side: w }, io)
  for (let i = 0; i < 300 && whoDeploys(game) != null; i++) {
    const side = whoDeploys(game)
    const u = deployable(game, side)[0]
    const facing = side === 0 ? -Math.PI / 2 : Math.PI / 2
    let done = false
    for (let k = 0; k < 900 && !done; k++) {
      const pos = { x: 3 + (k % 66), y: (side === 0 ? 34 : 14) + (side === 0 ? 1 : -1) * Math.floor(k / 66) * 2.5 }
      if (deployUnit(game, u, { pos, facing, files: u.files, dry: true }).ok) done = act(game, { type: 'deploy', unit: u.id, pos, facing, files: u.files, formation: u.formation }, io).ok
    }
    assert.ok(done, `${u.name} could not be deployed`)
  }
  const r = await act(game, { type: 'beginBattle' }, io)
  assert.ok(r.vanguard, 'the default Orc list has Fast Cavalry, so there are Vanguard moves')
  const before = { vanguard: JSON.stringify(game.vanguard), hash: stateHash(game) }
  const again = await act(game, { type: 'beginBattle' }, io)
  assert.equal(again.ok, false)
  assert.match(again.reason, /Vanguard/)
  assert.equal(JSON.stringify(game.vanguard), before.vanguard, 'the Vanguard moves carry on')
  assert.equal(game.phase, 'deploy')
  for (let k = 0; k < 40 && game.vanguard; k++) act(game, { type: 'vanguardPass', unit: vanguardUnits(game, game.vanguard.turn)[0].id }, io)
  const last = await act(game, { type: 'beginBattle' }, io)
  assert.ok(last.winner != null || last.chooser != null || last.started, 'with the Vanguard moves made, the battle begins')
})
