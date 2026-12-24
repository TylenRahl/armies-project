// Night Goblin Fanatics (special-rules__release-the-fanatics.md, weapons-of-war__fanatic-ball-and-chain.md).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './testLists.js'
import { createGame, startBattle, onTable } from './game.js'
import { beginTurn } from './turn.js'
import { unitByNames, checkList, unitCost, findEntry, armyEntries } from './roster.js'
import { canRelease, releaseFanatic, moveFanatic, isFanatic } from './fanatics.js'
import { canDeclareCharge } from './charge.js'
import { checkMove, makeMove } from './movement.js'
import { centre } from './units.js'

const O = 'orc-and-goblin-tribes'
const withFanatics = n => DEFAULT_LISTS.map(l => l.army !== O ? l : { ...l, units: l.units.map(u => u.entryId === 'night-goblin-mob' ? { ...u, fanatics: n } : u) })

test('Fanatics are bought with a Night Goblin Mob: one per 10 Night Goblins, at most 3, 25 points each', () => {
  assert.ok(!armyEntries(O).some(e => e.id === 'fanatics'))
  const mob = unitByNames(O, 'night-goblin-mob', 20, { fanatics: 2 })
  assert.equal(unitCost(findEntry(O, 'night-goblin-mob'), mob).total, unitCost(findEntry(O, 'night-goblin-mob'), { ...mob, fanatics: 0 }).total + 50)
  const list = { ...DEFAULT_LISTS[1], points: 3000, units: [...DEFAULT_LISTS[1].units, unitByNames(O, 'night-goblin-mob', 20, { fanatics: 3 })] }
  assert.ok(checkList(list).problems.some(p => /at most 2 Fanatics/.test(p)))
})

const battle = (seed = 3) => {
  const g = createGame({ lists: withFanatics(2), seed, terrain: false })
  const mob = g.units.find(u => u.entryId === 'night-goblin-mob')
  const halb = g.units.find(u => u.entryId === 'state-troops')
  Object.assign(mob, { placed: true, pos: { x: 36, y: 14 }, facing: Math.PI / 2, files: 7 })
  Object.assign(halb, { placed: true, pos: { x: 36, y: 24 }, facing: -Math.PI / 2, files: 10 })
  startBattle(g, 1); beginTurn(g)
  g.sub = 'start'
  return { g, mob, halb }
}

test('a Fanatic is released within 3" of its mob, cannot be charged, and does not move in Remaining Moves', () => {
  const { g, mob, halb } = battle()
  assert.equal(mob.fanaticsHidden, 2)
  assert.equal(canRelease(g, mob).ok, true)
  assert.equal(releaseFanatic(g, mob, { x: 36, y: 18.5 }).ok, false) // too far (the mob's front is at y 14)
  const r = releaseFanatic(g, mob, { x: 36, y: 16 })
  assert.equal(r.ok, true, r.reason)
  assert.equal(mob.fanaticsHidden, 1)
  const f = r.fanatic
  assert.ok(isFanatic(f) && onTable(g).includes(f))
  assert.equal(canDeclareCharge(g, halb, f).ok, false)
  assert.match(checkMove(g, f, [{ type: 'forward', d: 1 }]).reason, /Compulsory/)
})

test('a Fanatic spins through a unit, hitting it with D6 Strength 5 AP -3 hits, and ends clear of it', () => {
  for (let seed = 1; seed <= 15; seed++) {
    const { g, mob, halb } = battle(seed)
    const f = releaseFanatic(g, mob, { x: 36, y: 16 }).fanatic
    const before = halb.status.woundsTaken || 0
    const r = moveFanatic(g, f, Math.PI / 2) // straight down the table at the halberdiers
    const text = g.log.map(l => l.text).join('\n')
    if (r.distance >= 8) { // far enough to reach them (8" from the Fanatic's centre)
      assert.ok(r.victims.includes(halb), `seed ${seed}: ${r.distance}"`)
      assert.match(text, /Strength 5 hits, AP -3/)
      if (!f.status.removed) assert.ok(centre(f).y > 27.4, `seed ${seed}: ended at ${centre(f).y}`)
    }
    assert.ok((halb.status.woundsTaken || 0) >= before)
  }
})

test('a unit that moves through a Fanatic suffers its hits; a double or another Fanatic removes it', () => {
  const { g, mob, halb } = battle(5)
  const f = releaseFanatic(g, mob, { x: 36, y: 16 }).fanatic
  f.pos = { x: 36, y: 22 } // just in front of the halberdiers
  g.active = 0; g.sub = 'remaining'
  halb.status.moved = false
  const chk = makeMove(g, halb, [{ type: 'forward', d: 3 }])
  assert.equal(chk.ok, true, chk.reason)
  assert.match(g.log.map(l => l.text).join('\n'), /moves through a Fanatic/)
  // two Fanatics meeting are both removed
  g.active = 1; g.sub = 'start'
  const f2 = releaseFanatic(g, mob, { x: 33, y: 16 }).fanatic
  if (f2 && !f.status.removed) {
    f.pos = { x: 33, y: 19 }
    moveFanatic(g, f2, Math.PI / 2)
    assert.ok(f.status.removed || f2.status.removed)
  }
})

test('a charge through a Fanatic takes its hits; Fanatics score no victory points', async () => {
  const { score } = await import('./victory.js')
  const { sweptThroughFanatics } = await import('./fanatics.js')
  const { g, mob, halb } = battle(8)
  const f = releaseFanatic(g, mob, { x: 36, y: 16 }).fanatic
  f.pos = { x: 36, y: 21 }
  const from = { pos: { ...halb.pos }, facing: halb.facing }
  halb.pos = { x: 36, y: 18.5 } // as if it had charged up the table past the Fanatic
  sweptThroughFanatics(g, halb, from)
  assert.match(g.log.map(l => l.text).join('\n'), /State Troops moves through a Fanatic/)
  f.status.removed = true
  assert.ok(!score(g).why[0].some(w => /Fanatic/.test(w)))
})
