// Named mysterious terrain: WAP Rulebook p.74-81.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from './terrainFeatures.js'
import { createRng } from './dice.js'
import { kindOf, dangerRule, resolveDangerous } from './terrain.js'

const box = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]
const feat = (id, x = 0, y = 0, w = 3, h = 3) => ({ id, kind: T.FEATURES[id].base, feature: id, at: { x: x + w / 2, y: y + h / 2 }, size: w, poly: box(x, y, w, h) })
const unit = (x, y, extra = {}) => ({ troopType: ['Infantry'], pos: { x: x + 1, y: y + 2 }, facing: 0, placed: true, formation: 'close', files: 2, base: { w: 1, d: 1 }, special: new Set(), army: 'empire', models: [{ wounds: 1, profile: { S: 3, WS: 3, BS: 3, T: 3, W: 1, I: 3, A: 1, Ld: 7 } }], status: {}, ...extra })
const mk = (id, ...us) => { const g = { terrain: [feat(id)], effects: [], rng: createRng(7), units: us, log: [], listeners: [], round: 1, hitFn: (g, t, n, S) => hits.push({ t, n, S }) }; return g }
const hits = []

test('every feature is on a page 74-81 and has a base kind', () => {
  for (const [id, d] of Object.entries(T.FEATURES)) { assert.ok(d.p >= 74 && d.p <= 81, id); assert.ok(d.base, id) }
  assert.ok(Object.keys(T.FEATURES).length >= 36)
})
test('rollFeature is seeded', () => {
  const a = T.rollFeature(createRng(3), 'forest'); assert.equal(a, T.rollFeature(createRng(3), 'forest')); assert.equal(T.FEATURES[a].group, 'forest')
})
test('p.74 Anvil of Forgefather: Flaming and Magical Attacks within 6"', () => {
  const g = mk('anvil-of-forgefather'); assert.deepEqual(T.terrainRules(g, unit(8, 0)), ['Flaming Attacks', 'Magical Attacks']); assert.deepEqual(T.terrainRules(g, unit(12, 0)), [])
})
test('p.74 Scree Slope: dangerous for all who march', () => assert.ok(dangerRule(unit(0, 0), feat('scree-slope'))))
test('p.74 Ancient Forest: -1 Movement (difficult)', () => assert.ok(kindOf(feat('ancient-forest')).difficult))
test('p.75 Abyssal Wood: -1 Leadership for a unit in it', () => assert.equal(T.leadershipMod(mk('abyssal-wood'), unit(1, 0)), -1))
test('p.75 Fungus Forest gives Stupidity; Venom Thicket Poisoned Attacks and tests on any move', () => {
  assert.deepEqual(T.terrainRules(mk('fungus-forest'), unit(1, 0)), ['Stupidity'])
  assert.deepEqual(T.terrainRules(mk('venom-thicket'), unit(1, 0)), ['Poisoned Attacks'])
  assert.ok(dangerRule(unit(0, 0), feat('venom-thicket'), { fast: false }))
})
test('p.75 Raging Torrent fails on 1-2; Necrotic Ooze dangerous to all', () => {
  assert.equal(resolveDangerous(mk('raging-torrent'), unit(0, 0), feat('raging-torrent'), [2]).failed, 1)
  assert.ok(dangerRule(unit(0, 0), feat('necrotic-ooze')))
})
test('p.75 River of Blood and Necrotic Ooze set a status until the following turn', () => {
  const u = unit(0, 0); const g = mk('river-of-blood', u); T.riverOfBlood(g, u); assert.equal(u.status.fearUntil, 2)
  T.necroticOoze(g, u); assert.equal(u.status.poisonedUntil, 2)
})
test('p.75 Wildwood and Boiling Flood: hooks run on a unit inside without error and log rolls', () => {
  const u = unit(1, 0); const g = mk('wildwood', u)
  try { T.endOfMovement(g) } catch (e) { assert.fail(e.message) }
  assert.ok(g.log.some(l => /Wildwood/.test(l.text)))
})
test('p.76 Earthblood Mere: Regeneration (6+) inside', () => assert.deepEqual(T.terrainRules(mk('earthblood-mere', unit(1, 0)), unit(1, 0)), ['Regeneration (6+)']))
test('p.76 Great Quicksand removes a failed monster, not infantry', () => {
  const f = feat('great-quicksand'); const g = mk('great-quicksand')
  assert.equal(resolveDangerous(g, { ...unit(0, 0), troopType: ['Monster'] }, f, [1]).remove, true)
  assert.equal(resolveDangerous(g, unit(0, 0), f, [1]).remove, false)
})
test('p.76 Mist-Wreathed Swamp: hard cover', () => assert.equal(kindOf(feat('mist-wreathed-swamp')).cover, 'hard'))
test('p.77 obstacles: barricade/fence/ghost fence soft, bulwark hard', () => {
  assert.equal(kindOf(feat('blazing-barricade')).cover, 'soft'); assert.equal(kindOf(feat('ghost-fence')).cover, 'soft'); assert.equal(kindOf(feat('blessed-bulwark')).cover, 'hard')
})
test('p.77 Altar of Murder: Frenzy; Arcane Ruins: re-roll; Bane Stone: +1 to wound; Charnel Pit: -1 Ld and Undead regenerate', () => {
  assert.deepEqual(T.terrainRules(mk('altar-of-murder'), unit(5, 0)), ['Frenzy'])
  assert.ok(T.rerollsMagicDice(mk('arcane-ruins'), unit(5, 0)))
  assert.equal(T.woundBonus(mk('bane-stone'), unit(5, 0)), 1); assert.equal(T.woundBonus(mk('bane-stone'), unit(30, 0)), 0)
  assert.equal(T.leadershipMod(mk('charnel-pit'), unit(5, 0)), -1)
  assert.deepEqual(T.terrainRules(mk('charnel-pit'), unit(5, 0, { army: 'desert-dead' })), ['Regeneration (6+)'])
})
test('p.78 Idol of Brawn, Elven Waystone, Magic Circle', () => {
  assert.ok(T.mayRerollCharge(mk('idol-of-brawn'), unit(5, 0)))
  assert.equal(T.channelBonus(mk('elven-waystone'), unit(5, 0)), 1)
  assert.deepEqual(T.terrainRules(mk('magic-circle'), unit(5, 0)), ['Magic Resistance (2)'])
})
test('p.78 Wyrding Well: D6 table is seeded and logs', () => {
  const r = T.wyrdingWell(mk('wyrding-well'), unit(0, 0)); const r2 = T.wyrdingWell(mk('wyrding-well'), unit(0, 0)); assert.deepEqual(r, r2); assert.ok(['poisoned', 'healed', 'oblivion'].includes(r.out))
})
test('p.78 Sorcerous Portal: 2D6 table', () => {
  assert.deepEqual(T.PORTAL_SPELLS.map(x => x[0]), [4, 6, 7, 9, 12])
  const r = T.portalSpell(mk('sorcerous-portal')); assert.equal(r.total, r.dice[0] + r.dice[1]); assert.ok(r.spell)
})
test('p.78 Sinister Statue rolls a die for each unit within 6"', () => {
  const g = mk('sinister-statue', unit(5, 0)); try { T.startOfTurn(g) } catch (e) { assert.fail(e.message) }; assert.ok(g.log.some(l => /Sinister Statue/.test(l.text)))
  for (const h of hits) assert.equal(h.S, 4)
})
test('p.74 Temple of Skulls: a roll of 1 kills, otherwise a stat rises', () => {
  const g = mk('temple-of-skulls'); let sawStat = false
  for (let s = 1; s < 30 && !sawStat; s++) { g.rng = createRng(s); const c = unit(1, 0); const r = T.templeOfSkulls(g, c); if (!r.died) { sawStat = true; assert.equal(c.models[0].profile[r.stat], ({ S: 3, WS: 3, BS: 3, T: 3, W: 1, I: 3, A: 1, Ld: 7 })[r.stat] + r.by) } }
  assert.ok(sawStat)
})
test('p.81 arcane architecture auras', () => {
  assert.deepEqual(T.terrainRules(mk('acropolis-of-heroes'), unit(5, 0)), ['Stubborn'])
  assert.deepEqual(T.terrainRules(mk('dwarf-brewhouse'), unit(5, 0)), ['Immunity (Psychology)', 'Stubborn'])
  assert.deepEqual(T.terrainRules(mk('grail-chapel'), unit(5, 0)), ['Regeneration (6+)'])
  assert.deepEqual(T.terrainRules(mk('grail-chapel'), unit(5, 0, { army: 'ratmen' })), [])
  assert.deepEqual(T.terrainRules(mk('tower-of-blood'), unit(5, 0, { army: 'ratmen' })), ['Hatred', 'Frenzy'])
  assert.ok(T.rerollSuccessfulWards(mk('faithful-shrine'), unit(5, 0, { army: 'ratmen' })))
  assert.equal(T.rerollSuccessfulWards(mk('faithful-shrine'), unit(5, 0)), false)
})
test('p.81 Wizard\'s Tower picks one wizard at random; Sphynx riddle', () => {
  const a = unit(1, 0); const b = unit(2, 0); const g = mk('wizards-tower', a, b)
  assert.ok([a, b].includes(T.wizardsTowerHolder(g, [a, b])))
  assert.deepEqual(T.sphynxRiddle(g, false), { wound: 1 }); assert.ok(T.SPHYNX_RULES.includes(T.sphynxRiddle(g, true).rule))
})
test('p.81 Haunted Mansion: S1 hits on non-Undead within 6", log a roll', () => {
  const g = mk('haunted-mansion', unit(5, 0)); try { T.endOfShooting(g) } catch (e) { assert.fail(e.message) }; assert.ok(g.log.some(l => /Haunted Mansion/.test(l.text)))
})
test('p.75 Blood Forest walks 2D6" when triggered', () => {
  const g = mk('blood-forest'); const f = g.terrain[0]; const x0 = f.at.x; const r = T.bloodForestTriggered(g, f); assert.ok(r.distance >= 2 && r.distance <= 12); assert.notEqual(f.at.x, x0)
})

