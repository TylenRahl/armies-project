// Ratmen army rules (WAP Ratmen) on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { createGame } from '../game.js'
import { armyHooks } from './index.js'
import './load.js'
import { strengthInNumbers, scurryAdjust } from './ratmen.js'
import { DEFAULT_LISTS } from '../defaultLists.js'
import { machineWeapon, machineMisfire, machineShoot } from '../warMachines.js'
import { zzzzap, doomwheelChart, flayerChart, lossOfControl, whirlingDeath } from './skavenMonsters.js'
import { offTargetPoint } from './skavenMachines.js'

const field = (eid, mod) => { const e = ARMIES.ratmen.units.find(x => x.id === eid); const u = fieldUnit('ratmen', newUnit(e), 0); mod?.(u); return u }
const game = () => { const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false }); g.units.length = 0; return g }
const put = (g, u, x, y, side = 0) => { u.side = side; u.placed = true; u.pos = { x, y }; g.units.push(u); return u }

test('Strength in Numbers p.3: +1/+2/+3 Leadership at Unit Strength 10/15/20', () => {
  const u = field('rat-warriors')
  assert.ok(u.models.length >= 20)
  assert.equal(strengthInNumbers(u), 3)
  u.models.splice(15)
  assert.equal(strengthInNumbers(u), 2)
  u.models.splice(10)
  assert.equal(strengthInNumbers(u), 1)
  u.models.splice(5)
  assert.equal(strengthInNumbers(u), 0)
})

test('Strength in Numbers p.3 through the leadership hook, and the corrected "Scurry Away!" name (p.53)', () => {
  const g = game(); const u = put(g, field('rat-warriors'), 10, 10)
  assert.equal(armyHooks.leadership(g, u, { kind: 'break' }), 3)
  const s = field('beast-moulder')
  assert.ok([...s.special].includes('Scurry Away'))
  assert.equal(scurryAdjust(u), -1) // cancels the engine's earlier-edition +1 (Swiftstride only helps Move 7+)
})

test('Altar of the Horned Rat p.21 gives Stubborn; Plague Disciples p.29 needs a Furnace within 6"', () => {
  const g = game(); const f = put(g, field('plague-priests-plague-priest', x => x.special.add('Altar of the Horned Rat')), 10, 10); const c = put(g, field('plague-censer-bearers'), 14, 10)
  assert.ok(c.special.has('Plague Disciples'))
  assert.ok(armyHooks.rulesOf(g, f, {}).includes('Stubborn'))
  assert.ok(armyHooks.rulesOf(g, c, {}).includes('Stubborn'))
  c.pos = { x: 40, y: 40 }
  assert.ok(!armyHooks.rulesOf(g, c, {}).includes('Stubborn'))
})

test('The Death Frenzy p.51: Frenzy for friends and -1 Leadership for enemies within 12"', () => {
  const g = game(); const v = put(g, field('machine-seer'), 10, 10); const f = put(g, field('elite-ratmen'), 15, 10)
  const e = put(g, field('rat-warriors'), 20, 10, 1)
  assert.ok(armyHooks.rulesOf(g, f, {}).includes('Frenzy'))
  assert.equal(armyHooks.leadership(g, e, { kind: 'break' }), 3 - 1)
  assert.ok(!armyHooks.rulesOf(g, v, {}).includes('Frenzy'))
})

test('Foster Competition p.48: Elite Ratmen within 12" of Foul Blade Chief re-roll 1s to hit; Attack-attack p.49', () => {
  const g = game(); put(g, field('foul-blade-chief'), 10, 10); const s = put(g, field('elite-ratmen'), 15, 10); const c = put(g, field('rat-warriors'), 15, 12)
  assert.equal(armyHooks.rerollHit1(g, s, {}), true)
  assert.equal(armyHooks.rerollHit1(g, c, {}), false)
  const sp = field('spiked-tail-chief'); s.joined = [sp]
  assert.equal(armyHooks.rerollWound(g, s, {}), true)
})

