// The choices whose list is printed elsewhere in the army book (Blessed Spawnings, Clan Mons, Spites ...): each is
// really there to pick, costs what the book says, and no tick anywhere buys nothing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { armyEntries, findEntry, newUnit, unitCost, checkList, itemChoices, PLAYABLE } from './roster.js'
import { fieldUnit, hasRule } from './units.js'
import { equip } from './damage.js'

const entry = (army, re) => armyEntries(army).find(e => re.test(e.name))
const at = (e, name) => e.options.findIndex(o => o.name === name && !o.hidden)
const problems = (army, ...units) => checkList({ army, points: 3000, units }).problems.join('\n')

test('Lizardmen units can pick a Blessed Spawning, pay its price per model, and get its rule', () => {
  const e = entry('lizardmen', /^Lizard Warriors$/)
  const sel = newUnit(e)
  const before = unitCost(e, sel).total
  sel.options = [at(e, 'Blessed Spawning of Snakelord')]
  assert.ok(sel.options[0] >= 0, 'it is on offer')
  assert.equal(unitCost(e, sel).total, before + sel.count * e.options[sel.options[0]].points)
  assert.ok(hasRule(fieldUnit('lizardmen', sel, 0), 'Devastating Charge'))
})
test('on-foot and mounted spawnings go only to those on foot or mounted', () => {
  assert.ok(at(entry('lizardmen', /^Lizard Warriors$/), 'Blessed Spawning of Beastlord') < 0)
  assert.ok(at(entry('lizardmen', /^Cold One Riders$/), 'Blessed Spawning of Jaguarlord') < 0)
  assert.ok(at(entry('lizardmen', /^Cold One Riders$/), 'Blessed Spawning of Beastlord') >= 0)
})
test('a unit takes at most two spawnings, a Lord three', () => {
  const e = entry('lizardmen', /^Lizard Warriors$/)
  const sel = newUnit(e)
  sel.options = ['Blessed Spawning of Snakelord', 'Blessed Spawning of Skyserpent', 'Blessed Spawning of Featherlord'].map(n => at(e, n))
  assert.match(problems('lizardmen', sel), /at most 2 Blessed Spawnings/)
  const lord = entry('lizardmen', /Oldblood$/)
  assert.ok(at(lord, 'Blessed Mark of the Old Ones') >= 0)
})
test('Nippon units have the Clan Mons to choose from, and an army may use only one', () => {
  const e = armyEntries('nippon').find(e => e.options.some(o => o.name === 'Clan Mon') && e.category === 'core')
  const i = e.options.findIndex(o => o.name === 'Clan Mon')
  assert.ok(e.options[i].options.length > 5)
  const pick = name => { const s = newUnit(e); s.options = [i]; s.optionSub = { [i]: e.options[i].options.findIndex(o => o.name === name) }; return s }
  assert.match(problems('nippon', pick('Mon of the Dawate Clan'), pick('Mon of the Chotosa Clan')), /only one Clan Mon/)
  assert.doesNotMatch(problems('nippon', pick('Mon of the Dawate Clan'), pick('Mon of the Dawate Clan')), /only one Clan Mon/)
})
test('Wood Elf characters pick Spites within their points', () => {
  const e = armyEntries('wood-elves').find(e => e.options.some(o => o.group === 'spite' && o.limit === 50))
  const sel = newUnit(e)
  sel.options = ['A Blight of Terrors'].map(n => at(e, n))
  assert.ok(hasRule(fieldUnit('wood-elves', sel, 0), 'Terror'))
  sel.options = ['A Blight of Terrors', 'A Cluster of Radiants', 'Hagbane Spite'].map(n => at(e, n))
  assert.match(problems('wood-elves', sel), /over its 50/)
})
test('the Ulfjarl may take talismans, and only talismans', () => {
  const e = entry('northland', /^Ulfjarl$/)
  const kinds = new Set(itemChoices('northland', e, newUnit(e)).map(c => c.item.category))
  assert.deepEqual([...kinds], ['talisman'])
})
test('the replaced guns of champions and the counted Lesser Goblins are there', () => {
  const guns = entry('empire', /^Handgunners$/).options.find(o => o.name === 'Champion\'s gun')
  assert.equal(guns.options.length, 4)
  const gnob = entry('ogre-clans', /^Tyrant$/).options.find(o => o.name === 'Name-Lesser Goblins')
  assert.deepEqual([gnob.stackable, gnob.maximum, gnob.points], [true, 2, 3])
})
test('no army sells a tick that points to a list that is not there', () => {
  const broken = []
  for (const army of PLAYABLE) {
    for (const e of armyEntries(army)) {
      for (const o of e.options) {
        if (o.hidden || o.options || o.stackable) continue
        if (/one of the following|up to a total of|a blessed spawning$|a clan mon$|points\/\w+$/i.test(o.name)) broken.push(`${army} ${e.name}: ${o.name}`)
      }
    }
  }
  assert.deepEqual(broken, [])
})
test('two counted extras on a single model are not called too many', () => {
  const e = entry('ogre-clans', /^Tyrant$/)
  const sel = newUnit(e)
  sel.counts = { [e.options.findIndex(o => o.name === 'Name-Lesser Goblins')]: 2 }
  assert.doesNotMatch(problems('ogre-clans', sel), /Lesser Goblin/)
})
test('a champion\'s gun does not arm the whole unit', () => {
  const e = entry('empire', /^Handgunners$/)
  const i = e.options.findIndex(o => o.name === 'Champion\'s gun')
  const sel = newUnit(e)
  sel.options = [i]; sel.optionSub = { [i]: 3 }
  const u = fieldUnit('empire', sel, 0)
  equip(u)
  assert.deepEqual(u.kit.ranged.map(w => w.key), ['handgun'])
  assert.ok(!e.options.some(o => !o.hidden && o.name === 'Highland long rifle'), 'no unit-wide tick beside it')
})
test('every character the book lets have a blessing, Mon or Spite is offered it', () => {
  for (const [army, names, has] of [
    ['lizardmen', ['Oldblood', 'Scar-Veteran', 'Priest', 'High Priest', 'Ancient', 'Stalker'], o => o.group === 'spawning'],
    ['nippon', ['Daimyo', 'Hatamoto', 'Kensai', 'Yamabushi', 'Shinobi'], o => o.name === 'Clan Mon'],
    ['wood-elves', ['Glade Lord', 'Spellsinger', 'Shadowdancer', 'Wild Hunter', 'Waystalker', 'Chief Archer'], o => o.group === 'spite']
  ]) {
    for (const name of names) {
      const e = armyEntries(army).find(e => ['lords', 'heroes'].includes(e.category) && e.name.replace(/^(Bold Lord|Chief Archer).*/, '$1').endsWith(name) && !/Mage-Priest/.test(e.name))
      assert.ok(e, `${army} ${name}`)
      assert.ok(e.options.some(has), `${army} ${name} is offered none`)
    }
  }
})
test('a Core unit with two spawnings counts as Special', () => {
  const e = entry('lizardmen', /^Lizard Warriors$/)
  const sel = newUnit(e)
  const core = () => checkList({ army: 'lizardmen', points: 500, units: [sel] }).problems.some(p => /^core:/i.test(p))
  sel.count = 20
  sel.options = [at(e, 'Blessed Spawning of Snakelord')]
  assert.equal(core(), false)
  sel.options.push(at(e, 'Blessed Spawning of Skyserpent'))
  assert.equal(core(), true, 'it no longer fills the Core minimum')
})
test('war-machine-only and Ashigaru-only Mons are offered only to those', () => {
  for (const e of armyEntries('nippon')) {
    const sub = e.options.find(o => o.name === 'Clan Mon')?.options || []
    if (sub.some(o => /Hojizu/.test(o.name))) assert.match((e.troopType || []).join(' '), /war machine/i, e.name)
    if (sub.some(o => /Odari/.test(o.name))) assert.match(e.name, /ashigaru/i)
  }
})
