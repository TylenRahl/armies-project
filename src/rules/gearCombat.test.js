// Special characters' own gear in close combat (rules/gearCombat.js), fought out.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, alive } from './units.js'
import { equip, saveFor } from './damage.js'
import { effectOf } from './itemEffects.js'
import { combatsToFight, fightCombat } from './combat.js'

const field = (army, entryId, side, count = 1) => { const u = fieldUnit(army, { entryId, count, options: [], command: [], items: [] }, side); u.placed = true; u.side = side; equip(u); return u }
const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
// the character against a block of enemies, touching, one round of combat fought
async function brawl (army, hero, foeArmy, foe, count, seed = 7) {
  const a = field(army, hero, 0); const b = field(foeArmy, foe, 1, count)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 20.8 }; b.facing = -Math.PI / 2
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true
  const g = { units: [a, b], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, round: 1, sub: 'fight', phase: 'combat', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  const c = combatsToFight(g)[0]
  assert.ok(c, 'the two are in a combat')
  await fightCombat(g, c, async (q, choices) => choices[0][1])
  return { a, b, g, text: g.log.map(l => l.text).join('\n') }
}

const CASES = [
  ['chaos-dwarfs', 'shartor-the-executioner'], ['orcs-goblins', 'grom-the-paunch'], ['norsca', 'keorl-thunderhand'],
  ['nippon', 'uesigo-norimasa'], ['dark-elves', 'morathi'], ['nippon', 'sanada-naomasa'], ['nippon', 'akashi-sho'],
  ['nippon', 'minamoto-kenshin'], ['lizardmen', 'chakax'], ['beastmen', 'gorthor-the-cruel'], ['tomb-kings', 'arkhan-the-black'],
  ['ogre-kingdoms', 'bragg-the-gutsman'], ['skaven', 'lord-skrolk']
]
for (const [army, hero] of CASES) {
  test(`${hero} fights a round with his or her own gear`, async () => {
    for (const seed of [1, 2, 3, 4, 5]) await brawl(army, hero, 'empire', 'halberdiers', 20, seed)
  })
}

test('Bishamonten\'s Might drains Attacks; the Rod of Corruption tests Toughness; the Red Daemon Armour lets one enemy strike', async () => {
  const seen = { drain: false, rod: false, one: false }
  for (let seed = 1; seed < 12; seed++) {
    seen.drain ||= /Bishamonten.*loses \d+ Attack/.test((await brawl('nippon', 'uesigo-norimasa', 'empire', 'halberdiers', 20, seed)).text)
    seen.rod ||= /Rod of Corruption: a model of .* tests Toughness/.test((await brawl('skaven', 'lord-skrolk', 'empire', 'halberdiers', 20, seed)).text)
    seen.one ||= /only one model, of .* may attack/.test((await brawl('nippon', 'sanada-naomasa', 'empire', 'halberdiers', 20, seed)).text)
  }
  assert.deepEqual(seen, { drain: true, rod: true, one: true })
})

test('the Cloak of the Beastlord: the Ward save is the Strength of the attack, never worse than 6+', () => {
  const g = field('beastmen', 'gorthor-the-cruel', 0)
  assert.equal(saveFor(g, { strength: 3 }).ward, 3)
  assert.equal(saveFor(g, { strength: 5 }).ward, 5)
  assert.equal(saveFor(g, { strength: 9 }).ward, 6)
  assert.equal(saveFor(g, {}).ward, 6)
})

test('the new item flags are read from the data', () => {
  const f = id => effectOf(id).flags
  assert.equal(f('fixed:chaos-dwarfs:shartor-the-executioner:darktide-axe').multiWoundOn6, 2)
  assert.equal(f('fixed:lizardmen:chakax:the-key-to-the-eternity-chamber').challengeWard, 5)
  assert.equal(f('fixed:nippon:sanada-naomasa:red-daemon-armour').oneAttacker, true)
})

// ---- missile gear (rules/gearShooting.js) ----
import { shoot } from './shooting.js'
import { rangedWeaponsOf } from './damage.js'

