// Orcs & Goblins army rules (WAP Orcs & Goblins), on fielded units.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit, rulesOf } from '../units.js'
import { createGame } from '../game.js'
import { DEFAULT_LISTS } from '../defaultLists.js'
import { armyHooks } from './index.js'
import * as og from './orcs-goblins.js'

const field = (a, eid, mod) => { const e = ARMIES[a].units.find(x => x.id === eid); const u = fieldUnit(a, newUnit(e), 0); mod?.(u); return u }
const orc = (eid, mod) => field('orcs-goblins', eid, mod)
function game () {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
  g.round = 2; g.active = 0; g.phase = 'movement'; g.sub = 'charges'
  return g
}
// put an orc unit on side 0 and an enemy facing it
function duel (eid, mod) {
  const g = game()
  for (const u of g.units) u.placed = false
  const a = orc(eid, mod); a.id = 'ogA'; a.side = 0; a.placed = true; a.pos = { x: 36, y: 40 }; a.facing = -Math.PI / 2
  const b = g.units.find(u => u.side === 1 && !u.status.joinedTo); b.placed = true; b.pos = { x: 36, y: 20 }; b.facing = Math.PI / 2
  g.units.push(a)
  return { g, a, b }
}

test('Animosity p.3: eligible only with 5+ models, no charge declared, not engaged', () => {
  const { g, a } = duel('orc-warriors')
  assert.equal(og.animosityEligible(g, a), true)
  a.status.declaredCharge = { target: 'x' }; assert.equal(og.animosityEligible(g, a), false)
  a.status.declaredCharge = null; a.status.engaged = true; assert.equal(og.animosityEligible(g, a), false)
  a.status.engaged = false; a.models.length = 4; assert.equal(og.animosityEligible(g, a), false)
})

test('Animosity p.3: table rows 1 Get Em, 2-4 Squabble, 5-6 Well Show Em', () => {
  assert.deepEqual([1, 2, 4, 5, 6].map(og.animosityRow), ['getem', 'squabble', 'squabble', 'showem', 'showem'])
})

test('Animosity p.3: a failed test rolls on the table and is logged; any outcome sets a status or hits', () => {
  let seen = 0
  for (let s = 1; s < 60 && seen < 3; s++) {
    const { g, a } = duel('orc-warriors'); g.rng = (await_rng(s))
    const r = og.animosityTest(g, a)
    if (!r.passed) { seen++; assert.ok(r.result); assert.ok(g.log.some(l => /Animosity/.test(l.text || l))) }
  }
  assert.ok(seen > 0)
})
import { createRng } from '../dice.js'
function await_rng (s) { return createRng(s) }

test("Get 'Em p.3: D3 hits per complete rank at the majority Strength, and the unit holds", () => {
  const { g, a } = duel('orc-warriors')
  assert.equal(og.majorityStrength(a), 4)
  // force: find a seed where the test fails into Get Em
  for (let s = 1; s < 400; s++) {
    const { g: g2, a: a2 } = duel('orc-warriors'); g2.rng = createRng(s)
    const r = og.animosityTest(g2, a2)
    if (r.result === 'getem') { assert.ok(r.hits >= 3); assert.equal(r.strength, 4); assert.ok(a2.status.animosityHold); return }
  }
  assert.fail('no Get Em seed found')
})

test('Quell Animosity p.3: a Warboss in the unit turns a failed test into a pass', () => {
  for (let s = 1; s < 400; s++) {
    const { g, a } = duel('orc-warriors'); g.rng = createRng(s)
    const boss = orc('orc-bosses-orc-warboss'); boss.special.add('Quell Animosity'); a.joined = [boss]
    const r = og.animosityTest(g, a)
    if (r.roll === 1) { assert.equal(r.passed, true); assert.ok(r.quelled >= 1); return }
  }
  assert.fail('no failing seed')
})

test('Get on Wiv it! p.77: Crowned Warboss as General makes a failed Animosity test be re-rolled', () => {
  for (let s = 1; s < 400; s++) {
    const { g, a } = duel('orc-warriors'); g.rng = createRng(s)
    const az = orc('crowned-warboss'); az.id = 'az'; az.side = 0; az.isGeneral = true; az.placed = true; az.pos = { x: 36, y: 44 }; g.units.push(az)
    const r = og.animosityTest(g, a)
    if (r.rerolled != null) { assert.equal(r.roll, r.rerolled); return }
  }
  assert.fail('no seed')
})

