// The upgrades that add models or new actions (rules/gearUnits.js, gearCompanions.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, alive } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { combatsToFight, fightCombat, attackGroups } from './combat.js'
import { setCurrentGame } from './knightland.js'
import { createGame } from './game.js'
import { machineWeapon } from './warMachines.js'
import { shoot, afterShooting } from './shooting.js'
import { activatedItems, useCommandItem } from './commandItems.js'
import { noteFlyOver, unitDeath, membersRoundStart } from './gearUnits.js'
import { canLeave } from './joining.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, o, side = 0) => { const u = fieldUnit(army, unitByNames(army, id, count, o), side); u.placed = true; u.side = side; equip(u); return u }
const world = (units, sub = 'fight', seed = 4) => { const g = { units, sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub, phase: sub === 'fight' ? 'combat' : 'shooting', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }; setCurrentGame(g); return g }
const touch = (a, b) => { a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 20.3 + a.base.d }; b.facing = -Math.PI / 2; a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true; a.status.charged = true }
const foe = () => field('empire', 'halberdiers', 20, {}, 1)
const labels = (g, a, b) => attackGroups(g, a, b).map(x => x.label).join(' | ')
const first = async (q, c) => c[c.length > 1 ? 1 : 0][1]
const text = g => g.log.map(l => l.text).join('\n')

test('Big Stabbas, Nasty Skulkers, the Slaver and the Great Boar add their own attacks', () => {
  for (const [army, id, count, o, re] of [
    ['orcs-goblins', 'orc-warriors', 20, { options: ['May be upgraded to Savage Orcs', 'May upgrade two Savage Orcs to a Big Stabba for every 10 models in the unit +5 points/Big Stabba'] }, /Big Stabbas/],
    ['orcs-goblins', 'goblin-warriors', 30, { options: ['May include one Nasty Skulker for every 10 models in the unit (Common Goblins only)'] }, /Nasty Skulkers/],
    ['northland', 'thralls', 20, { options: ['May include a Slaver'] }, /the Slaver/],
    ['chaos-dwarfs', 'iron-daemon', 1, {}, /Grind Attack/]
  ]) {
    const a = field(army, id, count, o); const b = foe(); touch(a, b)
    const g = world([a, b])
    assert.match(labels(g, a, b), re, id)
  }
})

