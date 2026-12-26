// Dark Elf army rules (WAP Dark Elves v3.1), on real fielded units.
import { applyItemsToUnit } from '../items.js'
import { saveFor } from '../damage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import { joinProblem, atThemYouCurs, castBonus, hatesAll } from './dark-elves.js'

const fld = (id, x = 0, side = 0, mod) => {
  const u = fieldUnit('dark-elves', newUnit(ARMIES['dark-elves'].units.find(e => e.id === id)), side)
  u.placed = true; u.pos = { x, y: 0 }; mod?.(u); return u
}
const g = (...units) => ({ round: 1, active: 0, units, log: [], effects: [] })

test('Elven Grace p.3: Dodge (6+) in close combat, not against first strikers', () => {
  const u = fld('dreadspears') // I 5
  const w = armyHooks.wards(g(u), u, { phase: 'combat', attackInit: 3 })
  assert.ok(w.some(x => x.value === 6))
  assert.ok(!armyHooks.wards(g(u), u, { phase: 'combat', attackInit: 6 }).some(x => x.value === 6))
  assert.ok(!armyHooks.wards(g(u), u, { phase: 'shooting' }).some(x => x.value === 6))
})

test('Elven Grace p.3: "(Slave Master only)" does not give the whole Slaves unit a Dodge', () => {
  const u = fld('slaves')
  assert.ok(!armyHooks.wards(g(u), u, { phase: 'combat', attackInit: 1 }).some(x => x.value === 6))
})

test('Eternal Hatred p.3: Hatred against everybody; Black Guard have it, Dreadspears do not', () => {
  const bg = fld('black-guard'); const ds = fld('dreadspears')
  assert.equal(armyHooks.hates(g(bg, ds), bg, { foe: ds }), true)
  assert.equal(armyHooks.hates(g(bg, ds), ds, { foe: bg }), false)
  assert.equal(hatesAll(g(ds), ds), false)
})

test('Banner of Shadowland p.10: Dark Elves within 12" gain Eternal Hatred', () => {
  const near = fld('dreadspears', 0); const far = fld('dreadspears', 30)
  const bearer = fld('bleakswords', 6, 0, u => { u.items = ['dark-elves:banner-of-shadowland'] })
  const game = g(near, far, bearer)
  assert.equal(armyHooks.hates(game, near, { foe: far }), true)
  assert.equal(armyHooks.hates(game, far, { foe: near }), false)
})

test('Orgy of Slaughter p.16: the Disciple and the unit joined gain Hatred', () => {
  const d = fld('disciple-of-murder'); const host = fld('witch-elves')
  assert.equal(armyHooks.hates(g(d, host), d, {}), true)
  assert.equal(armyHooks.hates(g(host), host, {}), false)
  host.joined = [d]
  assert.equal(armyHooks.hates(g(host, d), host, {}), true)
})

test('Murderous Prowess p.3: re-roll 1s To Wound in close combat only', () => {
  const u = fld('witch-elves')
  assert.equal(armyHooks.rerollWound(g(u), u, { shooting: false }), true)
  assert.equal(armyHooks.rerollWound(g(u), u, { shooting: true }), false)
  const slaves = fld('slaves')
  assert.equal(armyHooks.rerollWound(g(slaves), slaves, { shooting: false }), false) // Slave Master only
})

test("Spellqueen's Blessing p.3: +1 casting bonus", () => {
  const s = fld('sorceresses-sorceress')
  assert.equal(armyHooks.castModifier(g(s), s, {}), 1)
  const ds = fld('dreadspears')
  assert.equal(armyHooks.castModifier(g(ds), ds, {}), 0)
})

test('Cursed Coven p.32: +1 casting per 5 models, plus Spellqueen and Magical Ward (4+)', () => {
  const u = fld('doomfire-warlocks')
  const n = u.models.filter(m => m.wounds > 0).length
  assert.equal(castBonus(u), 1 + Math.floor(n / 5))
  assert.ok(saveFor(u, { phase: 'shooting' }).ward <= 4) // (the printed Magical Ward (4+): damage.js)
})

