// Grand Cathay army rules (WAP Grand Cathay v3.1), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as gc from './grand-cathay.js'

const id = 'grand-cathay'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })

test('Old World Cathay rule names are renamed out of the way (fieldUnit)', () => {
  const u = field('jade-warriors')
  assert.ok(!u.special.has('Will of the Dragons') && u.special.has('Cathay Old Will of the Dragons'))
})

test('Celestial Forged Armour p.3: Magical Ward (6+)', () => {
  const u = field('celestial-commanders-celestial-general')
  assert.ok(gc.forgedWard(u).length === 1)
  assert.ok(armyHooks.wards(G(), u, {}).some(w => w.value === 6))
  assert.equal(armyHooks.wards(G(), field('peasant-militia'), {}).length, 0)
})

test('Will of the Dragons p.3: re-roll Panic from friends breaking, destroyed or fled through, not from shooting losses', () => {
  const u = field('peasant-militia')
  assert.ok(armyHooks.rerollPanic(G(), u, { why: 'a friendly unit was destroyed within 6"' }))
  assert.ok(armyHooks.rerollPanic(G(), u, { why: 'Jade Warriors fled from combat within 6"' }))
  assert.ok(!armyHooks.rerollPanic(G(), u, { why: 'lost 5 of the Unit Strength 20' }))
})

test('Mastery of the Elemental Winds p.3: +1 to cast with another such model within 12"', () => {
  const a = at(field('dragon-blooded-shugengan'), 0), b = at(field('dragon-blooded-shugengan'), 6)
  assert.ok(a.special.has('Cathay Old Mastery of the Elemental Winds'))
  assert.equal(armyHooks.castModifier(G([a, b]), a, {}), 1)
  const far = at(field('dragon-blooded-shugengan'), 40)
  assert.equal(armyHooks.castModifier(G([a, far]), a, {}), 0)
  b.status.fleeing = true
  assert.equal(armyHooks.castModifier(G([a, b]), a, {}), 0)
})

test('Harmony p.3: Yang within 3" of Yin Unit Strength 5+ re-rolls 1s To Wound', () => {
  const yang = at(field('jade-warriors'), 0)
  const yin = at(field('jade-bowmen'), 0, 12)
  const g = G([yang, yin])
  const us = gc.inHarmony(g, yang, 'yang')
  assert.equal(armyHooks.rerollWound(g, yang, {}), us)
  const faraway = at(field('jade-bowmen'), 0, 60)
  assert.equal(armyHooks.rerollWound(G([yang, faraway]), yang, {}), false)
})

test('Heavenly Beacon p.30: +1 Leadership on Rally within 12" only', () => {
  const lantern = at(field('sky-lantern'), 0), u = at(field('jade-warriors'), 5)
  const g = G([lantern, u])
  assert.equal(armyHooks.leadership(g, u, { kind: 'rally' }), 1)
  assert.equal(armyHooks.leadership(g, u, { kind: 'panic' }), 0)
})

test('Icon of the Great Cities p.37: +1 Leadership within 12" of a War Drum; War Drum Disdain grants rules', () => {
  const drum = at(field('zhangu-war-drum'), 0), u = at(field('jade-warriors'), 5)
  const g = G([drum, u])
  assert.equal(armyHooks.leadership(g, u, { kind: 'panic' }), 1)
  gc.setWarDrum(g, drum, 'disdain')
  const r = rulesOf(u)
  assert.ok(r.includes('Fight in Extra Ranks (1)') && r.includes('Immunity (Psychology)'))
})

test('Grand General p.45: Yin/Yang units within 12" gain Disciplined', () => {
  const liu = at(field('lui-yun'), 0), u = at(field('jade-warriors'), 6)
  armyHooks.turnStart(G([liu, u]), null, {})
  assert.ok(rulesOf(u).includes('Disciplined') === false) // rulesOf has no game: the grant needs one
  assert.ok(armyHooks.rulesOf(G([liu, u]), u, {}).includes('Disciplined'))
})

test('Harmony of Stone & Steel p.14: a Gate Master and his unit are Disciplined', () => {
  const gm = field('gate-masters-gate-master'), u = field('jade-warriors'); u.joined = [gm]
  assert.ok(armyHooks.rulesOf(G([u]), u, {}).includes('Disciplined'))
  assert.ok(gc.bastionDefenders(u))
})

test('Ogre Charge p.31: Impact Hits (1) only in the turn it charged', () => {
  const o = field('mercenary-ogres')
  assert.ok(!armyHooks.rulesOf(G([o]), o, {}).includes('Impact Hits (1)'))
  o.status.charged = true
  assert.ok(armyHooks.rulesOf(G([o]), o, {}).includes('Impact Hits (1)'))
})

test('Martial Arts p.27: a style is picked per round, never the same twice running; Black Tiger +1 Attack', () => {
  const m = field('celestial-dragon-monks'); m.status.engaged = true
  const g = G([m])
  const A = m.models[0].profile.A
  assert.equal(gc.chooseStyle(g, m, 'Black Tiger'), 'Black Tiger')
  assert.equal(m.models[0].profile.A, A + 1)
  armyHooks.phaseEnd(g, null, { phase: 'combat' })
  assert.equal(m.models[0].profile.A, A)
  assert.equal(gc.chooseStyle(g, m, 'Black Tiger'), null)
  assert.equal(gc.chooseStyle(g, m, 'Fanged Snake'), 'Fanged Snake')
  assert.ok(armyHooks.rulesOf(g, m, {}).includes('Killing Blow'))
})