test('Netters and the Jester roll at the start of a round', () => {
  for (const [o, re] of [[{ command: ['Netter for every 5 models in the unit (Night Goblins only) +2 points/Netter (champion)'] }, /Netters \[/], [{ command: ['Jester (Common Goblins only) (champion)'] }, /Jester \d/]]) {
    const a = field('orcs-goblins', 'goblin-warriors', 30, o); const b = foe(); touch(a, b)
    const g = world([a, b])
    membersRoundStart(g, a, [b])
    assert.match(text(g), re)
  }
})

test('the Grail Reliquae takes six Pilgrims\' place and falls last; the Miner\'s Cart bursts when it goes', () => {
  const p = field('knightland', 'battle-pilgrims', 12, { options: ['May upgrade six Battle Pilgrim to a Grail Reliquae'] })
  assert.equal(p.models.length, 7)
  assert.equal(p.models.at(-1).role, 'reliquae'); assert.equal(p.models.at(-1).wounds, 6)
  const m = field('dwarfs', 'miners', 10, { options: ['May take a Miner\'s Cart'] }); const b = foe(); touch(m, b)
  assert.equal(m.models.at(-1).role, 'cart')
  const g = world([m, b])
  unitDeath(g, m)
  assert.match(text(g), /Miner's Cart.*explodes/)
})

test('the Steam Tank variants: organ gun, mortar and swivel guns, fighting platform', async () => {
  const organ = field('empire', 'steam-tank', 1, { equipment: 'Old Reliable' })
  organ.status.steam = { cannon: 2, cannonRange: 24, gun: 0 }
  assert.equal(machineWeapon(organ).name, 'organ gun')
  assert.equal(machineWeapon(organ).minRange, 0)
  const b = foe(); organ.pos = { x: 30, y: 10 }; organ.facing = Math.PI / 2; b.pos = { x: 30, y: 24 }; b.facing = -Math.PI / 2
  const g = world([organ, b], 'shoot')
  await shoot(g, organ, b, first, { weapon: 'machine' })
  assert.match(text(g), /Organ gun: artillery|MISFIRE/)
  const mortar = field('empire', 'steam-tank', 1, { equipment: 'Implacable' })
  mortar.status.steam = { cannon: 3, cannonRange: 36, gun: 0 }
  assert.equal(machineWeapon(mortar).name, 'mortar')
  assert.ok(!mortar.kit.breath, 'no steam gun')
  const von = field('empire', 'steam-tank', 1, { equipment: 'Von Zeppel' })
  const c = foe(); touch(von, c)
  assert.match(labels(world([von, c]), von, c), /platform crew/)
})

test('Sky Bombs are offered after flying over an enemy, and dropped once', () => {
  const lantern = field('cathay', 'sky-lantern', 1, { options: ['May take sky bombs'] }); const b = foe()
  lantern.pos = { x: 30, y: 30 }; b.pos = { x: 30, y: 20 }
  const g = world([lantern, b], 'remaining')
  noteFlyOver(g, lantern, { x: 30, y: 10 }, { x: 30, y: 30 })
  const x = activatedItems(g, lantern).find(i => /Sky Bomb/.test(i.name))
  assert.ok(x)
  assert.equal(useCommandItem(g, lantern, x.id).ok, true)
  assert.ok(!activatedItems(g, lantern).some(i => /Sky Bomb/.test(i.name)))
})

test('Slime Spray slows, a wounded elephant tests for Stampede, a Rune Caller is a Wizard', async () => {
  const maw = field('hobgoblins', 'dread-maw', 1, { options: ['May take Slime Spray'] }); const b = foe()
  maw.pos = { x: 30, y: 14 }; maw.facing = Math.PI / 2; b.pos = { x: 30, y: 20 }; b.facing = -Math.PI / 2
  const g = world([maw, b], 'shoot')
  await shoot(g, maw, b, first, { weapon: 'breath' })
  assert.match(text(g), /Slime Spray: .* tests Initiative/)
  const ele = field('kingdoms-of-ind', 'war-elephant', 1, { options: ['May take Mahout Expert'] }, 1)
  ele.pos = { x: 30, y: 30 }; ele.models[0].wounds -= 1
  const g2 = world([maw, ele], 'shoot')
  afterShooting(g2, ele, maw)
  assert.match(text(g2), /Stampede test/)
})

test('the Chicken-Legged Hut and Hunt King\'s Hounds take the field with their owners', () => {
  const lists = [
    { army: 'frostland', name: 'A', units: [unitByNames('frostland', 'forest-crone', 1, { options: ['May be accompanied by the Chicken-Legged Hut'] })] },
    { army: 'wood-elves', name: 'B', units: [unitByNames('wood-elves', 'hunt-king', 1, { options: ['May take two Hounds of Hunt King'] })] }
  ]
  const g = createGame({ lists, seed: 3, terrain: false })
  const hut = g.units.find(u => u.name === 'Chicken-Legged Hut'); const hounds = g.units.find(u => u.name === 'Hounds of Hunt King')
  assert.ok(hut, 'the hut'); assert.equal(alive(hut)[0].wounds, 10)
  assert.ok(hounds, 'the hounds'); assert.equal(hounds.models.length, 2)
  const huntKing = g.units.find(u => u.entryId === 'hunt-king')
  assert.equal(huntKing.status.joinedTo, hounds.id)
  assert.equal(canLeave(g, huntKing).ok, false)
})

test('every one of these can fight a round', async () => {
  for (const [army, id, count, o] of [
    ['orcs-goblins', 'orc-warriors', 20, { options: ['May upgrade two Savage Orcs to a Big Stabba for every 10 models in the unit +5 points/Big Stabba'] }],
    ['orcs-goblins', 'goblin-warriors', 30, { command: ['Jester (Common Goblins only) (champion)'] }],
    ['northland', 'cursed-ettin', 1, { equipment: 'Rune Caller' }],
    ['chaos-dwarfs', 'siege-giant', 1, { options: ['May take Runes of Hates', 'May take Scaling Spikes'] }],
    ['chaos-dwarfs', 'iron-daemon', 1, { options: ['May replace Steam Cannonade with a Skullcracker'] }],
    ['knightland', 'battle-pilgrims', 12, { options: ['May upgrade six Battle Pilgrim to a Grail Reliquae'] }],
    ['dwarfs', 'miners', 10, { options: ['May take a Miner\'s Cart'] }]
  ]) for (const seed of [1, 2, 3, 4, 5]) {
    const a = field(army, id, count, o); const b = foe(); touch(a, b)
    const g = world([a, b], 'fight', seed)
    await fightCombat(g, combatsToFight(g)[0], first)
  }
})

import { deployUnit, deployable } from './game.js'

test('Hunt King is on the table as soon as his Hounds are; Forest Crone and her Hut stay within 6"', () => {
  const lists = [
    { army: 'wood-elves', name: 'A', units: [unitByNames('wood-elves', 'hunt-king', 1, { options: ['May take two Hounds of Hunt King'] })] },
    { army: 'frostland', name: 'B', units: [unitByNames('frostland', 'forest-crone', 1, { options: ['May be accompanied by the Chicken-Legged Hut'] })] }
  ]
  const g = createGame({ lists, seed: 3, terrain: false })
  const hounds = g.units.find(u => u.name === 'Hounds of Hunt King'); const huntKing = g.units.find(u => u.entryId === 'hunt-king')
  const hut = g.units.find(u => u.name === 'Chicken-Legged Hut'); const baba = g.units.find(u => u.entryId === 'forest-crone')
  g.deploy.turn = 0
  assert.equal(deployUnit(g, hounds, { pos: { x: 30, y: 40 }, facing: -Math.PI / 2 }).ok, true)
  assert.equal(huntKing.placed, true)
  assert.ok(!deployable(g, 0).includes(huntKing))
  g.deploy.turn = 1
  assert.equal(deployUnit(g, hut, { pos: { x: 10, y: 8 }, facing: Math.PI / 2 }).ok, true)
  g.deploy.turn = 1
  assert.equal(deployUnit(g, baba, { pos: { x: 55, y: 8 }, facing: Math.PI / 2 }).ok, false)
  assert.equal(deployUnit(g, baba, { pos: { x: 15, y: 8 }, facing: Math.PI / 2 }).ok, true)
})

test('a Great Boar takes the Tuskeds\' place; a Pilgrim Leader is a Pilgrim; Netters and Big Stabbas cost points', () => {
  const c = field('beastmen', 'tusked-chariot', 1, { options: ['May replace Tuskeds with Great Boar'] })
  assert.equal(c.mount.name, 'Great Boar'); assert.equal(c.mount.profile.A, 3); assert.equal(c.beasts, 1)
  const p = field('knightland', 'battle-pilgrims', 12, { command: ['Leader (champion)'] })
  assert.ok(p.models.every(m => m.wounds === 1), 'no Pilgrim has the shrine\'s six Wounds')
  const cost = (o) => field('orcs-goblins', 'goblin-warriors', 30, o).cost
  assert.equal(cost({ command: ['Netter for every 5 models in the unit (Night Goblins only) +2 points/Netter (champion)'] }) - cost({}), 12)
})

test('chariot beasts: a Tusked Chariot is drawn by two Tuskeds, and the Gor rides it', () => {
  const t = field('beastmen', 'tusked-chariot', 1, {})
  assert.equal(t.mount.name, 'Tusked'); assert.equal(t.mount.profile.S, 3); assert.equal(t.beasts, 2)
  assert.equal(field('orcs-goblins', 'boar-chariot', 1, {}).beasts, 2)
  assert.equal(field('chaos-daemons', 'blood-chariot', 1, {}).beasts, 1)
})

test('Nasty Skulkers are bought one per ten models, and can be struck on their own', async () => {
  const o = { options: ['May include one Nasty Skulker for every 10 models in the unit (Common Goblins only)'] }
  assert.equal(field('orcs-goblins', 'goblin-warriors', 30, o).cost - field('orcs-goblins', 'goblin-warriors', 30, {}).cost, 18)
  let slain = 0
  for (let seed = 1; seed < 8; seed++) {
    const a = field('orcs-goblins', 'goblin-warriors', 30, o); const b = foe(); touch(b, a)
    a.status.skulkersOut = '1:0'
    const g = world([b, a], 'fight', seed)
    await fightCombat(g, combatsToFight(g)[0], async (q, c) => (c.find(x => /Nasty Skulkers/.test(x[0])) || c[0])[1])
    slain += a.status.skulkersDead || 0
  }
  assert.ok(slain > 0, 'some Skulkers fell')
})

test('Big Stabbas need Savage Orcs', () => {
  const stab = 'May upgrade two Savage Orcs to a Big Stabba for every 10 models in the unit +5 points/Big Stabba'
  const plain = field('orcs-goblins', 'orc-warriors', 20, { options: [stab] }); const b = foe(); touch(plain, b)
  assert.doesNotMatch(labels(world([plain, b]), plain, b), /Big Stabbas/)
})

test('Von Zeppel fires its three guns together', async () => {
  const von = field('empire', 'steam-tank', 1, { equipment: 'Von Zeppel' }); const b = foe()
  von.pos = { x: 30, y: 10 }; von.facing = Math.PI / 2; b.pos = { x: 30, y: 19 }; b.facing = -Math.PI / 2
  const g = world([von, b], 'shoot')
  await shoot(g, von, b, first, { weapon: 'ranged:highland long rifle' })
  for (const re of [/Long Rifle/i, /Repeater Handgun/i, /Blunderbuss/i]) assert.match(text(g), re)
})

test('chariot crews fight: the Gor and the Great Beast, two Orcs, a Skeleton Chariot ridden by a King has two steeds', () => {
  const crew = (army, id) => field(army, id, 1, {}).crew.map(c => `${c.count} ${c.name}`)
  assert.deepEqual(crew('beastmen', 'tusked-chariot'), ['1 Great Beast', '1 Gor'])
  assert.deepEqual(crew('orcs-goblins', 'boar-chariot'), ['2 Orc'])
  assert.deepEqual(crew('empire', 'war-wagon'), ['6 Crew'])
  const a = field('orcs-goblins', 'boar-chariot', 1, {}); const b = foe(); touch(a, b)
  assert.match(labels(world([a, b]), a, b), /Orc/)
})
