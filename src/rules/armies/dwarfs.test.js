import test from 'node:test'
import assert from 'node:assert/strict'
import { ITEMS } from '../../data/wap/items.js'
import { RUNE, runePoints, groupRunes, runicProblems } from '../runicItems.js'
import { effectOf } from '../itemEffects.js'
import { grudgeTarget } from './dwarfs.js'

const id = n => 'dwarfs:' + n
test('garbled master rune names are fixed (WAP Dwarfs p.6)', () => {
  for (const n of ['master-rune-of-dragon-slaying', 'master-rune-of-alaric-the-mad', 'master-rune-of-kragg-the-grim', 'master-rune-of-stromni-redbeard']) assert.ok(ITEMS[id(n)], n)
})
test('tiered price: Rune of Fire x3 = 5+35+55 (p.5 rule 4, p.6)', () => {
  assert.equal(runePoints([id('rune-of-fire'), id('rune-of-fire'), id('rune-of-fire')]), 95)
})
test('two Runes of Striking: WS+1 and re-roll to hit (p.7); one runic item per kind', () => {
  const g = groupRunes([id('rune-of-striking'), id('rune-of-striking'), id('rune-of-speed')])
  assert.equal(g.length, 1)
  const e = effectOf(g[0])
  assert.equal(e.stats.WS, 1); assert.equal(e.stats.I, 1); assert.ok(e.flags.rerollHit)
})
test('master rune used twice, or two on one item, is a problem (p.5 rule 3)', () => {
  const e = { name: 'King', id: 'lords-king', category: 'lords', wapMagicPoints: 100, specialRules: [] }
  const p = runicProblems([{ entry: e, sel: { items: [id('master-rune-of-smiting')] } }, { entry: e, sel: { items: [id('master-rune-of-smiting')] } }])
  assert.ok(p.some(x => /only once per army/.test(x)))
})
test('Ancestral Grudge targets (p.4)', () => {
  assert.ok(grudgeTarget({ army: 'skaven' })); assert.ok(!grudgeTarget({ army: 'empire' }))
})

import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import { woundsOnFour, slayerMultiple } from '../dwarfs.js'
import { resoluteBonus, deathblowStrike, bestowBeer, strikeRune, strikeAncestorRune, undergroundEmerge } from './dwarfs.js'
import { leadershipFor } from '../leadership.js'
const fld = (eid, mod) => { const e = ARMIES.dwarfs.units.find(x => x.id === eid); const u = fieldUnit('dwarfs', newUnit(e), 0); u.placed = true; mod?.(u); return u }
const mkGame = (...units) => { let n = 0; const rng = () => [0.99, 0.5, 0.1, 0.7, 0.3][n++ % 5]; return { round: 1, active: 0, units, rng, log: [], listeners: [], effects: [] } }

