// Frostland army rules (WAP Frostland), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as ksl from './frostland.js'

const id = 'frostland'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const rng = (...v) => { let i = 0; return () => (v[i++ % v.length] - 1) / 6 + 0.01 }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })

test('By Our Blood p.3: Stubborn in round one only with more complete ranks than every enemy in contact', () => {
  const k = field('kossars', u => { u.status.engaged = true }); const foe = field('city-militia'); foe.side = 1
  k.models.length = 15; k.files = 5; foe.models.length = 10; foe.files = 5
  k.engagedWith = { [foe.id]: true }; foe.id ||= 'foe'; k.engagedWith = { [foe.id]: true }
  assert.equal(ksl.completeRanksAfterFirst(k), 2)
  assert.equal(ksl.byOurBloodStubborn(G([k, foe]), k), true)
  k.status.roundsInCombat = 1
  assert.equal(ksl.byOurBloodStubborn(G([k, foe]), k), false)
  assert.equal(ksl.byOurBloodSteadfast(field('kossars')), true)
})

test('Glorious Charge p.3: Fear only in a turn Cavalry charge; disengage is a Leadership test', () => {
  const d = field('winged-lancers')
  assert.equal(armyHooks.rulesOf(G([d]), d, {}).includes('Fear'), false)
  d.status.charged = true
  assert.ok(armyHooks.rulesOf(G([d]), d, {}).includes('Fear'))
  assert.equal(ksl.gloriousChargeEligible(d, { charged: true, won: true, enemyBroke: false }), true)
  assert.equal(ksl.gloriousChargeEligible(d, { charged: true, won: true, enemyBroke: true }), false)
  const r = ksl.gloriousChargeDisengage({ rng: rng(2, 3) }, d, 7)
  assert.equal(r.total, 5); assert.equal(r.passed, true)
})

test('Steady in the Ranks p.3: Kossars get +1 (cancels the -1) when standing against a charge', () => {
  const k = field('kossars'); const c = field('druzhina'); c.side = 1; c.status.charged = true
  assert.equal(armyHooks.toHitShot(G([k, c], { active: 1 }), k, { foe: c }), 1)
  assert.equal(armyHooks.toHitShot(G([k, c], { active: 0 }), k, { foe: c }), 0)
  assert.equal(armyHooks.toHitShot(G([k, c], { active: 1 }), c, { foe: k }), 0)
})

test('Fury of Bearfather p.3: must pursue', () => {
  assert.equal(ksl.mustPursue(field('war-bears')), true)
  assert.equal(ksl.mustPursue(field('kossars')), false)
})

test('Patriarchs p.11: Courage of Sacrifice gives Stubborn to the joined unit', () => {
  const host = field('kossars'); host.joined = [field('patriarchs-patriarch')]
  assert.ok(rulesOf(host).includes('Stubborn'))
})

test('Battle Prayers of Bearfather p.11: Ld test, then the prayer lasts until the next turn', () => {
  const pat = field('patriarchs-patriarch'); const host = field('kossars'); host.joined = [pat]
  const fail = ksl.battlePrayer({ rng: rng(6, 6) }, pat, host, 'bearfather')
  assert.equal(fail.passed, false); assert.equal(host.status.kslPrayer, undefined)
  const ok = ksl.battlePrayer({ rng: rng(1, 2) }, pat, host, 'bearfather')
  assert.equal(ok.passed, true); assert.equal(ok.needed, 8)
  assert.ok(rulesOf(host).includes('Mighty Blow (1)'))
  host.status.kslPrayer = 'salyak'; assert.ok(rulesOf(host).includes('Regeneration (6+)'))
  host.status.kslPrayer = 'tor'; assert.equal(armyHooks.extraAttacks(G([host]), host, {}), 1)
  const g = G([host], { active: 0 }); armyHooks.turnStart(g, null, {})
  assert.equal(host.status.kslPrayer, undefined)
  assert.equal(ksl.battlePrayer({ rng: rng(1, 1) }, pat, host, 'firefather').moveBonus >= 1, true)
})

test('Beloved of Frostland p.32: joined unit Stubborn; Psychology re-roll within 12"; Gryphon Legion Cold-blooded', () => {
  const t = at(field('ice-queen'), 10); const near = at(field('kossars'), 15); const far = at(field('kossars'), 50)
  const g = G([t, near, far])
  assert.equal(armyHooks.rerollPanic(g, near, {}), true)
  assert.equal(armyHooks.rerollPanic(g, far, {}), false)
  const gl = field('gryphon-legion'); gl.joined = [t]
  assert.ok(rulesOf(gl).includes('Stubborn')); assert.ok(rulesOf(gl).includes('Cold-blooded (Break tests)'))
})

test("Holy Patriarch p.33: Blaze of Devotion Flaming Attacks; Bearfathers Ward by wounds left", () => {
  const k = field('holy-patriarch'); const host = field('kossars'); host.joined = [k]
  assert.ok(rulesOf(host).includes('Flaming Attacks'))
  const w = k.models[0]; const full = w.wounds
  assert.equal(ksl.ursunsWard(k), null)
  w.wounds = 2; assert.equal(ksl.ursunsWard(k), 'Regeneration (5+)')
  w.wounds = 1; assert.ok(rulesOf(k).includes('Regeneration (3+)'))
  w.wounds = full
})

