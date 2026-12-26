import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { act, stateHash, replay, cancelIndex, checkAction } from './actions.js'
import { controllerOf } from '../ui/lockstep.js'
import { createComputer, armyStyle } from './computer.js'
import { DEFAULT_LISTS, MORE_LISTS } from './defaultLists.js'
import { savedBattle, checkSavedBattle } from './savedBattle.js'

const ALL = [...DEFAULT_LISTS, ...MORE_LISTS]

// computer against computer, to the end; returns the game and how often each action was taken
async function battle (lists, seed) {
  const game = createGame({ lists, seed })
  const players = [createComputer(), createComputer()]
  const did = {}
  const io = {
    ask: (q, answers, { side }) => players[side].answer(q, answers.map(([l]) => l), cancelIndex(answers)),
    pickPoint: (q, cancelLabel, o) => players[o.side].point(game, o.side, q)
  }
  // (io.ask is given [label, index] pairs, as the screen is)
  for (let n = 0; n < 4000 && game.phase !== 'over'; n++) {
    const side = controllerOf(game)
    const a = players[side].next(game, side)
    assert.ok(a, `stuck: ${game.phase}/${game.sub}, side ${side}, after ${game.actions.length} actions: ${game.log.slice(-4).map(l => l.text).join(' | ')}`)
    assert.equal(checkAction(a), null, JSON.stringify(a))
    did[a.type] = (did[a.type] || 0) + 1
    await act(game, a, io)
  }
  assert.equal(game.phase, 'over', `not over after 4000 actions: round ${game.round} ${game.sub}: ${game.log.slice(-4).map(l => l.text).join(' | ')}`)
  return { game, did }
}

test('two computers play a battle to its end, and it replays the same', async () => {
  const { game, did } = await battle([ALL[0], ALL[1]], 7)
  assert.ok(did.move && did.fight && did.shoot, JSON.stringify(did))
  const again = await replay(game.setup, game.actions)
  assert.equal(stateHash(again), stateHash(game))
})

test('every built-in army can be played by the computer', { timeout: 600000 }, async () => {
  const bad = []
  for (let i = 0; i < ALL.length; i++) {
    const lists = [ALL[i], ALL[(i + 1) % ALL.length]]
    try { await battle(lists, 100 + i) } catch (e) { bad.push(`${lists[0].name} v ${lists[1].name}: ${e.stack.split('\n').slice(0, 4).join(' / ')}`) }
  }
  assert.deepEqual(bad, [])
})

test('armyStyle tells a shooting army from a fighting one', () => {
  const styles = new Set(ALL.map(l => armyStyle(createGame({ lists: [l, l], seed: 1 }), 0)))
  assert.ok(styles.size > 1, [...styles].join())
})

test('a saved battle keeps the computer as the red side', () => {
  const rec = savedBattle(createGame({ lists: [ALL[0], ALL[1]], seed: 1, computer: 1 }))
  assert.equal(rec.setup.computer, 1)
  assert.equal(checkSavedBattle(rec), null)
  rec.setup.computer = 0
  assert.match(checkSavedBattle(rec), /computer/)
})

test('the computer does not deploy a unit facing impassable ground (it would be caught there under the 1" rule)', async () => {
  const { inTheWay } = await import('./computer.js')
  const lists = [ALL.find(l => /Dark Elf rules/.test(l.name)), ALL.find(l => /Minotaur rules/.test(l.name))]
  let stuck = 0; let total = 0
  for (const seed of [1, 2, 3, 4]) {
    const game = createGame({ lists, seed, map: 'test-ground-8x4', terrain: false })
    const players = [createComputer(), createComputer()]
    const io = { ask: (q, answers, { side }) => players[side].answer(q, answers.map(([l]) => l), cancelIndex(answers)), pickPoint: (q, c, o) => players[o.side].point(game, o.side, q) }
    for (let n = 0; n < 400 && game.phase === 'deploy'; n++) {
      const side = controllerOf(game); const a = players[side].next(game, side)
      if (!a) break
      await act(game, a, io)
    }
    for (const u of game.units.filter(x => x.placed && !x.status.joinedTo && !x.status.removed)) { total++; if (inTheWay(game, u, { x: u.pos.x, y: u.pos.y }, u.facing) >= 90) stuck++ }
  }
  assert.ok(total > 40)
  assert.ok(stuck / total < 0.05, `${stuck} of ${total} units set down facing impassable ground`)
})
