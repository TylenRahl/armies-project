// Unit Strength, extra ranks, disruption and the combat result score.
// WAP Rulebook p.4, p.32-33, p.41, p.51-55.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { unitStrength, troopType } from './troops.js'
import { rankBonus, isDisrupted, combatResultScores, sideRankBonus } from './combat.js'

const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
const by = n => g.units.find(u => u.name === n)

test('Unit Strength per troop type (p.51-53): infantry 1, cavalry 2, monstrous infantry 3', () => {
  const h = by('Halberdiers'); const k = by('Knights'); const t = by('Trolls')
  assert.equal(unitStrength(h), h.models.length)
  assert.equal(unitStrength(k), k.models.length * 2)
  assert.equal(unitStrength(t), t.models.length * 3)
  assert.equal(troopType(t).rankWidth, 3) // p.52
  assert.equal(troopType(h).rankWidth, 5) // p.51
})
test('Extra ranks: +1 per rank of 5+ behind the front, max +3 (p.33)', () => {
  const h = by('Halberdiers'); h.engagedWith = {}
  const files = Math.min(h.files, h.models.length)
  const expected = Math.min(3, Math.max(0, Math.floor(h.models.length / files) - 1 + (h.models.length % files >= 5 ? 1 : 0)))
  assert.equal(rankBonus(g, h), files >= 5 ? expected : 0)
  assert.ok(rankBonus(g, h) <= 3)
})
test('Disruption: flank or rear attack by US 10+ only (p.33)', () => {
  const h = by('Halberdiers'); const o = by('Black Orcs')
  h.engagedWith = { [o.id]: 'left' }
  assert.equal(unitStrength(o) >= 10, true)
  assert.equal(isDisrupted(g, h), true)
  assert.equal(rankBonus(g, h), 0)
  h.engagedWith = { [o.id]: 'front' }
  assert.equal(isDisrupted(g, h), false)
  h.engagedWith = {}
})
test('Combat result: wounds, charge per unit, outnumber, flank +1/+2, rear +2, overkill cap 3 (p.32-33)', () => {
  const h = by('Halberdiers'); const o = by('Black Orcs')
  for (const u of [h, o]) { u.engagedWith = {}; u.status.charged = false }
  o.engagedWith = { [h.id]: 'front' }; h.engagedWith = { [o.id]: 'front' }
  h.status.charged = true
  let r = combatResultScores(g, [[h], [o]], [4, 2], [5, 0])
  assert.ok(r.parts[0].includes('overkill +3'))
  assert.ok(r.parts[0].includes('charge +1'))
  assert.equal(r.usSide[0] > r.usSide[1], r.parts[0].some(p => p.startsWith('Outnumber')))
  o.engagedWith = { [h.id]: 'left' }
  r = combatResultScores(g, [[h], [o]], [0, 0])
  assert.ok(r.parts[0].some(p => p.startsWith('flank of') && p.endsWith('+1')))
  o.engagedWith = { [h.id]: 'rear' }
  r = combatResultScores(g, [[h], [o]], [0, 0])
  assert.ok(r.parts[0].some(p => p.startsWith('rear of') && p.endsWith('+2')))
  h.status.charged = false; h.engagedWith = {}; o.engagedWith = {}
})
test('Fear: +1 for the Fear-causing side, ignored by Immunity (Fear) (p.41)', () => {
  const h = by('Halberdiers'); const t = by('Trolls')
  h.engagedWith = {}; t.engagedWith = { [h.id]: 'front' }; h.engagedWith = { [t.id]: 'front' }
  t.special.add('Fear')
  let r = combatResultScores(g, [[h], [t]], [0, 0])
  assert.ok(r.parts[1].some(p => p.startsWith('Fear')))
  h.special.add('Immunity (Fear)')
  r = combatResultScores(g, [[h], [t]], [0, 0])
  assert.ok(!r.parts[1].some(p => p.startsWith('Fear')))
  h.special.delete('Immunity (Fear)'); t.special.delete('Fear'); h.engagedWith = {}; t.engagedWith = {}
})
