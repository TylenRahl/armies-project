// WAP weapon effects applied in close combat. Page numbers are the rulebook's "=== PAGE n ===" markers.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unitByNames } from './roster.js'
import { fieldUnit } from './units.js'
import { attackGroups } from './combat.js'
import { wapWeaponKit, equip } from './damage.js'
import { weaponEffects } from './weaponEffects.js'
import { lookupWapWeapon } from '../data/wap/weapons.js'

const mk = (id, n, opts = {}) => fieldUnit('empire', unitByNames('empire', id, n, opts), 0)
const fx = (u, ctx) => { const w = wapWeaponKit(u).melee[0]; return weaponEffects(w, ctx) }
// a bare-bones fight state for attackGroups: a (side 0) against b, a in b's front
const fight = (a, b, { aCharged = false } = {}) => {
  for (const u of [a, b]) { u.placed = true; u.status = { ...u.status, engaged: true } }
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }
  a.status.charged = aCharged; a.status.chargedUnit = aCharged ? b.id : undefined; a.status.chargeDistance = aCharged ? 6 : 0
  a.status.roundsInCombat = 0; b.status.roundsInCombat = 0
  const game = { units: [a, b], round: 1, active: 0, rng: () => 0.5, log: [], messages: [] }
  return game
}

test('light lance is the mounted spear, heavy lance is the lance (game-maker mapping of WAP Rulebook p.57)', () => {
  assert.equal(lookupWapWeapon('Light lance', 'empire').key, 'cavalry spear')
  assert.equal(lookupWapWeapon('Heavy lance', 'empire').key, 'lance')
})

test('knights with heavy lances charging: +2 Strength and +2 Initiative that turn only (p.57)', () => {
  const k = mk('knights', 5)
  const on = fx(k, { charged: true, chargedTarget: true, firstRound: true })
  assert.equal(on.strength, 2); assert.equal(on.initiative, 2)
  const notCharging = fx(k, { charged: false, chargedTarget: false, firstRound: false })
  assert.equal(notCharging.strength, 0); assert.equal(notCharging.initiative, 0)
  const otherUnit = fx(k, { charged: true, chargedTarget: false, firstRound: true })
  assert.equal(otherUnit.strength, 0) // only against the unit charged
})

test('great weapon: +1 Strength always (p.56 note: +2 first round) and -2 Initiative', () => {
  const g = mk('greatswords', 20)
  const w = wapWeaponKit(g).melee[0]
  assert.equal(w.S, 'S+1')
  const first = weaponEffects(w, { firstRound: true }); const later = weaponEffects(w, { firstRound: false })
  assert.equal(first.strength, 1); assert.equal(later.strength, 0) // plus the S+1 modifier = +2 then +1
  assert.equal(first.initiative, -2)
})

test('halberdiers (polearm): S+1 and Requires Two Hands (p.56)', () => {
  const h = mk('halberdiers', 20)
  const w = wapWeaponKit(h).melee[0]
  assert.equal(w.S, 'S+1'); assert.ok(fx(h, {}).twoHands)
})

test('flail: Strength Bonus (2) in the first round only (p.46, p.56)', () => {
  const w = lookupWapWeapon('Flail')
  assert.equal(weaponEffects(w, { firstRound: true }).strength, 2)
  assert.equal(weaponEffects(w, { firstRound: false }).strength, 0)
})

test('spear on foot: +1 Initiative and Strength Bonus only when charged to its front, Bonus only vs big chargers (p.56-57)', () => {
  const w = lookupWapWeapon('Spear', 'empire')
  const cav = { troopType: ['Cavalry'] }; const inf = { troopType: ['Infantry'] }
  const a = weaponEffects(w, { enemyChargedMe: true, front: true, firstRound: true, target: cav })
  assert.equal(a.initiative, 1); assert.equal(a.strength, 1)
  const b = weaponEffects(w, { enemyChargedMe: true, front: true, firstRound: true, target: inf })
  assert.equal(b.initiative, 1); assert.equal(b.strength, 0)
  assert.equal(weaponEffects(w, { enemyChargedMe: false, front: true, firstRound: true, target: cav }).initiative, 0)
})

test('pike: +3 Initiative and Fight in Extra Ranks (3), only while unmoved (p.57)', () => {
  const w = lookupWapWeapon('Pike')
  const still = weaponEffects(w, { moved: false, firstRound: true })
  assert.equal(still.initiative, 3); assert.equal(still.extraRanks, 3); assert.equal(still.strength, 1)
  assert.equal(weaponEffects(w, { moved: true, firstRound: true }).initiative, 0)
})

test('additional hand weapon gives +1 Attack (p.57)', () => {
  assert.equal(weaponEffects(lookupWapWeapon('Additional hand weapon'), {}).attacks, 1)
})

test('spearmen fight in an extra rank in a real attack (p.30, p.47)', () => {
  const s = mk('spearmen', 20); const e = mk('halberdiers', 20)
  const game = fight(s, e)
  equip(s); equip(e)
  const groups = attackGroups(game, s, e)
  assert.ok(groups.some(g => /supporting/.test(g.label)), groups.map(g => g.label).join(' | '))
  const ranks = groups.find(g => /supporting/.test(g.label)).label
  assert.match(ranks, /2 ranks/) // second rank plus one extra (Fight in Extra Ranks (1))
})

test('knights charging strike harder and earlier in a real attack (p.57)', () => {
  const k = mk('knights', 5); const e = mk('halberdiers', 20)
  const game = fight(k, e, { aCharged: true })
  equip(k); equip(e)
  const g = attackGroups(game, k, e).find(x => !x.isMount)
  assert.equal(g.s, 5) // Strength 3 + Strength Bonus (2)
  const game2 = fight(k, e, { aCharged: false })
  assert.equal(attackGroups(game2, k, e).find(x => !x.isMount).s, 3)
})

test('a chosen weapon that the book says replaces another REPLACES it (knights: great weapons instead of heavy lances)', () => {
  const k = mk('knights', 5, { equipment: 'Great weapons' })
  assert.deepEqual(wapWeaponKit(k).melee.map(m => m.key), ['great weapon'])
})

test('a weapon bought with a restriction in brackets still arms the unit (Big \'Uns\' great weapons)', async () => {
  const { fieldUnit } = await import('./units.js')
  const { equip } = await import('./damage.js')
  const { findEntry, newUnit } = await import('./roster.js')
  for (const [army, id, name] of [['orcs-goblins', 'orc-warriors', "Great weapons (Big 'Uns only)"], ['orcs-goblins', 'orc-warriors', "Polearms (Common Big 'Uns only)"], ['knightland', 'lords-baron', 'Polearm (on foot only)']]) {
    const e = findEntry(army, id); const s = newUnit(e)
    s.equipment = e.equipment.findIndex(o => o.name === name)
    if (s.equipment < 0) continue
    const u = fieldUnit(army, s, 0); equip(u)
    assert.ok(u.kit.melee.length, `${name} arms nobody`)
  }
})