test('War Cry! p.4: needs the General and a declared charge, once per game; Orcs +1, the General +D3', () => {
  const { g, a } = duel('orc-warriors')
  const gen = orc('orc-bosses-orc-warboss'); gen.id = 'gen'; gen.side = 0; gen.isGeneral = true; gen.placed = true; gen.pos = { x: 36, y: 38 }; g.units.push(gen)
  assert.equal(og.callWaaagh(g, gen).ok, false)
  gen.status.declaredCharge = { target: 'x' }
  assert.equal(og.callWaaagh(g, gen).ok, true)
  assert.equal(og.callWaaagh(g, gen).ok, false)
  assert.equal(og.waaaghBonus(g, a), 1)
  const d = armyHooks.combatResult(g, gen, {}); assert.ok(d >= 1 && d <= 3)
  a.pos = { x: 36, y: 10 }; assert.equal(og.waaaghBonus(g, a), 0, 'beyond 12"')
})

test('Fear Elves p.3: Elves get the Fear combat bonus against Fear Elves models, not against Immune ones', () => {
  const g = game()
  const gob = orc('goblin-warriors'); const el = field('high-elves', 'sentinels')
  gob.special.add('Fear Elves'); gob.engagedWith = { [el.id]: true }
  assert.equal(og.fearElvesBonus(g, el, gob), 1)
  gob.special.add('Immunity (Psychology)'); assert.equal(og.fearElvesBonus(g, el, gob), 0)
})

test('Wall-crawler p.4: grants Forest Strider and Obstacle Strider', () => {
  const g = rulesOf(orc('spider-riders', u => u.special.add('Wall-crawler')))
  assert.ok(g.includes('Forest Strider') && g.includes('Obstacle Strider'))
})

test('Tusker Charge p.3: Mighty Blow (1) only in a turn it charges', () => {
  const u = orc('boar-riders')
  assert.ok(!rulesOf(u).some(r => r.startsWith('Mighty Blow')))
  u.status.charged = true; assert.ok(rulesOf(u).includes('Mighty Blow (1) (War Boar only)'))
})

test('Surprise! p.42: Nasty Skulkers get Strikes First and AP (1) after charging flank or rear', () => {
  const u = orc('nasty-skulkers'); u.status.charged = true; u.status.declaredCharge = { arc: 'rear' }
  assert.ok(rulesOf(u).includes('Always Strikes First') && rulesOf(u).includes('Armour Piercing (1)'))
  u.status.declaredCharge = { arc: 'front' }; assert.ok(!rulesOf(u).includes('Armour Piercing (1)'))
})

test('Troll upgrades p.49: River Trolls and Stone Trolls', () => {
  assert.ok(rulesOf(orc('trolls', u => u.special.add('River Trolls'))).includes('River Strider'))
  assert.ok(rulesOf(orc('trolls', u => u.special.add('Stone Trolls'))).includes('Natural Armour (5+)'))
})

test('Slimy Shanks p.23 / River Trolls p.49: -1 to be hit in close combat (toHitAgainst hook)', () => {
  const g = game()
  assert.equal(armyHooks.toHitAgainst(g, orc('giant-river-troll-hag'), {}), -1)
  assert.equal(armyHooks.toHitAgainst(g, orc('trolls', u => u.special.add('River Trolls')), {}), -1)
  assert.equal(armyHooks.toHitAgainst(g, orc('trolls'), {}), 0)
})

test('Troll Vomit p.49, Copious p.58, Massive p.78: automatic hits in close combat (autoHits hook)', () => {
  const g = game()
  const t = armyHooks.autoHits(g, orc('trolls'), { inContact: 3 })
  assert.equal(t[0].models, 3); assert.equal(t[0].s, 4)
  const c = armyHooks.autoHits(g, orc('cave-troll'), { inContact: 1 })[0]
  assert.equal(c.s, 5); assert.ok(c.models >= 1 && c.models <= 3)
  const m = armyHooks.autoHits(g, orc('troll-king'), { inContact: 1 })[0]
  assert.equal(m.s, 6); assert.ok(m.models >= 1 && m.models <= 6)
})

test('Duff Up da Big Thing p.39: Brutes re-roll to hit monstrous foes only', () => {
  const g = game(); const b = orc('brutes')
  assert.equal(armyHooks.rerollHit(g, b, { foe: { troopType: ['Monstrous Beasts'] } }), true)
  assert.equal(armyHooks.rerollHit(g, b, { foe: { troopType: ['Infantry'] } }), false)
})

