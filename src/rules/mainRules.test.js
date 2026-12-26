// THE MAIN RULES, SENTENCE BY SENTENCE: Scouts, fire, ice and charging, as the WAP Rulebook prints them. standardRules.test.js
// has one test per special rule; these go through every thing each of these rules says.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule, fearsFire, modelCount } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { grantRulesFor } from './spells.js'
import { combatsToFight, fightCombat, combatResultScores, attackGroups } from './combat.js'
import { panicTest, resolveHits } from './shooting.js'
import { canDeclareCharge, declareCharge, reactionsFor, canStandAndShoot, redirectCharge, chargeRoll, resolveCharge, engage } from './charge.js'
import { rallyOne, startOfTurn } from './strategy.js'
import { unitStrength } from './troops.js'

const rngOf = seed => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const faces = (...list) => { let i = 0; const after = rngOf(3); return () => (i < list.length ? (list[i++] - 0.5) / 6 : after()) }
const field = (side, army = 'empire', id = 'halberdiers', count = 20) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
function game (units, sub = 'charges', seed = 1) {
  const g = { units, sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 2, sub, phase: sub === 'fight' ? 'combat' : sub === 'shoot' ? 'shooting' : 'movement', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  setCurrentGame(g)
  return g
}
// two regiments facing each other, `gap` inches apart
function facing (gap = 7, a = field(0), b = field(1)) {
  a.pos = { x: 36, y: 12 }; a.facing = Math.PI / 2
  b.pos = { x: 36, y: 12 + gap }; b.facing = -Math.PI / 2
  return { g: game([a, b]), a, b }
}
function melee () {
  const a = field(0); const b = field(1)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d + 0.2 }; b.facing = -Math.PI / 2
  const g = game([a, b], 'fight')
  engage(g, a, b, 'front')
  return { g, a, b }
}
const text = g => g.log.map(l => l.text || l.msg || '').join('\n')
const strikes = (g, a, b) => attackGroups(g, a, b)[0].init // (the step its attacks are made at: below 1 is "last")

// ---- Ice Attacks (WAP Rulebook p.76) ----
test('Ice Attacks: an enemy in base contact Always Strikes Last', () => {
  const { g, a, b } = melee()
  assert.ok(strikes(g, a, b) >= 1)
  grantRulesFor(b, ['Ice Attacks'])
  assert.ok(strikes(g, a, b) < 1, `${strikes(g, a, b)}`)
})
test('Ice Attacks: a model with Ice Attacks has Immunity (Ice Attacks), so two such units are not slowed', () => {
  const { g, a, b } = melee()
  grantRulesFor(a, ['Ice Attacks']); grantRulesFor(b, ['Ice Attacks'])
  assert.ok(strikes(g, a, b) >= 1)
})
test('Ice Attacks: Immunity (Ice Attacks) is not slowed', () => {
  const { g, a, b } = melee()
  grantRulesFor(a, ['Immunity (Ice Attacks)']); grantRulesFor(b, ['Ice Attacks'])
  assert.ok(strikes(g, a, b) >= 1)
})
test('Ice Attacks: a hit from an ice missile or spell slows the target until the start of the shooter\'s next turn', async () => {
  const { g, a, b } = facing(10)
  await resolveHits(g, a, b, 2, { name: 'ice shards', S: 3, rules: ['Ice Attacks'] })
  assert.ok(b.status.iced, 'chilled')
  const fight = melee(); fight.b.status.iced = b.status.iced
  assert.ok(strikes(fight.g, fight.b, fight.a) < 1, 'it strikes last')
  setCurrentGame(g)
  g.active = 1; startOfTurn(g)
  assert.ok(b.status.iced, 'still chilled in its own turn')
  g.active = 0; startOfTurn(g)
  assert.equal(b.status.iced, null)
})
test('Ice Attacks: a miss chills nobody', async () => {
  const { g, a, b } = facing(10)
  await resolveHits(g, a, b, 0, { name: 'ice shards', S: 3, rules: ['Ice Attacks'] })
  assert.ok(!b.status.iced)
})

