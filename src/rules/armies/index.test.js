// The army-hook registry: a fake army registering every hook point changes the outcome of the engine call.
import test from 'node:test'
import assert from 'node:assert/strict'
import { armyHooks, registerArmy, unregisterArmy, HOOKS, statMod, enemyAuraSum } from './index.js'
const ENEMY = ['enemyAura', 'castPenalty'] // run for the armies on the other side: tested separately below

const unit = { army: 'fake-army', side: 0 }
const other = { army: 'someone-else', side: 1 }
const game = { units: [unit, other] }

test('with nothing registered every hook is a neutral no-op', () => {
  unregisterArmy()
  for (const [name, kind] of Object.entries(HOOKS)) {
    const r = armyHooks[name](game, unit, {})
    assert.deepEqual(r, kind === 'collect' ? [] : kind === 'sum' ? 0 : kind === 'any' ? false : undefined, name)
  }
})

test('a fake army registering each hook point changes only its own units', () => {
  unregisterArmy()
  const seen = []
  const handlers = {}
  for (const [name, kind] of Object.entries(HOOKS)) {
    handlers[name] = (g, u, ctx) => { seen.push(name); return kind === 'collect' ? [`${name}!`] : kind === 'sum' ? 2 : kind === 'any' ? true : undefined }
  }
  registerArmy('fake-army', handlers)
  for (const [name, kind] of Object.entries(HOOKS).filter(([n]) => !ENEMY.includes(n))) {
    const mine = armyHooks[name](game, unit, {})
    const theirs = armyHooks[name](game, other, {})
    if (kind === 'collect') { assert.deepEqual(mine, [`${name}!`]); assert.deepEqual(theirs, []) }
    if (kind === 'sum') { assert.equal(mine, 2); assert.equal(theirs, 0) }
    if (kind === 'any') { assert.equal(mine, true); assert.equal(theirs, false) }
    assert.ok(seen.includes(name), name)
  }
  unregisterArmy()
})

test('unit-less hooks run for every army in play, or the one named in ctx.army', () => {
  unregisterArmy()
  const ran = []
  registerArmy('fake-army', { turnStart: () => ran.push('fake') })
  registerArmy('someone-else', { turnStart: () => ran.push('other') })
  armyHooks.turnStart(game, null, {})
  assert.deepEqual(ran.sort(), ['fake', 'other'])
  ran.length = 0
  armyHooks.turnStart(null, null, { army: 'fake-army' })
  assert.deepEqual(ran, ['fake'])
  unregisterArmy()
})

test('sum hooks add up, and an unknown hook name is refused', () => {
  unregisterArmy()
  registerArmy('fake-army', { leadership: () => 1 })
  registerArmy('fake-army', { leadership: () => 2 })
  assert.equal(armyHooks.leadership(game, unit, {}), 3)
  assert.throws(() => registerArmy('x', { nonsense: () => 1 }), /unknown hook/)
  unregisterArmy()
})

test('enemyAura and castPenalty run the handlers of the OTHER side, for the affected unit', () => {
  unregisterArmy()
  registerArmy('fake-army', {
    enemyAura: (g, u, ctx) => [{ what: 'WS', mod: -1, source: 'Dark Master' }, { what: 'Ld', mod: -2 }],
    castPenalty: () => -1
  })
  // asked about the enemy unit (side 1): the fake army (side 0) acts on it
  assert.equal(enemyAuraSum(game, other, 'WS'), -1)
  assert.equal(enemyAuraSum(game, other, 'Ld'), -2)
  assert.equal(enemyAuraSum(game, other, 'I'), 0)
  assert.equal(statMod(game, other, 'WS', null), -1)
  assert.equal(armyHooks.castPenalty(game, other, { spell: {} }), -1)
  // never on its own side
  assert.equal(enemyAuraSum(game, unit, 'WS'), 0)
  assert.equal(armyHooks.castPenalty(game, unit, {}), 0)
  unregisterArmy()
})

test('new hook points: kinds and combining', () => {
  unregisterArmy()
  registerArmy('fake-army', {
    toHitShot: () => 1, extraAttacks: () => 2, moveBan: () => ['Treachery'], shootBan: () => ['Bicker'],
    joinCheck: (g, u, ctx) => [`no join ${ctx.host.army}`], restrain: (g, u, ctx) => (ctx.stage === 'overrun' ? [{ noOverrun: true }] : [{ ld: -1 }]),
    rallyReroll: () => true, instability: () => true
  })
  assert.equal(armyHooks.toHitShot(game, unit, {}), 1)
  assert.equal(armyHooks.extraAttacks(game, unit, {}), 2)
  assert.deepEqual(armyHooks.moveBan(game, unit, {}), ['Treachery'])
  assert.deepEqual(armyHooks.shootBan(game, unit, {}), ['Bicker'])
  assert.deepEqual(armyHooks.restrain(game, unit, { stage: 'overrun' }), [{ noOverrun: true }])
  assert.deepEqual(armyHooks.restrain(game, unit, { stage: 'restrain' }), [{ ld: -1 }])
  assert.equal(armyHooks.rallyReroll(game, unit, {}), true)
  assert.equal(armyHooks.rallyReroll(game, other, {}), false)
  assert.equal(armyHooks.instability(game, unit, {}), true)
  // joinCheck runs for the character's army and the host's army
  registerArmy('someone-else', { joinCheck: () => ['host says no'] })
  assert.deepEqual(armyHooks.joinCheck(game, unit, { character: unit, host: other }), ['no join someone-else', 'host says no'])
  // combatStart is a run hook
  let ran = 0
  registerArmy('fake-army', { combatStart: () => { ran++ } })
  armyHooks.combatStart(game, unit, { units: [unit, other] })
  assert.equal(ran, 1)
  unregisterArmy()
})