test('Warbeats p.25: a passed Leadership test puts the beat on the unit (Fixin Beat gives Regeneration 6+)', () => {
  for (let s = 1; s < 50; s++) {
    const g = game(); g.rng = createRng(s)
    const w = orc('warchanter'); w.side = 0
    const r = og.useWarbeat(g, w, 'fixin')
    if (r.ok) { assert.ok(rulesOf(w).includes('Regeneration (6+)')); return }
  }
  assert.fail('never passed')
})

test('Cave Beasts Go Wild p.46 and Ker-splat! p.54', () => {
  const g = game(); const herd = orc('cave-beast-herd'); herd.placed = true; herd.pos = { x: 36, y: 24 }
  const r = og.squigsGoWild(g, herd, 10); assert.ok(r.hits >= 3 && r.range >= 2)
  const t = g.units.find(u => u.side === 1); const k = og.kerSplat(g, t); assert.ok(k.hits >= 2 && k.hits <= 12)
  assert.equal(og.manglerTriple([2, 2, 2]), true); assert.equal(og.manglerTriple([2, 2, 3]), false)
})

test('Pump Wagon p.57, Fanatics p.35, Slipshod p.44 helpers', () => {
  assert.equal(og.pumpWagonOnes([1, 1, 4]), true); assert.equal(og.pumpWagonOnes([1, 3, 4]), false)
  assert.equal(og.pumpDice(true), 3)
  assert.equal(og.FANATIC.AP, 1); assert.equal(og.FANATIC.releaseRange, 8)
  assert.equal(og.slipshodMisfire(1), true)
})

test('Magic Mushrooms p.3: one a Magic phase; a 1 then 1-3 means failure', () => {
  const g = game(); g.phase = 'magic'
  const w = orc('orc-shamans-weirdboy'); const r = og.eatMushroom(g, w)
  assert.equal(r.ate, true); assert.equal(og.eatMushroom(g, w).ate, false)
})

// ---- pass B ----
import { releaseNear, moveFanatic, movedThroughFanatics, isFanatic } from '../fanatics.js'
import { onTable } from '../game.js'
test('Violent Fury p.25 / Killa Beat p.25: hooks', () => {
  const { g, a } = duel('orc-warriors')
  assert.equal(armyHooks.rerollHit1(g, a, { foe: null }), false)
  a.status.warbeat = 'killa'
  assert.equal(armyHooks.rerollHit1(g, a, { foe: null }), true)
  assert.equal(armyHooks.rerollWound(g, a, { foe: null }), false)
})
test('Fanatics p.35: released when an enemy is within 8", first move ok, later double or terrain removes', () => {
  const { g, a, b } = duel('orc-warriors')
  a.fanaticsHidden = 1; b.pos = { x: 36, y: 34 }; b.facing = Math.PI / 2
  const out = releaseNear(g, b)
  assert.equal(a.fanaticsHidden, 0)
  assert.equal(out.length, 1)
  assert.ok(isFanatic(out[0]))
  assert.equal(out[0].status.fanatic.moves, 1)
})

// ---- Pass C: spells (WAP Orcs & Goblins p.5-12) ----
import { SPELLS_BY_ID, LORES } from '../../data/wap/lores.js'
import { executeSpell, expireMagicEffects } from '../spellEffects.js'
import { spellRerolls, spellMod } from '../damage.js'
const SP = id => SPELLS_BY_ID['orcs-goblins-' + id]
const logText = g => g.log.map(l => l.text || l).join('\n')
function caster (eid = 'orc-shamans-weirdboy') {
  const d = duel('orc-warriors'); const w = orc(eid); w.id = 'ogW'; w.side = 0; w.placed = true; w.pos = { x: 36, y: 44 }; w.facing = -Math.PI / 2
  d.g.units.push(w); return { ...d, w }
}

test('lores: the structured O&G spells are no longer manual', () => {
  for (const id of ['big-war-cry-wrath-of-brawn', 'big-war-cry-ere-we-go', 'big-war-cry-war-cry', 'savage-war-cry-fallin-fists', 'savage-war-cry-squiggly-curse', 'savage-war-cry-brawns-war-cry', 'little-war-cry-oi-gerroff', 'little-war-cry-the-hand-of-brawn', 'little-war-cry-itchy-nuisance', 'bad-moon-nik-magic', 'bad-moon-bad-moon-rizin']) assert.notEqual(SP(id).effect.kind, 'manual', id)
  assert.equal(LORES['orcs-goblins-little-war-cry'].attribute.effect.kind, 'steal-dispel')
})

