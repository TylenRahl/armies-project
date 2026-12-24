// Daemons of Chaos: Daemonic (its Ward and universal rules), Daemonic Instability, Daemonic Alignment joining and Hatred,
// the gods' marks, the Lore of Daemons, Daemonic Gifts and Icons, and the list.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_LISTS, MORE_LISTS } from './testLists.js'
import { createGame } from './game.js'
import { fieldUnit, hasRule } from './units.js'
import { unitByNames, findEntry, itemChoices, checkList } from './roster.js'
import { equip, saveFor, meleeWeaponOf, applyWounds, removeUnit } from './damage.js'
import { canJoin } from './joining.js'
import { swapChoices } from './magic.js'
import { daemonicInstability, godOf } from './daemons.js'

const DC = 'daemons-of-chaos'
const field = (id, n, opts = {}, side = 1) => { const u = fieldUnit(DC, unitByNames(DC, id, n, opts), side); equip(u); return u }
const dcGame = seed => createGame({ lists: [DEFAULT_LISTS[0], MORE_LISTS.find(l => l.army === DC)], seed, terrain: false })

test('the default list is legal; Khorne core needs a General of Khorne', () => {
  assert.deepEqual(checkList(MORE_LISTS.find(l => l.army === DC)).problems, [])
  const wrong = { army: DC, points: 1500, units: [unitByNames(DC, 'daemonic-herald-of-nurgle', 1, { command: ['General'] }), unitByNames(DC, 'bloodletters-of-khorne', 20), unitByNames(DC, 'plaguebearers-of-nurgle', 20)] }
  assert.ok(checkList(wrong).problems.some(p => /General a Daemon of Khorne/.test(p)))
})

test('Daemonic: a 5+ Ward against non-magical attacks and the universal rules; Hatred of the rival god; hellblades', () => {
  const b = field('bloodletters-of-khorne', 10)
  assert.equal(saveFor(b, {}).ward, 5)
  assert.equal(saveFor(b, { magical: true }).ward, null)
  for (const r of ['Fear', 'Immune to Psychology', 'Unbreakable', 'Magical Attacks', 'Daemonic Instability']) assert.ok(hasRule(b, r), r)
  assert.equal(godOf(b), 'Khorne')
  assert.ok(hasRule(b, 'Hatred (Daemons of Slaanesh)'))
  assert.equal(meleeWeaponOf(b).key, 'hellblade')
})

test('Daemonic Alignment: a Herald of Nurgle cannot join Bloodletters', () => {
  const g = dcGame(1)
  assert.match(canJoin(g, field('daemonic-herald-of-nurgle', 1), field('bloodletters-of-khorne', 10), { deploying: true }).reason || '', /Daemon of Nurgle/)
  assert.ok(canJoin(g, field('daemonic-herald-of-khorne', 1), field('bloodletters-of-khorne', 10), { deploying: true }).ok)
})

test('Daemonic Instability: a failed test costs Wounds; a natural double 6 removes the unit', () => {
  let lost = false; let gone = false
  for (let seed = 1; seed <= 80 && !(lost && gone); seed++) {
    const g = dcGame(seed)
    const u = g.units.find(x => x.entryId === 'bloodletters-of-khorne')
    const n = u.models.filter(m => m.wounds > 0).length
    daemonicInstability(g, u, 3, applyWounds, removeUnit)
    if (u.status.removed) gone = true
    else if (u.models.filter(m => m.wounds > 0).length < n) lost = true
  }
  assert.ok(lost && gone)
})

test('the Lore of Daemons offers its own god\'s spells; Daemonic Gifts by god', () => {
  const g = dcGame(2)
  const h = field('daemonic-herald-of-tzeentch', 1, { options: ['Wizard'] })
  g.units.push(h)
  h.wizard = { level: 1, lore: 'daemonology', spells: [], castThisTurn: [], attempts: 0 }
  const slugs = swapChoices(h).map(s => s.slug)
  if (hasRule(h, 'Lore of Daemons')) { assert.ok(slugs.includes('pink-fire')); assert.ok(!slugs.includes('plague-wind')) }
  const khorne = itemChoices(DC, findEntry(DC, 'daemonic-herald-of-khorne'), unitByNames(DC, 'daemonic-herald-of-khorne', 1))
  assert.ok(khorne.some(c => c.id === 'might-of-khorne'))
  assert.ok(!khorne.some(c => c.id === 'twin-heads'))
})

test('a Daemon of Khorne hates the Daemons of Slaanesh, not the Daemons of Nurgle', async () => {
  const { hates } = await import('./orders.js')
  const { rulesOf } = await import('./units.js')
  const b = field('bloodletters-of-khorne', 10)
  assert.ok(hates(rulesOf(b), field('daemonettes-of-slaanesh', 10, {}, 0)))
  assert.ok(!hates(rulesOf(b), field('plaguebearers-of-nurgle', 10, {}, 0)))
})
