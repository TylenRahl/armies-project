// Tests for the WAP adapter: every army converts, entries have stat lines and prices, the Lord/Hero
// split follows the documented heuristic, every entry can be fielded as a battle unit at its minimum
// size, and the two default lists are legal under checkList (WAP Rulebook p.83 composition).

import test from 'node:test'
import assert from 'node:assert/strict'
import { ARMIES, MOUNTS, PLAYABLE, ARMY_NAMES, companionRows } from './adapter.js'
import { WAP_ARMIES } from './index.js'
import { newUnit, checkList, findEntry } from '../../rules/roster.js'
import { fieldUnit } from '../../rules/units.js'
import { DEFAULT_LISTS } from '../../rules/defaultLists.js'

test('all 26 armies are present, named, and have characters and core units', () => {
  assert.equal(PLAYABLE.length, 26)
  for (const id of PLAYABLE) {
    assert.ok(ARMY_NAMES[id], `${id} has a display name`)
    const units = ARMIES[id].units
    assert.ok(units.some(e => e.category === 'lords' || e.category === 'heroes'), `${id} has characters`)
    assert.ok(units.some(e => e.category === 'core'), `${id} has core units`)
  }
  assert.equal(ARMY_NAMES.empire, 'The Empire')
  assert.equal(ARMY_NAMES['orcs-goblins'], 'Orcs & Goblins')
})

test('every entry has a stat line, numeric points, a source and a unique id', () => {
  for (const id of PLAYABLE) {
    const seen = new Set()
    for (const e of ARMIES[id].units) {
      assert.ok(e.profile.length > 0, `${id}/${e.id} has a profile`)
      assert.equal(typeof e.points, 'number', `${id}/${e.id} points`)
      assert.ok(Number.isFinite(e.points), `${id}/${e.id} points finite`)
      assert.ok(!seen.has(e.id), `${id}/${e.id} id is unique`)
      seen.add(e.id)
      assert.match(e.source, /^WAP .+ p\.\d+$/)
    }
  }
  assert.ok(Object.keys(MOUNTS).length > 50)
})

test('Lord and Hero split: allowance of 100+ points or Level 3 wizard is a Lord', () => {
  const E = ARMIES.empire.units
  const cat = id => E.find(e => e.id === id).category
  assert.equal(cat('commanders-general'), 'lords')
  assert.equal(cat('commanders-captain'), 'heroes')
  assert.equal(cat('battle-wizards-battle-wizard-lord'), 'lords')
  assert.equal(cat('battle-wizards-battle-wizard'), 'heroes')
  assert.equal(E.find(e => e.id === 'commanders-general').points, 95)
  assert.ok(E.find(e => e.id === 'commanders-captain').command.some(c => c.name === 'Battle Standard Bearer'))
  assert.ok(E.find(e => e.id === 'commanders-general').mounts.some(m => m.name === 'Warhorse'))
  assert.ok(!E.find(e => e.id === 'commanders-captain').mounts.some(m => /Griffon/.test(m.name)), 'Griffon is General only')
})

test('base sizes take the first size, in mm', () => {
  assert.deepEqual(findEntry('empire', 'halberdiers').base.model, [20, 20])
  assert.deepEqual(findEntry('empire', 'knights').base.model, [25, 50])
})

test('fieldUnit succeeds for every entry of every army at its minimum size', () => {
  const failures = []
  let n = 0
  for (const id of PLAYABLE) {
    for (const e of ARMIES[id].units) {
      n++
      try {
        const u = fieldUnit(id, newUnit(e), 0)
        assert.ok(u.models.length >= 1)
      } catch (err) { failures.push(`${id}/${e.id}: ${err.message}`) }
    }
  }
  assert.ok(n > 1000)
  assert.deepEqual(failures, [], failures.slice(0, 20).join('\n'))
})

test('default lists are legal', () => {
  assert.equal(DEFAULT_LISTS.length, 2)
  assert.equal(DEFAULT_LISTS[0].army, 'empire')
  assert.equal(DEFAULT_LISTS[1].army, 'orcs-goblins')
  for (const l of DEFAULT_LISTS) {
    const r = checkList(l)
    assert.deepEqual(r.problems, [], l.name)
    assert.ok(r.total <= l.points && r.total > l.points - 150, `${l.name}: ${r.total} points`)
  }
})

