// War machines, WAP Rulebook p.67-73: real fielded units from the army books, seeded dice.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng, d6, artilleryDie, scatterDie } from './dice.js'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { fieldUnit } from './units.js'
import { newUnit } from './roster.js'
import { ARMIES } from '../data/wap/adapter.js'
import { machineWeapon, warMachineType, machineMisfire, misfireRow, machineShoot, assaultParty, isWarMachine, diveForCover, crewLeft } from './warMachines.js'
import { makeMove } from './movement.js'
import { unitStrength } from './troops.js'

const mk = () => createGame({ lists: DEFAULT_LISTS, seed: 5, terrain: false })
const find = (g, name) => g.units.find(u => u.name === name)
const place = (u, x, y, facing) => { u.pos = { x, y }; u.placed = true; if (facing != null) u.facing = facing }
// a seed whose draws satisfy pred (pred replays the documented draw order on a fresh rng)
const seedFor = pred => { for (let s = 1; s < 20000; s++) if (pred(createRng(s))) return s; throw new Error('no seed') }
const fresh = (game, seed) => { game.rng = createRng(seed); game.log.length = 0 }
const text = g => g.log.map(l => l.text).join('\n')

test('chart rows (p.71 Black Powder, p.73 Stone Thrower)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(r => misfireRow('powder', r)), ['destroyed', 'destroyed', 'malfunction', 'malfunction', 'may not shoot', 'may not shoot'])
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(r => misfireRow('stone', r)), ['destroyed', 'disabled', 'disabled', 'may not shoot', 'may not shoot', 'may not shoot'])
})

test('Black Powder chart on the Empire Great Cannon: each row, seeded', () => {
  for (const [face, row] of [[1, 'destroyed'], [3, 'malfunction'], [5, 'may not shoot']]) {
    const g = mk(); const u = find(g, 'Great Cannon'); place(u, 10, 40)
    fresh(g, seedFor(r => d6(r) === face))
    const w = machineWeapon(u)
    assert.equal(machineMisfire(g, u, w), row)
    assert.match(text(g), new RegExp(`rolled ${face}`))
    if (row === 'destroyed') assert.ok(u.status.removed || crewLeft(u) === 0)
    if (row === 'malfunction') assert.ok(u.status.cannotShootUntilRound > g.round - 1)
    if (row === 'may not shoot') assert.equal(u.status.cannotShootUntilRound, undefined)
  }
})

test('Stone Thrower chart on the Orc Rock Lobba: destroyed, disabled costs a crew wound, may not shoot', () => {
  const g = mk(); const u = find(g, 'Rock Lobba') || g.units.find(x => /Lobba/.test(x.name))
  assert.ok(u, 'Rock Lobba fielded')
  const w = machineWeapon(u)
  assert.equal(w.misfireTable, 'stone')
  const crew = crewLeft(u)
  fresh(g, seedFor(r => d6(r) === 2)); assert.equal(machineMisfire(g, u, w), 'disabled'); assert.equal(crewLeft(u), crew - 1)
  fresh(g, seedFor(r => d6(r) === 5)); assert.equal(machineMisfire(g, u, w), 'may not shoot'); assert.equal(crewLeft(u), crew - 1)
  fresh(g, seedFor(r => d6(r) === 1)); machineMisfire(g, u, w); assert.ok(u.status.removed || crewLeft(u) === 0)
})

test('crew, split profile and Unit Strength (p.67, p.55)', () => {
  const g = mk(); const u = find(g, 'Great Cannon')
  assert.equal(crewLeft(u), 3) // "3 Crew (Human)"
  assert.equal(unitStrength(u), 3)
  assert.equal(u.models[0].profile.T, 7) // machine's T against shooting
  assert.equal(u.crew[0].profile.T, 3) // crew's T in close combat
})

