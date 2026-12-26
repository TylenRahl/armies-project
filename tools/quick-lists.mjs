// MAKES THE 500-POINT STARTER ARMIES, one for each of the 26 armies: a Wizard (the army's General), a block of
// fighting infantry and a unit that shoots, so a player can get the feel of an army in a short game.
//
//   node tools/quick-lists.mjs          prints each army and the problems the army builder finds (there should be none)
//   node tools/quick-lists.mjs --write  also writes src/rules/quickLists.js, the lists the game offers
//
// How each army is picked (from the army book data, src/data/wap/):
//   Wizard   the cheapest Hero who is a Wizard (Level 1); an army with no Wizard (Dwarfs) takes its cheapest Hero.
//   Fighters Core infantry with no missile weapon and not throwaway troops (slaves, levies, peasant mobs): the best
//            that can field about 20 models, with a Leader, Musician and Standard bearer.
//   Shooters the cheapest Core unit with a bow, crossbow, handgun, sling or the like (Special if Core has none),
//            with a Leader.
// Then both grow, a model at a time, as near 500 points as they go (see build's last lines). Every list is checked by
// the army builder's own checkList (src/rules/roster.js), so it obeys WAP Rulebook p.83's army composition.
// Where the automatic choice is poor for an army, PREFER below names the units to use instead.

import { writeFileSync } from 'node:fs'
import { PLAYABLE, ARMY_NAMES, armyEntries, findEntry, unitByNames, unitCost, checkList, listCost, newUnit } from '../src/rules/roster.js'

const POINTS = 500
const MISSILE = /\b(long ?bow|short ?bow|bow|crossbow|handgun|sling|javelins?|throwing|blowpipe|musket|rifle|repeater|arquebus|blunderbuss|long[ -]rifle|ogre[ -]gunner gun|crane gun|Lesser Flames)\b/i
// a shooting unit named for its bows or guns is the army's usual one (Longbowmen before Bidowers, the skirmishers)
const ARCHER_NAME = /bow|archer|gunner|slinger|quarreller|crossbow|arquebus|long[ -]rifle|ogre[ -]gunner|horror/i

// Hand-picked units where the automatic choice is not the army's usual one, or breaks one of its book's list rules:
// { army: { wizard, fighters, shooters } } (entry ids from src/data/wap/<army>.json).
const PREFER = {
  'chaos-dwarfs': { fighters: 'infernal-guard', shooters: 'razers', fightersMax: 13 }, // the book needs Infernal Guard (Special): kept small, so Core is a quarter
  ratmen: { fighters: 'rat-warriors', shooters: 'hex-long-rifles' },        // the book needs Rat Warriors per 1,000 points
  halflings: { fighters: 'militia', shooters: 'archers' },               // Militia are the only Core foot fighters
  'cathay': { fighters: 'jade-warriors', shooters: 'jade-bowmen' }, // Expendable peasants need a unit without it
  'ogre-clans': { fighters: 'bulls', shooters: 'ogre-gunners' },       // Ogres, not their Lesser Goblin hangers-on
  'chaos-daemons': { fighters: 'wrath-daemons', shooters: 'change-daemons' }, // Change Daemons shoot Lesser Flames
  lizardmen: { fighters: 'lizard-warriors', shooters: 'gecko-skirmishers' },
  // book notes the army builder does not check yet (roster.js LIMITS is still keyed by earlier-edition ids):
  beastmen: { fighters: 'lesser-beast-raiders', shooters: 'lesser-beast-archers' }, // no more Lesser Beast Archers than Lesser Beast Herds or Raiders (Beastmen, Lesser Beast Archers notes)
  northland: { fighters: 'marauders', shooters: 'bowmen' },              // no more Bowmen than Bondsmen and/or Marauders (Northland, Bowmen notes)
  'desert-dead': { lore: 'desert-dead-old-desert' }                      // the Hierophant must use the Lore of Old Desert (Desert Dead p.4)
}

const isInfantry = e => (e.troopType || []).includes('Infantry')
const isUnitEntry = e => !['lords', 'heroes'].includes(e.category)
const noDetachment = e => !(e.specialRules || []).some(r => /^Detachment$/.test(r?.name ?? r))
const cost = (army, u) => unitCost(findEntry(army, u.entryId), u).total
const commandOf = (e, wanted) => wanted.filter(w => (e.command || []).some(c => c.name === w))

// a Hero who casts spells: the data marks it with a "Level N Wizard" rule
const isWizard = e => (e.specialRules || []).some(r => /^Level \d Wizard/.test(r?.name ?? r))
// troops that are only there to be lost (slaves, levies, peasant mobs): not what shows off an army
const isFodder = e => (e.specialRules || []).some(r => /^(Expendable|Slaves?)\b/.test(r?.name ?? r)) || /slave|levy|levies|peasant|thrall|militia|mob\b/i.test(e.name)

// Fill `unit` a model at a time up to `upTo` models (or the book's maximum) while the list stays within 500.
function grow (list, unit, entry, upTo) {
  while (unit.count < Math.min(upTo, entry.maximum || Infinity)) {
    unit.count++
    if (listCost(list) > POINTS) { unit.count--; return }
  }
}

