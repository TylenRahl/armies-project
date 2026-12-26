// Break test verdicts and the rally Leadership halving.
// WAP Rulebook p.34 (Taking a Break Test, Steadfast), p.45 (Stubborn), p.16 (Rally Fleeing Units).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { breakVerdict, hasFullRank } from './combat.js'
import { leadershipTest } from './leadership.js'

const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
const by = n => g.units.find(u => u.name === n)

test('normal loser: Leadership reduced by the margin (p.34)', () => {
  const u = by('Crossbowmen') // US 15 but not higher than the enemy's
  const v = breakVerdict(g, u, { ld: 7, diff: 2, enemyUS: 20 })
  assert.deepEqual(v, { steadfast: false, modLd: 5, auto: false })
})
test('margin equal to or over Leadership breaks automatically (p.34)', () => {
  const v = breakVerdict(g, by('Crossbowmen'), { ld: 7, diff: 7, enemyUS: 20 })
  assert.equal(v.auto, true)
})
test('Steadfast: US 10+, higher US, a 5-wide rank, not disrupted (p.34)', () => {
  const u = by('Halberdiers')
  assert.equal(hasFullRank(u), true)
  const v = breakVerdict(g, u, { ld: 7, diff: 9, enemyUS: 20 })
  assert.deepEqual(v, { steadfast: true, modLd: 7, auto: false })
})
test('not Steadfast when the enemy has equal or higher US, US under 10, or no full rank', () => {
  assert.equal(breakVerdict(g, by('Halberdiers'), { ld: 7, diff: 2, enemyUS: 30 }).steadfast, false)
  assert.equal(breakVerdict(g, by('Outriders'), { ld: 7, diff: 2, enemyUS: 10 }).steadfast, false) // 5 cavalry = US 10, not higher (p.52)
  assert.equal(hasFullRank(by('Trolls')), true) // 3 wide is a full rank for monstrous infantry (p.52)
  assert.equal(breakVerdict(g, by('Trolls'), { ld: 7, diff: 2, enemyUS: 1 }).steadfast, false) // US 9
})
test('not Steadfast when disrupted (p.34)', () => {
  const u = by('Halberdiers'); u.status.disruptedUntilEndOfCombat = true
  assert.equal(breakVerdict(g, u, { ld: 7, diff: 2, enemyUS: 20 }).steadfast, false)
  u.status.disruptedUntilEndOfCombat = false
})
test('Stubborn is always Steadfast, even outnumbered and disrupted (p.45)', () => {
  const u = by('Outriders'); u.special.add('Stubborn'); u.status.disruptedUntilEndOfCombat = true
  const v = breakVerdict(g, u, { ld: 7, diff: 9, enemyUS: 99 })
  assert.deepEqual(v, { steadfast: true, modLd: 7, auto: false })
  u.status.disruptedUntilEndOfCombat = false
})
test('rally Leadership is halved after modifiers, rounded up (p.16)', () => {
  const u = by('Spearmen')
  const t = leadershipTest(g, u, { kind: 'rally', halve: true, mod: 1 })
  const base = t.need
  const plain = leadershipTest(g, u, { kind: 'rally', mod: 1 }).need
  assert.equal(base, Math.ceil(plain / 2))
})
