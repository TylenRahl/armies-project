// Empire war machines (WAP Empire p.40, p.43, p.47), on fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { createGame } from '../game.js'
import { DEFAULT_LISTS } from '../defaultLists.js'
import { createRng, artilleryDie } from '../dice.js'
import { machineShoot, machineWeapon } from '../warMachines.js'
import { breathe } from '../specialShots.js'

const emp = eid => { const e = ARMIES.empire.units.find(x => x.id === eid); return fieldUnit('empire', newUnit(e), 0, e) }
const seedFor = pred => { for (let s = 1; s < 20000; s++) if (pred(createRng(s))) return s; throw new Error('no seed') }
function setup (eid) {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  for (const u of g.units) u.placed = false
  const m = emp(eid); m.id = 'm1'; m.side = 0; m.placed = true; m.pos = { x: 36, y: 60 }; m.facing = -Math.PI / 2
  g.units.push(m); g.round = 2; g.active = 0
  const t = g.units.find(u => u.side === 1 && !u.status.joinedTo); t.placed = true; t.pos = { x: 36, y: 30 }; t.facing = Math.PI / 2
  return { g, m, t }
}

test('Helstorm p.43: three templates, one artillery dice roll, always indirect', async () => {
  const { g, m, t } = setup('helstorm-rocket-battery')
  g.rng = createRng(seedFor(r => artilleryDie(r) !== 'misfire')); g.log.length = 0
  await machineShoot(g, m, t, null, {})
  const txt = g.log.map(l => l.text).join('\n')
  assert.match(txt, /template 1 of 3/); assert.match(txt, /template 2 of 3/); assert.match(txt, /template 3 of 3/)
  assert.equal((txt.match(/artillery dice (MISFIRE|\d)/g) || []).length >= 1, true)
})

test('Mortar p.40: fires as a stone thrower (one template)', async () => {
  const { g, m, t } = setup('mortar')
  g.rng = createRng(seedFor(r => artilleryDie(r) !== 'misfire')); g.log.length = 0
  await machineShoot(g, m, t, null, {})
  assert.doesNotMatch(g.log.map(l => l.text).join('\n'), /template 2 of/)
})

import { steamStart, empireWards, locusDice, portents } from './empire.js'

test('Steam Engine p.47: Engine Points set Movement 4" each (max 3); mishap chart applies', () => {
  const { g, m } = setup('steam-tank')
  m.status.steamPlan = { generate: 6, engine: 3, cannon: 2, gun: 1 }
  g.rng = createRng(seedFor(r => { const a = artilleryDie(r); return a !== 'misfire' && a <= 10 }))
  g.log.length = 0
  const s = steamStart(g, m)
  if (s) { assert.ok(s.engine <= 3); assert.equal(m.status.steamBonus, 4 * s.engine) }
  assert.match(g.log.map(l => l.text).join('\n'), /Steam Points/)
})

test('Luminark p.45 / Hurricanum p.46 / War Altar p.23: wards, pool dice, Portents', () => {
  const { g, m, t } = setup('luminark-of-hysh')
  assert.deepEqual(empireWards(g, m).map(w => w.value), [6])
  const near = emp('halberdiers'); near.id = 'h1'; near.side = 0; near.placed = true; near.pos = { x: m.pos.x + 3, y: m.pos.y }; g.units.push(near)
  assert.ok(empireWards(g, near).some(w => w.value === 6))
  assert.equal(empireWards(g, t).length, 0)
  assert.equal(locusDice(g, 0, 'dispel'), 1); assert.equal(locusDice(g, 1, 'dispel'), 0)
  const h = emp('celestial-hurricanum'); h.id = 'c1'; h.side = 0; h.placed = true; h.pos = { x: near.pos.x, y: near.pos.y + 2 }; g.units.push(h)
  assert.equal(locusDice(g, 0, 'power'), 1); assert.ok(portents(g, near))
})

test('Steam Tank p.47: steam cannon range is 12" per Steam Point (max 36"); none = cannot fire; no grapeshot', async () => {
  const { g, m } = setup('steam-tank')
  m.status.steam = { engine: 3, cannon: 0, gun: 0, cannonRange: 0, gunStrength: 0 }
  assert.equal(machineWeapon(m).range, 0)
  g.log.length = 0
  await machineShoot(g, m, g.units.find(u => u.side === 1), null, {})
  assert.match(g.log.map(l => l.text).join('\n'), /no Steam Points in the steam cannon/)
  m.status.steam = { engine: 0, cannon: 2, gun: 0, cannonRange: 24, gunStrength: 0 }
  assert.equal(machineWeapon(m).range, 24)
  m.status.steam.cannonRange = 36
  assert.equal(machineWeapon(m).range, 36)
  assert.equal(machineWeapon(m).grapeshot, false)
})

test('Steam Tank p.47: steam gun Strength from Steam Points, AP (1); none spent = cannot fire', () => {
  const { g, m, t } = setup('steam-tank')
  g.phase = 'shooting'; g.active = 0
  m.pos = { x: 36, y: 40 }; t.pos = { x: 36, y: 34 }
  m.status.steam = { engine: 0, cannon: 0, gun: 0, cannonRange: 0, gunStrength: 0 }
  g.log.length = 0
  breathe(g, m, t)
  assert.match(g.log.map(l => l.text).join('\n'), /no Steam Points in the steam gun|cannot use its Breath/)
  m.status.steam.gunStrength = 3; m.status.breathRound = null; g.log.length = 0
  breathe(g, m, t)
  const txt = g.log.map(l => l.text).join('\n')
  assert.match(txt, /Strength 3, AP -1/)
})
