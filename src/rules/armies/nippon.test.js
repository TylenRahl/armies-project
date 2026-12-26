// Nippon army rules (WAP Nippon), on real fielded units.
import { applyItemsToUnit } from '../items.js'
import { saveFor } from '../damage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks, statMod } from './index.js'
import './load.js'
import * as n from './nippon.js'

const id = 'nippon'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); assert.ok(e, eid); const u = fieldUnit(id, newUnit(e), 0); u.side = 0; u.placed = true; mod?.(u); return u }
const at = (u, x, y = 10) => { u.pos = { x, y }; u.facing = 0; return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const rules = (g, u) => [...rulesOf(u), ...armyHooks.rulesOf(g, u, {})]

test('Daemonic p.27 (Oni): renamed, Magical Attacks, Magical Ward 5+, no Fear/Unbreakable', () => {
  const u = field('oni')
  assert.ok(u.special.has('Nippon Daemonic') && !u.special.has('Daemonic'))
  const r = rules(G(), u)
  assert.ok(r.includes('Magical Attacks') && r.includes('Daemonic Instability'))
  assert.ok(!r.includes('Unbreakable'))
  assert.ok(r.includes('Fear'), 'Fear from being Monstrous Infantry (WAP Rulebook p.51), not from the Daemonic rule')
  assert.ok(armyHooks.wards(G(), u, {}).some(w => w.value === 5))
})

test('Kensai p.11 Art of the Blade: technique each round, never twice in a row', () => {
  const k = field('kensai'); const g = G([k])
  assert.equal(n.chooseTechnique(g, k, 'Drawing the Void'), 'Drawing the Void')
  assert.equal(armyHooks.toHit(g, k, { shooting: false }), 1)
  assert.equal(armyHooks.toWound(g, k, { shooting: false }), 1)
  assert.equal(n.chooseTechnique(g, k, 'Drawing the Void'), null)
  n.chooseTechnique(g, k, 'A Single Moment')
  assert.ok(rules(g, k).includes('Always Strikes First'))
  n.chooseTechnique(g, k, 'Ritual of Steel')
  assert.ok(armyHooks.extraAttacks(g, k, {}) >= 1)
})

test('Light of the Sun Goddess p.12: -1 WS to enemies in base contact', () => {
  const y = at(field('yamabushi'), 0), foe = at(field('samurai-warriors'), 0.05)
  foe.side = 1; foe.army = 'nippon'
  const g = G([y, foe])
  assert.equal(statMod(g, foe, 'WS'), -1)
  assert.equal(statMod(G([y, at(foe, 30)]), foe, 'WS'), 0)
})

test('Holy Relic p.28: Mikoshi Shrine is Stubborn', () => {
  assert.ok(rules(G(), field('mikoshi-shrine')).includes('Stubborn'))
})

test('Kabuki Dance p.27', () => {
  const k = field('kabuki-dolls'); const g = G([k])
  n.chooseDance(g, k, 'Crimson Finale'); assert.ok(rules(g, k).includes('Always Strikes First'))
  n.chooseDance(g, k, 'Form of Falling Petals'); assert.ok(rules(g, k).includes('Dodge (5+)'))
})

test('Way of the Warrior p.3: ignores Panic from lower-Ld Independent friends, not others', () => {
  const sam = field('samurai-warriors'), ninja = field('ninja'), spear = field('ashigaru-spearmen')
  assert.equal(armyHooks.ignoresPanicFrom(G(), sam, { source: ninja }), (ninja.models[0].profile.Ld < sam.models[0].profile.Ld))
  assert.equal(armyHooks.ignoresPanicFrom(G(), sam, { source: spear }), false)
  assert.equal(armyHooks.ignoresPanicFrom(G(), ninja, { source: sam }), false)
})

test('Clan Mon p.4: Dawate cancels great weapon Initiative penalty; Odari +1 Ld Ashigaru; Shisuma needs katana infantry', () => {
  const s = field('samurai-warriors'); s.options = ['Mon of the Dawate Clan']; s.equipment = [{ name: 'Great weapon' }]
  assert.equal(armyHooks.initiative(G(), s, { penalty: -2 }), 2)
  const a = field('ashigaru-spearmen'); a.options = ['Mon of the Odari Clan']
  assert.equal(armyHooks.leadership(G([a]), a, { kind: 'break' }), 1)
  assert.equal(armyHooks.leadership(G([s]), s, { kind: 'break' }), 0)
})

test('Hattiga p.4: +1 Attack in the first round for Ninja', () => {
  const ni = field('ninja'); ni.options = ['Mon of the Hattiga Clan']
  assert.equal(armyHooks.extraAttacks(G(), ni, {}), 1)
  ni.status.roundsInCombat = 1
  assert.equal(armyHooks.extraAttacks(G(), ni, {}), 0)
})

test('Yabusame p.17 Way of the Bow: moving penalty cancelled', () => {
  const y = field('yabusame')
  assert.equal(armyHooks.toHitShot(G(), y, { moved: true }), 1)
  assert.equal(armyHooks.toHitShot(G(), y, { moved: false }), 0)
})

test('Items p.5-7: Yoritomo ward, Ikoma -1 to be hit, Brass Gong Rally, Vermillion Bird casting', () => {
  const c = at(field('commanders-daimyo'), 0); c.items = ["nippon:yoritomos-armour", 'nippon:ikomas-warfan', 'nippon:brass-gong-of-otaku-masero', 'nippon:standard-of-the-vermillion-bird']
  const near1 = at(field('samurai-warriors'), 6), g = G([c, near1])
  applyItemsToUnit(c); assert.ok(saveFor(c, {}).ward <= 5) // (Yoritomo's Armour: the item's own ward since 2026-12-05)
  assert.equal(armyHooks.toHitAgainst(g, c, {}), -1)
  assert.equal(armyHooks.leadership(g, near1, { kind: 'rally' }), 1)
  assert.equal(armyHooks.leadership(g, near1, { kind: 'panic' }), 0)
  assert.equal(armyHooks.castModifier(g, near1, {}), 1)
  assert.equal(statMod(g, c, 'S'), 0) // no friendly character within 12" other than... the Samurai are not characters
})

test('Prayers of the Kami p.12 and Sworn Bodyguard p.10 (pure)', () => {
  const y = field('yamabushi'); const g = G([y], { rng: () => 0.0 })
  const r = n.prayer(g, y, 'Be the Mountain')
  assert.ok(r.answered)
  assert.ok(rules(g, y).includes('Stubborn'))
  const h = field('hatamoto'); h.status = h.status || {}
  assert.equal(n.swornBodyguard(G([h], { rng: () => 0.5 }), h, false), true)
  assert.equal(n.swornBodyguard(G([h]), h, true), false)
})

test('engine: Mon of the Takai Clan (p.4) re-rolls 1s To Wound for cavalry on the charge only', () => {
  const c = field('samurai-cavalry', u => { u.clanMon = 'takai' })
  c.status.charged = true
  assert.equal(armyHooks.rerollWound(G([c]), c, { shooting: false }), true)
  assert.equal(armyHooks.rerollWound(G([c]), c, { shooting: true }), false)
  c.status.charged = false
  assert.equal(armyHooks.rerollWound(G([c]), c, { shooting: false }), false)
})

test('The Rainbow Cloak p.5: enemies shooting at the bearer or his unit suffer -1 to hit (toHitShotAgainst)', () => {
  const host = field('samurai-warriors'); const c = field('samurai-warriors')
  assert.equal(n.rainbowCloak(host), 0)
  c.items = ['nippon:the-rainbow-cloak']
  assert.equal(n.rainbowCloak(c), -1)
  host.joined = [c]; assert.equal(n.rainbowCloak(host), -1)
  assert.equal(armyHooks.toHitShotAgainst(G([host]), host, { foe: null, weapon: null, moved: false }), -1)
})
