// Chaos Dwarfs army rules (WAP Chaos Dwarfs), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as cd from './chaos-dwarfs.js'

const id = 'chaos-dwarfs'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const seq = vals => { let i = 0; return () => vals[i++ % vals.length] } // rng values in [0,1): d6 = floor(v*6)+1
const G = (units = [], r, extra = {}) => ({ round: 2, active: 0, units, rng: r || (() => 0.5), log: [], listeners: [], ...extra })

test('data: Goblin Overseer keeps Fated... Lucky... Sneaky! as its own rule (p.43)', () => {
  const g = ARMIES[id].units.find(x => x.id === 'goblin-overseer')
  assert.ok(g.specialRules.some(r => r.name === 'Fated... Lucky... Sneaky!'))
})

test('Blazing Body p.3: Flaming Attacks and Immunity (Flaming Attacks)', () => {
  const r = rulesOf(field('fire-constructs'))
  assert.ok(r.includes('Flaming Attacks') && r.includes('Immunity (Flaming Attacks)'))
  assert.equal(cd.blazingBodyStrength(field('fire-constructs'), 4, false), 3)
  assert.equal(cd.blazingBodyStrength(field('fire-constructs'), 4, true), 4)
})

test('Blackshard Armour p.3: Immunity (Flaming Attacks) only when armoured', () => {
  const ig = field('infernal-guard')
  assert.ok(rulesOf(ig).includes('Immunity (Flaming Attacks)'))
  const bare = field('infernal-guard', u => { u.armour = ''; u.equipmentText = 'Hand weapon' })
  assert.ok(!rulesOf(bare).includes('Immunity (Flaming Attacks)'))
})

test('Hellbound p.3: Fear, Magical Attacks, Magical Ward (6+), -1 on a Misfire roll', () => {
  const k = field('kolossus')
  const r = rulesOf(k)
  assert.ok(r.includes('Fear') && r.includes('Magical Attacks'))
  assert.ok(armyHooks.wards(G(), k, {}).some(w => w.value === 6))
  assert.equal(cd.hellboundMisfire(k, 4), 3)
  assert.equal(cd.hellboundMisfire(field('warriors'), 4), 4)
})

test('Daemonic p.3: a Magical Ward (5+) against magic', () => {
  const d = field('great-fire-construct')
  assert.ok(armyHooks.wards(G(), d, {}).some(w => w.value === 5 && w.magicalOnly))
})

test('Resolute p.3: +1 Leadership on Break tests only', () => {
  const w = field('warriors')
  assert.equal(armyHooks.leadership(G(), w, { kind: 'break' }), 1)
  assert.equal(armyHooks.leadership(G(), w, { kind: 'panic' }), 0)
  assert.equal(armyHooks.leadership(G(), field('black-orcs'), { kind: 'break' }), 0)
})

test('Contempt p.3: friendly Orcs, Goblins, Hobgoblins cause no Panic; Chaos Dwarfs do', () => {
  const w = field('warriors')
  assert.ok(armyHooks.ignoresPanicFrom(G(), w, { source: field('orc-slaves') }))
  assert.ok(armyHooks.ignoresPanicFrom(G(), w, { source: field('cutthroats') }))
  assert.ok(!armyHooks.ignoresPanicFrom(G(), w, { source: field('razers') }))
  const enemy = field('orc-slaves', u => { u.side = 1 })
  assert.ok(!armyHooks.ignoresPanicFrom(G(), w, { source: enemy }))
})

test('Relentless p.3: pure check, entirely composed of Relentless models', () => {
  assert.ok(cd.relentlessMarch(field('warriors')))
  assert.ok(!cd.relentlessMarch(field('cutthroats')))
})

test('Cowardly Despoilers p.3: +1 to hit only after charging flank or rear', () => {
  const c = field('cutthroats', u => { u.status.charged = true; u.status.declaredCharge = { arc: 'rear' } })
  assert.equal(armyHooks.toHit(G(), c, { shooting: false }), 1)
  assert.equal(armyHooks.toHit(G(), c, { shooting: true }), 0)
  const f = field('cutthroats', u => { u.status.charged = true; u.status.declaredCharge = { arc: 'front' } })
  assert.equal(armyHooks.toHit(G(), f, { shooting: false }), 0)
})

test('Backstabbers p.3: D6 S3 hits per rank, max 3 ranks', () => {
  const c = field('cutthroats')
  const g = G([c], () => 0.99) // sixes
  const n = cd.backstabberHits(g, c)
  assert.ok(n >= 6 && n % 6 === 0 && n <= 18)
})

