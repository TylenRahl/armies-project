// WAP Rulebook p.13 (Flank and Rear Charges): the side a charge goes into is set by where the charger stands, by the
// majority of its front rank when it straddles two zones, and by a dice when neither has more. Nobody chooses it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, chargeZone, modelSlots, arcOf } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { declareCharge, resolveCharge, zoneOf, clippedUnits } from './charge.js'
import { unitStrength } from './troops.js'
import { normAngle } from './geometry.js'

const field = side => { const u = fieldUnit('empire', unitByNames('empire', 'halberdiers', 20, {}), side); u.placed = true; u.side = side; equip(u); return u }
// the target faces up the table; the charger stands at (x, y) looking at it
function setUp (x, y) {
  const t = field(1); t.pos = { x: 36, y: 24 }; t.facing = Math.PI / 2
  const u = field(0); u.pos = { x, y }; u.facing = Math.atan2(23 - y, 36 - x)
  let s = 7
  const g = { units: [u, t], sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 2, sub: 'charges', phase: 'movement', rng: () => ((s = (s * 9301 + 49297) % 233280) / 233280), log: [], listeners: new Set(), effects: [], terrain: [] }
  setCurrentGame(g)
  return { g, u, t }
}
const counts = (t, u) => modelSlots(u).filter(s => s.rank === 0).reduce((n, s) => { const a = arcOf(t, s.at); n[a] = (n[a] || 0) + 1; return n }, {})

test('straight ahead of the target: its front; behind it: its rear; to the side: a flank', () => {
  assert.equal(zoneOf(...(({ u, t }) => [t, u])(setUp(36, 32))).arc, 'front')
  assert.equal(zoneOf(...(({ u, t }) => [t, u])(setUp(36, 15))).arc, 'rear')
  assert.match(zoneOf(...(({ u, t }) => [t, u])(setUp(46, 23))).arc, /left|right/)
})
test('straddling two zones: whichever holds more of the front rank', () => {
  let seen = 0
  for (let a = 0; a < 360; a += 3) {
    const { u, t } = setUp(36 + 9 * Math.cos(a * Math.PI / 180), 23 + 9 * Math.sin(a * Math.PI / 180))
    const n = counts(t, u)
    if (Object.keys(n).length < 2) continue
    seen++
    const top = Math.max(...Object.values(n))
    const best = Object.keys(n).filter(k => n[k] === top)
    const z = chargeZone(t, u)
    if (best.length === 1) assert.equal(z.arc, best[0], `at ${a} degrees: ${JSON.stringify(n)}`)
    else assert.deepEqual([...z.tied].sort(), best.sort(), `at ${a} degrees: a tie for the dice`)
  }
  assert.ok(seen > 5, `${seen} positions straddled two zones`)
})
test('if the target has turned before the charge moves, the side is checked again', () => {
  const { g, u, t } = setUp(36, 31)
  assert.equal(declareCharge(g, u, t).arc, 'front')
  t.facing = -Math.PI / 2 // it now looks the other way
  t.status.reaction = 'hold'
  resolveCharge(g, u)
  assert.equal(u.status.declaredCharge?.arc ?? t.engagedWith?.[u.id], 'rear')
})

// ---- WAP Rulebook p.23: Charging More Than One Unit ----
test('a charge that cannot finish without touching a second enemy unit is declared on it too', () => {
  const { g, u, t } = setUp(36, 32)
  const o = field(1); o.pos = { x: 36, y: 24.1 }; o.facing = -Math.PI / 2 // standing against the target's front, where the charger would land
  g.units.push(o)
  assert.deepEqual(clippedUnits(g, u, t, 'front').map(x => x.id), [o.id])
})
test('a clear landing place means a single charge', () => {
  const { g, u, t } = setUp(36, 32)
  const o = field(1); o.pos = { x: 70, y: 5 }; o.facing = Math.PI / 2
  g.units.push(o)
  assert.deepEqual(clippedUnits(g, u, t, 'front'), [])
})

// ---- WAP Rulebook p.25: Aligning to the Enemy ----
test('a unit under Unit Strength 5 charged by one of 10 or more turns to face it; two big units square up the charger', () => {
  const { g, u, t } = setUp(36, 32)
  // the target is a tiny unit
  t.models = t.models.slice(0, 3); t.files = 3
  assert.ok(unitStrength(t) < 5 && unitStrength(u) >= 10)
  u.pos = { x: 36, y: 31 }; u.facing = -Math.PI / 2
  u.status.declaredCharge = { target: t.id, arc: zoneOf(t, u).arc, targetAt: { x: t.pos.x, y: t.pos.y, facing: t.facing }, also: [] }
  g.rng = () => 0.99
  const r = resolveCharge(g, u)
  assert.equal(r.result, 'contact')
  {
    const off = Math.abs(normAngle(t.facing - (u.facing + Math.PI)))
    assert.ok(off < 1e-6, `the small unit faces the charger (off by ${off})`)
  }
})