test('Warp Fleas p.55 and Aura of Pestilence p.55: -1 to hit against the unit', () => {
  const g = game(); const m = put(g, field('blood-plague'), 10, 10); const k = put(g, field('plague-prophet'), 30, 10)
  const foe = put(g, field('rat-warriors'), 10, 11, 1)
  assert.equal(armyHooks.toHitAgainst(g, m, { foe }), -1)
  assert.equal(armyHooks.toHitAgainst(g, k, { foe }), -1)
  assert.equal(armyHooks.toHitAgainst(g, k, { foe: field('plague-monks') }), 0)
})

// ---- war machines and weapon teams with their own misfire charts ----
// A scripted dice source: each d6 face listed is consumed first (a face f gives (f-0.5)/6), then the seeded source takes over.
// Angles for scatter arrows are raw 0..1 values: list them as { raw: x }.
const script = (g, ...faces) => { const q = faces.slice(); const real = g.rng; g.rng = () => { if (!q.length) return real(); const f = q.shift(); return typeof f === 'object' ? f.raw : (f - 0.5) / 6 } }
const logText = g => g.log.map(l => l.text || l).join('\n')

test('Ratmen machines map to their own profiles: Plague p.42, Warp Lightning Cannon p.43, Hexblaster p.44, Ratling Gun p.32, Hexfire Thrower p.31', () => {
  const g = game()
  const pc = machineWeapon(put(g, field('plague-catapult'), 10, 10))
  assert.deepEqual([pc.min, pc.range, pc.S, pc.template, pc.ignoresArmour], [12, 48, 2, 5, true])
  const wlc = machineWeapon(put(g, field('warp-lightning-cannon'), 10, 10))
  assert.deepEqual([wlc.range, wlc.mw, wlc.kind], [72, 'D6', 'lightning'])
  const wb = machineWeapon(put(g, field('ratling-hexblaster'), 10, 10))
  assert.deepEqual([wb.kind, wb.S, wb.ap, wb.range, wb.rapidFire], ['organ', 5, 1, 30, 3])
  const rg = machineWeapon(put(g, field('ratling-gun'), 10, 10))
  assert.deepEqual([rg.kind, rg.S, rg.ap, rg.range], ['organ', 4, 1, 24])
  const wf = machineWeapon(put(g, field('hexfire-thrower'), 10, 10))
  assert.deepEqual([wf.kind, wf.S, wf.ap, wf.mw, wf.flaming], ['flame', 4, 1, 'D3', true])
})

test('Plague Misfire chart p.42: 1-2 destroyed, 3-5 off target (template within 3D6"), 6 cannot fire', () => {
  for (const [die, what] of [[2, 'Twang'], [6, 'Accident']]) {
    const g = game(); const u = put(g, field('plague-catapult'), 10, 10); script(g, die)
    machineMisfire(g, u, machineWeapon(u), { aim: { x: 30, y: 10 } })
    assert.ok(logText(g).includes(what))
    assert.equal(!!u.status.removed, die <= 2)
  }
  const g = game(); const u = put(g, field('plague-catapult'), 10, 10); const own = put(g, field('rat-warriors'), 30, 10, 1)
  script(g, 4, 2, 2, 2) // chart 4, then 3D6 = 6"
  machineMisfire(g, u, machineWeapon(u), { aim: { x: 30, y: 10 } })
  assert.ok(logText(g).includes('3D6 = 6"'))
  // the opposing player's pick keeps the template at least off its own unit when it can: within 6" of the aim
  const p = offTargetPoint(g, u, { x: 30, y: 10 }, 6)
  assert.ok(Math.hypot(p.x - 30, p.y - 10) <= 6 + 1e-9)
  void own
})

