// Ogre Clans army rules (WAP Ogre Clans), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { LORES, loresFromText } from '../../data/wap/lores.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as ok from './ogre-clans.js'

const id = 'ogre-clans'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); mod?.(u); return u }
const rng = vals => { let i = 0; return () => vals[i++ % vals.length] }
const G = (units = [], r) => ({ round: 1, active: 0, units, rng: r, log: [], listeners: [] })

test('Ogre Charge p.3: Impact Hits (1) only on foot and only on a charge', () => {
  const b = field('bulls')
  assert.ok(!rulesOf(b).includes('Impact Hits (1)'))
  b.status.charged = true
  assert.ok(rulesOf(b).includes('Impact Hits (1)'))
  assert.equal(ok.ogreChargeStrength(4, 2), 6)
  assert.equal(ok.ogreChargeRanks(b, 2, true), 3)
  assert.equal(ok.ogreChargeRanks(b, 2, false), 2)
})

test('Impale p.3: Mighty Blow (1) on a charge; Earth-shattering Charge p.34 adds Devastating Charge', () => {
  const m = field('great-tusker-cavalry', u => { u.status.charged = true })
  assert.ok(rulesOf(m).includes('Mighty Blow (1)'))
  const s = field('rock-horn', u => { u.status.charged = true })
  const r = rulesOf(s)
  assert.ok(r.includes('Mighty Blow (1)') && r.includes('Devastating Charge'))
})

test('Beneath Contempt p.3: Lesser Goblins are Expendable', () => assert.ok(rulesOf(field('groinbiters')).includes('Expendable')))

test('Bicker p.3: 1 on a D6 stops a unit of US 5+ moving and shooting; not when engaged', () => {
  const g = G([], () => 0) // d6 = 1
  const gn = field('groinbiters'); gn.side = 0
  g.units.push(gn)
  const r = ok.bickerRolls(g, 0)
  assert.equal(r.length, 1); assert.equal(r[0].roll, 1); assert.ok(ok.isBickering(g, gn))
  const e = field('groinbiters'); e.side = 0; e.status.engaged = true
  assert.equal(ok.bickerRolls(G([e], () => 0), 0).length, 0)
  const g2 = G([gn], () => 0.9) // 6
  ok.bickerRolls(g2, 0); assert.ok(!ok.isBickering(g2, gn))
})

test('Great Maw lore p.5: Butchers and Cleavers (Gut Magic) both resolve to it; Bloodgruel D6', () => {
  assert.deepEqual(loresFromText(id, 'chooses spells from the Lore of Gut Magic.'), ['ogre-clans-great-maw'])
  assert.ok(!LORES['ogre-clans-gut-magic'])
  assert.equal(LORES['ogre-clans-great-maw'].spells.length, 13)
  assert.deepEqual(ok.bloodgruel(1), { heal: 0, hitS: 6, nextBonus: 0 })
  assert.deepEqual(ok.bloodgruel(4), { heal: 1, hitS: 0, nextBonus: 1 })
})

test('Gutseers p.31: +1 casting per 3 Cleavers; miscast = D3 wounds no saves', () => {
  const c = field('cleavers')
  const n = c.models.filter(m => m.wounds > 0).length
  assert.equal(armyHooks.castModifier(G(), c, {}), Math.floor(n / 3))
  assert.deepEqual(ok.gutseersMiscast(2), { wounds: 2, noSaves: true })
})

test('Vessel of the Gulping God p.19: Mawpot Slaughtermaster gets Inspiring Presence, Stubborn, ward 4+, +1 casting, +6" range', () => {
  const s = field('butchers-slaughtermaster', u => { u.special.add('Vessel of the Gulping God') })
  const r = rulesOf(s)
  assert.ok(r.includes('Inspiring Presence (6)') && r.includes('Stubborn'))
  assert.equal(armyHooks.wards(G(), s, {})[0].value, 4)
  assert.equal(armyHooks.castModifier(G(), s, {}), 1)
  assert.equal(ok.mawpotSpellRange(s, 18), 24)
  assert.equal(armyHooks.wards(G(), field('butchers-slaughtermaster'), {}).length, 0)
})