test('Dance of Death p.17/26: Dodge (5+) in close combat; Paragon of Slaughter gives AP (1) to joined Sisters', () => {
  const s = fld('sisters-of-slaughter')
  assert.ok(armyHooks.wards(g(s), s, { phase: 'combat', attackInit: 1 }).some(w => w.value === 5))
  assert.ok(!armyHooks.wards(g(s), s, { phase: 'combat', attackInit: 9 }).some(w => w.value === 5)) // enemy strikes first
  assert.ok(!rulesOf(s).includes('Armour Piercing (1)'))
  const gl = fld('high-gladiatrix')
  s.joined = [gl]
  assert.ok(rulesOf(s).includes('Armour Piercing (1)'))
  assert.ok(rulesOf(gl).includes('Armour Piercing (1)'))
})

test('The Trial of Blades p.17: +1 To Hit and To Wound against a foe with WS 5+ or S 4+', () => {
  const s = fld('sisters-of-slaughter'); const weak = fld('slaves', 1, 1); const strong = fld('cold-one-knights', 1, 1)
  assert.equal(armyHooks.toHit(g(s, weak), s, { foe: weak, shooting: false }), 0)
  assert.equal(armyHooks.toHit(g(s, strong), s, { foe: strong, shooting: false }), 1)
  assert.equal(armyHooks.toWound(g(s, strong), s, { foe: strong, shooting: false }), 1)
  assert.equal(armyHooks.toHit(g(s, strong), s, { foe: strong, shooting: true }), 0)
})

test('At Them, You Curs! p.14: Fleetmaster joined to Corsairs: both re-roll 1s To Hit', () => {
  const host = fld('raider-fleet-corsairs'); const fm = fld('raider-fleet-fleetmaster')
  assert.equal(atThemYouCurs(g(host, fm), host), false)
  host.joined = [fm]
  assert.equal(armyHooks.rerollHit1(g(host, fm), host, { shooting: false }), true)
  assert.equal(armyHooks.rerollHit1(g(host, fm), fm, { shooting: false }), true)
  const other = fld('dreadspears'); other.joined = [fm]
  assert.equal(armyHooks.rerollHit1(g(other, fm), fm, { shooting: false }), false)
})

test('Idol of Worship p.36: friendly Dark Elves within 12" of an Avatar gain +1 Leadership', () => {
  const av = fld('avatar-of-murder', 0); const near = fld('dreadspears', 10); const far = fld('dreadspears', 40)
  const game = g(av, near, far)
  assert.equal(armyHooks.leadership(game, near, { kind: 'break' }), 1)
  assert.equal(armyHooks.leadership(game, far, { kind: 'break' }), 0)
})

test('Enchanting Beauty p.38: -1 to hit Seer Queen in close combat, none for Immunity (Psychology)', () => {
  const m = fld('seer-queen'); const foe = fld('dreadspears', 1, 1); const imm = fld('black-guard', 1, 1)
  assert.equal(armyHooks.toHitAgainst(g(m, foe), m, { foe }), -1)
  assert.equal(armyHooks.toHitAgainst(g(m, imm), m, { foe: imm }), 0)
})

test('Altar of Murder p.33: Magical Ward (6+) and Stubborn to a joined unit', () => {
  const c = fld('cauldron-of-blood'); const host = fld('witch-elves')
  assert.ok(armyHooks.wards(g(c), c, { phase: 'combat', attackInit: 1 }).some(w => w.value === 6))
  host.joined = [c]
  assert.ok(rulesOf(host).includes('Stubborn'))
})