test('Warp Lightning Misfire chart p.43: 1-2 Meltdown, 3-5 Energy Overload (S10 line 4D6" + large template), 6 Fizzle', () => {
  let g = game(); let u = put(g, field('warp-lightning-cannon'), 10, 10); script(g, 1)
  machineMisfire(g, u, machineWeapon(u), {}); assert.ok(u.status.removed)
  g = game(); u = put(g, field('warp-lightning-cannon'), 10, 10); script(g, 6)
  machineMisfire(g, u, machineWeapon(u), {}); assert.ok(!u.status.removed); assert.ok(logText(g).includes('Spluttering Fizzle'))
  g = game(); u = put(g, field('warp-lightning-cannon'), 10, 10); put(g, field('rat-warriors'), 14, 10, 1)
  script(g, 4, 6, { raw: 0.25 }, 1, 1, 1, 1) // chart 4; scatter face 6 (arrow) at 90 degrees; 4D6 = 4"
  machineMisfire(g, u, machineWeapon(u), {})
  assert.ok(logText(g).includes('Energy Overload') && logText(g).includes('4D6 [1 1 1 1] = 4"'))
})

test('Hexfire Thrower Misfire chart p.31: Whompfff removes the team and hits models under the large template', () => {
  let g = game(); let u = put(g, field('hexfire-thrower'), 10, 10); const foe = put(g, field('rat-warriors'), 12, 10, 1); script(g, 1)
  machineMisfire(g, u, machineWeapon(u), {}); assert.ok(u.status.removed); assert.ok(logText(g).includes('Whompfff'))
  assert.ok(logText(g).includes(foe.name))
  g = game(); u = put(g, field('hexfire-thrower'), 10, 10); script(g, 6)
  machineMisfire(g, u, machineWeapon(u), {}); assert.ok(!u.status.removed && logText(g).includes('Pppphhtt'))
})

test('Brood Terror p.40: a hexfire misfire hits the closest friendly unit in front, else does not fire', () => {
  let g = game(); let u = put(g, field('brood-terror'), 10, 10); const f = put(g, field('rat-warriors'), 10, 18); f.side = 0
  u.facing = Math.PI / 2
  machineMisfire(g, u, machineWeapon(u), {}); assert.ok(logText(g).includes('automatic hits'))
  g = game(); u = put(g, field('brood-terror'), 10, 10); machineMisfire(g, u, machineWeapon(u), {}); assert.ok(logText(g).includes('does not fire'))
})

test('Ratling Gun Misfire chart p.32: Slam resolves earlier shots then removes the gun; Bbbbrrrrrttt only stops', async () => {
  let g = game(); let u = put(g, field('ratling-gun'), 10, 10); const t = put(g, field('rat-warriors'), 10, 18, 1)
  script(g, 2, 1, 6, 1) // artillery 4, D6 1 shot, misfire, chart 1
  await machineShoot(g, u, t, null, {})
  assert.ok(logText(g).includes('Slam') && u.status.removed)
  g = game(); u = put(g, field('ratling-gun'), 10, 10); const t2 = put(g, field('rat-warriors'), 10, 18, 1)
  script(g, 2, 1, 6, 6)
  await machineShoot(g, u, t2, null, {})
  assert.ok(logText(g).includes('Bbbbrrrrrttt') && !u.status.removed)
})

test('Ratling Hexblaster Misfire chart p.44: Uncontrollable Recoil fires D6 shots at units in its front arc', async () => {
  const g = game(); const u = put(g, field('ratling-hexblaster'), 10, 10); const t = put(g, field('rat-warriors'), 10, 18, 1)
  script(g, 2, 1, 6, 3) // artillery 4, D6, misfire, chart 3
  await machineShoot(g, u, t, null, {})
  const txt = logText(g)
  assert.ok(txt.includes('Uncontrollable Recoil') && /sprays/.test(txt) && !u.status.removed)
})

test('Warp Lightning Cannon firing p.43: a bounce misfire means no hits at all', () => {
  const g = game(); const u = put(g, field('warp-lightning-cannon'), 10, 10); const t = put(g, field('rat-warriors'), 10, 25, 1)
  script(g, 3, 1, 6) // artillery 6, scatter hit, bounce dice misfire
  return machineShoot(g, u, t, null, {}).then(() => assert.ok(logText(g).includes('no hits at all')))
})

