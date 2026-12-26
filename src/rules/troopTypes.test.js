// EVERY TROOP TYPE, as the WAP Rulebook p.85-90 describes it: ranks, Unit Strength, supporting attacks, the special
// rules it brings and its Line of Sight value.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule } from './units.js'
import { equip } from './damage.js'
import { unitByNames, armyEntries } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { unitStrength, losValue, troopType, TROOP_TYPES } from './troops.js'
import { rankBonus, attackGroups } from './combat.js'
import { engage } from './charge.js'

const field = (side, count = 20) => { const u = fieldUnit('empire', unitByNames('empire', 'halberdiers', count, {}), side); u.placed = true; u.side = side; equip(u); return u }
// a regiment made into another troop type (so only the type differs)
const as = (kind, { count = 20, files = 5, A = 1, W = 1 } = {}) => {
  const u = field(0, count)
  u.troopType = [kind]; u.files = files
  u.special = new Set()
  for (const m of u.models) { m.profile = { ...m.profile, A, W }; m.wounds = W; m.startW = W }
  return u
}
const game = units => { const g = { units, sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 2, sub: 'fight', phase: 'combat', rng: () => 0.5, log: [], listeners: new Set(), effects: [], terrain: [] }; setCurrentGame(g); return g }
function fighting (a) {
  const b = field(1)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d + 0.2 }; b.facing = -Math.PI / 2
  const g = game([a, b]); engage(g, a, b, 'front')
  return { g, a, b }
}
// the attacks the second rank makes: how many each supporter (not its mount)
const support = u => { const { g, a, b } = fighting(u); const s = attackGroups(g, a, b).find(x => /supporting/.test(x.label) && !x.isMount); return s ? s.attacks : 0 }

