// The Shoot pips' preview (shooting.js shotPreview) and a single model's free pivots (movement.js pivotsFreely),
// added 2026-12-05. Units are found by name in the two default 2000-point lists (Empire, Orcs & Goblins).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { shoot, shotPreview } from './shooting.js'
import { checkMove, pivotsFreely } from './movement.js'

const byName = (g, n) => g.units.find(u => u.name === n)
function shootingGame () {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  g.phase = 'shooting'; g.terrain = []
  for (const u of g.units) u.placed = false
  const u = byName(g, 'Orc Archers'); const t = byName(g, 'Halberdiers')
  Object.assign(u, { pos: { x: 36, y: 30 }, facing: -Math.PI / 2, placed: true })
  Object.assign(t, { pos: { x: 36, y: 18 }, facing: Math.PI / 2, placed: true })
  return { g, u, t }
}

// WAP Rulebook p.26: BS3 hits on 4+; a shooter that moved -1; Multiple Shots a further -1
test('the Shoot pip preview gives the score the shot itself needs, and rolls nothing', async () => {
  for (const [moved, need] of [[false, 4], [true, 5]]) {
    const { g, u, t } = shootingGame()
    u.status.moved = moved
    const rng = JSON.stringify(g.rng.state()); const logLen = g.log.length
    const pv = shotPreview(g, u, t)
    assert.equal(JSON.stringify(g.rng.state()), rng, 'the dice are untouched')
    assert.equal(g.log.length, logLen, 'nothing is written to the log')
    assert.equal(pv.need, need)
    await shoot(g, u, t, async (q, o) => o[o.length - 1][1]) // "One shot each"
    const line = g.log.map(l => l.text).find(x => /hits on \d\+/.test(x))
    assert.match(line, need === 4 ? /hits on 4\+\./ : /= needs 5\+/)
  }
  const { g, u, t } = shootingGame()
  assert.equal(shotPreview(g, u, t).multipleShots, '2', 'a longbow may shoot twice (Multiple Shots (2))')
  assert.equal(shotPreview(g, u, t, null, { multiple: true }).need, 5)
})

test('a Multiple Shots choice made on the pip is not asked again', async () => {
  const { g, u, t } = shootingGame()
  const asked = []
  await shoot(g, u, t, async (q, o) => { asked.push(q); return o[0][1] }, { multiple: true })
  assert.ok(!asked.some(q => /Multiple Shots/.test(q)))
  assert.ok(g.log.some(l => /Multiple Shots -1 = needs 5\+/.test(l.text)))
})

// WAP Rulebook p.18: a single model, not a Chariot, pivots as often as it wishes at no cost and may still march
test('a lone character pivots freely; a ranked unit and a chariot do not', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  g.phase = 'movement'; g.sub = 'remaining'; g.terrain = []
  const F = d => ({ type: 'forward', d }); const T = q => ({ type: 'turn', quarters: q })
  const check = (name, plan, o = {}) => {
    const u = byName(g, name)
    for (const x of g.units) x.placed = x === u
    Object.assign(u, { pos: { x: 36, y: 24 }, facing: -Math.PI / 2 })
    u.status.moved = false
    return { u, r: checkMove(g, u, plan, o) }
  }
  const boss = check('Orc Warboss', [F(1), T(1), F(1), T(-1), F(2)])
  assert.ok(pivotsFreely(boss.u))
  assert.ok(boss.r.ok, boss.r.reason); assert.equal(boss.r.used, 4)
  assert.ok(check('Orc Warboss', [F(3), T(1), F(3)], { march: true }).r.ok, 'it may still march')
  const orcs = check('Black Orcs', [F(2), T(1), F(2), T(-1)])
  assert.ok(!pivotsFreely(orcs.u)); assert.ok(!orcs.r.ok)
  const chariot = check('Boar Chariot', [F(1), T(1), F(1), T(-1), F(1)])
  assert.ok(!pivotsFreely(chariot.u)); assert.ok(!chariot.r.ok)
})

// WAP Rulebook p.11: charge range = Movement + the highest of 2D6. Needing Movement + 3", the highest die must be 3+:
// 1 - (2/6)^2 = 32/36
test('the charge chance counts every way the dice can fall', async () => {
  const { chargeChance, chargeDistance } = await import('./charge.js')
  const { arcOfUnit } = await import('./units.js')
  const { movementOf } = await import('./movement.js')
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  g.terrain = []
  for (const x of g.units) x.placed = false
  const u = byName(g, 'Black Orcs'); const t = byName(g, 'Halberdiers')
  Object.assign(t, { pos: { x: 36, y: 18 }, facing: Math.PI / 2, placed: true })
  Object.assign(u, { pos: { x: 36, y: 30 }, facing: -Math.PI / 2, placed: true })
  const { needed } = chargeDistance(u, t, arcOfUnit(t, u))
  u.pos = { x: 36, y: 30 - (needed - (movementOf(u) + 3)) }
  const c = chargeChance(g, u, t)
  assert.ok(Math.abs(c.needed - (movementOf(u) + 3)) < 1e-6)
  assert.equal(c.chance, 32 / 36)
})

// WAP Rulebook p.97 (Wizarding Hat): a Level 2 Wizard of a lore chosen at random from the eight, at the start of the game
test('a Wizarding Hat rolls its lore from the eight rulebook lores, in the log', async () => {
  const { RULEBOOK_LORE_IDS } = await import('../data/wap/lores.js')
  const { wizardLevel } = await import('./magic.js')
  const lists = structuredClone(DEFAULT_LISTS)
  const cap = lists[0].units.find(s => s.entryId === 'commanders-captain')
  cap.items = [...(cap.items || []), 'wizarding-hat']
  const seen = new Set()
  for (let seed = 1; seed <= 12; seed++) {
    const g = createGame({ lists, seed })
    const u = g.units.find(x => (x.items || []).includes('wizarding-hat'))
    assert.ok(u.wizard, 'it is a Wizard')
    assert.equal(wizardLevel(u), 2)
    assert.ok(RULEBOOK_LORE_IDS.includes(u.wizard.lore), u.wizard.lore)
    assert.ok(g.log.some(l => /Wizarding Hat chooses its lore at random/.test(l.text)))
    seen.add(u.wizard.lore)
  }
  assert.ok(seen.size >= 3, 'different seeds give different lores')
})
