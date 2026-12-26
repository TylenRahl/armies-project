// DO THE SHARED SPECIAL RULES CHANGE THE GAME? Two units fight the same fight over many seeded dice, once without the
// rule and once with it, and the Wounds must move the way the rule says (WAP Rulebook p.41-52, the Special Rules).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule } from './units.js'
import { equip, saveFor } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { grantRulesFor } from './spells.js'
import { combatsToFight, fightCombat, breakVerdict } from './combat.js'
import { panicTest } from './shooting.js'
import { chargeRoll } from './charge.js'

const rngOf = seed => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (side, army = 'empire', id = 'halberdiers', count = 20) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
function world (seed, models = 20) {
  const a = field(0, 'empire', 'halberdiers', models); const b = field(1, 'empire', 'halberdiers', models)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d + 0.2 }; b.facing = -Math.PI / 2
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }
  a.status.engaged = b.status.engaged = true
  const g = { units: [a, b], sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 1, sub: 'fight', phase: 'combat', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  setCurrentGame(g)
  return { g, a, b }
}
const lost = u => u.models.reduce((n, m) => n + Math.max(0, (m.startW || m.profile.W || 1) - Math.max(0, m.wounds)), 0)
// One round of combat, many times. Returns the Wounds A caused and the Wounds A suffered.
async function fights (rules, { who = 'a', charged = false, foeRules = [], n = 120, models = 20 } = {}) {
  let caused = 0; let suffered = 0
  for (let seed = 1; seed <= n; seed++) {
    const { g, a, b } = world(seed, models)
    grantRulesFor(who === 'a' ? a : b, rules)
    grantRulesFor(b, foeRules)
    if (charged) a.status.charged = true
    await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
    caused += lost(b); suffered += lost(a)
  }
  return { caused, suffered }
}

// ---- rules that make its attacks hurt more ----
for (const [rule, opts] of [
  ['Frenzy', {}],
  ['Hatred', {}],
  ['Killing Blow', { foeRules: ['Natural Armour (3+)'] }],
  ['Poisoned Attacks', {}],
  ['Armour Piercing (3)', { foeRules: ['Natural Armour (3+)'] }],
  ['Mighty Blow (2)', { charged: true }],
  ['Devastating Charge', { charged: true }],
  // (ten a side: with no third rank to step up, whoever dies first does not strike back)
  ['Always Strikes First', { models: 10 }],
  ['Impact Hits (D3)', { charged: true }]
]) {
  test(`${rule}: it causes more Wounds`, async () => {
    // (rules that get through armour are fought against a foe that has some)
    const base = await fights([], opts)
    const with_ = await fights([rule], opts)
    // (Always Strikes First shows in what it does NOT suffer)
    if (rule === 'Always Strikes First') assert.ok(with_.suffered < base.suffered, `suffered ${base.suffered} -> ${with_.suffered}`)
    else assert.ok(with_.caused > base.caused, `caused ${base.caused} -> ${with_.caused}`)
  })
}

// ---- rules that protect ----
for (const rule of ['Regeneration (4+)', 'Magical Ward (4+)', 'Natural Armour (3+)', 'Parry (4+)', 'Dodge (4+)']) {
  test(`${rule}: it suffers fewer Wounds`, async () => {
    const base = await fights([])
    const with_ = await fights([rule])
    assert.ok(with_.suffered < base.suffered, `suffered ${base.suffered} -> ${with_.suffered}`)
  })
}

// ---- rules that make it weaker ----
test('Always Strikes Last: it suffers more Wounds', async () => {
  const base = await fights([])
  const with_ = await fights(['Always Strikes Last'])
  assert.ok(with_.suffered > base.suffered, `suffered ${base.suffered} -> ${with_.suffered}`)
})
test('Devastating Charge: nothing extra when it did not charge', async () => {
  assert.deepEqual(await fights(['Devastating Charge']), await fights([]))
})
test('Dodge: no save from behind, against a spell, or against a foe that Always Strikes First', () => {
  const { a, b } = world(1)
  grantRulesFor(a, ['Dodge (4+)'])
  assert.equal(saveFor(a, { phase: 'combat', attacker: b }).ward, 4)
  assert.equal(saveFor(a, { phase: 'shooting', missile: true }).ward, 4)
  assert.ok(!saveFor(a, { phase: 'combat', arc: 'rear', attacker: b }).ward)
  assert.ok(!saveFor(a, { spell: true, magical: true }).ward)
  grantRulesFor(b, ['Always Strikes First'])
  assert.ok(!saveFor(a, { phase: 'combat', attacker: b }).ward)
})
test('Natural Armour gained during the battle counts, and goes when it ends', () => {
  const { a } = world(1)
  const was = saveFor(a, {}).armour
  const end = grantRulesFor(a, ['Natural Armour (3+)'])
  assert.equal(saveFor(a, {}).armour, was - 4)
  end()
  assert.equal(saveFor(a, {}).armour, was)
})
test('Flaming Attacks get past Regeneration', async () => {
  const plain = await fights([], { foeRules: ['Regeneration (4+)'] })
  const fire = await fights(['Flaming Attacks'], { foeRules: ['Regeneration (4+)'] })
  assert.ok(fire.caused > plain.caused, `caused ${plain.caused} -> ${fire.caused}`)
})

// ---- morale and movement ----
test('Stubborn: no penalty on the Break test for losing', () => {
  const { g, a } = world(1)
  const losing = { ld: 7, diff: 4, enemyUS: 99 }
  assert.equal(breakVerdict(g, a, losing).modLd, 3)
  grantRulesFor(a, ['Stubborn'])
  assert.equal(breakVerdict(g, a, losing).modLd, 7)
})
for (const rule of ['Unbreakable', 'Immunity (Psychology)']) {
  test(`${rule}: no Panic test`, () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { g, a, b } = world(seed)
      grantRulesFor(a, [rule])
      assert.equal(panicTest(g, a, b, 'is shot at'), true)
    }
  })
}
test('Swiftstride: the charge dice are added together', () => {
  let plain = 0; let swift = 0
  for (let seed = 1; seed <= 100; seed++) {
    const one = world(seed); plain += chargeRoll(one.g, one.a).result
    const two = world(seed); grantRulesFor(two.a, ['Swiftstride']); swift += chargeRoll(two.g, two.a).result
  }
  assert.ok(swift > plain + 200, `${plain} -> ${swift}`)
})
test('a Magical Ward is offered against a spell too', () => {
  const { a } = world(1)
  grantRulesFor(a, ['Magical Ward (5+)'])
  assert.ok(hasRule(a, 'Magical Ward'))
  const sv = saveFor(a, { spell: true, magical: true, strength: 4 })
  assert.ok(JSON.stringify(sv).includes('5'), JSON.stringify(sv))
})