// shared-engine gaps round: new hooks exist and combine as documented
import { HOOKS as GAP_HOOKS, armyHooks as gapHooks, registerArmy as gapReg, unregisterArmy as gapUnreg } from './index.js'
import gapTest from 'node:test'
import gapAssert from 'node:assert/strict'
gapTest('gap hooks: kinds and combination', () => {
  for (const [n, k] of Object.entries({ toHitShotAgainst: 'sum', impactStrength: 'sum', steadfastRank: 'any', halveMultipleWounds: 'any', modelsSlain: 'run', unitDestroyed: 'run', restrainResult: 'run', testWaived: 'any', misfireMod: 'sum' })) gapAssert.equal(GAP_HOOKS[n], k)
  gapReg('gap-test', { misfireMod: () => -1, testWaived: () => true })
  const u = { army: 'gap-test' }
  gapAssert.equal(gapHooks.misfireMod(null, u, {}), -1)
  gapAssert.equal(gapHooks.testWaived(null, u, { kind: 'march' }), true)
  gapUnreg('gap-test')
})

// ---- the missing-hooks round: kinds, combining, neutral results ----
test('missing-hooks round: kinds and neutral results', () => {
  unregisterArmy()
  const u = { army: 'fake-army', status: {} }; const o = { army: 'other-army', status: {} }; const g = { units: [u, o] }
  for (const [name, kind] of Object.entries({ rerollSuccess: 'any', outnumberDenied: 'any', chargeReactionBan: 'any', challengeBan: 'any', disruptImmune: 'any', endOfRound: 'run', woundTaken: 'run', specialAttackTable: 'any', forcedMove: 'any', randomMove: 'collect', powerDieFree: 'sum', castReroll: 'any', rerollArmour1s: 'any', grantSave: 'collect' })) assert.equal(HOOKS[name], kind, name)
  assert.equal(armyHooks.rerollSuccess(g, u, {}), false); assert.deepEqual(armyHooks.grantSave(g, u, {}), []); assert.equal(armyHooks.powerDieFree(g, u, {}), 0)
  const seen = []
  registerArmy('fake-army', {
    rerollSuccess: (gg, uu, c) => c.kind === 'armour', outnumberDenied: () => true, chargeReactionBan: (gg, uu, c) => c.reaction === 'flee', challengeBan: () => true,
    disruptImmune: () => true, endOfRound: (gg, uu, c) => { seen.push(['round', c.units.length]) }, woundTaken: (gg, uu, c) => { seen.push(['wound', c.n, c.attacker?.army]) },
    specialAttackTable: () => true, forcedMove: () => true, randomMove: () => ['2D6'], powerDieFree: () => 1, castReroll: () => true, rerollArmour1s: () => true,
    grantSave: () => [{ kind: 'armour', value: 6, source: 'test' }]
  })
  assert.equal(armyHooks.rerollSuccess(g, u, { kind: 'armour' }), true); assert.equal(armyHooks.rerollSuccess(g, u, { kind: 'ward' }), false)
  assert.equal(armyHooks.rerollSuccess(g, o, { kind: 'armour' }), false)
  assert.equal(armyHooks.chargeReactionBan(g, u, { reaction: 'flee' }), true); assert.equal(armyHooks.chargeReactionBan(g, u, { reaction: 'stand' }), false)
  for (const n of ['outnumberDenied', 'challengeBan', 'disruptImmune', 'specialAttackTable', 'forcedMove', 'castReroll', 'rerollArmour1s']) { assert.equal(armyHooks[n](g, u, {}), true, n); assert.equal(armyHooks[n](g, o, {}), false, n) }
  assert.deepEqual(armyHooks.randomMove(null, u, {}), ['2D6']); assert.equal(armyHooks.powerDieFree(g, u, {}), 1); assert.equal(armyHooks.grantSave(g, u, {})[0].value, 6)
  armyHooks.endOfRound(g, u, { units: [u, o] }); armyHooks.woundTaken(g, u, { n: 2, attacker: o })
  assert.deepEqual(seen, [['round', 2], ['wound', 2, 'other-army']])
  unregisterArmy()
})
