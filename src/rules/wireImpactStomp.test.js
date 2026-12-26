// Engine wiring: Impact Hits (p.42), Stomp (p.43), separate targeting of characters (p.63), Hidden (p.42).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './defaultLists.js'
import { createGame } from './game.js'
import { engage } from './charge.js'
import { combatsToFight, fightCombat } from './combat.js'
import { join } from './joining.js'
import { shoot } from './shooting.js'
import { alive } from './units.js'
import { separateTargetOk, allocateMissileHits } from './characterHits.js'
import { joinedOf } from './joining.js'
import { hideIn, canReveal, revealHidden, hiddenHostLost } from './hidden.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 11, terrain: false })
  for (const u of g.units) { u.placed = true; u.pos = { x: 20 + 3 * u.id, y: 20 }; u.facing = 0 }
  return { g, by: (n, s = 0) => g.units.find(u => u.name === n && u.side === s) }
}
const text = g => g.log.map(l => l.text).join('\n')

test('p.42: a unit with two Impact Hits sets uses only the highest (D6, not 1)', async () => {
  const { g, by } = fresh()
  const a = by('Knights'); const b = by('Black Orcs', 1) || g.units.find(u => u.side === 1)
  a.special.add('Impact Hits (1)'); a.special.add('Impact Hits (D6)')
  engage(g, a, b, 'front'); a.status.charged = true; a.status.chargedId = b.id
  const c = combatsToFight(g)[0]
  await fightCombat(g, c, async (q, o) => o[0][1])
  assert.match(text(g), /Impact Hits \(D6\) = /)
  assert.doesNotMatch(text(g), /Impact Hits \(1\) = /)
})

test('p.63: a Cavalry character in an Infantry unit can be shot at separately; one in the same type cannot', async () => {
  const { g, by } = fresh()
  const gen = by('General'); const h = by('Halberdiers')
  gen.troopType = ['Character', 'Cavalry'] // a Cavalry character (Unit Strength 2 a model) in an Infantry unit (1 a model)
  join(g, gen, h, { deploying: true })
  assert.equal(separateTargetOk(h, gen), true)
  const cap = by('Captain')
  join(g, cap, h, { deploying: true })
  assert.equal(separateTargetOk(h, cap), false)
})

test('p.63: shoot() with targetCharacter logs a D6 per hit on the character; 4+ goes to the unit', async () => {
  const { g, by } = fresh()
  const gen = by('General'); const h = by('Halberdiers')
  gen.troopType = ['Character', 'Cavalry']
  join(g, gen, h, { deploying: true })
  const s = g.units.find(u => u.side === 1 && u.name === 'Orc Archers')
  s.pos = { x: 20, y: 30 }; h.pos = { x: 20, y: 22 }
  s.facing = 0; h.facing = Math.PI
  await shoot(g, s, h, async () => null, { targetCharacter: gen })
  assert.match(text(g), /shot at separately: "Look Out, Sir!" D6 \[/)
})

test('p.63: five rank and file of the same troop type protect only a character of that type', async () => {
  const { g, by } = fresh()
  const gen = by('General'); const h = by('Halberdiers')
  gen.troopType = ['Character', 'Cavalry']
  join(g, gen, h, { deploying: true })
  const out = allocateMissileHits(g, h, 300)
  assert.ok(out.find(p => p.unit === gen).hits > 0) // a different troop type is not hidden by the rank and file
})

test('p.42 Hidden: not on the table; revealed in own Movement or Close Combat start into the front rank; lost if host wiped out', () => {
  const { g, by } = fresh()
  const h = by('Halberdiers'); const cap = by('Captain')
  cap.special.add('Hidden')
  g.phase = 'deploy'
  assert.equal(hideIn(g, cap, h).ok, true)
  assert.equal(cap.placed, false)
  assert.equal(cap.status.hiddenIn, h.id)
  g.phase = 'movement'; g.active = cap.side
  assert.equal(canReveal(g, cap, 'shooting').ok, false)
  assert.equal(canReveal(g, cap, 'movement').ok, true)
  assert.equal(revealHidden(g, cap, 'movement').ok, true)
  assert.equal(cap.placed, true)
  assert.equal(joinedOf(h).includes(cap), true)
  // a second model hidden, then the host is destroyed: it is a casualty
  const gen = by('General')
  gen.special.add('Hidden'); g.phase = 'deploy'
  hideIn(g, gen, h)
  hiddenHostLost(g, h)
  assert.equal(gen.status.removed, true)
  assert.match(text(g), /casualty/)
})
