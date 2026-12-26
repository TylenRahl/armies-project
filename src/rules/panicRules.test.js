// PANIC, as the WAP Rulebook p.69 says it (panic.test.js has the thresholds and the friend destroyed).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { unitStrength } from './troops.js'
import { panicTest, afterShooting, panicFromFriend, standAndShoot } from './shooting.js'
import { declareCharge, resolveCharge } from './charge.js'

const rngOf = seed => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (side, id = 'halberdiers', count = 20) => { const u = fieldUnit('empire', unitByNames('empire', id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
function setUp (gap = 9, a = field(0), b = field(1)) {
  a.pos = { x: 36, y: 12 }; a.facing = Math.PI / 2
  b.pos = { x: 36, y: 12 + gap }; b.facing = -Math.PI / 2
  const g = { units: [a, b], sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 2, sub: 'charges', phase: 'movement', rng: rngOf(1), log: [], listeners: new Set(), effects: [], terrain: [] }
  setCurrentGame(g)
  return { g, a, b }
}
const text = g => g.log.map(l => l.text || '').join('\n')
const lose = (u, n) => { u.status.phaseStartUS = unitStrength(u); u.models.slice(0, n).forEach(m => { m.wounds = 0 }) }
const tested = g => (text(g).match(/Panic test/g) || []).length

test('a failed Panic test makes the unit flee', () => {
  const { g, a, b } = setUp()
  g.rng = () => 0.99 // sixes
  panicTest(g, a, b, 'test')
  assert.equal(a.status.fleeing, true)
})
test('losing 25% of the Unit Strength it began the phase with: a test', () => {
  const x = setUp(); lose(x.a, 5); afterShooting(x.g, x.a, x.b); assert.equal(tested(x.g), 1)
  const y = setUp(); lose(y.a, 4); afterShooting(y.g, y.a, y.b); assert.equal(tested(y.g), 0)
})
test('only one Panic test a phase', () => {
  const { g, a, b } = setUp()
  g.rng = () => 0 // passes
  lose(a, 6); afterShooting(g, a, b); afterShooting(g, a, b)
  panicFromFriend(g, a, b, 'again')
  assert.equal(tested(g), 1)
})
test('none while in close combat', () => {
  const { g, a, b } = setUp()
  a.status.engaged = true
  lose(a, 10); afterShooting(g, a, b); panicFromFriend(g, a, b, 'friend')
  assert.equal(tested(g), 0)
})
test('none while already fleeing', () => {
  const { g, a, b } = setUp()
  a.status.fleeing = true
  lose(a, 10); afterShooting(g, a, b); panicFromFriend(g, a, b, 'friend')
  assert.equal(tested(g), 0)
})
test('chargers shot down by a quarter or more in a Stand and Shoot test at once, and a flight ends the charge', async () => {
  let panicked = 0; let fled = 0
  for (let seed = 1; seed <= 60 && !fled; seed++) {
    const { g, a, b } = setUp(9, field(0, 'halberdiers', 6), field(1, 'archers', 30))
    g.rng = rngOf(seed)
    assert.ok(declareCharge(g, a, b).ok)
    a.status.phaseStartUS = unitStrength(a)
    await standAndShoot(g, b, a)
    if (/Panic test/.test(text(g))) panicked++
    if (a.status.fleeing) {
      fled++
      assert.equal(a.status.declaredCharge, null)
      assert.equal(resolveCharge(g, a).result, 'failed')
    }
  }
  assert.ok(panicked > 0, 'no Panic test was ever taken')
})