test('cannon: scatter halves the artillery dice, direct hit and bounce through ranks (p.70-71)', async () => {
  const g = mk(); const u = find(g, 'Great Cannon'); const t = find(g, 'Halberdiers') || g.units.find(x => x.side === 0 && /Halberdier|Spearmen/.test(x.name))
  const foe = g.units.find(x => x.side === 1 && !isWarMachine(x) && x.models.length > 10)
  place(u, 36, 40, -Math.PI / 2); place(foe, 36, 12, Math.PI / 2); void t
  // artillery 4, scatter arrow, bounce 6: seeds where the draws come in that order
  const seed = seedFor(r => { const a = artilleryDie(r); const s = scatterDie(r); const b = artilleryDie(r); return a === 4 && !s.hit && b === 6 })
  fresh(g, seed); await machineShoot(g, u, foe, null, {})
  assert.match(text(g), /arrow .*artillery dice 4: the marker moves half of that, 2"/)
  assert.match(text(g), /bounce: artillery dice 6"/i)
  assert.match(text(g), /Direct hit: To Wound|Bounce: To Wound|hits nothing/)
  // Hit! lands on the marker; a bounce Misfire comes to rest
  const seed2 = seedFor(r => { const a = artilleryDie(r); const s = scatterDie(r); const b = artilleryDie(r); return a !== 'misfire' && s.hit && b === 'misfire' })
  u.status.shot = false; fresh(g, seed2); await machineShoot(g, u, foe, null, {})
  assert.match(text(g), /Hit! — the shot lands on the marker/)
  assert.match(text(g), /comes to rest/)
})

test('cannon misfire: no shot, chart rolled (p.70)', async () => {
  const g = mk(); const u = find(g, 'Great Cannon'); const foe = g.units.find(x => x.side === 1 && !isWarMachine(x))
  place(u, 36, 40, -Math.PI / 2); place(foe, 36, 12, Math.PI / 2)
  fresh(g, seedFor(r => artilleryDie(r) === 'misfire' && (scatterDie(r), true) && d6(r) === 5))
  await machineShoot(g, u, foe, null, {})
  assert.match(text(g), /MISFIRE/); assert.match(text(g), /May Not Shoot/); assert.doesNotMatch(text(g), /Direct hit/)
})

test('grapeshot: artillery dice + D6 shots at 12" (p.71)', async () => {
  const g = mk(); const u = find(g, 'Great Cannon'); const foe = g.units.find(x => x.side === 1 && !isWarMachine(x))
  place(u, 36, 20, -Math.PI / 2); place(foe, 36, 12, Math.PI / 2)
  fresh(g, seedFor(r => artilleryDie(r) === 6 && d6(r) === 3))
  await machineShoot(g, u, foe, null, { grapeshot: true })
  assert.match(text(g), /artillery dice 6 \+ D6 3 = 9 shots, Strength 5, AP 1/)
})

test('stone thrower: hole, template damage and indirect fire (p.71-73)', async () => {
  const g = mk(); const u = g.units.find(x => /Lobba/.test(x.name)); const foe = g.units.find(x => x.side === 0 && !isWarMachine(x) && x.models.length > 10)
  place(u, 36, 10, Math.PI / 2); place(foe, 36, 34, -Math.PI / 2)
  fresh(g, seedFor(r => { const a = artilleryDie(r); const s = scatterDie(r); return a !== 'misfire' && s.hit }))
  await machineShoot(g, u, foe, null, {})
  assert.match(text(g), /scatter dice Hit! — the 3" template lands on the target/)
  assert.match(text(g), /Centre hole: To Wound/); assert.match(text(g), /S10, Multiple Wounds D6/)
  // indirect: a Hit! scatters artillery dice minus BS
  u.status.shot = false
  fresh(g, seedFor(r => { const a = artilleryDie(r); const s = scatterDie(r); return a === 10 && s.hit }))
  await machineShoot(g, u, foe, null, { indirect: true })
  assert.match(text(g), /Indirect fire, scatter dice Hit!.*artillery dice 10 - crew BS 3 = 7" scatter/)
})

test('moving or pivoting stops a war machine firing; no Stand & Shoot (p.68)', async () => {
  const g = mk(); const u = find(g, 'Great Cannon'); const foe = g.units.find(x => x.side === 1 && !isWarMachine(x))
  place(u, 36, 40, -Math.PI / 2); place(foe, 36, 12, Math.PI / 2)
  u.status.moved = true
  g.log.length = 0; await machineShoot(g, u, foe, null, {})
  assert.match(text(g), /Move or Fire/)
})

test('panic: a failed test makes the machine dive for cover, not flee (p.68)', () => {
  const g = mk(); const u = find(g, 'Great Cannon'); place(u, 10, 40)
  g.round = 1; g.active = 1; g.phase = 'shooting'; diveForCover(g, u)
  assert.ok(u.status.noShootTurn > 0); assert.ok(!u.status.fleeing)
})

test('assault party: Unit Strength 6 against a machine (p.68)', () => {
  const g = mk(); const u = find(g, 'Great Cannon'); const foe = g.units.find(x => x.side === 1 && !isWarMachine(x) && x.models.length > 10)
  foe.engagedWith = { [u.id]: 'front' }
  assert.equal(assaultParty(g, foe, u), 6) // infantry, US 1 each
})

test('army book machines map onto the rulebook types', () => {
  const mapped = []; const unmapped = []
  for (const [id, army] of Object.entries(ARMIES)) for (const e of army.units.filter(e => (e.troopType || []).includes('War Machine'))) {
    const u = fieldUnit(id, newUnit(e), 0, e)
    const w = machineWeapon(u)
    ;(w ? mapped : unmapped).push(`${id}/${e.name}${w ? ' -> ' + w.type : ' (' + warMachineType(u).reason + ')'}`)
  }
  console.log(`war machines mapped ${mapped.length}, unmapped ${unmapped.length}\nMAPPED ${mapped.join('; ')}\nUNMAPPED ${unmapped.join('; ')}`)
  assert.ok(mapped.length >= 20)
  const byName = n => mapped.find(m => m.includes(n))
  assert.match(byName('empire/Great Cannon'), /cannon/)
  assert.match(byName('orcs-goblins/Rock Lobba'), /stone thrower/)
  assert.match(byName('dwarfs/Flame Cannon'), /fire thrower/)
  const gc = machineWeapon(fieldUnit('empire', newUnit(ARMIES.empire.units.find(e => e.id === 'great-cannon')), 0, ARMIES.empire.units.find(e => e.id === 'great-cannon')))
  assert.equal(gc.range, 72); assert.equal(gc.min, 12); assert.equal(gc.mw, 'D6'); assert.equal(gc.bounceMw, 'D6')
})

// Default profiles for machines whose book gives only a weapon name (WAP Rulebook p.68, p.69, p.71; house rules)
test('book machines with no firing profile use the rulebook default of their type', () => {
  const find = (army, id) => ARMIES[army].units.find(e => e.id === id)
  const w = (army, id) => machineWeapon(fieldUnit(army, newUnit(find(army, id)), 0, find(army, id)))
  for (const [army, id] of [['high-elves', 'eagle-claw-bolt-thrower'], ['dark-elves', 'reaper-bolt-thrower'], ['grand-cathay', 'stormhurler-crossbow']]) {
    const m = w(army, id)
    assert.equal(m.range, 48); assert.equal(m.S, 6); assert.equal(m.ap, 1); assert.equal(m.page, 68, id)
  }
  for (const [army, id] of [['dwarfs', 'organ-gun'], ['dogs-of-war', 'ribault'], ['kislev', 'urugan-cannon']]) {
    const m = w(army, id)
    assert.equal(m.min, 12); assert.equal(m.range, 48); assert.equal(m.S, 10); assert.equal(m.page, 69, id)
  }
  for (const [army, id] of [['hobgoblins', 'rokkit-launcha'], ['kingdoms-of-ind', 'war-rocket']]) {
    const m = w(army, id)
    assert.equal(m.min, 12); assert.equal(m.range, 60); assert.equal(m.page, 71, id)
  }
  // a rocket launcher with its own special shot stays unmapped
  assert.equal(w('chaos-dwarfs', 'deathshrieker-rocket-launcher'), null)
})

test('a misfire tells the table what happened, so it can draw the explosion', async () => {
  const { machineMisfire } = await import('./warMachines.js')
  const seen = []
  for (const roll of [1, 3, 5]) {
    const g = { units: [], log: [], listeners: new Set(), effects: [], rng: () => (roll - 0.5) / 6, onShot: e => seen.push(e), sides: [{ name: 'A' }, { name: 'B' }], active: 0, round: 1 }
    const u = { name: 'Great Cannon', status: {}, models: [{ wounds: 3, profile: { W: 3 } }], special: new Set(), placed: true, side: 0, troopType: ['War Machine'] }
    try { machineMisfire(g, u, { name: 'cannonball', misfireTable: 'powder' }) } catch { /* the rest of a misfire needs a whole game */ }
  }
  assert.deepEqual(seen.map(e => e.row), ['destroyed', 'malfunction', 'may not shoot'])
  assert.ok(seen.every(e => e.kind === 'explode' && e.unit))
})
