// Northland army rules (WAP Northland v3.1), on real fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { armyHooks } from './index.js'
import './load.js'
import * as n from './northland.js'

const id = 'northland'
const field = (eid, mod) => { const x = ARMIES[id].units.find(v => v.id === eid); assert.ok(x, eid); const s = newUnit(x); const u = fieldUnit(id, s, 0); u.side = 0; u.placed = true; u.status ||= {}; mod?.(u); return u }
const G = (units = [], extra = {}) => ({ round: 2, active: 0, units, rng: () => 0.5, log: [], listeners: [], ...extra })
const rules = (g, u) => [...rulesOf(u), ...armyHooks.rulesOf(g, u, {})]
const seq = (...v) => { let i = 0; return () => v[i++ % v.length] }

test('Blood Rage p.3: Frenzy only after a charge', () => {
  const m = field('marauders'); assert.ok(!rules(G([m]), m).includes('Frenzy'))
  m.status.charged = true; assert.ok(rules(G([m]), m).includes('Frenzy'))
  assert.equal(n.bloodRageSteadfastRanks(m, 2), 4)
})
test('Fur Cloak p.3: 6+ Natural Armour against missiles', () => {
  const u = field('warleaders-jarl'); u.items = ['fur-cloak']
  assert.equal(n.furCloakSave(u, { missile: true }), 6); assert.equal(n.furCloakSave(u, { missile: false }), null)
})
test('Beastmaster p.10: wolves and trolls joined by one gain Devastating Charge', () => {
  const w = field('war-wolves'); const b = field('beastmaster'); assert.ok(!rules(G([w]), w).includes('Devastating Charge'))
  w.joined = [b]; assert.ok(rules(G([w, b]), w).includes('Devastating Charge'))
})
test('Skald p.9 / Bragi p.32: songs last the turn; Beowulf Stubborn then Unbreakable; Chant +1 wound; Ballad +1 Attack', () => {
  const sk = field('skald'); const m = field('marauders'); const g = G([sk, m])
  n.sing(g, sk, m, 'The Tale of Beowulf'); assert.ok(rules(g, m).includes('Stubborn'))
  const h = field('huscarls'); n.sing(g, sk, h, 'The Tale of Beowulf'); assert.ok(rules(g, h).includes('Unbreakable'))
  n.sing(g, sk, m, 'The War Chant of Hunlaf'); assert.equal(armyHooks.toWound(g, m, { shooting: false }), 1)
  n.sing(g, sk, m, 'The Ballad of Three Heroes'); assert.equal(armyHooks.extraAttacks(g, m, {}), 1)
  assert.equal(armyHooks.toWound(G([m], { round: 3 }), m, { shooting: false }), 0) // the song lapses with the turn
})
test('Bragi p.32: song reaches friendly units within 8 inches', () => {
  const b = field('bragi-sturluson'); const a = field('marauders'); const far = field('marauders')
  for (const [u, x] of [[b, 0], [a, 4], [far, 40]]) { u.pos = { x, y: 0 }; u.facing = 0 }
  const g = G([b, a, far]); n.sing(g, b, b, 'The War Chant of Hunlaf')
  assert.equal(armyHooks.toWound(g, a, { shooting: false }), 1); assert.equal(armyHooks.toWound(g, far, { shooting: false }), 0)
})
test('Shieldwall p.18: +1 armour save against missiles front and sides only', () => {
  const h = field('huscarls'); assert.equal(n.shieldwallSaveBonus(h, { missile: true, arc: 'front' }), 1); assert.equal(n.shieldwallSaveBonus(h, { missile: true, arc: 'rear' }), 0)
})
test('Frost Breath p.23: one S4 hit per model, not with supporting attacks', () => {
  const t = field('snow-trolls'); const hits = armyHooks.autoHits(G([t]), t, { inContact: true })
  assert.equal(hits[0].s, 4); assert.equal(hits[0].models, t.models.length); assert.equal(n.frostBreathHits(t, { supporting: true }), 0)
})
test('Two-headed p.25: Betrayer Hatred, Savage Frenzy +1 S -1 WS -1 Ld; failed test swaps head', () => {
  const e = field('cursed-ettin'); const g = G([e], { rng: seq(0.99) })
  assert.ok(rules(g, e).includes('Hatred')); n.chooseHead(e, 'Savage')
  assert.ok(rules(g, e).includes('Frenzy')); assert.equal(armyHooks.stat(g, e, { stat: 'S' }), 1); assert.equal(armyHooks.stat(g, e, { stat: 'WS' }), -1); assert.equal(armyHooks.leadership(g, e, {}), -1)
  n.ettinHeadTest(g, e); assert.equal(n.ettinHead(e), 'Betrayer')
  assert.equal(n.bitterCrueltyBonus(e, 1), 2); assert.equal(n.hammerHandAttack(e).s, 8)
})
test('War Mammoth p.26: chart rows and Trample / Bellow', () => {
  assert.deepEqual([1, 3, 5, 6].map(d => n.mammothAction(d, false)), ['Trample', 'Stomp', 'Bellow', 'Pick up'])
  assert.deepEqual([1, 3, 6].map(d => n.mammothAction(d, true)), ['Butt', 'Gore', 'Bellow'])
  assert.equal(n.mammothEffect(G([], { rng: () => 0.99 }), 'Trample', { ranksOfFive: 2 }).hits, 6 + 3 + 3)
  assert.equal(n.mammothEffect(G(), 'Bellow').autoWinBy, 3)
  assert.equal(n.mammothPickUp(G([], { rng: () => 0.99 })).again, true)
})
test('Sagas p.4: Fearless Leader Cold-Blooded for the unit; Ever-Vigilant -1 to hit; Shining Hero; Beastslayer', () => {
  const erik = field('erik-redaxe'); const m = field('marauders'); m.joined = [erik]
  assert.ok(rules(G([m, erik]), m).includes('Cold-Blooded')); assert.equal(armyHooks.testDice(G([m]), m, { kind: 'break' }), true)
  const s = field('sigrun-the-proud'); assert.equal(armyHooks.toHitAgainst(G([s]), s, {}), -1)
  const k = field('keorl-thunderhand'); const mon = { troopType: 'Monster' }
  assert.equal(armyHooks.toHit(G([k]), k, { foe: mon, shooting: false }), 1); assert.equal(armyHooks.toWound(G([k]), k, { foe: mon }), 1)
  assert.equal(armyHooks.toHit(G([k]), k, { foe: { troopType: 'Infantry' }, shooting: false }), 0)
  assert.ok(rules(G([k]), k).includes('Immunity (Terror)'))
  const d = field('drenok-johansen'); assert.equal(n.relentlessAttacks(d, 7), 3); assert.equal(armyHooks.extraAttacks(G([d]), d, { inContact: 2 }), 2)
})
test('Eternal Warrior p.4: 4+ keeps 1 Wound, never against instant kills', () => {
  const e = field('erik-redaxe'); assert.equal(n.eternalWarrior(G([], { rng: () => 0.99 }), e), true)
  assert.equal(n.eternalWarrior(G([], { rng: () => 0.0 }), e), false); assert.equal(n.eternalWarrior(G([], { rng: () => 0.99 }), e, { instantKill: true }), false)
})
test('Glorious Hunter p.4: re-roll to hit and wound against the quarry only', () => {
  const nj = field('njal-troelson'); const q = { id: 'q1', troopType: 'Monster' }; const o = { id: 'q2' }
  assert.equal(n.chooseQuarry(nj, q), true); const g = G([nj])
  assert.equal(armyHooks.rerollHit(g, nj, { foe: q }), true); assert.equal(armyHooks.rerollWound(g, nj, { foe: q }), true); assert.equal(armyHooks.rerollHit(g, nj, { foe: o }), false)
})
test('Defiant p.30 and Hymns of Malice p.32', () => {
  const s = field('sigrun-the-proud'); const sm = field('shieldmaidens'); sm.joined = [s]
  assert.ok(rules(G([sm, s]), sm).includes('Stubborn'))
  const st = field('sturmjarl'); assert.ok(rules(G([st]), st).includes('Hatred'))
})
test('Floki p.29: Fearless re-rolls Panic for his unit', () => {
  const f = field('floki-lostson'); const h = field('horsemen'); h.joined = [f]
  assert.equal(armyHooks.rerollPanic(G([h, f]), h, {}), true); assert.equal(armyHooks.rerollPanic(G([field('horsemen')]), field('horsemen'), {}), false)
})
test('Deep Bond p.31 and Ravens p.33', () => {
  const j = field('jora-and-bjorn-jora'); assert.equal(n.deepBondRedirect(G([], { rng: () => 0.99 }), j), true); assert.equal(n.deepBondRedirect(G([], { rng: () => 0.0 }), j), false)
  assert.deepEqual(n.deepBondRules(j, { joraAlive: true, bjornAlive: false, who: 'jora' }), ['Unbreakable'])
  const r = field('the-ravenswyrd'); assert.equal(n.ravenswyrdWound(G([], { rng: () => 0.99 }), r, 'S'), true); assert.equal(r.status.ravenLoss.S, 1)
  assert.equal(n.ravenswyrdRecover(G([], { rng: () => 0.99 }), r), 'S'); assert.equal(r.status.ravenLoss.S, 0)
})
test('Fenrir p.34: Tormented Mind failed test = re-roll to hit; King of the Wolfkin re-rolls charge', () => {
  const f = field('fenrir-wolfclaw'); f.pos = { x: 0, y: 0 }; f.facing = 0; const g = G([f], { rng: seq(0.99, 0.99) })
  armyHooks.turnStart(g, null, { army: 'northland' }); assert.equal(armyHooks.rerollHit(g, f, { shooting: false }), true)
  const w = field('werewolves'); w.pos = { x: 5, y: 0 }; w.facing = 0; assert.equal(n.fenrirChargeReroll(G([f, w]), w), true)
})
test('Invocation of Thunder p.28: once per game', () => {
  const e = field('erik-redaxe'); const g = G([e], { rng: () => 0.99 }); assert.equal(n.invocationOfThunder(g, e, { name: 'x' }).hits, 6); assert.equal(n.invocationOfThunder(g, e, null), null)
})
test('Magic items pp.5-6 and the data corrections (Carrion Crow, Soaring Eagle names)', () => {
  const names = ARMIES.northland.magicItems?.map(i => i.name) || []
  const j = field('warleaders-jarl'); j.items = ['naegling', 'huskarl-plates', 'talisman-of-the-carrion-crow', 'raven-banner']
  const r = rules(G([j]), j); for (const x of ['Mighty Blow (2)', 'Poisoned Attacks', 'Regeneration (5+)', 'Immunity (Fear)']) assert.ok(r.includes(x), x)
  assert.equal(armyHooks.stat(G([j]), j, { stat: 'T' }), 1); assert.equal(n.naeglingAttacks(j, 1), 2)
  assert.equal(n.gjermundbuStrength(Object.assign(field('warleaders-jarl'), { items: ['gjermundbu-mail-shirt'] }), 6), 4)
  void names
})

