// WAP Rulebook p.34 (Choosing Spells): a Wizard's spells are chosen, in the army list and again before the battle.
// And the rule help for the army builder.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { newUnit, findEntry, armyEntries, checkList } from './roster.js'
import { spellOptions, setSpells } from './magic.js'
import { act, checkAction } from './actions.js'
import { LORES } from '../data/wap/lores.js'
import { ruleHelp } from '../data/wap/ruleHelp.js'

const wizardEntry = () => armyEntries('empire').find(e => /^battle-wizards-/.test(e.id) && (e.lores || []).includes('fire'))
const list = (...wizards) => ({ name: 't', army: 'empire', points: 2000, units: [...wizards, newUnit(findEntry('empire', 'halberdiers'))] })
const wizard = chosen => ({ ...newUnit(wizardEntry()), lore: 'fire', ...(chosen ? { chosenSpells: chosen } : {}) })
const fire = () => LORES.fire.spells.filter(s => !s.signature && s.number <= 3).map(s => s.id)
const battle = (...wizards) => {
  const g = createGame({ lists: [list(...wizards), list()], seed: 4, terrain: false })
  return { g, ws: g.units.filter(u => u.side === 0 && u.wizard) }
}

test('the spells ticked in the army list are the ones the Wizard has, with the Signature spell', () => {
  const level = battle(wizard()).ws[0].wizard.level
  const want = fire().slice(-level)
  const { ws } = battle(wizard(want))
  for (const id of want) assert.ok(ws[0].wizard.spells.includes(id), id)
  assert.ok(ws[0].wizard.spells.includes(LORES.fire.spells.find(s => s.signature).id))
})
test('before the battle they can be chosen again', () => {
  const { g, ws } = battle(wizard())
  const o = spellOptions(g, ws[0])
  const want = o.pool.slice(0, o.count).map(s => s.id)
  assert.equal(setSpells(g, ws[0], want).ok, true)
  for (const id of want) assert.ok(ws[0].wizard.spells.includes(id))
})
test('only as many as its level, and only from the numbers its level allows', () => {
  const { g, ws } = battle(wizard())
  const o = spellOptions(g, ws[0])
  assert.equal(setSpells(g, ws[0], []).ok, false)
  const high = LORES.fire.spells.find(s => !s.signature && s.number > o.level + 2)
  if (high) assert.equal(setSpells(g, ws[0], [...o.pool.slice(0, o.count - 1).map(s => s.id), high.id]).ok, false)
})
test('two Wizards of one army may not share a spell while others are left', () => {
  const { g, ws } = battle(wizard(), wizard())
  const [a, b] = ws
  const theirs = b.wizard.spells.find(id => spellOptions(g, a).pool.some(s => s.id === id))
  const o = spellOptions(g, a)
  const rest = o.pool.map(s => s.id).filter(id => id !== theirs && !o.taken.has(id)).slice(0, o.count - 1)
  if (o.pool.filter(s => !o.taken.has(s.id)).length >= o.count) assert.equal(setSpells(g, a, [theirs, ...rest]).ok, false)
})
test('once the battle has started the choice is closed', () => {
  const { g, ws } = battle(wizard())
  const want = ws[0].wizard.spells
  g.phase = 'movement'
  assert.equal(setSpells(g, ws[0], want).ok, false)
})
test('the choice is an action, so it replays and works online', async () => {
  const { g, ws } = battle(wizard())
  const o = spellOptions(g, ws[0])
  const action = { type: 'setSpells', unit: ws[0].id, spells: o.pool.slice(0, o.count).map(s => s.id) }
  assert.ok(!checkAction(action), String(checkAction(action)))
  const r = await act(g, action, {})
  assert.equal(r.ok, true)
  assert.equal(g.actions.at(-1).type, 'setSpells')
})
test('special rules explain themselves', () => {
  for (const [army, rule] of [['high-elves', 'Martial Prowess'], ['high-elves', 'Elven Grace'], ['empire', 'Flammable'], ['bretonnia', 'The Grail Vow'], ['wood-elves', 'Forest Strider'], ['orcs-goblins', 'Dodge (5+)']]) {
    assert.ok(ruleHelp(army, null, rule)?.[0].length > 20, rule)
  }
})
test('the Expendable warning names the units it means, and goes when they do', () => {
  const unit = id => newUnit(findEntry('skaven', id))
  const slaves = armyEntries('skaven').find(e => /slave/i.test(e.name) && e.category === 'core').id
  const warn = units => checkList({ army: 'skaven', points: 2000, units }).problems.filter(p => /Expendable/.test(p))
  assert.match(warn([unit(slaves)])[0], /Expendable: Skavenslaves/)
  assert.deepEqual(warn([]), [])
})