test('Hoardmaster p.40: friends within 18" of Gold Tyrant add +1 Combat Result; not when he flees', () => {
  const gr = field('gold-tyrant'); gr.side = 0
  const bu = field('bulls'); bu.side = 0
  const near = () => 10
  assert.equal(ok.hoardmasterBonus(G([gr, bu]), bu, near), 1)
  assert.equal(ok.hoardmasterBonus(G([gr, bu]), bu, () => 20), 0)
  gr.status.fleeing = true
  assert.equal(ok.hoardmasterBonus(G([gr, bu]), bu, near), 0)
})

test('Hunt-father p.45: Red Captain re-rolls 1s against beasts and monsters only; Running with the Pack gives Vanguard', () => {
  const j = field('red-captain')
  const foe = t => ({ troopType: [t] })
  assert.equal(armyHooks.rerollHit1(G(), j, { foe: foe('Monster') }), true)
  assert.equal(armyHooks.rerollWound(G(), j, { foe: foe('War Beast') }), true)
  assert.equal(armyHooks.rerollHit1(G(), j, { foe: foe('Infantry') }), false)
  assert.equal(armyHooks.rerollHit1(G(), field('bulls'), { foe: foe('Monster') }), false)
  const pack = field('sabre-cats'); pack.joined = [j]
  assert.ok(ok.ogreRulesOf(pack, [j]).includes('Vanguard'))
})

test('Rock Horn/Frost Tusker p.34-35: Stone Skeleton halves rounding up; Numbing Chill 6"; Fleshgreed on a 6', () => {
  assert.equal(ok.stoneSkeletonWounds(5), 3)
  const t = field('frost-tusker')
  assert.equal(ok.numbingChillApplies(t, field('bulls'), 6), true)
  assert.equal(ok.numbingChillApplies(t, field('bulls'), 7), false)
  assert.equal(ok.numbingChillApplies(t, { special: new Set(['Immunity (Ice Attacks)']) }, 3), false)
  const f = { special: new Set(['Fleshgreed']) }
  assert.equal(ok.fleshgreedHeals(f, 6, []), true)
  assert.equal(ok.fleshgreedHeals(f, 6, ['Undead']), false)
})

test('Scraplauncher p.29 and Great Ogre Cannon p.33 misfire charts', () => {
  assert.equal(ok.scraplauncherMisfire(1).destroyed, true)
  assert.equal(ok.scraplauncherMisfire(2).rule, 'Random Movement (2D6)')
  assert.deepEqual([ok.scraplauncherMisfire(3).wounds, ok.scraplauncherMisfire(4).noShootTurns], [1, 2])
  assert.equal(ok.ironblasterMisfire(1).blast.S, 5)
  assert.equal(ok.ironblasterMisfire(2).disabledForever, true)
  assert.equal(ok.ironblasterMisfire(6).turnToScatter, true)
  assert.equal(ok.bounceDice('misfire', 3).noBounce, false)
  assert.equal(ok.bounceDice('misfire', 'misfire').noBounce, true)
})

test('Lesser Goblin kit p.4: Sword-Lesser Goblin attack, Name-Lesser Goblin Big Names', () => {
  assert.deepEqual(ok.swordGnoblarAttack(), { label: 'Sword-Lesser Goblin', attacks: 1, n: 1, ws: 2, s: 2, init: 2 })
  assert.equal(ok.bigNamesAllowed(2), 3)
})

test('Bicker p.3 (engine hook): a squabbling unit is barred from moving and shooting this turn', () => {
  const gn = field('groinbiters'); gn.side = 0
  const g = G([gn], () => 0)
  assert.deepEqual(armyHooks.moveBan(g, gn, {}), [])
  ok.bickerRolls(g, 0)
  assert.equal(armyHooks.moveBan(g, gn, {}).length, 1)
  assert.equal(armyHooks.shootBan(g, gn, {}).length, 1)
  g.round = 2; assert.deepEqual(armyHooks.shootBan(g, gn, {}), [])
})

test('Gutseers p.31 (engine hook): a Cleaver miscast takes the army table (D3 Wounds, no saves)', () => {
  const c = field('cleavers'), g = G([c], () => 0.5)
  assert.equal(armyHooks.miscast(g, c, { diceUsed: 2 }), true)
  assert.equal(c.status.woundsTaken, 2) // rng 0.5 -> D6 = 4 -> D3 = 2
  const b = field('bulls'); assert.equal(armyHooks.miscast(G([b], () => 0.5), b, {}), false)
})
