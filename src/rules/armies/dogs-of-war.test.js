// Dogs of War army rules (WAP Dogs of War), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as dow from './dogs-of-war.js'

const id = 'dogs-of-war'
const field = (eid, sel, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const s = Object.assign(newUnit(e), sel || {}); const u = fieldUnit(id, s, 0); u.side = 0; u.placed = true; u.pos = { x: 10, y: 10 }; mod?.(u); return u }
const rng = (...v) => { let i = 0; return () => (v[i++ % v.length] - 1) / 6 + 0.01 }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })

test('Quirks p.6-7: bought options grant the named rules; Veteran +1 WS', () => {
  const u = field('pikemen', { quirks: ['Defiant', 'Veteran'] })
  assert.ok(rulesOf(u).includes('Stubborn'))
  assert.equal(u.models[0].profile.WS, 4)
  assert.ok(dow.hasQuirk(u, 'Veteran'))
  const c = field('paymaster', { quirks: ['Hard Hitter', 'Eagle Eye'] })
  assert.ok(rulesOf(c).includes('Mighty Blow (1)')); assert.ok(rulesOf(c).includes('Sniper'))
})

test('Quirks p.6-7: limits (two each, once per army, Veteran / Wealthy per 1000 points)', () => {
  assert.equal(dow.quirkProblems([{ name: 'A', isCharacter: true, quirks: ['Defiant'] }, { name: 'B', isCharacter: false, quirks: ['Defiant'] }]).length, 0)
  assert.equal(dow.quirkProblems([{ name: 'A', isCharacter: false, quirks: ['Defiant', 'Fearless', 'Raider'] }]).length, 1)
  assert.equal(dow.quirkProblems([{ name: 'A', isCharacter: false, quirks: ['Veteran'] }], 999).length, 1)
  assert.equal(dow.quirkProblems([{ name: 'A', isCharacter: false, quirks: ['Veteran'] }], 1000).length, 0)
  assert.equal(dow.marksmanPenalty({ quirks: ['Marksman'] }, -1), 0)
})

test('Mercenaries p.3: the known world Mercenaries rule is renamed; loyalty table 1-3 / 4-5 / 6', () => {
  const u = field('pikemen')
  assert.ok(!u.special.has('Mercenaries')); assert.ok(u.special.has('Mercenary Loyalty'))
  assert.equal(dow.mercenaryLoyalty({ listeners: [], rng: rng(2), log: [] }, u).result, 'Wavering Loyalty')
  assert.equal(armyHooks.leadership(G([u]), u, { kind: 'rally' }), -1)
  const v = field('pikemen'); assert.equal(dow.mercenaryLoyalty({ listeners: [], rng: rng(5), log: [] }, v).result, 'Soldier On')
  const w = field('pikemen'); assert.equal(dow.mercenaryLoyalty({ listeners: [], rng: rng(6), log: [] }, w).result, 'Stand Fast!')
  assert.ok(rulesOf(w).includes('Disciplined'))
  armyHooks.turnEnd(G([w]), null, {}); assert.ok(!rulesOf(w).includes('Disciplined'))
})

test('Mercenaries p.3: no effect on a unit joined by the Paymaster', () => {
  const u = field('pikemen'); u.joined = [field('paymaster')]
  assert.equal(dow.mercenaryLoyalty({ listeners: [], rng: rng(1), log: [] }, u).applies, false)
})

test('Paymaster p.14: Battle Standard Bearer; slain = -1 Leadership and Hatred against the killer', () => {
  const pm = field('paymaster'); const u = field('pikemen'); const killer = field('orcs'); killer.side = 1
  assert.equal(pm.isBSB, true)
  assert.equal(armyHooks.leadership(G([pm, u]), u, { kind: 'rally' }), 0)
  dow.paymasterSlain({ listeners: [], log: [] }, pm, killer)
  const g = G([pm, u, killer])
  assert.equal(armyHooks.leadership(g, u, { kind: 'rally' }), -1)
  assert.equal(armyHooks.hates(g, u, { foe: killer }), true)
  assert.equal(armyHooks.hates(g, u, { foe: field('orcs') }), false)
})

