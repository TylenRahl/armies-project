// The choices of lords and heroes in the army list builder (2026-12-11: the Orcs' kind upgrade was shown as their
// weapon, the General's weapon list sat under a "Wizard" heading, and "(Black Orc only)" was not enforced).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findEntry, newUnit, checkList, onlyWhy, oneOnly, armyEntries, PLAYABLE } from './roster.js'

const boss = () => findEntry('orcs-goblins', 'orc-bosses-orc-warboss')
const at = (list, name) => list.findIndex(o => o.name === name)
const problems = sel => checkList({ army: 'orcs-goblins', points: 2000, units: [sel] }).problems.join('\n')

test('an Orc Warboss is offered each weapon as a choice of its own', () => {
  const e = boss()
  for (const w of ['Additional hand weapon', 'Spear', 'Light lance', 'Polearm', 'Great weapon']) assert.ok(at(e.options, w) >= 0, w)
})
test('a common Orc takes one of those weapons, a Black Orc may take several (WAP O&G p.19)', () => {
  const e = boss(); const sel = newUnit(e)
  sel.options = [at(e.options, 'Spear'), at(e.options, 'Great weapon')]
  assert.match(problems(sel), /only one of Spear, Great weapon/)
  sel.equipment = at(e.equipment, 'Black Orc')
  assert.doesNotMatch(problems(sel), /only one of/)
  assert.equal(oneOnly(e, sel, e.options[sel.options[0]]), false)
})
test('heavy armour is for Black Orcs only, medium for Common and Black Orcs', () => {
  const e = boss(); const sel = newUnit(e)
  const heavy = e.armor[at(e.armor, 'Heavy armour (Black Orc only)')]
  const medium = e.armor[at(e.armor, 'Medium armour (Common and Black Orc only)')]
  assert.deepEqual([!!onlyWhy(e, sel, heavy), !!onlyWhy(e, sel, medium)], [true, false])
  sel.equipment = at(e.equipment, 'Savage Orc')
  assert.deepEqual([!!onlyWhy(e, sel, heavy), !!onlyWhy(e, sel, medium)], [true, true])
  sel.equipment = at(e.equipment, 'Black Orc')
  assert.deepEqual([!!onlyWhy(e, sel, heavy), !!onlyWhy(e, sel, medium)], [false, false])
})
test('"on foot only" is refused to a rider', () => {
  const e = findEntry('knightland', 'lords-baron'); const sel = newUnit(e)
  const polearm = e.equipment.find(o => /on foot only/.test(o.name))
  sel.mount = e.mounts.findIndex(m => m.name !== 'On foot')
  assert.ok(onlyWhy(e, sel, polearm))
  sel.mount = at(e.mounts, 'On foot')
  assert.equal(onlyWhy(e, sel, polearm), null)
})
test('every character of every army starts with no refused choice', () => {
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army).filter(e => ['lords', 'heroes', 'characters'].includes(e.category))) {
      const sel = newUnit(e)
      for (const c of [e.equipment?.[sel.equipment], e.armor?.[sel.armor], ...sel.options.map(i => e.options[i])]) assert.equal(onlyWhy(e, sel, c), null, `${army} ${e.name}: ${c?.name}`)
    }
  }
})
test('only the Orc Bosses are held to one weapon; others who "may choose any" may have several', () => {
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army)) {
      if (/^orc-bosses-/.test(e.id)) continue
      assert.ok(!e.options.some(o => o.group === 'any-weapon'), `${army} ${e.name}`)
    }
  }
})
test('no unit of any army is refused one of its own choices by a kind written in the plural', () => {
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army).filter(e => !['lords', 'heroes', 'characters'].includes(e.category))) {
      for (const o of [...(e.armor || []), ...e.options].filter(o => !/on foot/i.test(o.name))) assert.equal(onlyWhy(e, newUnit(e), o), null, `${army} ${e.name}: ${o.name}`)
    }
  }
})
