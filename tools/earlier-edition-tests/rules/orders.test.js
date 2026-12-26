// The Knightly Orders (magic-item__order-of-the-*.md), the Witch Hunter's specialisms
// (special-rules__suffer-not.md), Evasive, Fear of Elves, Hatred (X), wolf hammers, wicked claws, and the
// Lore of Brawn / Cunning swap with Gaze of Brawn and Cunning's Curse.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS } from './testLists.js'
import { createGame } from './game.js'
import { fieldUnit, rulesOf, hasRule } from './units.js'
import { unitByNames, checkList } from './roster.js'
import { equip, saveFor, itemSaveRerolls } from './damage.js'
import { canJoin } from './joining.js'
import { chargeRoll } from './charge.js'
import { canEvade } from './shooting.js'
import { hates, orderOf, isOrderMaster } from './orders.js'
import { swapChoices, swapForSignature, generateSpells } from './magic.js'
import { effects } from './spells.js'
import { SPELLS } from '../data/spells.js'

const E = 'empire-of-man'
const O = 'orc-and-goblin-tribes'
const field = (army, id, n, opts = {}, side = 0) => { const u = fieldUnit(army, unitByNames(army, id, n, opts), side); equip(u); return u }

test('Orders: each gives its models its rules; the masters (Inner Circle, Grand and Chapter Masters) get more', () => {
  const ic = field(E, 'inner-circle-knights-panther', 5)
  assert.equal(orderOf(ic), 'panther'); assert.ok(isOrderMaster(ic))
  assert.ok(hasRule(ic, 'Magic Resistance') && rulesOf(ic).some(r => /^Hatred \(Warriors of Chaos/.test(r)))
  const k = field(E, 'empire-knights-panther', 5)
  assert.ok(!hasRule(k, 'Magic Resistance') && !isOrderMaster(k))
  assert.ok(hasRule(field(E, 'empire-knights-white-wolf', 5), 'Furious Charge'))
  const sun = field(E, 'empire-knights-blazing-sun', 5)
  assert.ok(hasRule(sun, 'Evasive') && hasRule(sun, 'Flaming Attacks'))
  const gravefather = field(E, 'inner-circle-knights-gravefather', 5)
  assert.ok(hasRule(gravefather, 'Fear') && hasRule(gravefather, 'Magical Attacks'))
  assert.equal(saveFor(gravefather, {}).ward, 6)
  assert.equal(saveFor(gravefather, { magical: true }).ward, null)
  assert.equal(saveFor(field(E, 'inner-circle-knights-white-wolf', 5), { flaming: true }).ward, 5)
  const gm = field(E, 'grand-master', 1, { options: ['Order of the Fiery Heart'] })
  assert.equal(orderOf(gm), 'fiery-heart'); assert.ok(isOrderMaster(gm))
})

test('Hatred (X): enemy Wizards, Orcs & Goblins, armies by name', () => {
  const orcs = field(O, 'orc-mob', 10, {}, 1)
  const shaman = field(O, 'orc-weirdboy', 1, {}, 1)
  shaman.wizard = { level: 1 }
  assert.ok(hates(['Hatred (enemy Wizards + Orcs & Goblins)'], orcs))
  assert.ok(hates(['Hatred (enemy Wizards)'], shaman))
  assert.ok(!hates(['Hatred (enemy Wizards)'], orcs))
  assert.ok(!hates(['Hatred (Undead models)'], orcs))
  assert.ok(hates(['Hatred (all enemies)'], orcs))
})

test('Witch Hunter: its specialism for itself and the unit it joins; one specialism in the list', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const wh = field(E, 'witch-hunter', 1, { options: ['The Mutant'] })
  const st = field(E, 'state-troops', 20)
  assert.ok(hasRule(wh, 'Magic Resistance'))
  assert.ok(canJoin(g, wh, st, { deploying: true }).ok)
  st.joined = [wh]
  assert.ok(rulesOf(st).includes('Hatred (Warriors of Chaos + Beastmen Brayherds)'))
  const list = { ...DEFAULT_LISTS[0], units: [...DEFAULT_LISTS[0].units, unitByNames(E, 'witch-hunter', 1, { options: ['The Witch', 'The Daemon'] })] }
  assert.ok(checkList(list).problems.some(p => /only one of/.test(p)))
})