async function volley (army, hero, weaponName, foeArmy, foe, count, gap, seed, options = []) {
  const a = fieldUnit(army, { entryId: hero, count: 1, options, command: [], items: [] }, 0); a.placed = true; a.side = 0; equip(a)
  const b = field(foeArmy, foe, 1, count)
  a.pos = { x: 30, y: 10 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 10 + gap }; b.facing = -Math.PI / 2
  const g = { units: [a, b], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'shoot', phase: 'shooting', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  const w = rangedWeaponsOf(a).find(x => weaponName.test(x.name))
  assert.ok(w, `${hero} has ${weaponName}: ${rangedWeaponsOf(a).map(x => x.name)}`)
  await shoot(g, a, b, async (q, c) => c[0][1], { weapon: 'ranged:' + w.key })
  return { a, b, g, w, text: g.log.map(l => l.text).join('\n') }
}

const SHOTS = [
  ['high-elves', 'alith-anar', /Moonbow/, 14], ['grand-cathay', 'saytang-the-watcher', /Wind Bow/, 18], ['wood-elves', 'orion', /Kurnous/, 8],
  ['daemons-of-chaos', 'kugath-plaguefather', /Necrotic/, 20], ['kingdoms-of-ind', 'darahma', /Brahmastra/, 16], ['wood-elves', 'ariel', /Dart/, 8],
  ['empire', 'bertha-bestraufrung', /Blessed Water/, 5], ['kingdoms-of-ind', 'darahma', /Kodandam/, 16], ['kingdoms-of-ind', 'karishna', /Chakram/, 10],
  ['wood-elves', 'gruarth', /Bolas/, 12], ['skaven', 'deathmaster-snikch', /Stars/, 5], ['amazons', 'azura', /Azure/, 12]
]
for (const [army, hero, name, gap] of SHOTS) {
  test(`${hero} shoots ${name.source}`, async () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const r = await volley(army, hero, name, 'empire', 'halberdiers', 20, gap, seed)
      assert.ok(r.g.log.length > 0)
      assert.ok(!/cannot reach|cannot shoot/.test(r.text), r.text)
    }
  })
}

// ---- the rest (rules/gearMore.js) ----
import { gearTurnStart } from './gearMore.js'
import { activatedItems, useCommandItem } from './commandItems.js'
import { setCurrentGame } from './bretonnia.js'
import { removeUnit } from './damage.js'

const MORE = [
  ['amazons', 'lwaxana'], ['araby', 'sultan-jaffar'], ['orcs-goblins', 'badruk-eadsplitta'], ['grand-cathay', 'lui-yun'], ['dwarfs', 'garagrim-ironfist'],
  ['dwarfs', 'alrik-ranulfsson'], ['norsca', 'keorl-thunderhand'], ['bretonnia', 'repanse-of-lyonesse'], ['lizardmen', 'gor-rok'], ['skaven', 'skreech-verminking'],
  ['skaven', 'tretch-craventail'], ['orcs-goblins', 'skragrott'], ['ogre-kingdoms', 'skrag-the-slaughterer'], ['daemons-of-chaos', 'kairos-fateweaver'],
  ['dark-elves', 'shadowblade'], ['orcs-goblins', 'grom-the-paunch'], ['beastmen', 'ungrol-four-horn'], ['albion', 'king-brood']
]
for (const [army, hero] of MORE) {
  test(`${hero} fights with the new gear, taking every choice offered`, async () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const a = field(army, hero, 0); const b = field('empire', 'halberdiers', 1, 20)
      a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 20.8 }; b.facing = -Math.PI / 2
      a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true; a.status.charged = true
      const g = { units: [a, b], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'fight', phase: 'combat', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
      setCurrentGame(g)
      gearTurnStart(g)
      await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[c.length > 1 ? 1 : 0][1])
      gearTurnStart(g)
      if (!a.status.removed) removeUnit(g, a, 'slain')
    }
  })
}

test('the Use buttons for the pendants, the Helm of Eagles and the Swag Bag', () => {
  for (const [army, hero, sub, word] of [['amazons', 'thalestris', 'start', /Delmair/], ['amazons', 'melandra-hawkeye', 'remaining', /Old Ones/], ['dwarfs', 'alrik-ranulfsson', 'start', /Eagles/], ['halflings', 'clegg-the-indomitable', 'start', /Swag/]]) {
    const a = field(army, hero, 0); const b = field('empire', 'halberdiers', 1, 20); const lord = field('high-elves', 'teclis', 1)
    a.pos = { x: 10, y: 10 }; b.pos = { x: 30, y: 30 }; lord.pos = { x: 40, y: 30 }
    a.status.lostRound = 1; a.status.engaged = /Delmair/.test(word.source)
    const g = { units: [a, b, lord], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 2, sub, phase: 'movement', rng: rngOf(3), log: [], listeners: new Set(), effects: [], terrain: [] }
    setCurrentGame(g)
    const x = activatedItems(g, a).find(i => word.test(i.name))
    assert.ok(x, `${hero}: ${activatedItems(g, a).map(i => i.name)}`)
    assert.equal(useCommandItem(g, a, x.id).ok, true, hero)
  }
})
