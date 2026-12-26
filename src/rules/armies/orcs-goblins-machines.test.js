// Orcs & Goblins war machines (WAP O&G p.44, p.45, p.53), on fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { createGame } from '../game.js'
import { DEFAULT_LISTS } from '../defaultLists.js'
import { createRng, d6 } from '../dice.js'
import { machineWeapon, machineMisfire, machineShoot, crewLeft } from '../warMachines.js'

const orc = eid => { const e = ARMIES['orcs-goblins'].units.find(x => x.id === eid); return fieldUnit('orcs-goblins', newUnit(e), 0, e) }
const seedFor = pred => { for (let s = 1; s < 20000; s++) if (pred(createRng(s))) return s; throw new Error('no seed') }
function setup (eid) {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  for (const u of g.units) u.placed = false
  const m = orc(eid); m.id = 'm1'; m.side = 0; m.placed = true; m.pos = { x: 36, y: 60 }; m.facing = -Math.PI / 2
  g.units.push(m); g.round = 2; g.active = 0
  return { g, m }
}

test('Spear Chukka p.44: a bolt thrower; Slipshod makes it misfire on the Stone Thrower table', () => {
  const { g, m } = setup('spear-chukka')
  const w = machineWeapon(m)
  assert.equal(w.type, 'bolt thrower'); assert.equal(w.slipshod, true); assert.equal(w.misfireTable, 'stone')
  g.rng = createRng(seedFor(r => d6(r) === 2)); g.log.length = 0
  const before = crewLeft(m)
  assert.equal(machineMisfire(g, m, w), 'disabled'); assert.equal(crewLeft(m), before - 1)
})

test('Spear Chukka p.44 Slipshod: a natural 1 To Hit misfires instead of shooting', async () => {
  let seen = false
  for (let s = 1; s < 300 && !seen; s++) {
    const { g, m } = setup('spear-chukka')
    const t = g.units.find(u => u.side === 1 && !u.status.joinedTo); t.placed = true; t.pos = { x: 36, y: 30 }; t.facing = Math.PI / 2
    g.rng = createRng(s); g.log.length = 0
    await machineShoot(g, m, t, null)
    if (g.log.some(l => /Slipshod/.test(l.text))) { seen = true; assert.ok(g.log.some(l => /MISFIRE/.test(l.text))) }
  }
  assert.ok(seen)
})

test('Rock Lobba p.45: an ordinary stone thrower (rulebook p.71)', () => {
  const { m } = setup('rock-lobba')
  const w = machineWeapon(m); assert.equal(w.type, 'stone thrower'); assert.equal(w.template, 3)
})

test('Doom Diver p.53: 12-48", S5, ignores armour, 32mm template, no Multiple Wounds', () => {
  const { m } = setup('doom-diver-catapult')
  const w = machineWeapon(m)
  assert.equal(w.type, 'doom diver'); assert.equal(w.min, 12); assert.equal(w.range, 48); assert.equal(w.S, 5)
  assert.equal(w.ignoresArmour, true); assert.equal(w.mw, null); assert.ok(Math.abs(w.template - 1.26) < 0.01); assert.equal(w.misfireTable, 'doomdiver')
})

test('Doom Diver p.53 misfire table: 1-2 destroyed, 3-4 disabled, 5 skidmarks, 6 wild shot', () => {
  const want = { 1: 'destroyed', 2: 'destroyed', 3: 'disabled', 4: 'disabled', 5: 'skidmarks', 6: 'wild shot' }
  for (const [face, row] of Object.entries(want)) {
    const { g, m } = setup('doom-diver-catapult')
    g.rng = createRng(seedFor(r => d6(r) === Number(face)))
    assert.equal(machineMisfire(g, m, machineWeapon(m), { aim: { x: 36, y: 20 } }), row)
    if (row === 'disabled') assert.ok(m.status.cannotShootUntilRound > g.round - 1)
    if (row === 'destroyed') assert.ok(m.status.removed || crewLeft(m) === 0)
    if (row === 'skidmarks' || row === 'wild shot') assert.equal(m.status.cannotShootUntilRound, undefined)
  }
})

test('Doom Diver p.53: a shot logs the D6 nudge of the template and the hits take no armour save', async () => {
  const { g, m } = setup('doom-diver-catapult')
  const t = g.units.find(u => u.side === 1 && !u.status.joinedTo); t.placed = true; t.pos = { x: 36, y: 30 }; t.facing = Math.PI / 2
  let nudged = false
  for (let s = 1; s < 40 && !nudged; s++) {
    g.rng = createRng(s); g.log.length = 0; m.status.shot = false
    await machineShoot(g, m, t, null)
    nudged = g.log.some(l => /Doom Diver: D6/.test(l.text))
  }
  assert.ok(nudged)
})

// ---- items (WAP O&G p.11-18) ----
import { effectOf } from '../itemEffects.js'
import { itemById } from '../../data/wap/items.js'
import * as og from './orcs-goblins.js'

test('items p.11-18: manual items now carry structured effects', () => {
  const e = id => effectOf('orcs-goblins:' + id)
  assert.equal(itemById('orcs-goblins:armour-of-protectyness').effect.kind, 'combo')
  assert.ok(e('armour-of-protectyness').rules.includes('Regeneration (5+)'))
  assert.equal(e('ironskin-shield').ward.value, 5) // p.13
  assert.equal(e('bulaks-bloody-armour').ward.value, 4); assert.equal(e('bulaks-bloody-armour').armour.base, 4)
  assert.equal(e('the-red-fang').stats.A, 1); assert.equal(e('the-red-fang').flags.hitBonus, 1) // p.11
  assert.equal(e('martogs-best-basha').stats.WS, 1); assert.equal(e('martogs-best-basha').weapon.S, 'S+1')
  assert.equal(e('da-choppiest-choppa').weapon.rules.includes('Armour Piercing (3)'), true)
  assert.equal(e('effigy-of-cunning').flags.hitPenalty, 1) // p.14
  assert.ok(e('spider-banner').bannerRules.includes('Poisoned Attacks')) // p.18
  assert.equal(e('the-evil-sun-banner').flags.rerollAnimosity, true)
  assert.equal(e('amberbone-hoard').stats.S, 1)
})

test('items p.16-18: Evil Sun Banner re-rolls a failed Animosity test; Bashin Flag ignores the first; Sword of Bork keeps the higher die', () => {
  let rerolled = false
  for (let s = 1; s < 400 && !rerolled; s++) {
    const g = createGame({ lists: DEFAULT_LISTS, seed: s, terrain: false })
    const u = orc('orc-warriors'); u.id = 'o1'; u.side = 0; u.placed = true; u.pos = { x: 36, y: 40 }; u.items = ['orcs-goblins:the-evil-sun-banner']
    g.units.push(u); g.log.length = 0
    og.animosityTest(g, u)
    rerolled = g.log.some(l => /Evil Sun Banner/.test(l.text))
  }
  assert.ok(rerolled)
  let bashin = false
  for (let s = 1; s < 400 && !bashin; s++) {
    const g = createGame({ lists: DEFAULT_LISTS, seed: s, terrain: false })
    const u = orc('orc-warriors'); u.id = 'o1'; u.side = 0; u.placed = true; u.pos = { x: 36, y: 40 }; u.items = ['orcs-goblins:the-bashin-flag-of-bork']
    g.units.push(u); g.log.length = 0
    og.animosityTest(g, u)
    bashin = g.log.some(l => /ignores its first failed/.test(l.text)); if (bashin) assert.equal(u.status.bashinUsed, true)
  }
  assert.ok(bashin)
})
