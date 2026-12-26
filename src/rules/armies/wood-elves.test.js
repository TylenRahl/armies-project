import test from 'node:test'
import { saveFor } from '../damage.js'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
const fld = (id, side = 0, pos = { x: 10, y: 10 }) => { const u = fieldUnit('wood-elves', newUnit(ARMIES['wood-elves'].units.find(x => x.id === id)), side); u.placed = true; u.pos = pos; return u }
const g = (...units) => ({ round: 1, active: 0, units, log: [], effects: [], terrain: [] })

test('Forest Spirit (WAP Wood Elves p.3): Fear, Immunity (Psychology), Magical Attacks, Ward 5+', () => {
  const d = fld('dryads'), G = g(d)
  const r = armyHooks.rulesOf(G, d, {})
  for (const x of ['Fear', 'Forest Strider', 'Immunity (Psychology)', 'Magical Attacks']) assert.ok(r.includes(x), x)
  assert.ok(armyHooks.wards(G, d, { phase: 'shooting' }).some(w => w.value === 5))
})
test('Wood Elf Archery (p.3): no move-and-shoot penalty (Move & Shoot)', () => {
  const a = fld('glade-archers')
  assert.ok(armyHooks.rulesOf(g(a), a, {}).includes('Move & Shoot'))
})
test('Elven Grace (p.3): Dodge 6+ in combat, not against attackers striking first', () => {
  const u = fld('glade-guard'), G = g(u)
  assert.ok(armyHooks.wards(G, u, { phase: 'combat', attackInit: 1 }).some(w => w.value === 6))
  assert.ok(!armyHooks.wards(G, u, { phase: 'combat', attackInit: 9 }).some(w => w.value === 6))
})
test('Magical Ward (6+) printed on Wardancers (p.14 area): ward granted', () => {
  const u = fld('wardancers')
  assert.equal(saveFor(u, { phase: 'shooting' }).ward, 6) // (read by damage.js, the one reader of the printed rule)
})
test('Martial Memories (p.4): re-roll 1s To Hit and To Wound in combat only', () => {
  const u = fld('tree-revenants'), G = g(u)
  assert.equal(armyHooks.rerollHit1(G, u, { shooting: false }), true)
  assert.equal(armyHooks.rerollWound(G, u, { shooting: false }), true)
  assert.equal(armyHooks.rerollWound(G, u, { shooting: true }), false)
})
test('Song of Elder Forest (p.16): +1 Leadership to friends, -1 to enemies within 12"', () => {
  const w = fld('warsong-revenant', 0, { x: 10, y: 10 }), f = fld('dryads', 0, { x: 15, y: 10 }), e = fld('dryads', 1, { x: 20, y: 10 }), far = fld('dryads', 1, { x: 60, y: 10 })
  const G = g(w, f, e, far)
  assert.equal(armyHooks.leadership(G, f, { kind: 'panic' }), 1)
  assert.equal(armyHooks.leadership(G, e, { kind: 'panic' }), 0 - 0 + (e.side === w.side ? 1 : -1))
  assert.equal(armyHooks.leadership(G, far, {}), 0)
})
test('Call to Battle (p.15): Forest Spirits within 6" of an Arch-Revenant are Frenzied', () => {
  const a = fld('arch-revenant', 0, { x: 10, y: 10 }), d = fld('dryads', 0, { x: 14, y: 10 }), far = fld('dryads', 0, { x: 40, y: 10 })
  const G = g(a, d, far)
  assert.ok(armyHooks.rulesOf(G, d, {}).includes('Frenzy'))
  assert.ok(!armyHooks.rulesOf(G, far, {}).includes('Frenzy'))
})
const cg = (G, r = 1) => { G.round = r; G.active = 0; return G }
test('Shadow Dances of Trickster (p.4): chosen at combat start; Storm of Blades +1 A; Whirling Death AP(1)+Killing Blow; not same twice', () => {
  const u = fld('wardancers'), G = cg(g(u))
  u.status.formWish = 'Storm of Blades'; armyHooks.combatStart(G, u, {})
  assert.equal(armyHooks.extraAttacks(G, u, {}), 1)
  G.round = 2; u.status.formWish = 'Storm of Blades'; armyHooks.combatStart(G, u, {})
  assert.notEqual(u.status.form.pick, 'Storm of Blades')
  assert.equal(u.status.form.pick, 'Whirling Death') // no player to ask: first legal option
  const r = armyHooks.rulesOf(G, u, {}); assert.ok(r.includes('Killing Blow') && r.includes('Armour Piercing (1)'))
  G.round = 3; assert.equal(armyHooks.rulesOf(G, u, {}).includes('Killing Blow'), false) // lasts only that turn
})
test('Shadows Coil (p.4): attacks against the unit -1 To Hit; Woven Mist Always Strikes First', () => {
  const u = fld('wardancers'), G = cg(g(u))
  u.status.formWish = 'The Shadows Coil'; armyHooks.combatStart(G, u, {})
  assert.equal(armyHooks.toHitAgainst(G, u, {}), -1)
  G.round = 2; u.status.formWish = 'Woven Mist'; armyHooks.combatStart(G, u, {})
  assert.ok(armyHooks.rulesOf(G, u, {}).includes('Always Strikes First'))
})
test('Tree Aspects (p.4): Oak +1 T, Birch +1 A, Willow -1 to be hit', () => {
  const u = fld('dryads'), G = cg(g(u))
  u.status.formWish = 'Oak Aspect'; armyHooks.combatStart(G, u, {})
  assert.equal(armyHooks.stat(G, u, { stat: 'T' }), 1); assert.equal(armyHooks.stat(G, u, { stat: 'S' }), 0)
  G.round = 2; u.status.formWish = 'Willow Aspect'; armyHooks.combatStart(G, u, {})
  assert.equal(armyHooks.toHitAgainst(G, u, {}), -1); assert.equal(armyHooks.stat(G, u, { stat: 'T' }), 0)
})
test('Forest Stalker (p.3): -1 to be hit by missiles inside a wood (Wood Elf shooter)', () => {
  const s = fld('glade-guard', 0, { x: 40, y: 10 }), t = fld('waywatchers', 1, { x: 10, y: 10 })
  const G = g(s, t); G.terrain = [{ kind: 'wood', poly: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }] }]
  assert.equal(armyHooks.toHitShotAgainst(G, t, { foe: s }), -1)
  t.pos = { x: 30, y: 10 }; assert.equal(armyHooks.toHitShotAgainst(G, t, { foe: s }), 0)
})