test('checkList enforces the WAP composition', () => {
  const l = { ...DEFAULT_LISTS[0], units: DEFAULT_LISTS[0].units.slice(0, 4) }
  const p = checkList(l).problems.join('\n')
  assert.match(p, /Core, Special or Rare unit/) // WAP Rulebook p.83 minimum units
  const noGeneral = { ...DEFAULT_LISTS[0], units: DEFAULT_LISTS[0].units.slice(3) }
  assert.match(checkList(noGeneral).problems.join('\n'), /needs a General/)
  const total = Object.keys(WAP_ARMIES).length
  assert.equal(total, 26)
})

// WAP Kingdoms of Ind p.10: "A Beastmaster may be accompanied by up to a total of 5 Tigers" - a companion, not a second character
test('a priced companion row named in the notes is an option, not a separate character', () => {
  const ind = ARMIES['kingdoms-of-ind'].units
  assert.equal(ind.filter(e => e.name === 'Tiger').length, 0)
  const bm = ind.find(e => e.id === 'beastmaster')
  const tiger = bm.options.find(o => o.name === 'Tiger')
  assert.equal(tiger.points, 20)
  assert.equal(tiger.maximum, 5)
  // alternatives stay separate characters ("General 95 / Captain 55")
  assert.ok(ind.some(e => e.name === 'Rajah') && ind.some(e => e.name === 'Maharajah'))
  assert.equal(companionRows({ profiles: [{ name: 'A', points: 5 }, { name: 'Hound', points: 7 }], notes: ['An A may be accompanied by up to 2 Hounds.'] }).size, 1)
  assert.equal(companionRows({ profiles: [{ name: 'A', points: 5 }, { name: 'B', points: 7 }], notes: ['One B may carry the Battle Standard'] }).size, 0)
})

// WAP Rulebook p.54-55 (troop types): a character on a Shrine mount is a Shrine (chariot-like), with the mount's rows.
test('Shrine mounts are fieldable: Great Bell, Plague Furnace, War Altar of Victory', () => {
  const cases = [['ratmen', 'grey-seer', 'Great Bell'], ['ratmen', 'plague-priests-plaguelord', 'Plague Furnace'],
    ['estalia', 'priests-of-victory-high-priest-of-victory', 'Altar of Victory'], ['estalia', 'priests-of-victory-priest-of-victory', 'Altar of Victory']]
  for (const [army, id, mount] of cases) {
    const e = ARMIES[army].units.find(x => x.id === id)
    const u = newUnit(e); u.mount = e.mounts.findIndex(m => m.name === mount)
    assert.ok(u.mount >= 0, `${id} offers ${mount}`)
    const f = fieldUnit(army, u, 0, e)
    assert.equal(f.unplayableMount, undefined, mount)
    assert.deepEqual(f.troopType, ['Shrine', 'Character'])
    assert.equal(f.category, 'chariot')
    assert.ok(typeof f.models[0].profile.M === 'number' && f.models[0].profile.M > 0, `${mount} has a Movement`)
  }
})

