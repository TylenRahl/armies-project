// The 500-point starter armies (quickLists.js, made by tools/quick-lists.mjs): one for every army, each legal by the
// army builder's own checks (WAP Rulebook p.83 composition), within 500 points, with a General, and each a battle
// the game can set up.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QUICK_LISTS } from './quickLists.js'
import { PLAYABLE, checkList, findEntry } from './roster.js'
import { createGame } from './game.js'

test('there is a 500-point starter army for every army', () => {
  assert.deepEqual(QUICK_LISTS.map(l => l.army).sort(), [...PLAYABLE].sort())
})

test('every starter army passes the army builder\'s checks, within 500 points, with a General', () => {
  for (const list of QUICK_LISTS) {
    const r = checkList(list)
    assert.deepEqual(r.problems, [], `${list.name}: ${r.problems.join('; ')}`)
    assert.ok(r.total <= 500 && r.total >= 300, `${list.name}: ${r.total} points`)
    const general = list.units.find(u => u.command.some(i => /General/.test(findEntry(list.army, u.entryId).command[i]?.name)))
    assert.ok(general, `${list.name} has a General`)
  }
})

test('every starter army can be set up as a battle against another', () => {
  for (const list of QUICK_LISTS) {
    const game = createGame({ lists: [list, QUICK_LISTS[0]], seed: 3 })
    assert.ok(game.units.some(u => u.side === 0), `${list.name} fields units`)
  }
})

// Book notes the army builder's checkList does not know yet (roster.js LIMITS is keyed by Old World ids): checked
// here for the starter armies that use those units.
test('starter armies keep the book notes checkList does not check', () => {
  const ids = army => QUICK_LISTS.find(l => l.army === army).units.map(u => u.entryId)
  const count = (army, list) => ids(army).filter(id => list.includes(id)).length
  // sources/text/beastmen.txt, Ungor Archers notes: no more units of Ungor Archers than of Ungor Herds or Ungor Raiders
  assert.ok(count('beastmen', ['ungor-archers']) <= count('beastmen', ['ungor-herd', 'ungor-raiders']))
  // sources/text/norsca.txt, Bowmen notes: no more units of Bowmen than of Bondsmen and/or Marauders
  assert.ok(count('norsca', ['bowmen']) <= count('norsca', ['bondsmen', 'marauders']))
  // sources/text/tomb-kings.txt p.4, The Hierophant: the army's Wizard uses the Lore of Nehekhara
  const tk = QUICK_LISTS.find(l => l.army === 'tomb-kings').units[0]
  assert.equal(tk.lore, 'tomb-kings-nehekhara')
})
