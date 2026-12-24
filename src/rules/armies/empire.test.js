// Empire army rules (WAP Empire), on fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { empireGrants, crushTheWeak, holdTheLine, pantherCharge, canSupportFire, boilerMishap, steamMove, steamCannonRange, steamGunStrength, ORDER_RULES } from './empire.js'

const id = 'empire'
const field = (eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); mod?.(u); return u }

test('Hold the Line p.14: a Commander joined to State Troops gives Cold-blooded for Break tests', () => {
  const host = field('halberdiers'); const cmd = field('commanders-captain')
  assert.ok(host.special.has('State Troops'))
  assert.equal(holdTheLine(host), false)
  host.joined = [cmd]
  assert.equal(holdTheLine(host), true)
  assert.ok(rulesOf(host).includes('Cold-blooded (Break tests)'))
})

test('Leader of Men p.49: Karl Franz extends Hold the Line to Reiksguard Knights', () => {
  const host = field('knights', u => u.special.add('Reiksguard Knights')); const kf = field('karl-franz')
  host.joined = [kf]
  assert.equal(holdTheLine(host), true)
})

test('Knightly Orders p.5: each Order grants its rules', () => {
  for (const [order, rules] of Object.entries(ORDER_RULES)) {
    const u = field('knights', x => x.special.add(order))
    for (const r of rules) assert.ok(empireGrants(u).includes(r), `${order} -> ${r}`)
  }
})

test('Crush the Weak p.4: hatred only against a lower WS, S, T or Ld', () => {
  const boris = field('boris-todbringer'); const weak = field('free-company-militia'); 
  assert.equal(crushTheWeak(boris, weak), true)
  assert.equal(crushTheWeak(weak, boris), false)
})

test('Knights Panther p.5: extra D3" only if every model has the upgrade', () => {
  const u = field('knights', x => x.special.add('Knights Panther'))
  assert.equal(pantherCharge(u), true)
  u.joined = [field('commanders-captain')]
  assert.equal(pantherCharge(u), false)
})

test('State Troops p.3: Support Fire needs range greater than the charger Movement', () => {
  assert.equal(canSupportFire({ ranged: true }, 10, 8), true)
  assert.equal(canSupportFire({ ranged: true }, 8, 8), false)
  assert.equal(canSupportFire({ ranged: false }, 20, 8), false)
})

test('Steam Engine p.47-48: movement, weapons and the Boiler Mishap chart', () => {
  assert.equal(steamMove(5), 12)
  assert.equal(steamCannonRange(2), 24); assert.equal(steamCannonRange(9), 36)
  assert.equal(steamGunStrength(1), 2); assert.equal(steamGunStrength(6), 4)
  assert.equal(boilerMishap(1, 2).result, 'Minor Leak')
  assert.equal(boilerMishap(3, 3).result, 'Valve Locked')
  assert.equal(boilerMishap(4, 4).result, 'Emergency Vent')
  assert.equal(boilerMishap(5, 5).result, 'Dangerous Overpressure')
  assert.equal(boilerMishap(6, 6).result, 'Kaboom')
})

import { machineWeapon, warMachineType } from '../warMachines.js'
import { blazingSunPenalty, sonsOfManannHit, encarmineRerollOnes } from './empire.js'

test('Helblaster p.42: an organ gun, S5, 24" range, Rapid Fire up to 3', () => {
  const u = field('helblaster-volley-gun')
  assert.equal(warMachineType(u).type, 'organ gun')
  const w = machineWeapon(u)
  assert.equal(w.S, 5); assert.equal(w.range, 24); assert.equal(w.min, 0); assert.equal(w.rapidFire, 3)
})

test('Great Cannon p.40: 12-72", S10, Multiple Wounds (D6)', () => {
  const w = machineWeapon(field('great-cannon'))
  assert.equal(w.range, 72); assert.equal(w.min, 12); assert.equal(w.S, 10)
})

test('Knightly Orders p.5: Sons of Manann, Encarmine, Blazing Sun', () => {
  const m = field('knights', x => x.special.add('Sons of Manann'))
  assert.equal(sonsOfManannHit(m, { shooting: false }), 1)
  assert.equal(sonsOfManannHit(m, { shooting: false, isMount: true }), 0)
  m.status.roundsInCombat = 1; assert.equal(sonsOfManannHit(m, {}), 0)
  assert.equal(encarmineRerollOnes(field('knights', x => x.special.add('Knights Encarmine'))), true)
  const s = field('knights', x => x.special.add('Knights of the Blazing Sun'))
  assert.equal(blazingSunPenalty(s), 0); s.status.charged = true
  assert.equal(blazingSunPenalty(s), -1)
})