test('Gulyas p.36, Tyrant p.37, Not A Step Back p.21', () => {
  const o = field('forest-crone'); const host = field('kossars'); host.joined = [o]
  assert.ok(rulesOf(host).includes('Regeneration (6+)'))
  const igor = at(field('igor-the-terrible'), 10); const nearU = at(field('kossars'), 15); const farU = at(field('kossars'), 60)
  const g = G([igor, nearU, farU])
  assert.ok(armyHooks.rulesOf(g, nearU, {}).includes('Cold-blooded'))
  assert.equal(armyHooks.rulesOf(g, farU, {}).includes('Cold-blooded'), false)
  const ch = at(field('chekists'), 10); const g2 = G([ch, nearU])
  assert.ok(armyHooks.rulesOf(g2, nearU, {}).includes('Cold-blooded'))
  assert.equal(ksl.notAStepBackRallies(1), true)
})

test('Tordimir p.40: joined Gryphon Legion is Stubborn', () => {
  const gl = field('gryphon-legion'); gl.joined = [field('tordimir-lubovasyn')]
  assert.ok(rulesOf(gl).includes('Stubborn'))
})

test('Drunken Stupor p.23: D6 table at the start of the Frostland turn', () => {
  assert.equal(ksl.drunkenStupor(1), 'Stupidity'); assert.equal(ksl.drunkenStupor(3), null); assert.equal(ksl.drunkenStupor(6), 'Frenzy')
  const kv = field('kvassnics'); const g = G([kv], { rng: rng(6) })
  armyHooks.turnStart(g, null, {})
  assert.equal(kv.status.kslDrunk, 'Frenzy'); assert.ok(rulesOf(kv).includes('Frenzy'))
})

test('Mark of the Bear God p.31: Devastating Charge on marked Kossars', () => {
  const k = field('kossars'); assert.equal(rulesOf(k).includes('Devastating Charge'), false)
  k.status.kslMark = true; assert.ok(rulesOf(k).includes('Devastating Charge'))
})

test('Ulrika p.42: Vampiric, Dancing Blade, Red Thirst', () => {
  const u = field('ulrika-magdova-straghov')
  assert.ok(rulesOf(u).includes('Fear'))
  assert.equal(armyHooks.rerollHit(G([u]), u, { shooting: false }), true)
  assert.equal(ksl.vampiricWoundPenalty({}), -1); assert.equal(ksl.vampiricWoundPenalty({ magical: true }), 0)
  assert.equal(ksl.redThirst({ rng: rng(5) }, true, field('kossars')).heals, true)
  assert.equal(ksl.redThirst({ rng: rng(6) }, true, { special: new Set(['Vampiric']) }).heals, false)
})

test('Ilja p.41, Stepan p.41, Saltan p.35, Naryska p.39, Trappers p.22, Frost Shield p.4', () => {
  assert.equal(ksl.hugelyResilient({ rng: rng(4) }, false).survives, true)
  assert.equal(ksl.hugelyResilient({ rng: rng(6) }, true).survives, false)
  const s = field('stepan-rasin'); assert.equal(ksl.luckyReroll(s, 'combat', () => 5), 5); assert.equal(ksl.luckyReroll(s, 'combat', () => 6), null)
  assert.equal(ksl.bitterHatredStrength({ army: 'beastmen' }, true), 1); assert.equal(ksl.bitterHatredStrength({ army: 'empire' }, true), 0)
  assert.equal(ksl.tzarinasGuardianSave(field('naryska-leysa')), 3)
  assert.deepEqual(ksl.trappers({ rng: rng(1) }).hits, 0)
  const w = field('ice-witches-ice-witch'); ksl.frostShield(w)
  assert.ok(rulesOf(w).includes('Natural Armour (6+)'))
})

test('hooks sweep: By Our Blood steadfastRank p.3, Fury of Bearfather restrain p.3, Bitter Hatred p.35', async () => {
  const { ARMIES } = await import('../../data/wap/adapter.js')
  const { newUnit } = await import('../roster.js')
  const { fieldUnit } = await import('../units.js')
  const mk = eid => { const e = ARMIES.frostland.units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit('frostland', newUnit(e), 0); u.side = 0; u.placed = true; u.status ||= {}; return u }
  const G = (units = []) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [] })
  const u = mk('kossars')
  u.special = new Set([...u.special, 'By Our Blood', 'Fury of Bearfather'])
  assert.equal(armyHooks.steadfastRank(G([u]), u, {}), true)
  u.status.roundsInCombat = 1
  assert.equal(armyHooks.steadfastRank(G([u]), u, {}), false)
  assert.deepEqual(armyHooks.restrain(G([u]), u, { stage: 'restrain' }), [{ ld: -20 }])
  assert.deepEqual(armyHooks.restrain(G([u]), u, { stage: 'overrun' }), [])
  const plain = mk('kossars'); plain.special = new Set()
  assert.deepEqual(armyHooks.restrain(G([plain]), plain, { stage: 'restrain' }), [])
  const s = mk('kossars'); s.special = new Set(['Bitter Hatred'])
  assert.equal(armyHooks.hates(G([s]), s, { foe: { army: 'beastmen' } }), true)
  assert.equal(armyHooks.rerollHit(G([s]), s, { foe: { army: 'beastmen' }, shooting: false }), true)
  assert.equal(armyHooks.rerollHit(G([s]), s, { foe: { army: 'empire' }, shooting: false }), false)
})
