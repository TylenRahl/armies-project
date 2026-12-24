// Daemons of Chaos army rules (WAP Daemons of Chaos), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { createRng } from '../dice.js'
import { armyHooks } from './index.js'
import './load.js'
import * as D from './daemons-of-chaos.js'

const id = 'daemons-of-chaos'
const field = (eid, mod, side = 0, x = 0) => { const e = ARMIES[id].units.find(v => v.id === eid); const u = fieldUnit(id, newUnit(e), side); u.placed = true; u.pos = { x, y: 0 }; mod?.(u); return u }
const mk = (...units) => ({ round: 1, active: 0, phase: 'movement', units, rng: createRng(7), log: [], listeners: [], effects: [] })
const logText = g => g.log.map(l => l.text || l.msg || JSON.stringify(l)).join('\n')

test('fieldUnit renames the Old World keyed rules (p.3)', () => {
  const bl = field('bloodletters'); assert.ok(bl.special.has('Alignment of Khorne')); assert.ok(!bl.special.has('Daemon of Khorne'))
  const dp = field('daemon-prince'); assert.ok(dp.special.has('Daemonic Nature')); assert.ok(!dp.special.has('Daemonic'))
  assert.ok(field('screamers').special.has('WAP Slashing Attack'))
  assert.ok(field('fiends').special.has('WAP Soporific Musk'))
})

test('Daemonic p.3: Fear, Magical Attacks, Unbreakable, Instability; no Immune to Psychology or Warp-spawned', () => {
  const r = rulesOf(field('daemon-prince'))
  for (const x of ['Fear', 'Magical Attacks', 'Unbreakable', 'Daemonic Instability']) assert.ok(r.includes(x), x)
  assert.ok(!r.includes('Immune to Psychology') && !r.includes('Warp-spawned'))
  assert.ok(rulesOf(field('bloodletters')).includes('Fear'))
})

test('Daemonic Alignment p.3: each god gets its rules, none twice', () => {
  const bl = rulesOf(field('bloodletters')); assert.ok(bl.includes('Magic Resistance (1)') && bl.includes('Mighty Blow (1)'))
  const bt = rulesOf(field('bloodthirster')); assert.equal(bt.filter(x => x.startsWith('Magic Resistance')).length, 1)
  assert.ok(rulesOf(field('plaguebearers')).includes('Poisoned Attacks'))
  assert.ok(rulesOf(field('daemonettes')).includes('Armour Piercing (1)'))
  assert.ok(!rulesOf(field('daemonettes')).includes('Poisoned Attacks'))
})

test('Magical Ward p.3: 5+ for every Daemon, Tzeentch also 6+', () => {
  const g = mk()
  assert.deepEqual(armyHooks.wards(g, field('pink-horrors'), {}).map(w => w.value).sort(), [5, 6])
  assert.deepEqual(armyHooks.wards(g, field('bloodletters'), {}).map(w => w.value), [5])
  assert.deepEqual(armyHooks.wards(g, field('great-unclean-one'), {}).map(w => w.value), [5])
})

test('Hatred p.3: each god hates its rival only', () => {
  const k = field('bloodletters'), s = field('daemonettes'), n = field('plaguebearers'), t = field('pink-horrors')
  const g = mk(k, s, n, t)
  assert.ok(armyHooks.hates(g, k, { foe: s }) && armyHooks.hates(g, s, { foe: k }))
  assert.ok(armyHooks.hates(g, n, { foe: t }) && armyHooks.hates(g, t, { foe: n }))
  assert.ok(!armyHooks.hates(g, k, { foe: n }) && !armyHooks.hates(g, k, { foe: k }))
})

test('Daemonic Animosity p.3: -1 near another god, -2 for Desperate Allies, nothing beyond 6"', () => {
  const k = field('bloodletters'), n = field('plaguebearers', null, 0, 4), s = field('daemonettes', null, 0, 5), far = field('daemonettes', null, 0, 40)
  const g = mk(k, n, s, far)
  assert.equal(D.animosityMod(g, n), -1) // Nurgle sees Khorne and Slaanesh: both Suspicious Allies
  assert.equal(D.animosityMod(g, k), -2) // Khorne and Slaanesh are Desperate Allies
  assert.equal(armyHooks.leadership(g, far, { kind: 'break' }), 0)
  assert.equal(armyHooks.leadership(mk(k), k, {}), 0)
  const dp = field('daemon-prince', null, 0, 2) // unaligned: not subject
  assert.equal(D.animosityMod(mk(k, n, dp), dp), 0)
})