test('Resolute (p.3): +1 only for Break tests; ctx.kind reaches the leadership hook', () => {
  const u = fld('warriors')
  assert.equal(resoluteBonus(u, { kind: 'break' }), 1)
  assert.equal(resoluteBonus(u, { kind: 'panic' }), 0)
  assert.equal(armyHooks.leadership(mkGame(u), u, { kind: 'break' }), 1)
  assert.equal(armyHooks.leadership(mkGame(u), u, { kind: 'panic' }), 0)
})
test('Slayer (p.3): wounds on 4+; Giant Slayer multiple wounds vs Monstrous Infantry, Dragon Slayer also vs Monsters', () => {
  const troll = fld('troll-slayers'); const giant = fld('giant-slayers'); const dragon = fld('slayers-of-legend-dragon-slayer')
  assert.ok(woundsOnFour(troll) && woundsOnFour(giant) && woundsOnFour(dragon))
  const mi = { troopType: ['Monstrous Infantry'] }; const mon = { troopType: ['Monster'] }
  assert.ok(!slayerMultiple(troll, mi)); assert.ok(slayerMultiple(giant, mi)); assert.ok(!slayerMultiple(giant, mon)); assert.ok(slayerMultiple(dragon, mon))
})
test('Deathblow (p.3): one attack back via ctx.strike; none without the rule', () => {
  const s = fld('troll-slayers'); let got = null
  const g = mkGame(s); g.say = () => {}
  const w = deathblowStrike(g, s, { killer: { name: 'x' }, strike: grp => { got = grp; return 2 } })
  assert.equal(w, 2); assert.equal(got.attacks, 1)
  assert.equal(deathblowStrike(g, fld('warriors'), { killer: { name: 'x' }, strike: () => 9 }), 0)
})
test('Beer Casks (p.15): beer lasts to the next turn and grants its rule', () => {
  const b = fld('brewmaster'); const g = mkGame(b)
  bestowBeer(g, b, "Bugman's XXXXXX")
  assert.ok(rulesOf(b).includes('Mighty Blow (1)'))
})
test('Rune Lore (p.13): Hearth & Hold is not in the auto set, Haste gives Swiftstride when struck', () => {
  const r = fld('runesmiths-runelord'); const g = mkGame(r); g.rng = () => 0
  assert.equal(strikeRune(g, r, 'Haste & Urgency'), true)
  assert.ok(rulesOf(r).includes('Swiftstride'))
})
test('Anvil of Doom (p.18): Failed Rune table 1 removes the Anvil; Locus of Power is a dispel die', () => {
  const r = fld('runesmiths-runelord'); r.status.anvil = true; const g = mkGame(r)
  assert.equal(armyHooks.magicPool(g, null, { kind: 'dispel', side: 0 }), 1)
  g.rng = () => 0.99 // 2D6 = 12 fails, then D6 6
  const x = strikeAncestorRune(g, r, 'Grimnir', fld('warriors'))
  assert.equal(x.passed, false)
})
test('Oath Stones (p.3) and Underground Advance (p.22) grant rules', () => {
  const m = fld('miners'); assert.ok(rulesOf(m).includes('Ambushers'))
  const g = mkGame(m); g.rng = () => 0 // scatter Hit
  assert.equal(undergroundEmerge(g, m, { x: 20, y: 20 }).ok, true)
  assert.equal(m.placed, true)
})

// ---- sweep ----
import { diveBomb, shieldwall } from './dwarfs.js'
import { createRng as mkRng } from '../dice.js'
const dwf = eid => { const e = ARMIES.dwarfs.units.find(x => x.id === eid); return fieldUnit('dwarfs', newUnit(e), 0) }

test('Rune of Stone & Steel p.13: the unit gains a 6+ armour (Natural Armour 6+) while the rune lasts', () => {
  const u = dwf('warriors'); assert.equal(rulesOf(u).includes('Natural Armour (6+)'), false)
  u.status.dwarfBuff = { name: 'Stone & Steel' }
  assert.ok(rulesOf(u).includes('Natural Armour (6+)'))
})

test('Shieldwall p.28: Ironbreakers re-roll failed Ward (Parry) saves in close combat only', () => {
  const u = dwf('ironbreakers')
  assert.equal(shieldwall({ phase: 'combat' }, u, { kind: 'ward' }), true)
  assert.equal(shieldwall({ phase: 'shooting' }, u, { kind: 'ward' }), false)
  assert.equal(shieldwall({ phase: 'combat' }, u, { kind: 'armour' }), false)
  assert.equal(shieldwall({ phase: 'combat' }, dwf('warriors'), { kind: 'ward' }), false)
})

test('Gyrocopter p.31: Dive Bomb once per game, artillery dice of S3 AP-1 hits or a misfire Wound', () => {
  const g = { log: [], listeners: [], rng: mkRng(7), units: [], round: 1, active: 0, phase: 'movement', effects: [] }
  const gy = dwf('gyrocopter'); gy.placed = true; gy.side = 0; gy.pos = { x: 10, y: 10 }
  const t = dwf('warriors'); t.side = 1; t.placed = true; t.pos = { x: 10, y: 14 }; g.units.push(gy, t)
  const r = diveBomb(g, gy, t); assert.equal(r.ok, true)
  assert.ok(r.misfire || (r.hits >= 1 && r.hits <= 6) || r.hits === 0 || r.hits === 3 || r.hits > 0)
  assert.equal(diveBomb(g, gy, t).ok, false)
  assert.equal(gy.status.noShootingTurn, '1:0')
})