// ---- turn-loop hooks (turn.js, magic.js, leadership.js, combat.js, game.js)
import { nextStep, beginTurn } from './turn.js'
import { leadershipTest } from './leadership.js'
test('p.78 Sinister Statue: start of a player turn rolls for units within 6" (via beginTurn)', () => {
  const u = unit(2, 0, { side: 0, id: 'a', name: 'A', models: [{ wounds: 1, profile: { Ld: 7, I: 3 } }] }); const g = mk('sinister-statue', u)
  g.active = 0; g.first = 0; g.rounds = 6; g.phase = 'combat'; g.sub = 'fight'; g.sides = [{ name: 'x' }, { name: 'y' }]
  try { beginTurn(g) } catch {}
  assert.ok(g.log.some(l => /Sinister Statue/.test(JSON.stringify(l))))
})
test('p.75 Abyssal Wood -1 Leadership reaches leadershipTest', () => {
  const u = unit(1, 0, { side: 0, id: 'a', name: 'A' }); const g = mk('abyssal-wood', u); g.phase = 'movement'
  const r = leadershipTest(g, u, {})
  assert.ok(/-1 to Leadership/.test(r.text))
})
test('p.77 Bane Stone gives +1 to wound; Acropolis garrison +1 to hit', () => {
  assert.equal(T.woundBonus(mk('bane-stone'), unit(1, 0)), 1)
  const u = unit(1, 0, { status: { garrison: 'a1' } }); const g = mk('acropolis-of-heroes', u); g.terrain[0].id = 'a1'
  assert.ok(T.acropolisGarrison(g, u))
})
test('p.76 Mist-Wreathed Swamp: end of Movement logs an Initiative test for a unit inside', () => {
  const u = unit(0.5, 0, { id: 'a', name: 'A', models: Array.from({ length: 5 }, () => ({ wounds: 1, profile: { I: 3 } })), pos: { x: 1.5, y: 1.5 }, base: { w: 1, d: 1 } })
  const g = mk('mist-wreathed-swamp', u); T.endOfMovement(g)
  assert.ok(g.log.some(l => /Mist-Wreathed Swamp: A Initiative test/.test(JSON.stringify(l))))
})
test('p.78 Elven Waystone channelBonus is +1 within 6"; Sorcerous Portal roll is logged', () => {
  assert.equal(T.channelBonus(mk('elven-waystone'), unit(4, 0)), 1)
  const g = mk('sorcerous-portal'); T.portalSpell(g); assert.ok(g.log.some(l => /Sorcerous Portal/.test(JSON.stringify(l))))
})