// ---- Flaming Attacks (p.74) and Flammable (p.44) ----
test('Flaming Attacks: cause Fear in war beasts, cavalry, chariots and the Flammable, not in infantry', () => {
  const infantry = field(1)
  assert.equal(fearsFire(infantry), false)
  for (const kind of ['War Beast', 'Cavalry', 'Monstrous Cavalry', 'Chariot']) assert.equal(fearsFire({ ...infantry, troopType: [kind] }), true, kind)
  const bonus = (fire, kind) => {
    const { g, a, b } = melee()
    if (kind) b.troopType = [kind]
    if (fire) grantRulesFor(a, ['Flaming Attacks'])
    return combatResultScores(g, [[a], [b]], [0, 0]).score[0]
  }
  assert.ok(bonus(true, 'Cavalry') > bonus(false, 'Cavalry'), 'cavalry are afraid')
  assert.equal(bonus(true), bonus(false), 'infantry are not')
})
test('Flaming Attacks: those who fear fire take its Panic test at -1', () => {
  const panic = burning => {
    const { g, a, b } = facing(10)
    b.troopType = ['Cavalry']
    panicTest(g, b, a, 'shot at', { testOnly: true, flaming: burning })
    return text(g)
  }
  assert.match(panic(true), /-1: fire/)
  assert.doesNotMatch(panic(false), /-1: fire/)
})
test('Flaming Attacks: a friend running past a fire-breathing enemy takes its Panic test at the ordinary number', () => {
  const { g, a, b } = facing(10)
  b.troopType = ['Cavalry']; grantRulesFor(a, ['Flaming Attacks'])
  panicTest(g, b, a, 'a friend fled', { testOnly: true })
  assert.doesNotMatch(text(g), /-1: fire/)
})
test('Flammable: a Flaming Attack re-rolls its failed rolls To Wound; an ordinary one does not', async () => {
  const shot = async rules => {
    const { g, a, b } = facing(10)
    grantRulesFor(b, ['Flammable'])
    await resolveHits(g, a, b, 10, { name: 'bolt', S: 3, rules })
    return text(g)
  }
  assert.match(await shot(['Flaming Attacks']), /Flammable: \d+ failed To Wound re-rolled/)
  assert.doesNotMatch(await shot([]), /Flammable:/)
})
test('Regeneration may not be used against Flaming Attacks', async () => {
  const lost = async rules => {
    let n = 0
    for (let seed = 1; seed <= 40; seed++) {
      const { g, a, b } = facing(10)
      g.rng = rngOf(seed)
      grantRulesFor(b, ['Regeneration (4+)'])
      await resolveHits(g, a, b, 10, { name: 'bolt', S: 4, rules })
      n += 20 - modelCount(b)
    }
    return n
  }
  assert.ok(await lost(['Flaming Attacks']) > 1.4 * await lost([]))
})

// ---- Charging (p.21-28) ----
test('Declare: the target must be in the front arc', () => {
  const { g, a, b } = facing(7)
  a.facing = -Math.PI / 2
  assert.equal(canDeclareCharge(g, a, b).ok, false)
})
test('Can I charge: not while fighting or fleeing', () => {
  for (const flag of ['engaged', 'fleeing']) {
    const { g, a, b } = facing(7)
    a.status[flag] = true
    assert.equal(canDeclareCharge(g, a, b).ok, false, flag)
  }
})
test('Can I charge: not beyond the furthest it could possibly reach (Move + 6)', () => {
  assert.equal(canDeclareCharge(...Object.values(facing(30))).ok, false)
  const near = facing(7); assert.equal(canDeclareCharge(near.g, near.a, near.b).ok, true)
})
test('Charge range is Move plus the HIGHEST of two dice', () => {
  const { g, a } = facing(7)
  g.rng = faces(2, 5)
  const r = chargeRoll(g, a)
  assert.equal(r.result ?? r.kept, 5)
})
test('A failed charge moves the highest die towards the target', () => {
  const { g, a, b } = facing(9)
  assert.ok(declareCharge(g, a, b).ok)
  b.status.reaction = 'hold'
  g.rng = faces(1, 2) // Move 4 + 2 = 6", short of 9"
  const y = a.pos.y
  resolveCharge(g, a)
  assert.equal(a.status.chargeFailed, true)
  assert.ok(Math.abs(a.pos.y - y - 2) < 0.2, `moved ${a.pos.y - y}`)
})
test('A successful charge brings them into combat', () => {
  const { g, a, b } = facing(7)
  assert.ok(declareCharge(g, a, b).ok)
  b.status.reaction = 'hold'
  g.rng = faces(6, 6)
  resolveCharge(g, a)
  assert.ok(a.status.engaged && b.status.engaged)
  assert.equal(a.status.charged, true)
})
test('Reactions: a fleeing unit must Flee; one already fighting can only Hold', () => {
  const x = facing(7); x.b.status.fleeing = true
  assert.deepEqual(reactionsFor(x.g, x.b, x.a), ['flee'])
  const y = facing(7); y.b.status.engaged = true
  assert.deepEqual(reactionsFor(y.g, y.b, y.a), ['hold'])
})
test('Stand and Shoot: needs missile weapons, a charger further off than its Move, and only once', () => {
  const archers = () => field(1, 'empire', 'archers', 10)
  const far = facing(9, field(0), archers())
  assert.equal(canStandAndShoot(far.g, far.b, far.a), true)
  const close = facing(3, field(0), archers())
  assert.equal(canStandAndShoot(close.g, close.b, close.a), false, 'closer than the charger\'s Move')
  far.b.status.stoodAndShot = true
  assert.equal(canStandAndShoot(far.g, far.b, far.a), false, 'once a sub-phase')
  const spears = facing(9)
  assert.equal(canStandAndShoot(spears.g, spears.b, spears.a), false, 'no missile weapons')
})
test('Redirecting: once a turn', () => {
  const { g, a, b } = facing(7)
  const c = field(1); c.pos = { x: 40, y: 19 }; c.facing = -Math.PI / 2; g.units.push(c)
  declareCharge(g, a, b)
  assert.equal(redirectCharge(g, a, c).ok, true)
  assert.equal(redirectCharge(g, a, b).ok, false)
})
test('Charging a fleeing enemy: 2 Wounds, no saves, for each point of the charger\'s Unit Strength', () => {
  const { g, a, b } = facing(6, field(0, 'empire', 'halberdiers', 10), field(1, 'empire', 'halberdiers', 40))
  assert.ok(declareCharge(g, a, b).ok)
  b.status.fleeing = true
  g.rng = faces(6, 6)
  resolveCharge(g, a)
  assert.equal(40 - modelCount(b), 2 * unitStrength(a))
})

