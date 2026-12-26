// The second round of army rules connected in rules/armyWiring.js.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, rulesOf } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { armyHooks } from './armies/index.js'
import './game.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); u.pos = { x: 20 + side * 5, y: 20 }; u.facing = 0; return u }
const world = (...units) => ({ units, sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, rng: rngOf(3), log: [], listeners: new Set(), effects: [], terrain: [] })
const foe = () => field('empire', 'halberdiers', 20, 1)

test('Life Eater: 6s give back lost Wounds and no more than were lost', () => {
  const s = field('chaos-daemons', 'bloodborn-beast', 1, 0)
  const full = s.models[0].wounds
  s.models[0].wounds -= 2
  armyHooks.woundDealt(world(s), s, { n: 60, target: foe() })
  assert.equal(s.models[0].wounds, full)
})
test('Blood Frenzy: Frenzy after causing a Wound, gone two turns later', () => {
  const u = field('lizardmen', 'thunder-raptor-riders', 4, 0)
  const g = world(u)
  armyHooks.woundDealt(g, u, { n: 1, target: foe() })
  assert.ok(rulesOf(u).includes('Frenzy'))
  g.round = 3
  armyHooks.turnStart(g, null, {})
  assert.equal(u.status.bloodFrenzyUntil, null)
})
test('Champion of Estalia and Hero of Albion add combat result for that round only', () => {
  for (const [army, id] of [['estalia', 'santiago-de-vivar'], ['albion', 'cormac-chath']]) {
    const u = field(army, id, 1, 0)
    const g = world(u)
    armyHooks.woundDealt(g, u, { n: 8, target: foe() })
    assert.ok(armyHooks.combatResult(g, u, { sides: [[u], []] }) > 0, id)
    g.active = 1
    assert.equal(armyHooks.combatResult(g, u, { sides: [[u], []] }), 0, id)
  }
})
test('a Werebeast and a Tercio that stood still have no flanks; a Tercio that moved has', () => {
  const w = field('northland', 'werebeast', 1, 0)
  assert.ok(armyHooks.flankDenied(world(w), w, {}))
  const t = field('estalia', 'tercios', 20, 0)
  assert.ok(armyHooks.flankDenied(world(t), t, {}))
  t.status.moved = true
  assert.ok(!armyHooks.flankDenied(world(t), t, {}))
})
test('Bitter Cruelty adds the flank bonus again when the Ettin charged the flank', () => {
  const u = field('northland', 'cursed-ettin', 1, 0)
  const f = foe()
  f.engagedWith = { [u.id]: 'left' }
  u.status.charged = true
  u.status.chargedUnit = f.id
  assert.equal(armyHooks.combatResult(world(u, f), u, { sides: [[u], [f]] }), 1)
  u.status.head = 'Savage'
  assert.equal(armyHooks.combatResult(world(u, f), u, { sides: [[u], [f]] }), 0)
})
test('War Fury re-rolls charge 1s and never shortens the charge', () => {
  const u = field('albion', 'warriors', 20, 0)
  const g = world(u)
  const ctx = { dice: [1, 1], kept: 1, swift: false, rollDie: () => 5, d3: () => 0 }
  armyHooks.chargeRange(g, u, ctx)
  assert.deepEqual(ctx.rerolled, { dice: [5, 5], kept: 5 })
})
test('Slave Levies test Leadership at the start of their turn', () => {
  const u = field('araby', 'slave-levies', 20, 0)
  const g = world(u)
  armyHooks.turnStart(g, null, {})
  assert.ok(g.log.some(l => /Slavemaster test/.test(l.text || l.msg || JSON.stringify(l))))
})
