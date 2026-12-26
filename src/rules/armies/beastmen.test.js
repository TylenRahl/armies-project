// Beastmen army rules (WAP Beastmen), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { createRng } from '../dice.js'
import { armyHooks } from './index.js'
import './load.js'
import * as B from './beastmen.js'

const id = 'beastmen'
const field = (eid, mod, side = 0) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), side); u.placed = true; u.pos = { x: 0, y: 0 }; mod?.(u); return u }
const mk = (...units) => ({ round: 1, active: 0, phase: 'combat', units, rng: createRng(7), log: [], listeners: [], effects: [] })

test('Primal Fury / Drunken renamed away from the known world engine code (fieldUnit)', () => {
  const g = field('beast-herd'); assert.ok(g.special.has('Beastmen Primal Fury')); assert.ok(!g.special.has('Primal Fury'))
  assert.ok(field('centaur-beasts').special.has('Beastmen Drunken'))
})

test('Primal Fury p.3: Hatred on a pass, Frenzy on a pass with a double', () => {
  assert.deepEqual(B.primalFuryResult([3, 4], true), { hatred: true, frenzy: false })
  assert.deepEqual(B.primalFuryResult([3, 3], true), { hatred: true, frenzy: true })
  assert.deepEqual(B.primalFuryResult([3, 3], false), { hatred: false, frenzy: false })
  const gor = field('beast-herd'); gor.status.engaged = true
  const foe = field('beast-herd', null, 1); foe.army = 'empire'; foe.status.engaged = true
  const g = mk(gor, foe)
  armyHooks.phaseStart(g, null, { phase: 'combat' })
  assert.ok(g.log.some(l => /Primal Fury/.test(l.text || l.msg || JSON.stringify(l))))
  gor.status.wapFury = { hatred: true, frenzy: true }
  const r = rulesOf(gor); assert.ok(r.includes('Hatred') && r.includes('Frenzy'))
  armyHooks.phaseEnd(g, null, { phase: 'combat' })
  assert.ok(!rulesOf(gor).includes('Hatred'))
})

test('Father of Beasts p.44: +1 Leadership for Primal Fury once Centaur Lord is dead', () => {
  const gor = field('beast-herd'); const gh = field('centaur-lord')
  const g = mk(gor, gh)
  assert.equal(B.primalFuryMod(g, gor), 0)
  gh.models.forEach(m => { m.wounds = 0 })
  assert.equal(B.primalFuryMod(g, gor), 1)
})

test('Drunken p.3: 1-2 Stupidity, 3-4 Frenzy, 5-6 Stubborn until next turn', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(B.drunkenResult), ['Stupidity', 'Stupidity', 'Frenzy', 'Frenzy', 'Stubborn', 'Stubborn'])
  const c = field('centaur-beasts'); const g = mk(c)
  armyHooks.turnStart(g, null, {})
  assert.ok(['Stupidity', 'Frenzy', 'Stubborn'].includes(c.status.wapDrunk))
  assert.ok(rulesOf(c).includes(c.status.wapDrunk))
})

test('Bloodgreed p.3: wins with an unsaved Wound; not against Daemons/Vampires; never Overruns', () => {
  const m = field('minotaurs')
  assert.ok(B.bloodgreedTriggers(m, { won: true, unsavedWoundsCaused: 1, foe: field('beast-herd') }))
  assert.ok(!B.bloodgreedTriggers(m, { won: true, unsavedWoundsCaused: 0, foe: field('beast-herd') }))
  const v = field('beast-herd'); v.special.add('Vampire')
  assert.ok(!B.bloodgreedTriggers(m, { won: true, unsavedWoundsCaused: 2, foe: v }))
  assert.equal(B.mayOverrun(m), false)
  B.applyBloodgreed(mk(m), m); assert.ok(rulesOf(m).includes('Frenzy'))
})

test('Marks of Chaos p.3', () => {
  const k = field('chieftains-wargor', u => u.special.add('Mark of Wrath')); assert.ok(rulesOf(k).includes('Frenzy'))
  const s = field('chieftains-wargor', u => u.special.add('Mark of Excess')); assert.ok(rulesOf(s).includes('Immunity (Psychology)'))
  const t = field('chieftains-wargor', u => u.special.add('Mark of Change'))
  assert.ok(rulesOf(t).includes('Magic Resistance (1)'))
  assert.equal(armyHooks.wards(null, t, {})[0].value, 6)
  assert.equal(B.canJoinMark(k, t), false); assert.equal(B.canJoinMark(k, field('beast-herd')), true)
  const before = field('chieftains-wargor').models[0].profile.T
  const n = field('chieftains-wargor', null); n.special.add('Mark of Plague'); armyHooks.fieldUnit(null, n, {})
  assert.equal(n.models[0].profile.T, before + 1)
})