test('Joining: Harald only Knights Panther; the Fiery Heart only its masters and priests of Founder', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const harald = field(E, 'gunnery-captain', 1)
  assert.match(canJoin(g, harald, field(E, 'empire-knights', 5), { deploying: true }).reason, /Knights Panther/)
  assert.ok(canJoin(g, harald, field(E, 'empire-knights-panther', 5), { deploying: true }).ok)
  const fiery = field(E, 'empire-knights-fiery-heart', 5)
  assert.match(canJoin(g, field(E, 'grand-master', 1, { options: ['Order of the Knights Panther'] }), fiery, { deploying: true }).reason, /Fiery Heart/)
  assert.ok(canJoin(g, field(E, 'grand-master', 1, { options: ['Order of the Fiery Heart'] }), fiery, { deploying: true }).ok)
})

test('Knights Panther re-roll a natural 1 on the Charge roll; others do not', () => {
  let seen = 0
  for (let seed = 1; seed <= 60; seed++) {
    const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
    const r = chargeRoll(g, field(E, 'empire-knights-panther', 5))
    if (r.panther != null) seen++
    const g2 = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
    assert.equal(chargeRoll(g2, field(E, 'empire-knights', 5)).panther, null)
  }
  assert.ok(seen > 5, `a natural 1 came up ${seen} times in 60`)
})

test('Wolf hammers and wicked claws come from the data', () => {
  const ww = field(E, 'empire-knights-white-wolf', 5, { equipment: 'Hand weapons, Wolf hammers' })
  assert.equal(ww.kit.melee[0].key, 'wolf hammer')
  assert.equal(field(E, 'great-gryphon-knights', 3).mount.claws, true)
  assert.equal(field(E, 'empire-knights', 5).mount.claws, false)
})

test('Evasive: offered once a turn in the enemy Shooting phase, not when engaged', () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const sun = field(E, 'empire-knights-blazing-sun', 5, {}, 0)
  Object.assign(sun, { placed: true, pos: { x: 30, y: 30 } })
  g.units.push(sun)
  g.phase = 'shooting'; g.active = 1; g.round = 2
  assert.ok(canEvade(g, sun))
  sun.status.evaded = '2:1'
  assert.ok(!canEvade(g, sun))
  sun.status.evaded = null; sun.status.engaged = true
  assert.ok(!canEvade(g, sun))
  g.active = 0; sun.status.engaged = false
  assert.ok(!canEvade(g, sun))
})

test('Lore of Brawn: swap for the signature spell or Gaze of Brawn; the line hits every model under it', async () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 3, terrain: false })
  const wb = field(O, 'orc-weirdboy', 1, { lore: 'war-cry-magic' }, 1)
  g.units.push(wb)
  generateSpells(g, wb)
  const takes = swapChoices(wb).map(s => s.slug)
  assert.ok(takes.includes('gaze-of-brawn'), takes.join())
  swapForSignature(g, wb, wb.wizard.spells[0], 'gaze-of-brawn')
  assert.ok(wb.wizard.spells.includes('gaze-of-brawn'))
  const st = field(E, 'state-troops', 20, {}, 0)
  for (const u of [wb, st]) u.placed = true
  wb.pos = { x: 30, y: 20 }; wb.facing = Math.PI / 2
  st.pos = { x: 30, y: 26 }; st.facing = -Math.PI / 2; st.files = 5
  g.units.push(st)
  const before = st.models.filter(m => m.wounds > 0).length
  await effects.resolve(g, wb, SPELLS['gaze-of-brawn'], st, {})
  assert.match(g.log.map(l => l.text).join('\n'), /Gaze of Brawn, \d+ models? under the line/)
  assert.ok(st.models.filter(m => m.wounds > 0).length <= before)
})

test("Cunning's Curse: natural 6 armour saves are re-rolled", () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 1, terrain: false })
  const st = field(E, 'state-troops', 10)
  st.status.morksCurse = 1
  const r = itemSaveRerolls(g, st, 'armour', [6, 6, 3], d => d >= 5)
  assert.match(r.note, /Cunning's Curse: 2 natural 6s re-rolled/)
})