// WAP Rulebook p.54-55 (Shrines, Chariots), p.67-68 (War Machines), p.42 (Fly); each mount's own army-book page.
test('the remaining character mounts are fieldable with the right troop type, Wounds and Unit Strength', async () => {
  const { unitStrength, losValue } = await import('../../rules/troops.js')
  // [army, entry, mount, troop type, category, model Wounds, Unit Strength]
  const cases = [
    ['dogs-of-war', 'paymaster', 'Paycart', 'Shrine', 'chariot', 5, 5], // Paycart W3 + Paymaster 2 (Dogs of War p.22)
    ['chaos-dwarfs', 'sorcerers-of-bullfather-sorcerer-prophet', 'Altar of Bullfather', 'War Machine', 'war machine', 5, 5], // 2 Altar Guards + 3 (p.15)
    ['dwarfs', 'runesmiths-runelord', 'Rune Anvil', 'War Machine', 'war machine', 5, 5], // (Dwarfs p.18)
    ['ogre-clans', 'butchers-slaughtermaster', 'Great Mawpot', 'War Machine', 'war machine', 5, 2], // US 2 (Ogre Clans p.19)
    ['empire', 'outlaw-captain', 'the War Altar of Wolffather', 'Chariot', 'chariot', 8, 8], // as the War Altar (Empire p.4)
    ['chaos-daemons', 'bloodmaster', 'Blood Throne', 'Chariot', 'chariot', 6, 6],
    ['kingdoms-of-ind', 'rajahs-rajah', 'Royal Elephant', 'Monstrous Creature', 'monster', 7, 9],
    ['kingdoms-of-ind', 'rajahs-rajah', 'Thronebearers', 'Infantry', 'infantry', 2, 5], // +4 Unit Strength (Ind p.13)
    ['chaos-dwarfs', 'sorcerers-of-bullfather-sorcerer-prophet', 'Palanquin', 'Infantry', 'infantry', 3, 5], // (Chaos Dwarfs p.14)
    ['ratmen', 'grey-seer', 'War-litter', 'Infantry', 'infantry', 3, 1],
    ['halflings', 'officials-sheriff', 'Ogre Bodyguard', 'Monstrous Infantry', 'infantry', 2, 3], // US 3, LoS 2 (Halflings p.13)
    ['orcs-goblins', 'beast-boss', 'Great Cave Cave Beast', 'Monstrous Beast', 'cavalry', 2, 3],
    ['araby', 'sorcerers-magus', 'Flying Carpet', 'Infantry', 'infantry', 3, 1] // Fly (10) (Araby p.10)
  ]
  for (const [army, id, mount, tt, cat, W, us] of cases) {
    const e = ARMIES[army].units.find(x => x.id === id)
    const u = newUnit(e); u.mount = e.mounts.findIndex(m => m.name.toLowerCase() === mount.toLowerCase())
    assert.ok(u.mount >= 0, `${id} offers ${mount}`)
    const f = fieldUnit(army, u, 0, e)
    assert.equal(f.unplayableMount, undefined, mount)
    assert.equal(f.troopType[0], tt, mount)
    assert.equal(f.category, cat, mount)
    assert.equal(f.models[0].wounds, W, `${mount} Wounds`)
    assert.equal(unitStrength(f), us, `${mount} Unit Strength`)
  }
  assert.ok(fieldUnit('ogre-clans', Object.assign(newUnit(ARMIES['ogre-clans'].units.find(x => x.id === 'butchers-slaughtermaster')), { mount: 1 }), 0).special.has('Vessel of the Gulping God'))
  const carpet = fieldUnit('araby', Object.assign(newUnit(ARMIES.araby.units.find(x => x.id === 'sorcerers-magus')), { mount: 2 }), 0)
  assert.equal(carpet.mount.profile.M, 10)
  const wolffather = fieldUnit('empire', Object.assign(newUnit(ARMIES.empire.units.find(x => x.id === 'outlaw-captain')), { mount: 1 }), 0)
  assert.ok(wolffather.special.has('The Power of Wolffather') && !wolffather.special.has('The Power of Founder'))
})

// A character bought a mount must be fielded on it: cavalry/monster mounts give `mount`, chariots/shrines/crewed monsters make a
// chariot / monster unit with the character as crew (WAP Rulebook p.52-55, p.62). Same-named mounts of two armies stay apart.
test('every bought mount reaches the fielded unit (none dropped silently)', async () => {
  const { newUnit } = await import('../../rules/roster.js')
  const { fieldUnit } = await import('../../rules/units.js')
  const { mountFor } = await import('../../rules/mounts.js')
  const { MOUNTS_BY_ARMY } = await import('./adapter.js')
  // explained non-models: an Oathstone is a stone to stand on (special rule, Dwarfs p.5); the Flying Mortar & Pestle only gives Fly (10) (Frostland p.36)
  const NO_MODEL = /^(none|on foot|oathstone|flying mortar & pestle)$/i
  const bad = []
  let n = 0
  for (const [army, A] of Object.entries(ARMIES)) for (const e of A.units) (e.mounts || []).forEach((m, i) => {
    if (NO_MODEL.test(m.name)) return
    n++
    const sel = newUnit(e); sel.mount = i
    const u = fieldUnit(army, sel, 0)
    if (!u.mount && !/chariot|shrine|war machine|monster/i.test(u.category + (u.troopType || []).join())) bad.push(`${army}/${e.id} on ${m.name}`)
  })
  assert.ok(n > 400)
  assert.deepEqual(bad, [])
  // two armies' Warhorse are two mounts
  assert.notEqual(MOUNTS_BY_ARMY.knightland.warhorse, MOUNTS_BY_ARMY.empire.warhorse)
  assert.equal(mountFor('Warhorse', 'empire'), MOUNTS_BY_ARMY.empire.warhorse)
  assert.equal(mountFor('Warhorse', 'knightland'), MOUNTS_BY_ARMY.knightland.warhorse)
})
