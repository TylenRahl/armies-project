// Batch 3: the Steam Tank, War Wagon, War Altar of Sigmar, Helstorm Rocket Battery, Doom Diver, Breath Weapons,
// Pigeon Bombs, Troll Vomit, Mercenaries and Hans von Löwenhacke.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './testLists.js'
import { createGame, firstTurnWinner, strategist } from './game.js'
import { fieldUnit, hasRule } from './units.js'
import { unitByNames } from './roster.js'
import { equip } from './damage.js'
import { checkMove, movementOf } from './movement.js'
import { steamPowerRoll, temperamental, isHalted } from './vehicles.js'
import { weaponChoices, breathe, pigeonBomb } from './specialShots.js'
import { machineShoot } from './warMachines.js'
import { commandRange, holyFervour, leadershipFor } from './leadership.js'
import { canJoin } from './joining.js'
import { misbehavingMercenaries } from './mercenaries.js'

const E = 'empire-of-man'
const O = 'orc-and-goblin-tribes'
const field = (army, id, n, opts = {}, side = 0) => { const u = fieldUnit(army, unitByNames(army, id, n, opts), side); equip(u); return u }
const put = (g, u, x, y, facing) => { Object.assign(u, { placed: true, pos: { x, y }, facing }); g.units.push(u); return u }
const empty = seed => { const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false }); for (const u of g.units) u.placed = false; return g }
const logs = g => g.log.map(l => l.text).join('\n')

test('Steam Tank: no marching; Steam Power adds the higher dice; Temperamental on a 1', () => {
  const g = empty(1)
  const st = put(g, field(E, 'steam-tank', 1), 30, 30, -Math.PI / 2)
  g.active = 0; g.round = 2; g.phase = 'movement'; g.sub = 'remaining'
  assert.match(checkMove(g, st, [], { march: true }).reason, /cannot march/)
  const r = steamPowerRoll(g, st)
  assert.equal(r.kept, Math.max(...r.dice))
  st.status.steamBonus = r.kept
  assert.equal(movementOf(st), 4 + r.kept)
  const w = st.models[0].wounds
  assert.equal(temperamental(g, st, 1, 'bang'), false)
  assert.equal(st.models[0].wounds, w - 1)
  assert.equal(temperamental(g, st, 1, 'phweee'), true)
  assert.ok(isHalted(g, st))
  assert.match(checkMove(g, st, []).reason, /halted/)
  assert.deepEqual(weaponChoices(st).map(x => x.id), ['machine', 'breath'])
})

test('Breath Weapon: the Steam Gun allows no armour save; once a round', () => {
  const g = empty(2)
  const st = put(g, field(E, 'steam-tank', 1), 30, 30, -Math.PI / 2)
  const orcs = put(g, field(O, 'orc-mob', 20, {}, 1), 30, 24.5, Math.PI / 2)
  orcs.files = 5
  g.active = 0; g.round = 2; g.phase = 'shooting'; g.sub = 'shoot'
  breathe(g, st, orcs)
  assert.match(logs(g), /Steam Gun \(Breath Weapon, Strength 2, no armour save\)/)
  assert.match(logs(g), /no armour save allowed/)
  breathe(g, st, orcs)
  assert.match(logs(g), /once a round/)
})

test('Steam Cannon shoots only into the front arc', async () => {
  const g = empty(3)
  const st = put(g, field(E, 'steam-tank', 1), 30, 30, -Math.PI / 2)
  const behind = put(g, field(O, 'orc-mob', 10, {}, 1), 30, 45, Math.PI / 2)
  g.active = 0; g.round = 2; g.phase = 'shooting'; g.sub = 'shoot'
  await machineShoot(g, st, behind, null)
  assert.match(logs(g), /front arc/)
})

test('Pigeon bombs: a roll on the table', () => {
  const g = empty(4)
  const eng = put(g, field(E, 'empire-engineer', 1, { options: ['Pigeon bombs'] }), 30, 30, -Math.PI / 2)
  const orcs = put(g, field(O, 'orc-mob', 10, {}, 1), 30, 15, Math.PI / 2)
  assert.ok(weaponChoices(eng).some(x => x.id === 'pigeon'))
  pigeonBomb(g, eng, orcs)
  assert.match(logs(g), /Pigeon bomb at Orc Mob: D6 = \d/)
})

test('Helstorm Rocket Battery: D3 rockets, no line of sight needed', async () => {
  const g = empty(5)
  const h = put(g, field(E, 'helstrom-rocket-battery', 1), 30, 40, -Math.PI / 2)
  const orcs = put(g, field(O, 'orc-mob', 20, {}, 1), 30, 15, Math.PI / 2)
  g.active = 0; g.round = 2; g.phase = 'shooting'; g.sub = 'shoot'
  await machineShoot(g, h, orcs, null)
  assert.match(logs(g), /Helstorm: D3 = \d rocket/)
})

test('Doom Diver: the template may be steered D3"', async () => {
  const g = empty(6)
  const dd = put(g, field(O, 'doom-diver-catapult', 1, {}, 1), 30, 5, Math.PI / 2)
  const st = put(g, field(E, 'state-troops', 20, {}, 0), 30, 40, -Math.PI / 2)
  g.active = 1; g.round = 2; g.phase = 'shooting'; g.sub = 'shoot'
  await machineShoot(g, dd, st, async (q, a) => a[a.length - 1][1])
  assert.match(logs(g), /Doom Diver: D3 = \d"/)
})

test('War Altar of Sigmar: Holy Fervour, Symbol of Might, Witch Bane; War Wagon as a mount', () => {
  const g = empty(7)
  const lector = put(g, field(E, 'lector-of-sigmar', 1, { mount: 'War Altar of Sigmar' }), 30, 30, -Math.PI / 2)
  const st = put(g, field(E, 'state-troops', 20), 34, 30, -Math.PI / 2)
  assert.ok(holyFervour(g, st))
  assert.equal(commandRange(lector), 12)
  assert.ok(hasRule(lector, 'Witch Bane'))
  const eng = field(E, 'empire-engineer', 1, { mount: 'Empire War Wagon' })
  assert.ok(eng.crew.some(c => c.count === 6))
  assert.ok(weaponChoices(eng).some(x => x.id === 'crew'))
})

test('Mercenaries: no Inspiring Presence or joining, but with Hans as General', () => {
  const g = empty(8)
  const ogres = put(g, field(E, 'imperial-ogres', 3), 30, 30, -Math.PI / 2)
  const cap = field(E, 'captain-of-the-empire', 1)
  assert.match(canJoin(g, cap, ogres, { deploying: true }).reason, /Mercenaries/)
  const hans = put(g, field(E, 'general-hans-von-lowenhacke', 1, { command: ['General'] }), 31, 26, -Math.PI / 2)
  hans.isGeneral = true
  assert.ok(canJoin(g, hans, ogres, { deploying: true }).ok)
  assert.match(leadershipFor(g, ogres).from || '', /Inspiring Presence/)
  hans.isGeneral = false
  assert.doesNotMatch(leadershipFor(g, ogres).from || '', /Inspiring Presence/)
  misbehavingMercenaries(g)
  assert.match(logs(g), /Imperial Ogres \(Mercenaries\): D6 = \d/)
  assert.ok(strategist(g, 0))
  g.deploy.finishedFirst = null
  assert.equal(firstTurnWinner(g, { a: 3, b: 3 }, [1, 0]), 0)
  assert.equal(firstTurnWinner(g, { a: 3, b: 3 }, [0, 0]), null)
})
