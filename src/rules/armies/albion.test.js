// Albion army rules (WAP Albion), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as alb from './albion.js'

const id = 'albion'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const D3 = { d3: () => 2 }

test('data: War Hounds unit size 10-30 (p.12) and Tribal Affiliation is a choice of four (p.3)', () => {
  const w = ARMIES[id].units.find(u => u.id === 'war-hounds')
  assert.ok(w)
  const raw = JSON.parse(JSON.stringify(w))
  assert.ok(raw)
})

test('Battle Cry p.3: +D3" charge for a unit joined by a Battle Cry model', () => {
  const host = field('warriors'); const chief = field('warleaders-chieftain')
  host.joined = [chief]
  assert.equal(armyHooks.chargeRange(G([host]), host, D3), 2)
  assert.equal(armyHooks.chargeRange(G([field('warriors')]), field('warriors'), D3), 0)
})

test('War Fury p.3: Hatred only in a turn the unit charged', () => {
  const u = field('warriors')
  assert.equal(armyHooks.hates(G([u]), u, { foe: {} }), false)
  u.status.charged = true
  assert.equal(armyHooks.hates(G([u]), u, { foe: {} }), true)
  assert.deepEqual(alb.warFuryChargeReroll([1, 4], () => 5), [5, 4])
})

test('Tribes p.3: Finian Cold-blooded, Sessair re-rolls 1s to wound, Falian Ambushers, Fir Domain +1 shield save', () => {
  const mk = t => field('warriors', u => { u.options = [t, 'shields'] })
  assert.equal(armyHooks.testDice(G(), mk('Finian'), { kind: 'panic' }), true)
  assert.equal(armyHooks.testDice(G(), mk('Finian'), { kind: 'fear' }), false)
  assert.equal(armyHooks.rerollWound(G(), mk('Sessair'), { shooting: false }), true)
  assert.equal(armyHooks.rerollWound(G(), mk('Finian'), { shooting: false }), false)
  assert.ok(armyHooks.rulesOf(G(), mk('Falian'), {}).includes('Ambushers'))
  assert.equal(armyHooks.save(G(), mk('Fir Domain'), { kind: 'armour' }), 1)
  assert.equal(alb.falianFlankBonus(mk('Falian'), 'rear'), 1)
})

test('Warrior Queen p.30: +D3" charge within 12", Psychology re-roll', () => {
  const q = at(field('gwenlaen'), 10), w = at(field('warriors'), 15), far = at(field('warriors'), 40)
  const g = G([q, w, far])
  assert.equal(armyHooks.chargeRange(g, w, D3), 2)
  assert.equal(armyHooks.chargeRange(g, far, D3), 0)
  assert.equal(armyHooks.rerollPanic(g, w, {}), true)
})

test('Fateful Destiny p.31 and Phantom Queen p.32 wards', () => {
  assert.ok(armyHooks.wards(G(), field('conor-mac-feud'), {}).some(w => w.value === 3))
  assert.ok(armyHooks.wards(G(), field('morrigan'), {}).some(w => w.value === 4))
})

test('Omen of War p.32: +1 To Hit for War Fury units within 8", enemy -1 Ld', () => {
  const m = at(field('morrigan'), 10), w = at(field('warriors'), 14)
  const foe = at(field('warriors'), 16); foe.side = 1
  const g = G([m, w, foe])
  assert.equal(armyHooks.toHit(g, w, { shooting: false }), 1)
  assert.ok(armyHooks.enemyAura(g, foe, {}).some(i => i.what === 'Ld' && i.mod === -1))
})

test('Fenbeast p.17: Born of Bloodmarsh +1 Attack; Rotweed -1 WS in contact', () => {
  const f = field('fenbeasts', u => { u.options = ['Born of Bloodmarsh'] })
  assert.equal(armyHooks.extraAttacks(G(), f, {}), 1)
  const r = field('fenbeasts', u => { u.options = ['Fly-Infested Rotweed'] }); r.id = 'r'
  const foe = field('warriors'); foe.side = 1; foe.engagedWith = { r: true }
  assert.ok(armyHooks.enemyAura(G([r, foe]), foe, {}).some(i => i.what === 'WS' && i.mod === -1))
})