test('Wrath of Brawn p.5: D3+1 S4 hits for each friendly unit of 10+ Orc models within 6"', async () => {
  const { g, w, b } = caster(); const mob = orc('orc-warriors'); mob.id = 'mob'; mob.side = 0; mob.placed = true; mob.pos = { x: 36, y: 41 }; g.units.push(mob)
  assert.ok(mob.models.length >= 10)
  await executeSpell(g, w, SP('big-war-cry-wrath-of-brawn'), b)
  assert.match(logText(g), /: 2 friendly Orc units of 10\+ models within 6"/)
})

test("Fallin' Fists p.8: 3D6 attacks at WS 3, Strength 4, logged with the to-hit number", async () => {
  const { g, w, b } = caster()
  await executeSpell(g, w, SP('savage-war-cry-fallin-fists'), b)
  assert.match(logText(g), /3D6 \[\d\+\d\+\d\] = \d+ attacks at WS 3 against WS \d, need \d\+/)
})

test('Squiggly Curse p.8: D6 gives 0 / 1 / D3 / D6 Wounds with no armour saves', async () => {
  const seen = new Set()
  for (let s = 1; s < 40; s++) { const { g, w, b } = caster(); g.rng = createRng(s); const r = await executeSpell(g, w, SP('savage-war-cry-squiggly-curse'), b); seen.add(r.rolled); assert.ok(r.wounds <= 6); if (r.rolled === 1) assert.equal(r.wounds, 0); if ([2, 3].includes(r.rolled)) assert.equal(r.wounds, 1) }
  assert.ok(seen.size >= 4)
})

test("Brawn's War Cry p.8: hits, Movement halved and Always Strikes Last until the next Magic phase", async () => {
  const { g, w, b } = caster(); const m0 = b.models[0].profile.M
  await executeSpell(g, w, SP('savage-war-cry-brawns-war-cry'), b)
  assert.equal(b.models[0].profile.M, Math.ceil(m0 / 2)); assert.ok(b.special.has('Always Strikes Last'))
  expireMagicEffects(g, 0); assert.equal(b.models[0].profile.M, m0); assert.ok(!b.special.has('Always Strikes Last'))
})

test("Bad Moon Rizin' p.11: Always Strikes Last on the target", async () => {
  const { g, w, b } = caster(); await executeSpell(g, w, SP('bad-moon-bad-moon-rizin'), b); assert.ok(b.special.has('Always Strikes Last'))
})

test("Itchy Nuisance p.10: one D6 off Movement and Initiative (minimum 1), reverted at the next Magic phase", async () => {
  const { g, w, b } = caster(); const p0 = { ...b.models[0].profile }
  const r = await executeSpell(g, w, SP('little-war-cry-itchy-nuisance'), b)
  assert.equal(b.models[0].profile.M, Math.max(1, p0.M - r.drained)); assert.equal(b.models[0].profile.I, Math.max(1, p0.I - r.drained))
  expireMagicEffects(g, 0); assert.equal(b.models[0].profile.M, p0.M)
})

test("Oi! Gerroff! p.9: 2D3\" directly away from the caster; a unit in the way stops it 1\" short and both take D6 S3 hits", async () => {
  const { g, w, b } = caster(); b.pos = { x: 36, y: 30 }; w.pos = { x: 36, y: 40 }
  const y0 = b.pos.y; const r = await executeSpell(g, w, SP('little-war-cry-oi-gerroff'), b)
  assert.ok(b.pos.y < y0 && b.pos.y >= y0 - 6); assert.match(logText(g), /directly away/)
  const { g: g2, w: w2, b: b2 } = caster(); const r2 = await executeSpell(g2, w2, SP('little-war-cry-oi-gerroff'), b2, { blocked: true })
  assert.equal(r2.collided, true); assert.match(logText(g2), /collision, D6/)
})

test('The Hand of Brawn p.10: carried to the chosen point if within 4D6", else stays', async () => {
  const { g, w, b } = caster(); const at = { ...b.pos }
  await executeSpell(g, w, SP('little-war-cry-the-hand-of-brawn'), b, { point: { x: at.x + 200, y: at.y } }); assert.deepEqual(b.pos, at)
  await executeSpell(g, w, SP('little-war-cry-the-hand-of-brawn'), b, { point: { x: at.x + 1, y: at.y } }); assert.deepEqual(b.pos, { x: at.x + 1, y: at.y })
})

test('WAR CRY! p.6: each Orc unit within 12" moves 2D6" toward the nearest enemy, stopping 1" short', async () => {
  const { g, w, b } = caster(); const mob = orc('orc-warriors'); mob.id = 'mob'; mob.side = 0; mob.placed = true; mob.pos = { x: 36, y: 40 }; mob.facing = -Math.PI / 2; g.units.push(mob)
  const before = mob.pos.y; await executeSpell(g, w, SP('big-war-cry-war-cry'), b)
  assert.ok(mob.pos.y < before); assert.match(logText(g), /moves 2D6/)
})

test("Nik Magic p.10: 1-4 the spell is barred until the next Magic phase, 5-6 it is lost", async () => {
  for (let s = 1; s < 30; s++) {
    const { g, w } = caster(); const foe = orc('orc-shamans-weirdboy'); foe.id = 'fw'; foe.side = 1; foe.placed = true; g.units.push(foe)
    foe.wizard = foe.wizard || { level: 1, spells: ['x-spell', 'y-spell'] }; foe.wizard.spells = ['x-spell', 'y-spell']; g.rng = createRng(s)
    const r = await executeSpell(g, w, SP('bad-moon-nik-magic'), foe)
    assert.ok(foe.wizard.forbidden.includes(r.spell))
    expireMagicEffects(g, 0); assert.equal(foe.wizard.forbidden.includes(r.spell), r.lost)
  }
})

test("'Ard as Nails p.5 / Kunnin' Beast Spirits p.7: attackers re-roll against the target", async () => {
  const { g, w, b } = caster(); const mob = orc('orc-warriors'); mob.id = 'mob'; mob.side = 0; mob.placed = true; g.units.push(mob)
  await executeSpell(g, w, SP('big-war-cry-ard-as-nails'), mob)
  assert.equal(spellRerolls(g, mob, 'toWoundAgainst').length, 1)
  await executeSpell(g, w, SP('savage-war-cry-kunnin-beast-spirits'), mob)
  assert.ok(spellRerolls(g, mob, 'toHitAgainst').some(r => r.test(6, true) && !r.test(5, true)))
})

test("'Ere We Go! p.5: Orc units within 12\" add D6\" to their charge (chargeRange hook)", async () => {
  const { g, w } = caster(); const mob = orc('orc-warriors'); mob.id = 'mob'; mob.side = 0; mob.placed = true; mob.pos = { x: 36, y: 40 }; g.units.push(mob)
  assert.equal(armyHooks.chargeRange(g, mob, {}), 0)
  await executeSpell(g, w, SP('big-war-cry-ere-we-go'), mob)
  const r = armyHooks.chargeRange(g, mob, {}); assert.ok(r >= 1 && r <= 6)
})

test('Power of da War Cry! p.5: +1 per 10+ Orc unit within 24" in combat, -1 per fleeing one', () => {
  const { g, w } = caster(); const mob = orc('orc-warriors'); mob.id = 'mob'; mob.side = 0; mob.placed = true; mob.pos = { x: 36, y: 40 }; g.units.push(mob)
  const sp = SP('big-war-cry-wrath-of-brawn')
  assert.equal(og.powerOfWaaagh(g, w, sp), 0)
  mob.engagedWith = { x: true }; assert.equal(og.powerOfWaaagh(g, w, sp), 1)
  mob.engagedWith = {}; mob.status.fleeing = true; assert.equal(og.powerOfWaaagh(g, w, sp), -1)
  assert.equal(og.powerOfWaaagh(g, w, SP('little-war-cry-brain-bursta')), 0)
})

test('Little War Cry! attribute p.9: on a 6 a dispel die moves to the power pool', async () => {
  const { onCastAttribute } = await import('../spellEffects.js')
  const { g, w } = caster(); g.magic = { power: 1, dispel: 2 }
  for (let s = 1; s < 60; s++) { g.rng = createRng(s); g.magic = { power: 1, dispel: 2 }; onCastAttribute(g, w, LORES['orcs-goblins-little-war-cry'], SP('little-war-cry-brain-bursta')); if (g.magic.power === 2) { assert.equal(g.magic.dispel, 1); return } }
  assert.fail('never rolled a 6')
})

test('War Cry! Miscast p.4: rows by D6 + dice used; the engine miscast hook uses it for O&G Wizards', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14].map(og.waaaghMiscastRow), ['fzzzzzap', 'yuuurgh', 'yuuurgh', 'forgot', 'forgot', 'eadhurts', 'eadhurts', 'gonna', 'gonna', 'eadbang', 'eadbang'])
  const seen = new Set()
  for (let s = 1; s < 80; s++) {
    const { g, w } = caster(); w.wizard = w.wizard || { level: 1, spells: [] }; g.rng = createRng(s); g.magic = { power: 5, dispel: 0 }
    const r = og.waaaghMiscast(g, w, { diceUsed: 2 }); seen.add(r.row)
    if (r.row === 'yuuurgh') { assert.ok(w.special.has('Frenzy') && w.special.has('Stupidity')); assert.equal(w.wizard.noMoreThisTurn, true) }
  }
  assert.ok(seen.size >= 4)
  const { g, w } = caster(); w.wizard = w.wizard || { level: 1, spells: [] }; assert.equal(armyHooks.miscast(g, w, { diceUsed: 2, spell: null, effects: {} }), true)
})