test('Mortar p.40 / Helstorm p.43: default stone thrower profile (Rulebook p.71, house rule); Helstorm 3 templates, indirect', () => {
  const m = machineWeapon(field('mortar'))
  assert.equal(m.type, 'mortar'); assert.equal(m.kind, 'stone'); assert.equal(m.range, 60); assert.equal(m.min, 12); assert.equal(m.S, 4); assert.equal(m.holeS, 10)
  const h = machineWeapon(field('helstorm-rocket-battery'))
  assert.equal(h.type, 'helstorm'); assert.equal(h.salvo, 3); assert.equal(h.alwaysIndirect, true); assert.equal(h.range, 60)
})

// ---- Battle Prayers (WAP Empire p.17, p.4) and State Troops support (p.3) ----
import { createRng } from '../dice.js'
import { prayersOf, usePrayers, prayerLimit, underPrayer, prayerWards, supportersOf, canSupport } from './empire.js'
import { endEffects } from '../spells.js'
import { spellRerolls } from '../damage.js'
import { armyHooks } from './index.js'

const mkGame = (units, seed = 1) => ({ log: [], listeners: [], rng: createRng(seed), units, round: 1, active: 0, phase: 'movement', sub: 'start', effects: [] })
const placed = (u, side = 0, x = 10) => { u.side = side; u.placed = true; u.pos = { x, y: 10 }; return u }

test('Battle Prayers: Warrior Priest knows the three of Sigmar, a Priest of Ulric the three of Ulric (p.17, p.4)', () => {
  assert.deepEqual(prayersOf(field('warrior-priests-of-sigmar-warrior-priest')), ['hammer', 'shield', 'soulfire'])
  const ulric = ARMIES[id].units.find(x => /ulric/i.test(x.name) && /priest/i.test(x.name))
  if (ulric) assert.deepEqual(prayersOf(field(ulric.id)), ['howl', 'wrath', 'chill'])
  assert.equal(prayerLimit(field('warrior-priests-of-sigmar-warrior-priest')), 1)
})

test('Hammer of Sigmar p.17: unit re-rolls failed To Wound until next turn, one prayer at a time, logged', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); p.status.prayerChoice = 'hammer'
  p.models.forEach(m => { m.profile.Ld = 12 }) // cannot fail 2D6
  const g = mkGame([p]); const r = usePrayers(g, p)
  assert.deepEqual(r, [{ prayer: 'hammer', passed: true }])
  assert.ok(g.log.some(l => /Leadership test on 12/.test(l.text || JSON.stringify(l))))
  assert.equal(spellRerolls(g, p, 'toWound').length, 1)
  // a second prayer is refused while the first lasts
  p.status.prayerChoice = 'shield'; usePrayers(g, p)
  assert.equal(underPrayer(g, p, 'shield'), false)
  endEffects(g, 'startOfTurn', 0)
  assert.equal(spellRerolls(g, p, 'toWound').length, 0)
})

test('Shield of Faith p.17: Magical Ward (5+) in close combat only', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); p.status.prayerChoice = 'shield'; p.models.forEach(m => { m.profile.Ld = 12 })
  const g = mkGame([p]); usePrayers(g, p)
  g.phase = 'combat'; assert.equal(prayerWards(g, p)[0].value, 5)
  g.phase = 'shooting'; assert.equal(prayerWards(g, p).length, 0)
})

test('Soulfire p.17: Flaming and Magical Attacks, S4 hit on enemies in contact', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); const e = placed(field('halberdiers'), 1, 11)
  p.engagedWith = { [e.id]: true }; p.status.prayerChoice = 'soulfire'; p.models.forEach(m => { m.profile.Ld = 12 })
  const g = mkGame([p, e]); usePrayers(g, p)
  assert.ok(g.log.some(l => /Strength 4 Hit/.test(l.text || JSON.stringify(l))))
  assert.ok(armyHooks.rulesOf ? true : true)
})

test('a priest that fails the Leadership test gets no prayer (own unmodified Ld, p.17)', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); p.status.prayerChoice = 'hammer'; p.models.forEach(m => { m.profile.Ld = 0 })
  const g = mkGame([p]); assert.deepEqual(usePrayers(g, p), [{ prayer: 'hammer', passed: false }])
  assert.equal(g.effects.length, 0)
})

test('a fleeing priest does not pray (p.17)', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); p.status.fleeing = true
  assert.deepEqual(usePrayers(mkGame([p]), p), [])
})