test('Breeds p.3: Lesser Beasts cause no Panic in other breeds; characters join their own breed', () => {
  const ung = field('lesser-beast-herd'), gor = field('beast-herd'), cent = field('centaur-beasts')
  assert.equal(armyHooks.ignoresPanicFrom(null, gor, { source: ung }), true)
  assert.equal(armyHooks.ignoresPanicFrom(null, cent, { source: ung }), true)
  assert.equal(armyHooks.ignoresPanicFrom(null, ung, { source: ung }), false)
  assert.equal(armyHooks.ignoresPanicFrom(null, gor, { source: gor }), false)
  assert.equal(B.canJoinBreed(field('chieftains-beastlord'), ung), false)
  assert.equal(B.canJoinBreed(field('chieftains-beastlord'), gor), true)
})

test('Tusker Charge p.3: Mighty Blow (1) only in a turn it charges', () => {
  const r = field('great-boars'); assert.ok(!rulesOf(r).includes('Mighty Blow (1)'))
  r.status.charged = true; assert.ok(rulesOf(r).includes('Mighty Blow (1)'))
})

test('Troll Vomit p.28: one automatic S4 hit per model in contact, ignoring armour', () => {
  const t = field('trolls')
  const out = armyHooks.autoHits(null, t, { inContact: 4 })
  assert.equal(out.length, 1); assert.equal(out[0].models, 4); assert.equal(out[0].s, 4)
})

test('Ghostsight p.33: Cyclops re-rolls To Hit against Undead, Wizards, magic', () => {
  const c = field('cyclops')
  const wiz = field('herd-shamans-herd-shaman'); wiz.special.add('Level 1 Wizard')
  assert.equal(armyHooks.rerollHit(null, c, { foe: wiz }), true)
  const und = field('beast-herd'); und.special.add('Undead'); assert.equal(armyHooks.rerollHit(null, c, { foe: und }), true)
  assert.equal(armyHooks.rerollHit(null, c, { foe: field('beast-herd') }), false)
})

test('Mutants p.22: the mutation table', () => {
  const m = field('mutants'); const S = m.models[0].profile.S
  const g = mk(m)
  assert.equal(B.mutate(g, m, 5), 'Hulking'); assert.equal(m.models[0].profile.S, S + 1)
  const m2 = field('mutants'); B.mutate(g, m2, 1); assert.ok(m2.special.has('Armour Piercing (1)'))
  const m3 = field('mutants'); B.mutate(g, m3, 2); assert.ok(m3.special.has('Natural Armour (6+)'))
})

test('Packmaster p.39: Warhounds get Ambushers and +1 Leadership with One-Eyed Chieftain', () => {
  const dogs = field('warhounds'), k = field('one-eyed-chieftain'); const g = mk(dogs, k)
  assert.equal(armyHooks.leadership(g, dogs, {}), 1)
  assert.ok(armyHooks.rulesOf(g, dogs, {}).includes('Ambushers'))
  assert.equal(B.bestialCunningApplies(g, field('beast-raiders')), true)
})

test('Future Sight p.42 and Ward of Darkmoon p.45; Slaughterer\'s Call p.43', () => {
  assert.equal(armyHooks.wards(null, field('ruin-prophet'), {})[0].value, 4)
  const mc = field('moon-child-son-of-darkmoon')
  assert.equal(armyHooks.wards(null, mc, {})[0].value, 5)
  assert.ok(armyHooks.rulesOf(null, mc, {}).includes('Magic Resistance (2)'))
  const mino = field('minotaurs'); mino.joined = [field('brass-bull')]
  assert.ok(rulesOf(mino).includes('Frenzy'))
})

test('Unholy Zenith p.45: +2 to cast in the chosen turn', () => {
  const mc = field('moon-child-son-of-darkmoon'); const g = mk(mc)
  armyHooks.deployment(g, mc, { pos: {} })
  assert.ok([1, 2, 3].includes(mc.status.zenith))
  g.round = mc.status.zenith; assert.equal(armyHooks.castModifier(g, mc, {}), 2)
  g.round = 9; assert.equal(armyHooks.castModifier(g, mc, {}), 0)
})