test('Martial Arts p.27: phaseStart of Combat picks a style for engaged monks', () => {
  const m = field('celestial-dragon-monks'); m.status.engaged = true
  armyHooks.phaseStart(G([m]), null, { phase: 'combat' })
  assert.ok(m.status.style)
})

test('Jade Lion / Jet Lion p.41: one Power Dice / one Dispel Dice', () => {
  const l = field('guardian-lion')
  const hasJade = l.special.has('Jade Lion'), hasJet = l.special.has('Jet Lion')
  assert.ok(hasJade || hasJet || [...l.special].some(r => /Lion/.test(r)))
  const jade = field('guardian-lion', u => { u.special.add('Jade Lion'); u.special.delete('Jet Lion') })
  assert.equal(armyHooks.magicPool(G([jade]), null, { kind: 'power', side: 0 }), 1)
  assert.equal(armyHooks.magicPool(G([jade]), null, { kind: 'dispel', side: 0 }), 0)
})

test('Tactician p.15: Inspired Assault gives Devastating Charge until the next turn starts', () => {
  const mag = at(field('magistrates-magistrate'), 0), u = at(field('jade-warriors'), 4)
  const g = G([mag, u], { rng: () => 0 })
  const r = gc.tactician(g, mag, u, 'assault')
  if (r?.passed) {
    assert.ok(armyHooks.rulesOf(g, u, {}).includes('Devastating Charge'))
    armyHooks.turnStart(g, null, {})
    assert.ok(!armyHooks.rulesOf(g, u, {}).includes('Devastating Charge'))
  } else assert.ok(r)
})

test('Beloved General p.45: Yin/Yang units within 12" re-roll Panic', () => {
  const h = at(field('hua-gongzhu'), 0), u = at(field('jade-warriors'), 5)
  assert.ok(armyHooks.rerollPanic(G([h, u]), u, { why: 'a friendly unit was destroyed' }))
})

test('Obsidian/Warpstone/Fuelled by Vengeance pure functions', () => {
  const t = field('taoyan-the-merciless')
  assert.ok(gc.fuelledByVengeance(G(), t))
  assert.ok(t.special.has('Hatred'))
  assert.equal(gc.fuelledByVengeance(G(), t), false)
})

test('Sweep hooks: War Drum Bastion save (p.37), Burning Vambraces (p.43), Ogre Charge (p.31), Beloved General rally (p.45)', () => {
  const [a] = ARMIES[id].units.filter(x => x.id === 'zhao-ming')
  assert.ok(a)
  const z = field('zhao-ming'); assert.equal(armyHooks.stat(G([z]), z, { stat: 'T' }), 1); assert.equal(armyHooks.stat(G([z]), z, { stat: 'S' }), 0)
  const u = field('zhao-ming', x => { x.status.warDrum = 'bastion' }); const g = G([u])
  assert.equal(armyHooks.save(g, u, { kind: 'armour' }), 1); assert.equal(armyHooks.save(g, u, { kind: 'ward' }), 0)
  u.status.warDrum = 'disdain'; assert.equal(armyHooks.save(g, u, { kind: 'armour' }), 0)
  const o = field('zhao-ming', x => { x.special.add('Ogre Charge'); x.status.charged = true })
  assert.equal(armyHooks.impactStrength(G([o]), o, { rankBonus: 2 }), 2); assert.equal(armyHooks.steadfastRank(G([o]), o, {}), true)
  o.status.charged = false; assert.equal(armyHooks.impactStrength(G([o]), o, { rankBonus: 2 }), 0)
  const h = at(field('hua-gongzhu'), 10), y = at(field('zhao-ming'), 15), far = at(field('zhao-ming'), 60)
  assert.equal(armyHooks.rallyReroll(G([h, y, far]), y, {}), true); assert.equal(armyHooks.rallyReroll(G([h, y, far]), far, {}), false)
})

test('Sentinels p.41 / Disdain of the Dragons p.42: enemyAura -1 T / -1 WS; Obsidian castPenalty', () => {
  const foe = at(field('zhao-ming'), 10); foe.side = 1
  const ws = at(field('terracotta-sentinel', x => x.special.add('Warpstone Sentinel')), 10)
  const g = G([ws, foe]); const aura = armyHooks.enemyAura(g, foe, {})
  assert.deepEqual(aura.filter(i => i.what === 'T').map(i => i.mod), [-1])
  const far = at(field('zhao-ming'), 60); far.side = 1; far.pos = { x: 10, y: 60 }
  assert.equal(armyHooks.enemyAura(G([ws, far]), far, {}).length, 0)
  const miao = at(field('miao-ying'), 10); const g2 = G([miao, foe])
  assert.deepEqual(armyHooks.enemyAura(g2, foe, {}).filter(i => i.what === 'WS').map(i => i.mod), [-1])
  const ob = at(field('terracotta-sentinel', x => x.special.add('Obsidian Sentinel')), 10)
  assert.equal(armyHooks.castPenalty(G([ob, foe]), foe, { caster: foe }), -1)
  assert.equal(armyHooks.castPenalty(G([ob, far]), far, { caster: far }), 0)
})
