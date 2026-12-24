// Kingdoms of Ind army rules (WAP Kingdoms of Ind v3.1), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as ind from './kingdoms-of-ind.js'

const id = 'kingdoms-of-ind'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })

test('data: the Tiger (20 pts) is not a hero of its own; it is a Beastmaster option (p.10)', () => {
  const heroes = ARMIES[id].units.filter(u => u.category === 'heroes' || u.category === 'lords')
  assert.ok(!heroes.some(u => /tiger/i.test(u.name)))
  const b = ARMIES[id].units.find(u => u.id === 'beastmaster')
  assert.ok(b.options.some(o => /tiger/i.test(o.name) && o.points === 20))
})

test('Deva p.3: Fear, Independent, Magical Attacks, Unbreakable and a Magical Ward (5+)', () => {
  const a = field('avatar-of-shidra'), r = rulesOf(a)
  for (const x of ['Fear', 'Independent', 'Magical Attacks', 'Unbreakable']) assert.ok(r.includes(x), x)
  assert.deepEqual(armyHooks.wards(G(), a, {}).map(w => w.value), [5])
  assert.ok(!rulesOf(field('warriors')).includes('Fear'))
})

test('Deva p.3: Instability, each point failed by is one Wound with no saves', () => {
  assert.equal(ind.instabilityWounds(9, 8, 2), 3)
  assert.equal(ind.instabilityWounds(5, 8, 1), 0)
  const k = field('kalaratris'); const lost = []
  const foe = field('warriors'); foe.side = 1; k.engagedWith = { [foe.id]: 'front' } // a bigger enemy unit: not Steadfast
  const g = G([k, foe], { rng: seq(0.99, 0.99) }) // 6+6 = 12
  ind.devaInstability(g, k, { diff: 2, applyWounds: (gg, u, n) => lost.push(n) })
  assert.deepEqual(lost, [12 + 2 - 7]) // Ld 7 -> 7 wounds
  // Stubborn: tests on unmodified Leadership (p.3), so no 'lost by' added
  const s = field('maruts', u => { u.special.add ? u.special.add('Stubborn') : u.special.push('Stubborn') }); s.engagedWith = { [foe.id]: 'front' }
  const lost2 = []; ind.devaInstability(G([s, foe], { rng: seq(0.99, 0.99) }), s, { diff: 2, applyWounds: (gg, u, n) => lost2.push(n) })
  assert.deepEqual(lost2, [12 - 7])
})

test('Karma p.3: good and bad cancel; Good re-rolls 1s via hooks; fleeing gives Bad Karma', () => {
  const w = field('warriors'), g = G([w])
  assert.equal(armyHooks.rerollHit1(g, w, {}), false)
  ind.gainKarma(g, w, 'good', 'test')
  assert.equal(armyHooks.rerollHit1(g, w, {}), true)
  assert.equal(armyHooks.rerollWound(g, w, {}), true)
  armyHooks.flee(g, w, {}) // fleeing -> Bad cancels Good
  assert.equal(ind.karmaOf(w), null)
  ind.gainKarma(g, w, 'bad')
  assert.equal(ind.karmaOf(w), 'bad')
  assert.deepEqual(ind.badKarmaReroll({ rng: seq(0.5) }, w, [6, 3]), [4, 3])
})

test('Karma p.3: the winner of a combat that breaks an enemy gains Good Karma', () => {
  const w = field('warriors'), loser = field('archers'); const g = G([w, loser])
  armyHooks.restrain(g, w, { stage: 'restrain', fleeing: loser, diff: 2 })
  assert.equal(ind.karmaOf(w), 'good')
})

test('Pennant of Enduring Karma p.6: Bad Karma ignored on a D6 of 2+', () => {
  const w = field('warriors', u => { u.banner = { name: 'Pennant of Enduring Karma' } })
  ind.gainKarma(G([w], { rng: seq(0.5) }), w, 'bad')
  assert.equal(ind.karmaOf(w), null)
  ind.gainKarma(G([w], { rng: seq(0) }), w, 'bad')
  assert.equal(ind.karmaOf(w), 'bad')
})

test('Tantric Discipline p.9: Cold-blooded and Disciplined for the Sadhu and his unit', () => {
  const s = field('sadhu'), host = field('warriors'); host.joined = [s]
  assert.ok(rulesOf(s).includes('Cold-blooded') && rulesOf(s).includes('Disciplined'))
  assert.ok(rulesOf(host).includes('Cold-blooded'))
})