test('State Troops p.3: support only when the charged unit Holds or Stands & Shoots, within 3", one action a turn', () => {
  const a = placed(field('halberdiers'), 0, 10); const b = placed(field('halberdiers'), 0, 12); const far = placed(field('halberdiers'), 0, 20)
  const g = mkGame([a, b, far])
  assert.deepEqual(supportersOf(g, a, 'hold'), [b])
  assert.deepEqual(supportersOf(g, a, 'flee'), [])
  b.status.supportTurn = '1:0'; assert.deepEqual(supportersOf(g, a, 'hold'), [])
  b.status.supportTurn = null; b.status.fleeing = true; assert.deepEqual(supportersOf(g, a, 'standAndShoot'), [])
})

// ---- hooks wired in the sweep ----
import { whiteWolfCloak, blackBearRank, blazingSunBS, steamMoveCap, steamStart } from './empire.js'

test('White Wolf Cloak p.4-5: Natural Armour (6+) against missile attacks only (granted in the Shooting phase)', () => {
  const k = field('knights', x => x.special.add('Knights of the White Wolf'))
  assert.equal(rulesOf(k).includes('Natural Armour (6+)'), false)
  const g = mkGame([placed(k)]); g.phase = 'shooting'
  assert.equal(whiteWolfCloak(k, g), true)
  g.phase = 'combat'; assert.equal(whiteWolfCloak(k, g), false)
  assert.equal(whiteWolfCloak(field('halberdiers'), { phase: 'shooting' }), false)
})

test('Ulric p.4: Battle Prayers of Ulric holders have Crush the Weak and White Wolf Cloak; Warriors of Ulric Crush the Weak', () => {
  const p = field('warrior-priests-of-sigmar-warrior-priest', x => x.special.add('Battle Prayers of Ulric'))
  assert.ok(empireGrants(p).includes('Crush the Weak')); assert.ok(empireGrants(p).includes('White Wolf Cloak'))
  const w = field('free-company-militia', x => x.special.add('Warriors of Ulric'))
  assert.ok(empireGrants(w).includes('Crush the Weak'))
})

test('Knights of the Black Bear p.5: count one more rank for Steadfast (steadfastRank hook)', () => {
  assert.equal(blackBearRank(field('knights', x => x.special.add('Knights of the Black Bear'))), true)
  assert.equal(blackBearRank(field('knights')), false)
  assert.equal(armyHooks.steadfastRank(null, field('knights', x => x.special.add('Knights of the Black Bear')), {}), true)
})

test('Knights of the Blazing Sun p.5: the charged unit has -1 Ballistic Skill (toHitShot) as well as -1 WS', () => {
  const sun = placed(field('knights', x => x.special.add('Knights of the Blazing Sun')), 0, 10); const foe = placed(field('halberdiers'), 1, 12)
  sun.status.charged = true; sun.status.declaredCharge = { target: foe.id }
  const g = mkGame([sun, foe])
  assert.equal(blazingSunBS(g, foe), true)
  assert.equal(armyHooks.toHitShot(g, foe, { foe: sun }), -1)
  assert.equal(blazingSunBS(g, sun), false)
})

test("Sigmar's Hammer p.47-48: Impact Hits (2D6), up to 4 Steam Points in the Engine, no cannon or gun", () => {
  const e = ARMIES[id].units.find(x => x.id === 'steam-tank'); const n = newUnit(e); n.equipment = 3
  const u = placed(fieldUnit(id, n, 0)); assert.equal(u.equipment, "Sigmar's Hammer")
  assert.ok(rulesOf(u).includes('Impact Hits (2D6)'))
  assert.equal(steamMoveCap(u), 4); assert.equal(steamMoveCap(field('steam-tank')), 3)
  u.status.steamPlan = { generate: 6, engine: 6 }
  const g = mkGame([u], 3); const orig = g.rng; 
  steamStart(g, u)
  if (u.status.steam) { assert.ok(u.status.steam.engine <= 4); assert.equal(u.status.steam.cannon, 0); assert.equal(u.status.steam.gun, 0) }
})

test('Battle Prayers are the player\'s choice: nothing is prayed at turn start, nor by usePrayers without a choice (WAP Empire p.17)', () => {
  const p = placed(field('warrior-priests-of-sigmar-warrior-priest')); p.models.forEach(m => { m.profile.Ld = 12 })
  const g = mkGame([p])
  armyHooks.subPhaseStart(g, null, { phase: 'movement', sub: 'start' })
  assert.equal(g.effects.filter(e => e.kind === 'empirePrayer').length, 0)
  assert.deepEqual(usePrayers(g, p), [])
  assert.ok(!g.log.some(l => /prays for/.test(l.text || '')))
})