test('Aura of Madness p.34 and Famine-fiend p.43 hurt nearby enemies (and log rolls)', () => {
  const j = field('bog-horror'), foe = field('beast-herd', null, 1); foe.army = 'empire'
  const g = mk(j, foe); g.phase = 'magic'; g.rng = () => 0.99
  const before = foe.models.filter(m => m.wounds > 0).length
  armyHooks.phaseStart(g, null, { phase: 'magic' })
  assert.ok(foe.models.filter(m => m.wounds > 0).length < before)
  const mo = field('slime-shaman'), f2 = field('beast-herd', null, 1)
  const g2 = mk(mo, f2); const b2 = f2.models.filter(m => m.wounds > 0).length
  B.famineFiend(g2, 0, () => 6)
  assert.ok(f2.models.filter(m => m.wounds > 0).length < b2)
})

test('Small pure rules: Brass Body, Fall Over, Snacking, Swallow Whole, Despoilers', () => {
  assert.ok(B.brassBodySlain(6, 6)); assert.ok(!B.brassBodySlain(6, 5))
  assert.ok(B.giantFalls(1)); assert.ok(!B.giantFalls(2)); assert.ok(B.giantFalls(5, true))
  assert.equal(B.snackingRegain(mk(), 3, () => 4), 3)
  assert.ok(B.swallowWholeKills(4)); assert.ok(!B.swallowWholeKills(3))
  assert.equal(B.despoilersBonus(2, true), 0); assert.equal(B.despoilersBonus(2, false), 2)
})

test('Bloodgreed p.3 via the restrain hook: no Overrun', () => {
  const m = field('minotaurs'), c = field('beast-herd')
  const G = mk(m, c)
  assert.deepEqual(armyHooks.restrain(G, m, { stage: 'overrun', diff: 2 }), [{ noOverrun: true }])
  assert.deepEqual(armyHooks.restrain(G, c, { stage: 'overrun', diff: 2 }), [])
})
test('The Beast-Roar p.40 via rallyReroll: friendly Beastmen within 12" of Chaos Shaper', () => {
  const mo = field('chaos-shaper'), a = field('beast-herd', u => { u.pos = { x: 10, y: 0 } }), b = field('beast-herd', u => { u.pos = { x: 40, y: 0 } })
  const G = mk(mo, a, b)
  assert.equal(armyHooks.rallyReroll(G, a, {}), true); assert.equal(armyHooks.rallyReroll(G, b, {}), false)
})
test('The Favoured of Chaos p.38 via rerollPanic: Cruel Beastlord and the unit he joins', () => {
  const go = field('cruel-beastlord'), o = field('beast-herd')
  assert.equal(armyHooks.rerollPanic(mk(go, o), go, {}), true); assert.equal(armyHooks.rerollPanic(mk(go, o), o, {}), false)
})
test('Constant Wailing p.34 via enemyAura: -1 Leadership to enemies within 6", none if Immunity (Psychology)', () => {
  const h = field('hag-tree'), e = field('beast-herd', u => { u.pos = { x: 4, y: 0 }; u.side = 1; u.army = 'empire' }), far = field('beast-herd', u => { u.pos = { x: 30, y: 0 }; u.side = 1; u.army = 'empire' })
  const G = mk(h, e, far)
  const items = armyHooks.enemyAura(G, e, {})
  assert.deepEqual(items.map(i => [i.what, i.mod]), [['Ld', -1]])
  assert.deepEqual(armyHooks.enemyAura(G, far, {}), [])
})
test('Beastmen Breeds / Marks p.3 via joinCheck: a character joins only its own breed', () => {
  const ch = field('chieftains-wargor'), gor = field('beast-herd'), ung = field('lesser-beast-herd')
  const G = mk(ch, gor, ung)
  assert.deepEqual(armyHooks.joinCheck(G, ch, { character: ch, host: gor }), [])
  assert.equal(armyHooks.joinCheck(G, ch, { character: ch, host: ung }).length, 1)
})
test('The Taint p.40 via enemyAura: -1 Leadership to enemies partly in a forest within 12" of Chaos Shaper', () => {
  const mo = field('chaos-shaper'), e = field('beast-herd', u => { u.pos = { x: 6, y: 0 }; u.side = 1; u.army = 'empire' })
  const G = mk(mo, e); G.terrain = [{ kind: 'wood', poly: [{ x: 4, y: -5 }, { x: 9, y: -5 }, { x: 9, y: 5 }, { x: 4, y: 5 }] }]
  assert.ok(armyHooks.enemyAura(G, e, {}).some(i => i.what === 'Ld' && i.source.startsWith('The Taint')))
  G.terrain = []; assert.ok(!armyHooks.enemyAura(G, e, {}).some(i => i.source.startsWith('The Taint')))
})