test('Prayers of the Deva p.9: Leadership test; Wrath gives Hatred until the next turn; one Prayer at a time', () => {
  const s = field('sadhu'), host = at(field('warriors'), 0); s.status.joinedTo = host.id; host.joined = [s]
  const g = G([s, host], { rng: seq(0, 0) }) // 1+1 passes
  const r = ind.usePrayer(g, s, 'wrath')
  assert.ok(r.passed)
  assert.ok(rulesOf(s).includes('Hatred') || rulesOf(host).includes('Hatred'))
  armyHooks.turnStart(g, null, {})
  assert.ok(!rulesOf(host).includes('Hatred'))
  const fail = ind.usePrayer(G([s], { rng: seq(0.99, 0.99) }), s, 'shield')
  assert.equal(fail.passed, false)
})

test('Beastmaster p.10: beasts within 6" gain Stubborn, but not Devas', () => {
  const bm = at(field('beastmaster'), 10), tiger = at(field('bengal-riders'), 14), far = at(field('bengal-riders'), 30)
  const g = G([bm, tiger, far])
  assert.ok(ind.beastmasterReroll(g, tiger))
  assert.ok(!ind.beastmasterReroll(g, far))
  assert.ok(!ind.beastmasterReroll(g, at(field('yakshas'), 12)))
})

test('Temple Chariot p.31: Magical Ward 5+, +1 power die each, Unstoppable Force D6 S6 hits, Unbreakable to a joined unit', () => {
  const t = at(field('temple-chariot'), 10), t2 = at(field('temple-chariot'), 20)
  const g = G([t, t2], { rng: seq(0.99) })
  assert.deepEqual(armyHooks.wards(g, t, {}).map(w => w.value), [5])
  assert.equal(armyHooks.magicPool(g, null, { kind: 'power', side: 0, army: id }), 2)
  const hits = armyHooks.autoHits(g, t, { inContact: true })
  assert.equal(hits[0].models, 6); assert.equal(hits[0].s, 6)
  const host = field('warriors'); host.joined = [t]
  assert.ok(rulesOf(host).includes('Unbreakable'))
})

test('War Elephant p.25: Spiked Tusks +1 S, Spike Chain Impact Hits (D3), Mahout Expert re-roll Panic', () => {
  const e = field('war-elephant', u => { u.options = ['Spiked Tusks', 'Spike Chains', 'Mahout Expert'] })
  assert.equal(armyHooks.stat(G(), e, { stat: 'S' }), 1)
  assert.equal(armyHooks.stat(G(), e, { stat: 'T' }), 0)
  assert.ok(rulesOf(e).includes('Impact Hits (D3)'))
  assert.equal(armyHooks.rerollPanic(G(), e, {}), true)
  assert.equal(armyHooks.rerollPanic(G(), field('war-elephant'), {}), false)
  assert.equal(ind.stampedeHits({ rng: seq(0.99) }), 3)
})

test('Snake Swarms p.20: one Charmer per three Swarms', () => {
  assert.equal(ind.charmersNeeded(7), 3)
  assert.equal(ind.swarmsLostWithCharmers(6, 1), 3)
})

test('Poisoned Blood p.10: a 6 on the D6 wounds the attacker', () => {
  const v = field('vishkanya')
  assert.equal(ind.poisonedBlood(G([v], { rng: seq(0.99, 0.1) }), v, 2).hits, 1)
})

test('engine: Beastmaster (p.10) re-rolls failed Panic and Rally tests for beasts within 6"', () => {
  const bm = at(field('beastmaster'), 10), tiger = at(field('bengal-riders'), 14), far = at(field('bengal-riders'), 30)
  const g = G([bm, tiger, far])
  assert.equal(armyHooks.rerollPanic(g, tiger, {}), true)
  assert.equal(armyHooks.rallyReroll(g, tiger, {}), true)
  assert.equal(armyHooks.rallyReroll(g, far, {}), false)
})
test('engine: Scare Horses (p.19) gives Fear only against Equines, judged at combat start', () => {
  const u = field('zamburaks')
  const foe = { side: 1, troopType: ['Cavalry', 'Equine'], status: {} }
  const g = G([u, foe])
  armyHooks.combatStart(g, u, { units: [u, foe] })
  assert.ok(armyHooks.rulesOf(g, u, {}).includes('Fear'))
  foe.troopType = ['Infantry']
  armyHooks.combatStart(g, u, { units: [u, foe] })
  assert.ok(!armyHooks.rulesOf(g, u, {}).includes('Fear'))
})
