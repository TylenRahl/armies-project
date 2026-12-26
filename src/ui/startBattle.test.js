// Deploy every unit of the default lists, press "Start battle" (startBattle), reach the first Movement sub-phase, and
// build every wizard's unit-card line: no throw, and the spells named are the WAP ones (data/wap/lores.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from '../rules/defaultLists.js'
import { createGame, deployUnit, startBattle, whoDeploys, deployable, holdInReserve } from '../rules/game.js'
import { beginTurn } from '../rules/turn.js'
import { canReserve } from '../rules/ambush.js'
import { spellById } from '../data/wap/lores.js'
import { wizardLine } from './wizardLine.js'

test('deploy, start battle, first Movement sub-phase, wizard cards name WAP spells', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5 })
  const wizards = g.units.filter(u => u.wizard?.spells?.length)
  assert.ok(wizards.length > 0, 'the default lists have a wizard')
  for (const w of wizards) {
    const line = wizardLine(w)
    for (const id of w.wizard.spells) {
      assert.ok(spellById(id), `${id} is a WAP spell id`)
      assert.ok(line.includes(spellById(id).name), `${line} names ${spellById(id).name}`)
    }
  }
  // deploy everything in a simple grid, each side in its own zone
  const next = { 0: 4, 1: 4 }, row = { 0: 0, 1: 0 }
  for (let i = 0; i < 200; i++) {
    const side = whoDeploys(g)
    if (side == null) break
    const u = deployable(g, side)[0]
    if (canReserve(u) && holdInReserve(g, u).ok) continue
    let r = null
    for (let k = 0; k < 600 && !r?.ok; k++) {
      const x = 2 + (k % 70), y = (side === 0 ? 37 : 11) + (side === 0 ? 1 : -1) * Math.floor(k / 70) * 2.5
      r = deployUnit(g, u, { pos: { x, y }, facing: side === 0 ? -Math.PI / 2 : Math.PI / 2 })
    }
    assert.ok(r?.ok, `${u.name}: ${r?.reason}`)
  }
  assert.doesNotThrow(() => { startBattle(g, 0); beginTurn(g) })
  assert.equal(g.phase, 'movement')
  assert.equal(g.sub, 'start')
  for (const w of g.units.filter(u => u.wizard?.spells?.length)) assert.doesNotThrow(() => wizardLine(w))
})