test('Unaligned Daemons may only join unaligned units p.3', () => {
  assert.equal(D.unalignedMayJoin(field('daemon-prince'), field('bloodletters')), false)
  assert.equal(D.unalignedMayJoin(field('daemon-prince'), field('chaos-furies')), true)
  assert.equal(D.unalignedMayJoin(field('bloodmaster'), field('bloodletters')), true)
})

test('Daemonic Instability p.3: wounds = points failed; allocation to unit first, characters share the rest', () => {
  assert.equal(D.instabilityWounds(9, 7, 2), 4)
  assert.equal(D.instabilityWounds(5, 7, 1), 0)
  assert.deepEqual(D.instabilityAllocate(5, 3, [{}, {}]), { unit: 3, chars: [1, 1] })
  assert.deepEqual(D.instabilityAllocate(2, 3, [{}]), { unit: 2, chars: [0] })
  assert.deepEqual(D.instabilityAllocate(6, 1, [{}, {}]), { unit: 1, chars: [3, 2] })
})

test('Summoned from Beyond p.4 gives Ambushers', () => {
  const u = field('bloodletters', x => x.special.add('Summoned from Beyond'))
  assert.ok(rulesOf(u).includes('Ambushers'))
  assert.ok(!rulesOf(field('bloodletters')).includes('Ambushers'))
})

test('Reign of Chaos p.4: Rot, Glorious Rot hits a Tzeentch unit on a 6 only', () => {
  const gen = field('great-unclean-one', u => { u.isGeneral = true })
  const t = field('pink-horrors', null, 0, 6)
  const enemy = field('bloodletters', null, 1, 8); enemy.army = 'empire'
  const g = mk(gen, t, enemy); g.rng = createRng(1)
  armyHooks.turnStart(g, null, {})
  const txt = logText(g)
  assert.match(txt, /Rot, Glorious Rot \(WAP Daemons p\.4\)/)
  assert.ok((txt.match(/D6 = /g) || []).length === 2, 'one roll per target (enemy + Tzeentch unit)')
  const none = mk(field('great-unclean-one'), t); armyHooks.turnStart(none, null, {})
  assert.equal(logText(none), '', 'not the General: nothing')
})

test('Reign of Chaos p.4: engaged units and units out of 12" are skipped', () => {
  const gen = field('keeper-of-secrets', u => { u.isGeneral = true })
  const eng = field('bloodletters', u => { u.status.engaged = true }, 0, 3)
  const far = field('bloodletters', null, 0, 30)
  const g = mk(gen, eng, far); armyHooks.turnStart(g, null, {})
  assert.equal(logText(g), '')
})

test('Streams of Brackish Filth p.57: enemies within 6" of Rotigus take hits at the start of Shooting', () => {
  const r = field('rotigus'); const e = field('bloodletters', null, 1, 3); e.army = 'empire'
  const g = mk(r, e); g.phase = 'shooting'
  armyHooks.phaseStart(g, null, { phase: 'shooting' })
  assert.match(logText(g), /Streams of Brackish Filth \(WAP Daemons p\.57\)/)
})

test('Totems and In Death There is Life (p.28, p.48, p.58)', () => {
  const throne = field('bloodmaster', x => x.special.add('Totem of Endless Bloodletting')); // (the Blood Throne is a mount choice: the rule is added here by hand)
   const bl = field('bloodletters', null, 0, 3)
  const g = mk(throne, bl)
  const ch = field('exalted-seeker-chariot'); const ds = field('daemonettes', null, 0, 2)
  mk(ch, ds)
  const slimux = field('horticulous-slimux'); const pb = field('plaguebearers', null, 0, 4)
  const g2 = mk(slimux, pb); armyHooks.rulesOf(g2, pb, {})
  assert.ok(armyHooks.rulesOf(g2, pb, {}).includes('Regeneration (6+)'))
  assert.ok(armyHooks.rulesOf(g, bl, {}).includes('Frenzy'))
  assert.ok(armyHooks.rulesOf(mk(ch, ds), ds, {}).includes('Always Strikes First'))
})

test('Regal Authority p.61, Mesmerising Lepidoptera p.62, Daemonic Aura p.65', () => {
  const syll = field('syllesske'); const d = field('daemonettes', null, 0, 10)
  assert.ok(armyHooks.rerollHit1(mk(syll, d), d, { foe: null }))
  assert.ok(!armyHooks.rerollHit1(mk(syll, field('bloodletters', null, 0, 10)), field('bloodletters', null, 0, 10), {}))
  assert.equal(armyHooks.toHitAgainst(mk(), field('dexcessa'), { foe: null }), -1)
  const amon = field('amon-chakai'); const bl = field('bloodletters', null, 0, 4)
  const w = armyHooks.wards(mk(amon, bl), bl, {})
  assert.ok(w.some(x => x.value === 4 && x.nonMagical))
  assert.equal(D.daemonicAuraWard(4), 3); assert.equal(D.daemonicAuraWard(3), 3)
})

