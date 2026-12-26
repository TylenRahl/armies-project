// Terrain classes: WAP Rulebook p.73-81.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TERRAIN_KINDS, kindOf, dangerRule, resolveDangerous, losOfFeature, chordIn, terrainBlocks, noRankBonus, noMarchHere, inDifficult, terrainCover, defendedObstacle, dangerousHere } from './terrain.js'
import { createRng } from './dice.js'
import { losValue, LOS_VALUE } from './troops.js'

const box = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]
const feat = (kind, x, y, w, h, extra = {}) => ({ id: 'f', kind, at: { x: x + w / 2, y: y + h / 2 }, size: w, poly: box(x, y, w, h), ...extra })
const unit = (type, x, y, extra = {}) => ({ troopType: [type], pos: { x: x + 1, y: y + 2 }, facing: 0, placed: true, formation: 'close', files: 2, base: { w: 1, d: 1 }, special: new Set(), models: [{ wounds: 1, profile: {} }, { wounds: 1, profile: {} }], status: {}, ...extra })
const game = terrain => ({ terrain, effects: [], rng: createRng(1), units: [], log: [], listeners: [] })

test('p.73 impassable terrain: LoS 5, cannot be entered, may be fled through with a test', () => {
  assert.equal(TERRAIN_KINDS.rocks.los, 5)
  assert.ok(TERRAIN_KINDS.rocks.impassable)
  const f = feat('rocks', 0, 0, 3, 3)
  assert.equal(dangerRule(unit('Infantry', 0, 0), f), null)
  assert.ok(dangerRule(unit('Infantry', 0, 0), f, { fleeing: true }))
})
test('p.73 dangerous terrain: a 1 fails; mounted models treat all but open ground (and hills) as dangerous', () => {
  const wood = feat('wood', 0, 0, 3, 3); const hill = feat('hill', 0, 0, 3, 3)
  assert.equal(dangerRule(unit('Infantry', 0, 0), wood), null)
  assert.ok(dangerRule(unit('Cavalry', 0, 0), wood))
  assert.equal(dangerRule(unit('Cavalry', 0, 0), hill), null)
  const g = game([])
  assert.deepEqual(resolveDangerous(g, unit('Cavalry', 0, 0), wood, [1, 2, 6]).wounds, [1])
})
test('p.74 a chariot or shrine that fails loses D6 wounds', () => {
  const g = game([]); const wood = feat('wood', 0, 0, 3, 3)
  const r = resolveDangerous(g, unit('Chariots', 0, 0), wood, [1])
  assert.equal(r.failed, 1); assert.ok(r.wounds[0] >= 1 && r.wounds[0] <= 6)
  assert.equal(dangerRule(unit('Shrines', 0, 0), wood).dice, 'D6')
})
test('p.74 hills: open ground, LoS 2 per level', () => {
  assert.equal(dangerRule(unit('Infantry', 0, 0), feat('hill', 0, 0, 3, 3)), null)
  assert.equal(losOfFeature(feat('hill', 0, 0, 3, 3, { levels: 2 })), 4)
})
test('p.74 forests: more than 5" of forest blocks sight, less does not; soft cover; no rank bonus; Fly tests', () => {
  const big = feat('wood', 0, 0, 8, 4); const small = feat('wood', 0, 0, 4, 4)
  assert.ok(chordIn({ x: -1, y: 2 }, { x: 9, y: 2 }, big) > 5)
  assert.ok(terrainBlocks(game([big]), { x: -1, y: 2 }, { x: 9, y: 2 }, unit('Infantry', 0, 0), unit('Infantry', 0, 0)))
  assert.equal(terrainBlocks(game([small]), { x: -1, y: 2 }, { x: 5, y: 2 }, unit('Infantry', 0, 0), unit('Infantry', 0, 0)), null)
  const shooter = unit('Infantry', 20, 0); const inWood = unit('Infantry', 1, 1)
  assert.equal(terrainCover(game([big]), shooter, inWood), -1)
  assert.equal(noRankBonus(game([big]), inWood), true)
  assert.ok(dangerRule(unit('Infantry', 0, 0), big, { flying: true }))
  assert.equal(inDifficult(game([big]), inWood), false)
})
test('p.75 rivers: no rank bonus even partly in, no marching, open for sight', () => {
  const r = feat('stream', 0, 0, 3, 3)
  assert.equal(noRankBonus(game([r]), unit('Infantry', 2.5, 1)), true)
  assert.equal(noMarchHere(game([r]), unit('Infantry', 1, 1)).length, 1)
  assert.equal(terrainBlocks(game([r]), { x: -1, y: 1 }, { x: 9, y: 1 }, unit('Infantry', 0, 0), unit('Infantry', 0, 0)), null)
})
test('p.76 marshland: -1 Movement, dangerous for all but skirmishers, mounted fail on 1-2', () => {
  const m = feat('marsh', 0, 0, 3, 3)
  assert.equal(inDifficult(game([m]), unit('Infantry', 1, 1)), true)
  assert.ok(dangerRule(unit('Infantry', 0, 0), m))
  assert.equal(dangerRule(unit('Infantry', 0, 0, { formation: 'skirmish' }), m), null)
  assert.equal(dangerRule(unit('Cavalry', 0, 0), m).failOn, 2)
  assert.equal(dangerRule(unit('Infantry', 0, 0), m).failOn, 1)
})
test('p.76 obstacles: LoS 0, not difficult, mounted test, cover by type, defended obstacle', () => {
  const w = feat('wall', 0, 0, 6, 0.5)
  assert.equal(TERRAIN_KINDS.wall.los, 0); assert.ok(!TERRAIN_KINDS.wall.difficult)
  assert.ok(dangerRule(unit('Chariots', 0, 0), w)); assert.equal(dangerRule(unit('Infantry', 0, 0), w), null)
  const t = unit('Infantry', 1, -1.8); const shooter = unit('Infantry', 1, 20)
  assert.equal(terrainCover(game([w]), shooter, t), -2)
  assert.equal(terrainCover(game([feat('fence', 0, 0, 6, 0.5)]), shooter, t), -1)
  assert.ok(defendedObstacle(game([w]), t))
  assert.equal(defendedObstacle(game([w]), unit('Infantry', 1, 10)), null)
})
test('p.77-81 monuments and arcane architecture: impassable, LoS 5', () => {
  assert.ok(kindOf({ kind: 'monument' }).impassable); assert.equal(kindOf({ kind: 'arcane' }).los, 5)
})
test('p.51-55 Line of Sight values by troop type; Large Target (X) replaces it (p.27)', () => {
  assert.deepEqual([LOS_VALUE.Infantry, LOS_VALUE.Cavalry, LOS_VALUE['Monstrous Cavalry'], LOS_VALUE.Swarms, LOS_VALUE.Monsters, LOS_VALUE['War Machines']], [1, 2, 3, 0, 5, 1])
  assert.equal(losValue(unit('Infantry', 0, 0)), 1)
})
test('dangerous tests take the dice from the seeded source: the same seed gives the same dice', () => {
  const a = resolveDangerous(game([]), unit('Chariots', 0, 0), feat('wood', 0, 0, 1, 1), [1]).wounds
  const b = resolveDangerous(game([]), unit('Chariots', 0, 0), feat('wood', 0, 0, 1, 1), [1]).wounds
  assert.deepEqual(a, b)
})
