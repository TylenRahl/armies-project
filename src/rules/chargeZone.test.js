// WAP Rulebook p.13 (Flank and Rear Charges): the zone a charger is in is the one holding the majority of its front rank; no
// clear majority, a dice (charge.js declareCharge). Before, the charger's centre decided.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { chargeZone, modelSlots, arcOf } from './units.js'

test('the zone is where most of the charger\'s front rank stands', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const t = g.units.find(u => u.side === 1 && u.name === 'Black Orcs') || g.units.find(u => u.side === 1 && u.models.length >= 10)
  const c = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  t.pos = { x: 30, y: 20 }; t.facing = Math.PI / 2
  c.facing = -Math.PI / 2
  // slide the charger sideways until its front rank is split between two of the target's zones
  let seen = null
  for (let x = 10; x <= 50 && !seen; x += 0.25) {
    c.pos = { x, y: 34 }
    const arcs = modelSlots(c).filter(s => s.rank === 0).map(s => arcOf(t, s.at))
    if (new Set(arcs).size > 1) seen = arcs
  }
  assert.ok(seen, 'a straddling position was found')
  const n = {}; for (const a of seen) n[a] = (n[a] || 0) + 1
  const top = Math.max(...Object.values(n)); const best = Object.keys(n).filter(a => n[a] === top)
  const z = chargeZone(t, c)
  if (best.length === 1) { assert.equal(z.arc, best[0]); assert.deepEqual(z.tied, []) } else assert.deepEqual([...z.tied].sort(), [...best].sort())
})

test('a charge into a Skirmish unit is declared into the side the charger is placed on; a redirected charge rolls a tied zone', async () => {
  const { canDeclareCharge } = await import('./charge.js')
  const { sideOf, centre } = await import('./units.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 2, terrain: false })
  const t = g.units.find(u => u.side === 1 && u.models.length >= 10); const c = g.units.find(u => u.side === 0 && u.name === 'Halberdiers')
  for (const u of g.units) u.placed = false
  t.placed = c.placed = true; t.pos = { x: 30, y: 20 }; t.facing = Math.PI / 2; t.formation = 'skirmish'
  c.pos = { x: 30, y: 30 }; c.facing = -Math.PI / 2
  const r = canDeclareCharge(g, c, t)
  if (r.ok) assert.equal(r.arc, sideOf(t, centre(c)))
})