test('Death Wheel p.45: Zzzzap hits the nearest unit; Misfire chart Disaster removes a movement die; Loss of Control on a 1', () => {
  const g = game(); const u = put(g, field('death-wheel'), 10, 10); const near = put(g, field('rat-warriors'), 10, 18, 1)
  script(g, 3, 1) // artillery 6, then dice
  zzzzap(g, u); assert.ok(logText(g).includes(`Strength 6 (artillery dice) at ${near.name}`))
  script(g, 1, 3); doomwheelChart(g, u); assert.equal(u.models[0].profile.M, '2D6')
  script(g, 6); doomwheelChart(g, u); assert.equal(u.models[0].profile.M, '4D6')
  script(g, 1); assert.equal(lossOfControl(g, u, 1), true)
  script(g, 4); assert.equal(lossOfControl(g, u, 1), false)
})

test('Doom-flayer p.36: Power Failure switches it off; Ba-Blam removes it; Whirling Death needs an engaged foe', () => {
  let g = game(); let u = put(g, field('doom-flayer'), 10, 10); script(g, 6)
  assert.equal(flayerChart(g, u), 'power failure'); assert.ok(u.status.skFlayerOff)
  g = game(); u = put(g, field('doom-flayer'), 10, 10); script(g, 1)
  flayerChart(g, u); assert.ok(u.status.removed)
  g = game(); u = put(g, field('doom-flayer'), 10, 10); assert.equal(whirlingDeath(g, u), null)
})

test('Hexstone Fumes (Brood Terror): missile fire at it or a unit within 6" is -1 To Hit', () => {
  const g = game()
  const bt = put(g, field('brood-terror'), 20, 20)
  const near = put(g, field('rat-warriors'), 20, 25)
  const far = put(g, field('rat-warriors'), 50, 50)
  assert.equal(armyHooks.toHitShotAgainst(g, bt, { foe: null }), -1)
  assert.equal(armyHooks.toHitShotAgainst(g, near, { foe: null }), -1)
  assert.equal(armyHooks.toHitShotAgainst(g, far, { foe: null }), 0)
})

// ---- combat hook rules (skavenRules.js) ----
import { hellPitChart, censerTests, useSmokeBombs } from './skavenRules.js'
import { armyHooks as hooks } from './index.js'
test('Plague Censer p.3: Toughness tests on enemies in contact, failures are Wounds', () => {
  const g = game(); const c = put(g, field('plague-censer-bearers'), 10, 10); const e = put(g, field('rat-warriors'), 10, 12, 1)
  const before = e.models.filter(m => m.wounds > 0).length
  script(g, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6)
  const f = censerTests(g, c, e, { bearers: 2, fumigatous: false })
  assert.equal(f, 4); assert.equal(e.models.filter(m => m.wounds > 0).length, before - 4)
})
test('Hell Pit Abomination p.41 chart: Feed gives S6 Multiple Wounds hits, Flailing Fists random 2D6 attacks', () => {
  const g = game(); const h = put(g, field('hell-pit-abomination'), 10, 10); const e = put(g, field('rat-warriors'), 10, 12, 1)
  script(g, 1); assert.equal(hellPitChart(g, h), 'Feed'); assert.equal(h.models[0].profile.A, 0)
  const items = hooks.autoHits(g, h, { inContact: 1, foe: e })
  assert.equal(items[0].s, 6); assert.deepEqual(items[0].rules, ['Multiple Wounds (D3)'])
  script(g, 3); assert.equal(hellPitChart(g, h), 'Flailing Fists'); assert.equal(h.models[0].profile.A, '2D6')
  assert.deepEqual(hooks.autoHits(g, h, { inContact: 1, foe: e }), [])
})
test('Foul Ichor: a slain Brood Horror hits units in contact with 2D6 Strength 2', () => {
  const g = game(); const b = put(g, field('brood-horror'), 10, 10); const e = put(g, field('rat-warriors'), 10, 12, 1)
  b.engagedWith = { [e.id]: 'front' }; script(g, 3, 4)
  hooks.unitDestroyed(g, b, { how: 'wiped out' })
  assert.ok(logText(g).includes('Foul Ichor: 2D6 = 7'))
})
test('Smoke Bombs p.3: needs the option and an engaged unit', () => {
  const g = game(); const u = put(g, field('rat-warriors'), 10, 10)
  assert.equal(useSmokeBombs(g, u), false)
})