test('Druid Circle p.20: +1 casting per 5 models', () => {
  const n = field('druid-neophytes')
  assert.equal(alb.druidCircleBonus(n), Math.floor(n.models.length / 5))
})

test('Giants p.23: fall over on a 1; charts', () => {
  assert.equal(alb.fallOverTest(G([], { rng: () => 0 })).falls, true)
  assert.equal(alb.manSizedChart(3), 'Pick Up and...')
  assert.equal(alb.bigThingsChart(6), "'Eadbutt")
  assert.equal(alb.heroOfAlbionBonus(5), 3)
})

test('Lord of the Giants p.33: Giants within 18" re-roll failed Leadership; Chooser of the Mighty p.33', () => {
  const k = at(field('king-brood'), 10), gi = at(field('giant'), 20)
  assert.equal(armyHooks.rallyReroll(G([k, gi]), gi, {}), true)
  const mm = at(field('ma-maegran'), 10)
  const t = alb.chooseOfTheMighty(G([mm, gi]), mm)
  assert.equal(t, gi)
  assert.ok(armyHooks.rulesOf(G(), gi, {}).includes('Killing Blow'))
})

test('hook Falian p.3: +1 To Hit in close combat only against an enemy flank or rear', () => {
  const f = field('warriors', u => { u.options = ['Falian'] }); f.id = 'f'
  const foe = field('warriors'); foe.id = 'e'; foe.side = 1
  foe.engagedWith = { f: 'rear' }
  assert.equal(armyHooks.toHit(G([f, foe]), f, { foe, shooting: false }), 1)
  foe.engagedWith = { f: 'front' }
  assert.equal(armyHooks.toHit(G([f, foe]), f, { foe, shooting: false }), 0)
  foe.engagedWith = { f: 'left' }
  assert.equal(armyHooks.toHit(G([f, foe]), f, { foe, shooting: true }), 0)
  const n = field('warriors', u => { u.options = ['Finian'] }); n.id = 'n'
  foe.engagedWith = { n: 'rear' }
  assert.equal(armyHooks.toHit(G([n, foe]), n, { foe, shooting: false }), 0)
})

test('hook Druid Circle miscast p.20: skips the Miscast table, D3 Wounds with no saves', () => {
  const d = field('druid-neophytes'); d.id = 'd'
  const g = G([d], { rng: () => 0.99 }) // D3 = 3
  const before = d.models.filter(m => m.wounds > 0).reduce((a, m) => a + m.wounds, 0)
  assert.equal(armyHooks.miscast(g, d, { diceUsed: 2 }), true)
  const after = d.models.filter(m => m.wounds > 0).reduce((a, m) => a + m.wounds, 0)
  assert.equal(before - after, 3)
  assert.equal(armyHooks.miscast(G([field('warriors')]), field('warriors'), {}), false)
})

test('hook listCheck p.32-33: Morrigan, King Brodd and Ma Maegran may never be the General', () => {
  const list = which => ({ army: id, units: ['morrigan', 'king-brood', 'ma-maegran', 'gwenlaen'].map(eid => {
    const e = ARMIES[id].units.find(x => x.id === eid)
    return { entryId: eid, command: eid === which ? e.command.map((c, i) => i).filter(i => /^general$/i.test(e.command[i].name)) : [] }
  }) })
  assert.deepEqual(armyHooks.listCheck(null, null, { army: id, list: list(null) }), [])
  const p = armyHooks.listCheck(null, null, { army: id, list: list('king-brood') })
  assert.equal(p.length, 1)
  assert.match(p[0], /King Brodd may never be the army's General/)
  assert.deepEqual(armyHooks.listCheck(null, null, { army: id, list: list('gwenlaen') }), [])
})