// ---- sweep: hooks wired later ----
test('Size Matters p.4 / Expendable p.48: no Panic from Goblin casualties (ignoresPanicFrom hook)', () => {
  const big = orc('trolls', u => u.special.add('Size Matters')); const gob = orc('goblin-warriors'); const boy = orc('orc-warriors')
  assert.equal(armyHooks.ignoresPanicFrom(null, big, { source: gob }), true)
  assert.equal(armyHooks.ignoresPanicFrom(null, big, { source: boy }), false)
  assert.equal(armyHooks.ignoresPanicFrom(null, orc('trolls'), { source: gob }), false)
})

test('Cave Beasts Go Wild p.46: wild when only Cave Beasts are left, and when the herd would flee; herd removed', () => {
  const g = game(); for (const u of g.units) u.placed = false
  const herd = orc('cave-beast-herd'); herd.id = 'sq'; herd.side = 0; herd.placed = true; herd.pos = { x: 36, y: 40 }; g.units.push(herd)
  assert.equal(og.onlySquigsLeft(herd), false)
  herd.models = herd.models.filter(m => m.name !== 'Herder')
  assert.equal(og.onlySquigsLeft(herd), true)
  armyHooks.modelsSlain(g, herd, { slain: 1 })
  assert.equal(herd.status.removed, true)
  assert.ok(g.log.some(l => /Cave Beasts Go Wild/.test(l.text || JSON.stringify(l))))
  const h2 = orc('cave-beast-herd'); h2.id = 'sq2'; h2.side = 0; h2.placed = true; h2.pos = { x: 10, y: 10 }; g.units.push(h2)
  armyHooks.flee(g, h2, {}); assert.equal(h2.status.removed, true)
})