test('pure rules: Swallow Energy p.49, Chaos Armour p.19, Joyous Fury p.62, Whirling p.36, Musk p.43', () => {
  assert.equal(D.swallowEnergyWard(4), 4); assert.equal(D.swallowEnergyWard(5), 3)
  const ce = field('contorted-epitome')
  assert.ok(armyHooks.wards(mk(), ce, { strength: 5 }).some(x => x.value === 3))
  assert.equal(D.chaosArmour(7, false), 7); assert.equal(D.chaosArmour(4, false), 4); assert.equal(D.chaosArmour(6, true), 6)
  assert.equal(D.joyousFuryAttacks(5, 1), 5); assert.equal(D.joyousFuryAttacks(5, 4), 8); assert.equal(D.joyousFuryAttacks(5, 12), 10)
  assert.deepEqual([4, 5, 14, 15, 40].map(D.whirlingBonus), [0, 1, 2, 3, 3])
  assert.deepEqual(D.muskPenalty(field('bloodletters')), { WS: -1, I: -1 })
  assert.deepEqual(D.muskPenalty(field('daemonettes')), { WS: 0, I: 0 })
  assert.equal(D.slashingHits(6), 6); assert.equal(D.slashingHits(0, true), 2)
  assert.equal(D.giftOfPower(mk(field('contorted-epitome'), field('contorted-epitome')), 0), 2)
  assert.equal(armyHooks.magicPool(mk(field('contorted-epitome')), null, { kind: 'power', side: 0, army: id }), 1)
})

test('Gorefeast p.28 and Life Eater p.55 use their dice', () => {
  const g = mk()
  assert.equal(D.gorefeast(g, 3, (() => { const q = [4, 3, 6]; return () => q.shift() })()), 2)
  assert.equal(D.lifeEater(g, 3, (() => { const q = [6, 5, 6]; return () => q.shift() })()), 2)
})

test('Soporific Musk p.43 / Willing Prey p.25 / Aura of Slaanesh via enemyAura: base contact only', () => {
  const f = field('fiends'), nk = field('nkari'), az = field('azazel')
  const v = field('belakor', null, 1, 1), far = field('belakor', null, 1, 30)
  const G = mk(f, nk, az, v, far)
  const items = armyHooks.enemyAura(G, v, {})
  assert.ok(items.some(i => i.what === 'WS' && i.mod === -1) && items.some(i => i.what === 'I' && i.mod === -1) && items.some(i => i.what === 'Ld' && i.mod === -1))
  assert.deepEqual(armyHooks.enemyAura(G, far, {}), [])
})
test('The Dark Master: -1 Leadership within 12"; Infernal Iron: -1 to cast within 12"', () => {
  const b = field('belakor'), sk = field('skaarac-the-bloodborn'), v = field('fiends', null, 1, 8), far = field('fiends', null, 1, 40)
  const G = mk(b, sk, v, far)
  assert.ok(armyHooks.enemyAura(G, v, {}).some(i => i.what === 'Ld' && i.mod === -1))
  assert.equal(armyHooks.castPenalty(G, v, {}), -1); assert.equal(armyHooks.castPenalty(G, far, {}), 0)
})
test('Dark Halo / Harmonic Alignment via rerollSave: Magical Ward re-rolls only', () => {
  const az = field('azazel'), en = field('infernal-enrapturess'), fi = field('fiends', null, 0, 3)
  const G = mk(az, en, fi)
  assert.equal(armyHooks.rerollSave(G, az, { kind: 'ward' }), true); assert.equal(armyHooks.rerollSave(G, az, { kind: 'armour' }), false)
  assert.equal(armyHooks.rerollSave(G, fi, { kind: 'ward' }), true)
})
test('Daemonic Alignment p.3 via joinCheck: unaligned Daemon cannot join an aligned unit', () => {
  const az = field('azazel'), un = field('belakor')
  assert.equal(armyHooks.joinCheck(mk(az, un), un, { character: un, host: az }).length, 1)
  assert.deepEqual(armyHooks.joinCheck(mk(az, un), az, { character: az, host: field('fiends') }), [])
})