test("Burning Bright p.3: not on turn 1; Toughness test then D3 wounds, no saves", () => {
  const k = field('fire-constructs')
  const before = k.models.reduce((s, m) => s + m.wounds, 0)
  assert.equal(cd.burningBright(G([k], () => 0.99, { round: 1 }), 0).length, 0)
  const g = G([k], () => 0.99) // D6 6 fails; D3 = 3
  const r = cd.burningBright(g, 0)
  assert.equal(r.length, 1); assert.ok(!r[0].passed); assert.ok(r[0].wounds >= 1)
  assert.ok(k.models.reduce((s, m) => s + m.wounds, 0) < before)
  const k2 = field('fire-constructs')
  assert.ok(cd.burningBright(G([k2], () => 0.0), 0)[0].passed) // a 1 passes
  // wired to turnStart
  const k3 = field('fire-constructs')
  armyHooks.turnStart(G([k3], () => 0.99), null, {})
  assert.ok(k3.models.reduce((s, m) => s + m.wounds, 0) < before)
})

test("Sorcerer's Curse p.3: a failed Toughness test after a Miscast costs a Wound", () => {
  const s = field('sorcerers-of-bullfather-sorcerer-prophet')
  const before = s.models.reduce((a, m) => a + m.wounds, 0)
  const t = cd.sorcerersCurse(G([s], () => 0.99), s)
  assert.ok(!t.passed)
  assert.ok(s.models.reduce((a, m) => a + m.wounds, 0) < before)
  assert.equal(cd.sorcerersCurse(G([field('warriors')]), field('warriors')), null)
})

test('Treacherous Gits p.4: table rows; Animosity p.4 eligibility (5+ models, not charging)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(cd.treacheryRow), ['traitor', 'betterView', 'stay', 'stay', 'bloodyMurder', 'cutEmGood'])
  const c = field('cutthroats'); c.status.engaged = false
  const g = G([c], seq([0, 0.5])) // test roll 1 (fail), table 4 -> We Stayz 'Ere
  const out = cd.chaosDwarfCharges(g)
  assert.equal(out.length, 1); assert.equal(out[0].passed, false); assert.equal(out[0].result, 'stay')
  assert.equal(c.status.treacheryHold, `${g.round}:${g.active}`)
  const ok = field('cutthroats'); assert.equal(cd.chaosDwarfCharges(G([ok], () => 0.99))[0].passed, true)
  const charged = field('cutthroats', u => { u.status.declaredCharge = { target: 'x' } })
  assert.equal(cd.chaosDwarfCharges(G([charged], () => 0)).length, 0)
})

test('Treacherous Gits p.4: Bloody Murder hits the unit itself and Traitor without missiles too', () => {
  assert.equal(cd.treacheryRow(5), 'bloodyMurder')
  const c = field('cutthroats'); const before = c.models.filter(m => m.wounds > 0).length
  const out = cd.treacheryTest(G([c], seq([0, 0.7, 0.5])), c)
  assert.equal(out.result, 'bloodyMurder'); assert.ok(out.hits >= 1)
  assert.ok(c.models.filter(m => m.wounds > 0).length <= before)
})

test('Animosity p.4: Orc Slaves test in the Declare Charges sub-phase through the registry', () => {
  const o = field('orc-slaves')
  const g = G([o], () => 0.99)
  armyHooks.subPhaseEnd(g, null, { phase: 'movement', sub: 'charges' })
  assert.ok(g.log.some(l => /Animosity test/.test(l.text || l.msg || JSON.stringify(l))))
})

test('Weapon profiles p.3: flamehurler, napthaBombs, fireglaive', () => {
  assert.equal(cd.WEAPONS.flamehurler.S, 4)
  assert.ok(cd.WEAPONS.napthaBombs.rules.includes('Ignores Armour Saves'))
  assert.equal(cd.WEAPONS.fireglaive.melee.sBonus, 1)
})

test('Treacherous Gits / Animosity p.4 (engine hook): a held unit may not move; Traitor! may not shoot either', () => {
  const c = field('orc-slaves')
  const g = G([c], seq([0.5]))
  assert.deepEqual(armyHooks.moveBan(g, c, {}), [])
  c.status.treacheryHold = `${g.round}:${g.active}`
  assert.equal(armyHooks.moveBan(g, c, {}).length, 1)
  assert.deepEqual(armyHooks.shootBan(g, c, {}), [])
  c.status.treacheryHold = null; c.status.animosityHold = `${g.round}:${g.active}`
  assert.equal(armyHooks.moveBan(g, c, {}).length, 1)
  g.round = 3; assert.deepEqual(armyHooks.moveBan(g, c, {}), [])
  // Traitor! (table 1) sets the shooting ban too
  const t = field('cutthroats'); t.models.length < 5 && assert.fail('need 5+'); const g2 = G([t], seq([0, 0, 0, 0]))
  cd.treacheryTest(g2, t)
  assert.equal(armyHooks.shootBan(g2, t, {}).length, 1)
})

test('Treachery p.4 (engine hook): friends ignore Panic from a unit whose Treachery hits are this turn', () => {
  const a = field('cutthroats'), f = field('archers')
  const g = G([a, f])
  assert.equal(armyHooks.ignoresPanicFrom(g, f, { source: a }), false)
  a.status.noPanicFrom = `${g.round}:${g.active}`
  assert.equal(armyHooks.ignoresPanicFrom(g, f, { source: a }), true)
})