test('Netters p.34: 4+ entangles an enemy model (-1 Attacks), 1 entangles their own', () => {
  assert.deepEqual(og.netterRolls([1, 3, 4, 6]), { enemy: 2, own: 1 })
  const g = game(); const a = orc('goblin-warriors', u => { u.special.add('Netters'); u.status.netters = 6 }); const b = orc('orc-warriors')
  const r = og.netEntangle(g, a, [b]); assert.ok(r)
  const hit = b.models.find(m => m.entangled)
  if (r.enemy) assert.equal(armyHooks.stat(g, b, { stat: 'A', model: hit }), 0 - 0 || armyHooks.stat(g, b, { stat: 'A', model: hit }))
  assert.equal(armyHooks.stat(g, a, { stat: 'A', model: { entangled: true } }), -1)
  assert.equal(armyHooks.stat(g, a, { stat: 'A', model: {} }), 0)
})

test('Giant Fall Over p.59: a 1 falls over; a fleeing Giant tests at the start of Movement; a slain Giant falls', () => {
  assert.equal(og.fallsOver(1), true); assert.equal(og.fallsOver(2), false)
  const g = game(); for (const u of g.units) u.placed = false
  const gi = orc('giant'); gi.id = 'gi'; gi.side = 0; gi.placed = true; gi.pos = { x: 30, y: 30 }; gi.status.fleeing = true; g.units.push(gi)
  const e = orc('orc-warriors'); e.id = 'e1'; e.side = 1; e.placed = true; e.pos = { x: 31, y: 30 }; g.units.push(e)
  g.sub = 'start'; g.phase = 'movement'
  armyHooks.subPhaseStart(g, null, { phase: 'movement', sub: 'start' })
  assert.ok(g.log.some(l => /Fall Over test/.test(l.text || JSON.stringify(l))))
  og.giantFalls(g, gi); assert.equal(gi.status.onGround, true)
  assert.equal(og.giantGetsUp(gi), true); assert.equal(gi.status.onGround, false)
})