// ---- Rallying (p.29) ----
const fleeing = (alive = 20) => {
  const { g, a } = facing(20)
  a.status.fleeing = true
  a.models.slice(alive).forEach(m => { m.wounds = 0 })
  return { g, a }
}
test('Rally: pass a Leadership test and the unit stops, counting as moved', () => {
  const { g, a } = fleeing()
  g.rng = faces(1, 1)
  rallyOne(g, a)
  assert.deepEqual([a.status.fleeing, a.status.rallied, a.status.countsAsMoved], [false, true, true])
})
test('Rally: a rallied unit cannot charge', () => {
  const { g, a } = fleeing()
  g.rng = faces(1, 1)
  rallyOne(g, a)
  assert.equal(canDeclareCharge(g, a, g.units[1]).ok, false)
})
test('Rally: with a quarter or fewer of its models left, Leadership is halved', () => {
  const few = fleeing(5); few.g.rng = faces(2, 3); rallyOne(few.g, few.a)
  assert.equal(few.a.status.fleeing, true, 'a 5 fails on halved Leadership')
  assert.match(text(few.g), /Leadership halved/)
  const many = fleeing(6); many.g.rng = faces(2, 3); rallyOne(many.g, many.a)
  assert.equal(many.a.status.fleeing, false)
})
test('Rally: not in the turn it started to flee', () => {
  const { g, a } = fleeing()
  a.status.fledTurn = `${g.round}:${g.active}`
  g.rng = faces(1, 1)
  rallyOne(g, a)
  assert.equal(a.status.fleeing, true)
})

// ---- Scouts (p.80, p.45) ----
import { createGame, deployUnit, deployable, scoutStage } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
// a real battle at deployment, with one blue and one red regiment made into Scouts
function deploying () {
  const g = createGame({ lists: [DEFAULT_LISTS[0], DEFAULT_LISTS[1]], seed: 1, terrain: false })
  setCurrentGame(g)
  const scout = g.units.find(u => u.side === 0 && u.models.length > 4 && !u.status.joinedTo)
  grantRulesFor(scout, ['Scouts'])
  return { g, scout }
}
const others = (g, scout) => g.units.filter(u => u !== scout)
const putDownAllBut = (g, scout) => others(g, scout).forEach((u, i) => { u.placed = true; u.pos = { x: 6 + (i % 12) * 5.5, y: u.side ? 4 + Math.floor(i / 12) : 44 - Math.floor(i / 12) }; u.facing = u.side ? Math.PI / 2 : -Math.PI / 2 })
test('Scouts: set up after every other unit of both armies', () => {
  const { g, scout } = deploying()
  assert.equal(scoutStage(g), false)
  assert.ok(!deployable(g, 0).includes(scout))
  putDownAllBut(g, scout)
  assert.equal(scoutStage(g), true)
  assert.deepEqual(deployable(g, 0), [scout])
})
test('Scouts: anywhere more than 12" from the enemy, but not nearer', () => {
  const { g, scout } = deploying()
  putDownAllBut(g, scout)
  g.units.filter(u => u.side === 1).forEach((u, i) => { u.pos = { x: 4 + i * 4, y: 3 } })
  const at = y => deployUnit(g, scout, { pos: { x: 36, y }, facing: -Math.PI / 2, dry: true })
  assert.equal(at(26).ok, true, at(26).reason)
  assert.match(at(10).reason, /more than 12"/)
})
test('Scouts: set up outside their zone, they cannot charge in the first turn if their side goes first', () => {
  const { g, a, b } = facing(7)
  g.round = 1; g.first = 0; a.status.scouted = true
  assert.equal(canDeclareCharge(g, a, b).ok, false)
  g.first = 1
  assert.equal(canDeclareCharge(g, a, b).ok, true, 'their side goes second')
})
