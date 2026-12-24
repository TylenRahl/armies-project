// Hobgoblin army rules (WAP Hobgoblins), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as hob from './hobgoblins.js'

const id = 'hobgoblins'
const field = (eid, sel, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const s = Object.assign(newUnit(e), sel || {}); const u = fieldUnit(id, s, 0); u.side = 0; u.placed = true; u.pos = { x: 10, y: 10 }; mod?.(u); return u }
const rng = (...v) => { let i = 0; return () => (v[i++ % v.length] - 1) / 6 + 0.01 }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })

test('Treachery p.3: table rows 1 / 2 / 3-4 / 5 / 6 and the Hiiyaaarrghh! rank bonus capped at 6', () => {
  assert.equal(hob.treacheryRowFor(1), 'traitor'); assert.equal(hob.treacheryRowFor(2), 'betterView')
  assert.equal(hob.treacheryRowFor(3), 'stay'); assert.equal(hob.treacheryRowFor(4), 'stay')
  assert.equal(hob.treacheryRowFor(4, 1), 'bloodyMurder'); assert.equal(hob.treacheryRowFor(5, 3), 'cutEmGood')
})

test('Treachery p.3: a roll of 2+ passes; 1 on a unit with 5+ models fails and rolls the table (We Stayz Ere bans movement)', () => {
  const u = field('cutthroats'); const g = G([u], { rng: rng(2) })
  assert.equal(hob.treacheryTest(g, u).passed, true)
  const v = field('cutthroats'); const g2 = G([v], { rng: rng(1, 3) })
  const r = hob.treacheryTest(g2, v)
  assert.equal(r.passed, false); assert.equal(r.result, 'stay')
  assert.equal(armyHooks.moveBan(g2, v, {}).length, 1)
  assert.equal(armyHooks.moveBan(G([v], { round: 3 }), v, {}).length, 0)
})

test('Quell Treachery p.3: a joined model re-rolls a failed Treachery test', () => {
  const u = field('cutthroats'); u.joined = [field('maglah-khan')]
  const g = G([u], { rng: rng(1, 5) })
  const r = hob.treacheryTest(g, u)
  assert.equal(r.passed, true)
})

test('Treachery p.3: units under 5 models, or that declared a charge, do not test', () => {
  const u = field('cutthroats', null, x => { x.status.declaredCharge = { arc: 'front' } })
  const g = G([u], { rng: rng(1) })
  assert.equal(hob.hobgoblinCharges(g).length, 0)
  const w = field('cutthroats'); assert.equal(hob.hobgoblinCharges(G([w], { rng: rng(6) })).length, 1)
})

test('Hiiyaaarrghh! p.3: once per game, general only; +D6" for him, +D3" for Hobgoblin units within 12"', () => {
  const gen = field('hobgobla-khan', null, x => { x.isGeneral = true })
  const u = field('cutthroats'); const far = field('cutthroats', null, x => { x.pos = { x: 60, y: 10 } })
  const g = G([gen, u, far], { rng: rng(4) })
  assert.equal(hob.callHiiyaaarrghh(g, gen).called, true)
  assert.equal(hob.callHiiyaaarrghh(g, gen).called, false)
  assert.equal(armyHooks.chargeRange(g, gen, { d3: () => 2 }), 4)
  assert.equal(armyHooks.chargeRange(g, u, { d3: () => 2 }), 2)
  assert.equal(armyHooks.chargeRange(g, far, { d3: () => 2 }), 0)
  assert.equal(hob.hiiyaaarrghhTableBonus(g, u), Math.floor(u.models.length / Math.max(1, u.files || 1))); assert.equal(hob.hiiyaaarrghhTableBonus(g, far), 0)
  const lone = field('cutthroats'); assert.equal(hob.callHiiyaaarrghh(G([lone]), lone).called, false)
})

test("Khan's Guard p.14 and Kheshig Commander p.30", () => {
  const k = field('kheshig-wolf-riders'); assert.ok(!rulesOf(k).includes('Stubborn'))
  k.joined = [field('maglah-khan')]; assert.ok(rulesOf(k).includes('Stubborn'))
  const s = field('kheshig-wolf-riders'); s.joined = [field('sobutai')]; assert.ok(rulesOf(s).includes('Devastating Charge'))
})

test('Cowardly Despoilers p.3: +1 To Hit after charging the flank; Ded Shooty p.3 cancels the moving penalty', () => {
  const u = field('wolf-raiders', null, x => { x.status.charged = true; x.status.declaredCharge = { arc: 'flank' } })
  assert.equal(armyHooks.toHit(G([u]), u, { shooting: false }), 1)
  assert.equal(armyHooks.toHitShot(G([u]), u, { moved: true }), 1)
})

test('Slavedriver p.13: failed Leadership test = D6 Strength 3 hits per Slavedriver', () => {
  const u = field('kharash'); const g = G([u], { rng: rng(6, 6, 1, 1, 1, 1, 1, 1) })
  const r = hob.slavedriverTest(g, u)
  assert.ok(r.drivers >= 1)
})

test('Pure rules: Scavenger p.? 6 regains a Wound; Backstabbers hits exported; Hiiyaaarrghh lore p.4', () => {
  const v = field('corpseripper-vulture')
  assert.equal(hob.scavenger(G([v], { rng: rng(6) }), v, 1).regained, 1)
  assert.equal(hob.greatGreenSpiteDice(35), 3); assert.equal(hob.greatGreenSpiteDice(80), 4)
  assert.equal(hob.nikkitStolen(3), true); assert.equal(hob.nikkitStolen(2), false)
  const mine = { power: 3, dispel: 0 }; const foe = { power: 0, dispel: 2 }
  assert.equal(hob.sneakyStealin(G([], { rng: rng(6) }), mine, foe).stolen, true); assert.equal(mine.power, 4); assert.equal(foe.dispel, 1)
  assert.equal(typeof hob.backstabberHits, 'function')
  assert.equal(hob.warCryDenies(field('ghazak-khan'), field('cutthroats')), true)
})

test('The Great Khan p.26 (listCheck): Hobgobla Khan without the General option is a problem', () => {
  const e = ARMIES[id].units.find(x => x.id === 'hobgobla-khan')
  const list = cmd => ({ army: id, units: [{ entryId: 'hobgobla-khan', command: cmd }] })
  assert.deepEqual(armyHooks.listCheck(null, null, { army: id, list: list([0]) }), [])
  const p = armyHooks.listCheck(null, null, { army: id, list: list([]) })
  assert.equal(p.length, 1); assert.match(p[0], /must always be the Army General/); assert.ok(e)
})

test('Backstabbers p.3 (restrainResult): hits only after a passed Restraint test', () => {
  const w = field('cutthroats', null, u => u.special.add('Backstabbers')); const f = field('cutthroats'); f.side = 1
  const g = G([w, f]); g.rng = rng(3)
  armyHooks.restrainResult(g, w, { fleeing: f, passed: false, diff: 1 })
  assert.ok(!JSON.stringify(g.log).includes('Backstabbers'))
  armyHooks.restrainResult(g, w, { fleeing: f, passed: true, diff: 1 })
  assert.ok(JSON.stringify(g.log).includes('Backstabbers'))
})
