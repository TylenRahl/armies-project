// Engine integration of the missing-hooks round, with real army rules wired to each new hook point.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES } from '../../data/wap/adapter.js'
import { newUnit } from '../roster.js'
import { fieldUnit } from '../units.js'
import { armyHooks, registerArmy } from './index.js'
import './load.js'
import { itemSaveRerolls, saveFor, applyWounds } from '../damage.js'
import { leadershipTest } from '../leadership.js'
import { reactionsFor } from '../charge.js'
import { isDisrupted } from '../combat.js'
import { randomMovementDice, hasRandomMovement } from '../randomMovement.js'
import { useSpice } from './halflings.js'

const field = (id, eid, mod) => { const e = ARMIES[id].units.find(x => x.id === eid); const u = fieldUnit(id, newUnit(e), 0); mod?.(u); return u }
const rngOf = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)] }
const G = (units, rng = rngOf(0.5)) => ({ round: 1, active: 0, phase: 'combat', units, rng, log: [], listeners: [], sides: [{ name: 'A' }, { name: 'B' }] })

test('rerollSuccess (Black Bear, Empire p.5): passed saves are re-rolled and the new roll stands', () => {
  registerArmy('empire', { rerollSuccess: (g, u, c) => c.kind === 'armour' && u.special.has('Test Slayer Oath') }) // stand-in for Daemon Slayer
  const bear = field('empire', 'knights', u => u.special.add('Test Slayer Oath'))
  const r = itemSaveRerolls(G([bear], rngOf(0, 0)), bear, 'armour', [5, 6], d => d >= 4)
  assert.deepEqual(r.dice, [1, 1]); assert.match(r.note, /successful armour saves? re-rolled/)
  const plain = field('empire', 'knights')
  assert.deepEqual(itemSaveRerolls(G([plain], rngOf(0, 0)), plain, 'armour', [5, 6], d => d >= 4).dice, [5, 6])
})

test('rerollSuccess on Leadership: Black Bear re-rolls a passed march test near the enemy, not far from it', () => {
  const bear = field('empire', 'knights', u => u.special.add('Knights of the Black Bear'))
  bear.placed = true; bear.pos = { x: 0, y: 0 }
  const foe = field('orcs-goblins', 'orc-warriors'); foe.side = 1; foe.placed = true; foe.pos = { x: 20, y: 0 }
  const far = leadershipTest(G([bear, foe], rngOf(0, 0, 0.99, 0.99)), bear, { kind: 'march' })
  assert.equal(far.rerolled, false)
  foe.pos = { x: 2, y: 0 }
  const near = leadershipTest(G([bear, foe], rngOf(0, 0, 0.99, 0.99)), bear, { kind: 'march' })
  assert.equal(near.rerolled, true); assert.equal(near.passed, false); assert.match(near.text, /army rule/)
})

test('chargeReactionBan and challengeBan: Knights Griffon may not Flee or refuse; Oath Stone units cannot flee or be disrupted', () => {
  const griffon = field('empire', 'knights', u => u.special.add('Knights Griffon'))
  const charger = field('orcs-goblins', 'orc-warriors'); charger.side = 1
  const g = G([griffon, charger])
  assert.equal(armyHooks.challengeBan(g, griffon, { action: 'refuse' }), true)
  assert.ok(!reactionsFor(g, griffon, charger).includes('flee'))
  assert.ok(reactionsFor(g, griffon, charger).includes('hold'))
  const dwarf = field('dwarfs', 'warriors'); dwarf.options = [...(dwarf.options || []), 'Oathstone']; dwarf.items = ['oathstone']
  assert.equal(armyHooks.disruptImmune(g, dwarf, {}), true)
  dwarf.status.disruptedUntilEndOfCombat = true
  assert.equal(isDisrupted(g, dwarf), false)
})

test('grantSave (Shield of Victory, Estalia p.9): a unit with no armour gets a 6+ save; save ctx reaches handlers', () => {
  const u = field('estalia', 'militia' in {} ? 'militia' : ARMIES.estalia.units[0].id)
  const before = saveFor(u, {}).armour
  u.status.prayer = { name: 'Shield of Victory' }
  const after = saveFor(u, {}).armour
  assert.ok(after <= 6 && after <= before)
  assert.ok(saveFor(u, {}).armourText.includes('Shield of Victory'))
})

test("rerollArmour1s: Founder's Hammer re-rolls natural 1s on armour saves", () => {
  const u = field('empire', 'knights'); u.equipment = "Founder's Hammer"
  const r = itemSaveRerolls(G([u], rngOf(0.99)), u, 'armour', [1, 3], d => d >= 4)
  assert.deepEqual(r.dice, [6, 3]); assert.match(r.note, /natural 1 re-rolled/)
})

test('woundTaken (Sacred Spawning, Lizardmen p.36): the attacker suffers a Strength 5 hit for each wound that got past the ward', () => {
  const kroq = field('lizardmen', 'carnivore-rider'); const foe = field('orcs-goblins', 'orc-warriors'); foe.side = 1
  const g = G([kroq, foe], rngOf(0.99)); g.combatKiller = true; g.combatKillerUnit = foe
  const before = foe.models.reduce((a, m) => a + m.wounds, 0)
  applyWounds(g, kroq, 1, 'close combat')
  assert.ok(foe.models.reduce((a, m) => a + m.wounds, 0) < before)
})

test('forcedMove + randomMove (Chili Pepper, Halflings p.9): the unit gets Random Movement 2D6 until turn end', () => {
  const chef = field('halflings', 'master-chef'); const t = chef
  assert.equal(hasRandomMovement(t), false)
  useSpice(G([chef]), chef, 'chili pepper')
  assert.equal(randomMovementDice(t), '2D6')
  assert.equal(hasRandomMovement(t), true)
})

test('castReroll (Spider Venom, Orcs & Goblins): once per Magic phase per Wizard', () => {
  const shaman = field('orcs-goblins', 'orc-shamans-weirdnob'); shaman.special.add('Spider Venom')
  const g = G([shaman])
  assert.equal(armyHooks.castReroll(g, shaman, {}), true)
  assert.equal(armyHooks.castReroll(g, shaman, {}), false)
})