test('Impale p.20: Dark Pegasus gets Mighty Blow (1) only on a charge', () => {
  const p = fld('commanders-dreadlord', 0, 0, x => x.special.add('Impale')) // the mount rule, as a mounted Dreadlord carries it
  assert.ok(!rulesOf(p).includes('Mighty Blow (1)'))
  p.status.charged = true
  assert.ok(rulesOf(p).includes('Mighty Blow (1)'))
})

test('Banner of Cold Blood p.10, Dread Banner, Standard of City Temple: standards grant their rules', () => {
  const u = fld('dreadspears', 0, 0, x => { x.items = ['dark-elves:banner-of-cold-blood', 'dark-elves:dread-banner'] })
  assert.equal(armyHooks.testDice(g(u), u, { kind: 'break' }), true)
  assert.ok(rulesOf(u).includes('Fear'))
  const e = fld('executioners', 0, 0, x => { x.items = ['dark-elves:standard-of-city-temple'] })
  assert.ok(rulesOf(e).includes('Terror'))
  assert.equal(armyHooks.testDice(g(fld('dreadspears')), fld('dreadspears'), { kind: 'break' }), false)
})

test('Murder Cult p.3: Murder Cults join only Murder Cult units', () => {
  const d = fld('disciple-of-murder'); const w = fld('witch-elves'); const ds = fld('dreadspears'); const lord = fld('commanders-dreadlord')
  assert.equal(joinProblem(d, w), null)
  assert.match(joinProblem(d, ds), /Murder Cult/)
  assert.match(joinProblem(lord, w), /not a Murder Cult/)
})

test('Black Amulet p.7 / Heart-stone p.7 / Crown of Black Iron p.7: Magical Wards from items', () => {
  const u = fld('commanders-dreadlord', 0, 0, x => { x.items = ['dark-elves:the-black-amulet', 'dark-elves:heart-stone-of-darkness'] })
  // (the Black Amulet's ward is the item's own since 2026-12-05; the Heart-stone's, close combat only, stays a hook)
  applyItemsToUnit(u)
  assert.equal(saveFor(u, { phase: 'shooting' }).ward, 4)
  assert.deepEqual(armyHooks.wards(g(u), u, { phase: 'shooting' }).map(w => w.value), [])
  assert.deepEqual(armyHooks.wards(g(u), u, { phase: 'combat', attackInit: 20 }).filter(w => w.value === 4).length, 1)
})

test('Murder Cult p.3 (engine hook): joinCheck forbids a Dreadlord joining Witch Elves and a Disciple joining Dreadspears', () => {
  const d = fld('disciple-of-murder'), w = fld('witch-elves'), ds = fld('dreadspears'), lord = fld('commanders-dreadlord')
  const G = g(d, w, ds, lord)
  assert.deepEqual(armyHooks.joinCheck(G, d, { character: d, host: w }), [])
  assert.ok(armyHooks.joinCheck(G, d, { character: d, host: ds }).some(s => /Murder Cult/.test(s)))
  assert.ok(armyHooks.joinCheck(G, lord, { character: lord, host: w }).some(s => /not a Murder Cult/.test(s)))
})

test('Dance of Death p.17/26 (engine hook): failed Ward (Dodge) saves are re-rolled in close combat only', () => {
  const w = fld('sisters-of-slaughter'), ds = fld('dreadspears'), foe = fld('dreadspears', 5, 1)
  const G = g(w, ds, foe)
  assert.equal(armyHooks.rerollSave(G, w, { kind: 'ward', foe }), false) // no combat under way
  G.combatAttacker = foe
  assert.equal(armyHooks.rerollSave(G, w, { kind: 'ward', foe }), false) // a non-Dodge Ward is not re-rolled
  assert.equal(armyHooks.rerollSave(G, w, { kind: 'ward', dodge: true, foe }), true)
  assert.equal(armyHooks.rerollSave(G, w, { kind: 'armour', foe }), false)
  assert.equal(armyHooks.rerollSave(G, ds, { kind: 'ward', foe }), false)
})