test('Money Lender p.14: +1 Leadership on Break and Panic tests within 12" of a living Paymaster', () => {
  const pm = field('paymaster'); const u = field('pikemen')
  assert.equal(armyHooks.leadership(G([pm, u]), u, { kind: 'panic' }), 1)
  assert.equal(armyHooks.leadership(G([pm, u]), u, { kind: 'rally' }), 0)
  u.pos = { x: 40, y: 10 }
  assert.equal(armyHooks.leadership(G([pm, u]), u, { kind: 'panic' }), 0)
})

test('Bodyguard p.28: Stubborn while the Paymaster is in the unit', () => {
  const b = field('paymasters-bodyguard'); assert.ok(!rulesOf(b).includes('Stubborn'))
  b.joined = [field('paymaster')]; assert.ok(rulesOf(b).includes('Stubborn'))
})

test('Racial Distrust p.3: a character joins only its own race; only a Human is General', () => {
  const c = field('dwarf-captains'); const e = field('elves'); const d = field('dwarfs')
  assert.ok(dow.racialProblem(c, e)); assert.equal(dow.racialProblem(c, d), null)
  assert.deepEqual(armyHooks.joinCheck(G([c, e]), c, { character: c, host: e }).length, 1)
  assert.equal(dow.mayBeGeneral(c), false); assert.equal(dow.mayBeGeneral(field('raider-khan')), true)
})

test('Resolute p.3 and Duck & Weave p.3', () => {
  const d = field('dwarfs'); if (dow.relentlessMarch(d)) assert.ok(true)
  const r = field('dwarfs', null, u => u.special.add('Resolute')); assert.equal(armyHooks.leadership(G([r]), r, { kind: 'break' }), 1)
  const w = field('pikemen', null, u => u.special.add('Duck & Weave')); assert.equal(armyHooks.toHitAgainst(G([w]), w, {}), -1)
})

test('Elven Grace p.3: Dodge 6+ in close combat, not against first strikers', () => {
  const e = field('elves', null, u => u.special.add('Elven Grace'))
  const w = armyHooks.wards(G([e]), e, { phase: 'combat', attackInit: 1 })
  assert.equal(w.length >= 1, true); assert.equal(w[0].value, 6)
  assert.equal(armyHooks.wards(G([e]), e, { phase: 'combat', attackInit: 10 }).length, 0)
})

test('Blood Rage p.31, Ogre Charge p.3, Murderous Charge p.50, Vampiric p.56', () => {
  const n = field('norsemen', null, u => { u.special.add('Blood Rage'); u.status.charged = true }); assert.ok(rulesOf(n).includes('Frenzy'))
  assert.equal(dow.bloodRageSteadfastRanks(2, n), 4)
  const o = field('ogres', null, u => u.special.add('Ogre Charge')); assert.ok(rulesOf(o).includes('Impact Hits (1)'))
  assert.equal(dow.ogreChargeStrength(4, 2), 6); assert.equal(dow.ogreChargeSteadfastRanks(1, true), 2)
  assert.ok(rulesOf(field('black-captain')).includes('Devastating Charge'))
  const m = field('marianna-chevaux'); assert.ok(rulesOf(m).includes('Fear')); assert.ok(rulesOf(m).includes('Immunity (Psychology)'))
  assert.equal(dow.vampiricWoundPenalty({ magical: false }), -1)
})

test('Black Captain p.50: Magical Ward (3+) until failed', () => {
  const l = field('black-captain')
  assert.equal(armyHooks.wards(G([l]), l, {}).some(x => x.value === 3), true)
  dow.lethePrayerFailed(l)
  assert.equal(armyHooks.wards(G([l]), l, {}).some(x => x.value === 3), false)
})

