import test from 'node:test'
import assert from 'node:assert/strict'
import { alignmentOf, baseRelation, worse, EFFECTS, isFragile, splitWindsDice, mayDispel, fragileRoll, initAlliance, contingentProblems } from './alliances.js'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'

test('alignment lists, p.84-85', () => {
  assert.equal(alignmentOf('empire'), 'order'); assert.equal(alignmentOf('orcs-goblins'), 'destruction')
  assert.equal(alignmentOf('desert-dead'), 'non-aligned'); assert.equal(alignmentOf('northland'), 'non-aligned')
  assert.equal(alignmentOf('chaos-dwarfs'), 'destruction')
})
test('relations, p.85', () => {
  assert.equal(baseRelation('empire', 'empire'), 'bound')
  assert.equal(baseRelation('empire', 'high-elves'), 'trusted')
  assert.equal(baseRelation('empire', 'desert-dead'), 'suspicious')
  assert.equal(baseRelation('desert-dead', 'desert-dead'), 'bound')
  assert.equal(baseRelation('empire', 'ratmen'), 'desperate')
  assert.equal(baseRelation('araby', 'araby'), 'bound')
})
test('effects of each relation, p.85', () => {
  assert.equal(EFFECTS.bound.join, true); assert.equal(EFFECTS.trusted.join, false)
  assert.equal(EFFECTS.trusted.friendly, true); assert.equal(EFFECTS.suspicious.friendly, false)
  assert.equal(EFFECTS.desperate.enemyForTargeting, true); assert.equal(EFFECTS.desperate.expendable, true)
  assert.equal(EFFECTS.desperate.dangerousWhenFledThrough, true)
})
test('one step worse never passes desperate (p.85)', () => {
  assert.equal(worse('trusted'), 'suspicious'); assert.equal(worse('suspicious'), 'desperate'); assert.equal(worse('desperate'), 'desperate')
})
test('fragile: Ratmen, Dark Elves, Hobgoblins (p.85); the roll is logged and seeded', () => {
  assert.ok(isFragile(['empire', 'ratmen'])); assert.ok(!isFragile(['empire', 'dwarfs']))
  const g = createGame({ lists: DEFAULT_LISTS, seed: 2, terrain: false })
  assert.equal(fragileRoll(g, 0), null) // no allies: no roll
  g.alliance = initAlliance([{ army: 'empire', allies: ['ratmen'] }, { army: 'dwarfs' }])
  const r = fragileRoll(g, 0)
  assert.ok(r >= 1 && r <= 6); assert.equal(g.alliance.worse[0], r <= 3 ? 1 : 0)
  assert.ok(g.log.some(l => /Fragile alliance/.test(l.text)))
})
test('magic dice split and dispelling, p.85', () => {
  assert.equal(splitWindsDice(8, ['trusted', 'suspicious'], [1, 1]).free, true)
  assert.deepEqual(splitWindsDice(7, ['desperate'], [1, 1]), { shares: [3, 3], spare: 1 })
  assert.deepEqual(splitWindsDice(6, ['desperate'], [1, 0]), { shares: [6, 0], spare: 0 })
  assert.equal(mayDispel(['desperate']), false); assert.equal(mayDispel(['desperate', 'trusted']), true)
})
test('each allied army needs its own General and BSB, p.84', () => {
  assert.equal(contingentProblems([{ army: 'a', hasGeneral: true, hasBSB: true }]).length, 0)
  assert.equal(contingentProblems([{ army: 'a', hasGeneral: true, hasBSB: false }, { army: 'b', hasGeneral: false, hasBSB: true }]).length, 2)
})

import { bsbNear, leadershipFor } from './leadership.js'
import { canJoin } from './joining.js'
function allyGame () {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  const mine = g.units.filter(u => u.side === 0)
  const unit = mine.find(u => !(u.troopType || []).includes('Character') && u.models.length > 3)
  const ch = mine.find(u => u !== unit && (u.troopType || []).includes('Character'))
  for (const u of [unit, ch]) { u.placed = true; u.status.removed = false; u.status.fleeing = false }
  unit.pos = { x: 20, y: 20 }; ch.pos = { x: 22, y: 20 }
  return { g, unit, ch }
}
test('allies p.85: Hold Your Ground! only from a Bound by Blood BSB', () => {
  const { g, unit, ch } = allyGame()
  for (const u of g.units) if (u.side === 0) u.isBSB = false
  ch.isBSB = true; unit.army = 'empire'; ch.army = 'empire'
  assert.equal(bsbNear(g, unit), true)
  ch.army = 'high-elves' // Trusted: no Hold Your Ground
  assert.equal(bsbNear(g, unit), false)
})
test('allies p.85: allied characters cannot join below Bound by Blood', () => {
  const { g, unit, ch } = allyGame()
  unit.army = 'empire'; ch.army = 'high-elves'
  const r = canJoin(g, ch, unit)
  assert.equal(r.ok, false); assert.match(r.reason, /Bound by Blood/)
})
