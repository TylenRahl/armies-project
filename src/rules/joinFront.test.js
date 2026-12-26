// WAP Rulebook p.99-100 (Position in the Unit, Different Sized Bases): a character that joins a unit goes into its
// front rank and a model moves to the back. Only a base that does not fit stands beside it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, alive } from './units.js'
import { unitByNames, armyEntries, newUnit } from './roster.js'
import { joinedPlaces, placesTaken } from './joining.js'
import { slotsWithJoined } from '../view/joinedSlots.js'

const MM = 1 / 25.4
const regiment = (base = 20) => { const u = fieldUnit('empire', unitByNames('empire', 'halberdiers', 20, {}), 0); u.base = { w: base * MM, d: base * MM }; u.files = 5; u.pos = { x: 30, y: 20 }; u.facing = -Math.PI / 2; return u }
const hero = (w, d = w) => { const c = fieldUnit('empire', newUnit(armyEntries('empire').find(e => e.id === 'commanders-captain')), 0); c.base = { w: w * MM, d: d * MM }; return c }
const withHero = (h, c) => { h.joined = [c]; c.status.joinedTo = h.id; return h }

for (const [mine, theirs] of [[20, 20], [25, 20], [30, 20], [20, 25], [25, 25]]) {
  test(`a ${mine}mm hero joining ${theirs}mm troops goes in the front rank, and one model moves to the back`, () => {
    const h = withHero(regiment(theirs), hero(mine))
    const p = joinedPlaces(h)
    assert.deepEqual([p.front.length, p.flank.length, p.rear.length], [1, 0, 0])
    assert.ok(p.front[0].model, 'a model was moved')
    const slots = slotsWithJoined(h)
    assert.equal(slots.length, alive(h).length + 1, 'everyone is still there')
    assert.equal(slots.find(s => s.unit === h.joined[0]).rank, 0)
    assert.equal(slots.find(s => s.model === p.front[0].model).rank, Math.max(...slots.map(s => s.rank)), 'the moved model is at the back')
  })
}
test('a rider on a base two models deep takes the places of two models', () => {
  const h = withHero(regiment(25), hero(25, 50))
  const p = joinedPlaces(h)
  assert.deepEqual([p.front.length, p.flank.length], [1, 0])
  assert.deepEqual(placesTaken(h.joined[0], h), { wide: 1, deep: 2 })
  assert.equal(slotsWithJoined(h).length, alive(h).length + 1)
})
test('a 40mm base among 20mm troops takes two places in the front rank', () => {
  const h = withHero(regiment(20), hero(40))
  const p = joinedPlaces(h)
  assert.deepEqual([p.front.length, p.flank.length], [2, 0])
  assert.equal(slotsWithJoined(h).length, alive(h).length + 1)
})
test('a base that does not fit the ranks stands beside the front rank', () => {
  const h = withHero(regiment(20), hero(50, 75))
  assert.equal(joinedPlaces(h).flank.length, 1)
})
test('no model is drawn underneath a deep or wide character, even in a thin unit', () => {
  for (const [w, d, count] of [[25, 50, 7], [25, 50, 20], [50, 50, 12]]) {
    const h = withHero(regiment(25), hero(w, d))
    h.models = h.models.slice(0, count)
    const slots = slotsWithJoined(h)
    const c = slots.find(s => s.unit === h.joined[0])
    for (const s of slots.filter(s => s !== c)) {
      const apart = Math.abs(s.at.x - c.at.x) >= (w + 25) / 2 * MM - 0.05 || Math.abs(s.at.y - c.at.y) >= (d + 25) / 2 * MM - 0.05
      assert.ok(apart, `${w}x${d} in ${count}: a model at ${(s.at.x - c.at.x) / MM}, ${(s.at.y - c.at.y) / MM}`)
    }
    assert.equal(slots.length, count + 1)
  }
})