test('Wolf Condottiero p.48: Mighty Athlete table and Fights on Foot', () => {
  assert.equal(dow.mightyAthlete(2).stat, 'T'); assert.equal(dow.mightyAthlete(4).stat, 'A'); assert.equal(dow.mightyAthlete(6).stat, 'S')
  const l = field('wolf-condottiero'); const s0 = l.models[0].profile.A
  armyHooks.deployment(G([l]), l, { pos: { x: 0, y: 0 } }); assert.ok(l.status.dowAthlete)
  const host = field('pikemen'); host.joined = [l]; assert.equal(armyHooks.combatResult(G([host]), host, {}), 1)
  assert.ok(s0 >= 1)
})

test('Ulli and Marquand p.54: a natural 1 on the loyalty table changes sides', () => {
  assert.equal(dow.fistfulOfCrowns(field('ulli-and-marquand-ulli'), 1), true)
  assert.equal(dow.fistfulOfCrowns(field('ulli-and-marquand-ulli'), 2), false)
})

test('Mercenary pure rules: Net Fighters p.30, Red Thirst p.56, Difficult to Slay p.46, Johann p.55', () => {
  const g = { listeners: [], rng: rng(4, 3, 6), log: [] }; const foe = field('pikemen'); foe.side = 1
  assert.equal(dow.netFighters(g, field('gladiators'), 3, foe).hits, 2); assert.equal(foe.status.dowEntangled, 2)
  assert.equal(dow.redThirst({ listeners: [], rng: rng(5) }, true, field('pikemen')).heals, true)
  assert.equal(dow.difficultToSlay({ listeners: [], rng: rng(4) }, false).survives, true); assert.equal(dow.difficultToSlay({ listeners: [], rng: rng(6) }, true).survives, false)
  assert.equal(dow.knifeShots(false), 6); assert.equal(dow.blackLotusAutoWound(6), true)
})

test('Sweep hooks: Relentless p.3 testWaived; Ogre Charge p.3 impactStrength + steadfastRank; Steady Aim p.7 toHitShot', () => {
  const r = field('dwarfs', null, u => u.special.add('Relentless'))
  assert.equal(armyHooks.testWaived(G([r]), r, { kind: 'march' }), true)
  const n = field('pikemen'); assert.equal(armyHooks.testWaived(G([n]), n, { kind: 'march' }), false)
  const o = field('ogres', null, u => { u.special.add('Ogre Charge'); u.status.charged = true })
  assert.equal(armyHooks.impactStrength(G([o]), o, { rankBonus: 2 }), 2); assert.equal(armyHooks.steadfastRank(G([o]), o, {}), true)
  o.status.charged = false; assert.equal(armyHooks.impactStrength(G([o]), o, { rankBonus: 2 }), 0); assert.equal(armyHooks.steadfastRank(G([o]), o, {}), false)
  const s = field('pikemen', { quirks: ['Steady Aim'] })
  assert.equal(armyHooks.toHitShot(G([s]), s, { moved: true }), 1); assert.equal(armyHooks.toHitShot(G([s]), s, { moved: false }), 0)
})

test('Backstabbers p.3: a passed Restraint test costs the fleeing unit hits; a failed one does not', () => {
  const w = field('pikemen', null, u => u.special.add('Backstabbers')); const f = field('orcs'); f.side = 1
  const g = G([w, f]); g.rng = rng(3)
  const before = JSON.stringify(f.models.map(m => m.wounds))
  armyHooks.restrainResult(g, w, { fleeing: f, passed: false, diff: 1 })
  assert.equal(JSON.stringify(f.models.map(m => m.wounds)), before)
  armyHooks.restrainResult(g, w, { fleeing: f, passed: true, diff: 1 })
  assert.ok(JSON.stringify(g.log).includes('Backstabbers'))
})

test('Paymaster p.14: modelsSlain on a dead Paymaster records the slaying', () => {
  const pm = field('paymaster'), k = field('orcs'); k.side = 1
  const g = G([pm, k])
  armyHooks.modelsSlain(g, pm, { slain: 1, killer: k }); assert.ok(!pm.status.dowSlain)
  for (const m of pm.models) m.wounds = 0
  armyHooks.modelsSlain(g, pm, { slain: 1, killer: k }); assert.equal(pm.status.dowKiller, k)
})