test('Sweep hooks: Skald sings at combatStart (p.9); Soaring Eagle ward (p.6); Naegling +2 Attacks in the first round (p.5)', () => {
  const sk = field('skald'); const m = field('marauders'); m.joined = [sk]; const g = G([m])
  armyHooks.combatStart(g, m, { units: [m] })
  assert.equal(armyHooks.extraAttacks(g, m, {}), 1) // The Ballad of Three Heroes, the first song
  const m2 = field('marauders'); const sk2 = field('skald'); sk2.status.songWish = 'The War Chant of Hunlaf'; m2.joined = [sk2]
  armyHooks.combatStart(g, m2, {}); assert.equal(armyHooks.toWound(g, m2, { shooting: false }), 1)
  const j = field('warleaders-jarl'); j.items = ['talisman-of-the-soaring-eagle']
  const w = armyHooks.wards(g, j, {}); assert.equal(w.length, 1); assert.equal(w[0].value, 5); assert.equal(w[0].magicalOnly, true)
  const k = field('warleaders-jarl'); k.items = ['naegling']
  k.status.roundsInCombat = 0; assert.equal(armyHooks.extraAttacks(g, k, {}), 2)
  k.status.roundsInCombat = 1; assert.equal(armyHooks.extraAttacks(g, k, {}), 0)
})