// type: [models in a rank for a Rank Bonus, Unit Strength of one model, Line of Sight, rules it brings]
const TABLE = {
  Infantry: [5, 1, 1, []],
  'Monstrous Infantry': [3, 3, 2, ['Fear', 'Swiftstride']],
  Cavalry: [5, 2, 2, ['Impact Hits (1)', 'Swiftstride']],
  'War Beasts': [5, 1, 1, ['Expendable', 'Swiftstride', 'Vanguard']],
  'Monstrous Cavalry': [3, 4, 3, ['Fear', 'Impact Hits (1)', 'Swiftstride']],
  Swarms: [null, 3, 0, ['Expendable', 'Skirmishers', 'Unstable']],
  'Monstrous Beasts': [3, 3, 2, ['Fear', 'Swiftstride']]
}
for (const [kind, [width, us, sight, rules]] of Object.entries(TABLE)) {
  test(`${kind}: Unit Strength ${us} a model, Line of Sight ${sight}`, () => {
    const u = as(kind, { count: 10 })
    game([u])
    assert.equal(unitStrength(u), 10 * us)
    assert.equal(losValue(u), sight)
  })
  test(`${kind}: ${width ? `ranks of ${width} give a Rank Bonus` : 'no Rank Bonus'}`, () => {
    if (!width) { const u = as(kind, { count: 20 }); assert.equal(rankBonus(game([u]), u), 0); return }
    const wide = as(kind, { count: width * 3, files: width })
    assert.equal(rankBonus(game([wide]), wide), 2)
    const narrow = as(kind, { count: (width - 1) * 3, files: width - 1 })
    assert.equal(rankBonus(game([narrow]), narrow), 0)
  })
  if (rules.length) test(`${kind}: brings ${rules.join(', ')}`, () => {
    const u = as(kind)
    game([u])
    for (const r of rules) assert.ok(hasRule(u, r.replace(/ \(.*/, '')), r)
  })
}
test('Rank Bonus is never more than +3', () => {
  const u = as('Infantry', { count: 40 })
  assert.equal(rankBonus(game([u]), u), 3)
})

test('Supporting attacks: infantry make one, however many Attacks they have', () => {
  assert.equal(support(as('Infantry', { A: 3 })), 1)
})
test('Supporting attacks: Monstrous Infantry make as many as their Attacks, at most 3', () => {
  assert.equal(support(as('Monstrous Infantry', { A: 2 })), 2)
  assert.equal(support(as('Monstrous Infantry', { A: 5 })), 3)
})
test('Supporting attacks: Monstrous Beasts make as many as their Attacks, at most 3', () => {
  assert.equal(support(as('Monstrous Beasts', { A: 4 })), 3)
})
test('Supporting attacks: cavalry without a mount profile make up to 2', () => {
  assert.equal(support(as('Cavalry', { A: 3 })), 2)
  assert.equal(support(as('Cavalry', { A: 1 })), 1)
})
test('Supporting attacks: cavalry with a mount make one from the rider and one from the mount', () => {
  const u = as('Cavalry', { A: 2 })
  u.mount = { name: 'Warhorse', profile: { WS: 3, S: 3, I: 3, A: 1 }, rules: [] }
  const { g, a, b } = fighting(u)
  const rows = attackGroups(g, a, b).filter(x => /supporting/.test(x.label))
  assert.deepEqual(rows.map(x => [!!x.isMount, x.attacks]).sort(), [[false, 1], [true, 1]])
})
test('Supporting attacks: a Monstrous Cavalry rider makes one, its mount up to 3', () => {
  const u = as('Monstrous Cavalry', { A: 2 })
  u.mount = { name: 'Beast', profile: { WS: 4, S: 5, I: 3, A: 4 }, rules: [] }
  const { g, a, b } = fighting(u)
  const rows = attackGroups(g, a, b).filter(x => /supporting/.test(x.label))
  assert.deepEqual(rows.map(x => [!!x.isMount, x.attacks]).sort(), [[false, 1], [true, 3]])
})
test('Supporting attacks: chariots make none', () => {
  assert.equal(support(as('Chariots', { count: 6, files: 3, A: 2 })), 0)
})

// ---- the big single models ----
test('Monsters: Unit Strength is their starting Wounds, Line of Sight 5; Stomp, Swiftstride, Terror; no ranks', () => {
  const u = as('Monsters', { count: 1, files: 1, W: 6 })
  const g = game([u])
  assert.equal(unitStrength(u), 6)
  u.models[0].wounds = 2
  assert.equal(unitStrength(u), 6, 'starting Wounds, not those left')
  assert.equal(losValue(u), 5)
  for (const r of ['Stomp', 'Swiftstride', 'Terror']) assert.ok(hasRule(u, r), r)
  assert.equal(rankBonus(g, u), 0)
})
test('Chariots: ranks of 3; Unit Strength is their starting Wounds; Line of Sight 2; Impact Hits (D6), Swiftstride', () => {
  const u = as('Chariots', { count: 9, files: 3, W: 4 })
  const g = game([u])
  assert.equal(unitStrength(u), 36)
  assert.equal(losValue(u), 2)
  assert.equal(rankBonus(g, u), 2)
  assert.ok(hasRule(u, 'Impact Hits') && hasRule(u, 'Swiftstride'))
})
test('War Machines: Unit Strength is the crew left; Line of Sight 1', () => {
  const u = fieldUnit('empire', unitByNames('empire', 'great-cannon', 1, {}), 0); u.placed = true
  game([u])
  const full = unitStrength(u)
  assert.equal(losValue(u), 1)
  u.models[0].wounds -= 1
  assert.equal(unitStrength(u), full - 1)
})
test('Shrines: Unit Strength is their starting Wounds; Line of Sight 2', () => {
  const u = as('Shrines', { count: 1, files: 1, W: 5 })
  game([u])
  assert.equal(unitStrength(u), 5)
  assert.equal(losValue(u), 2)
})
test('every troop type any army uses is one the rulebook lists', async () => {
  const { PLAYABLE } = await import('./roster.js')
  const known = new Set(Object.keys(TROOP_TYPES))
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army)) {
      const t = troopType({ troopType: e.troopType })
      assert.ok(known.has(t.name), `${army} ${e.name}: ${(e.troopType || []).join(', ')}`)
    }
  }
})

// ---- Great weapons (WAP Rulebook p.92): +2 Strength in the first round of combat, +1 after; -2 Initiative ----
test('a great weapon gives +2 Strength in the first round and +1 after, and -2 Initiative', () => {
  const a = fieldUnit('empire', unitByNames('empire', 'greatswords', 20, {}), 0); a.placed = true; equip(a)
  const b = field(1)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d + 0.2 }; b.facing = -Math.PI / 2
  const g = game([a, b]); engage(g, a, b, 'front')
  const first = attackGroups(g, a, b).find(x => !/supporting/.test(x.label))
  a.status.roundsInCombat = 2
  const later = attackGroups(g, a, b).find(x => !/supporting/.test(x.label))
  const base = a.models[0].profile.S
  assert.equal(first.s, base + 2, `first round ${first.s}`)
  assert.equal(later.s, base + 1, `later rounds ${later.s}`)
  assert.equal(first.init, Math.min(10, a.models[0].profile.I) - 2)
})