function build (army) {
  const es = armyEntries(army)
  const pref = PREFER[army] || {}
  const base = e => unitCost(e, newUnit(e)).total
  // the Wizard (or, with none, the cheapest Hero), as General where the book allows it
  const heroes = es.filter(e => e.category === 'heroes')
  const wizards = heroes.filter(isWizard)
  const wizEntry = pref.wizard ? findEntry(army, pref.wizard) : [...(wizards.length ? wizards : heroes)].sort((a, b) => base(a) - base(b))[0]
  const wizard = unitByNames(army, wizEntry.id, 1, { command: commandOf(wizEntry, ['General']), lore: pref.lore || null })
  // the fighters: Core infantry with no missile weapon, not fodder; of those, the best (dearest a model) that can
  // still field 20 with its command in about 60% of the points left after the Wizard
  const left = POINTS - base(wizEntry)
  const perModel = e => base(e) / Math.max(1, newUnit(e).count)
  const core = es.filter(e => e.category === 'core' && isUnitEntry(e) && noDetachment(e))
  const fightPool = core.filter(e => isInfantry(e) && !MISSILE.test(e.equipmentText || '') && !isFodder(e))
  const affordable = fightPool.filter(e => perModel(e) * 20 + 30 <= left * 0.6)
  const fightEntry = pref.fighters ? findEntry(army, pref.fighters) : (affordable.sort((a, b) => perModel(b) - perModel(a))[0] || fightPool.sort((a, b) => perModel(a) - perModel(b))[0])
  if (!fightEntry) return { army, error: 'no core infantry without missile weapons' }
  // the shooters: the cheapest Core unit with a missile weapon (Special if Core has none), not fodder
  const shootPool = es.filter(e => isUnitEntry(e) && noDetachment(e) && MISSILE.test(e.equipmentText || '') && e !== fightEntry && !isFodder(e) && ['core', 'special'].includes(e.category))
  const shootEntry = pref.shooters ? findEntry(army, pref.shooters) : shootPool.sort((a, b) => (a.category === b.category ? 0 : a.category === 'core' ? -1 : 1) || (ARCHER_NAME.test(b.name) - ARCHER_NAME.test(a.name)) || perModel(a) - perModel(b))[0]
  const fighters = unitByNames(army, fightEntry.id, Math.max(1, fightEntry.minimum || 1), { command: commandOf(fightEntry, ['Leader (champion)', 'Musician', 'Standard bearer']) })
  const shooters = shootEntry ? unitByNames(army, shootEntry.id, Math.max(1, shootEntry.minimum || 1), { command: commandOf(shootEntry, ['Leader (champion)']) }) : null
  const list = { name: `${ARMY_NAMES[army]} starter (500)`, army, points: POINTS, builtIn: true, units: [wizard, fighters, ...(shooters ? [shooters] : [])] }
  // fill: fighters to 20, shooters to 10, fighters to 30, shooters to 20, then fighters as far as they go
  const cap = pref.fightersMax || Infinity
  grow(list, fighters, fightEntry, Math.min(20, cap))
  if (shooters) grow(list, shooters, shootEntry, 10)
  grow(list, fighters, fightEntry, Math.min(30, cap))
  if (shooters) grow(list, shooters, shootEntry, 20)
  grow(list, fighters, fightEntry, cap)
  if (shooters) grow(list, shooters, shootEntry, Infinity)
  return { army, list, entries: { wizEntry, fightEntry, shootEntry }, problems: checkList(list).problems }
}

const results = PLAYABLE.map(build)
let bad = 0
for (const r of results) {
  if (r.error) { bad++; console.log(`${r.army}: ${r.error}`); continue }
  const line = r.list.units.map(u => `${u.count > 1 ? u.count + ' ' : ''}${findEntry(r.army, u.entryId).name} (${cost(r.army, u)})`).join(', ')
  console.log(`${ARMY_NAMES[r.army]}: ${listCost(r.list)} pts — ${line}${r.entries.shootEntry ? '' : '  [NO SHOOTERS]'}`)
  if (r.problems.length) { bad++; console.log('   problems: ' + r.problems.join('; ')) }
}
console.log(bad ? `\n${bad} armies need a look` : '\nall armies pass the army builder\'s checks')

if (process.argv.includes('--write')) {
  const q = JSON.stringify
  const opt = u => {
    const e = findEntry(u.army, u.entryId)
    const command = u.command.map(i => e.command[i].name)
    const parts = [command.length && `command: ${q(command)}`, u.lore && u.lore !== (e.lores || [])[0] && `lore: ${q(u.lore)}`].filter(Boolean)
    return parts.length ? `, { ${parts.join(', ')} }` : ''
  }
  const out = `// GENERATED by tools/quick-lists.mjs — do not edit by hand: change PREFER there and run it again with --write.
// The 500-point starter armies, one per army: a Wizard as General (the cheapest Hero where an army has no Wizard),
// a block of fighters and a unit that shoots. Each passes the army builder's checkList (WAP Rulebook p.83 composition).
// The setup screen offers them with the 2000-point lists (src/rules/defaultLists.js MORE_LISTS).

import { unitByNames } from './roster.js'

export const QUICK_LISTS = [
${results.filter(r => r.list).map(r => `  {
    name: ${q(r.list.name)},
    army: ${q(r.army)},
    points: ${POINTS},
    builtIn: true,
    units: [
${r.list.units.map(u => `      unitByNames(${q(r.army)}, ${q(u.entryId)}, ${u.count}${opt({ ...u, army: r.army })})`).join(',\n')}
    ]
  }`).join(',\n')}
]
`
  writeFileSync(new URL('../src/rules/quickLists.js', import.meta.url), out)
  console.log('wrote src/rules/quickLists.js')
}
