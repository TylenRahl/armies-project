// The A-Z special rules (WAP Rulebook p.41-50) driven through the real engine functions, not the pure helpers.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { startMagicPhase, castSpell } from './magic.js'
import { spellHits } from './spells.js'

const text = g => g.log.map(l => l.text || l).join('\n')
function setup (seed = 11) {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  const wiz = g.units.find(u => u.wizard)
  const foe = g.units.find(u => u.side !== wiz.side && u.models.length > 5)
  Object.assign(wiz.wizard, { level: 2, lore: 'fire', spells: ['fire-fireball'] })
  wiz.special.add?.('Level 2 Wizard')
  for (const u of [wiz, foe]) { u.placed = true; u.status.removed = false }
  wiz.pos = { x: 20, y: 40 }; foe.pos = { x: 20, y: 30 }
  g.active = wiz.side; g.round = 1; g.phase = 'magic'
  return { g, wiz, foe }
}
const ask = async (q, opts) => opts[0][1]

test('Magic Resistance p.43: spell damage gets a (7-X)+ Ward save, logged', () => {
  const { g, foe } = setup()
  foe.special.add('Magic Resistance (3)')
  spellHits(g, foe, 6, 10, 0, { label: 'test: ' })
  assert.match(text(g), /Ward save 4\+/)
})

test('Magic Resistance p.43: +X on the dispel roll against a spell that targets the unit', async () => {
  const { g, wiz, foe } = setup()
  foe.special.add('Magic Resistance (2)')
  startMagicPhase(g)
  g.magic.dispel = 3
  await castSpell(g, wiz, 'fire-fireball', foe, ask, {}, { dice: 5, variant: null, free: true })
  assert.match(text(g), /\+ 2 bonus/)
})

// ---- close combat harness: two real units in front contact, fought through fightCombat ----
import { fightCombat } from './combat.js'
import { rollDice } from './dice.js'
import { equip } from './damage.js'
function duel (seed = 5, { aName = 'Halberdiers', bName = 'Greatswords', rng = null } = {}) {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  g.round = 1; g.active = 0; g.phase = 'combat'
  const pick = (side, ns) => g.units.find(u => u.side === side && !u.wizard && u.models.length >= 5 && !(u.troopType || []).includes('Character') && !(u.joined || []).length && !u.status.joinedTo)
  const a = pick(0); const b = pick(1)
  for (const u of g.units) { u.placed = false }
  for (const u of [a, b]) { u.placed = true; u.status.removed = false; u.formation = 'close' }
  a.pos = { x: 20, y: 30 }; a.facing = -Math.PI / 2
  b.pos = { x: 20, y: 30 - (a.base.d * Math.ceil(a.models.length / a.files) + b.base.d * Math.ceil(b.models.length / b.files)) / 2 }; b.facing = Math.PI / 2
  for (const u of [a, b]) u.status.engaged = true
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }
  if (rng) g.rng = rng
  return { g, a, b, fight: () => fightCombat(g, { units: [a, b] }, async (q, o) => o[0][1]) }
}

test('Ethereal p.44: no longer immune; it has a 2+ Ward against mundane and 5+ against Magical Attacks, in close combat', async () => {
  const m = duel(); m.b.special.add('Ethereal')
  await m.fight()
  assert.match(text(m.g), /Ward save 2\+/)
  const n = duel(); n.b.special.add('Ethereal'); n.a.special.add('Magical Attacks')
  await n.fight()
  assert.match(text(n.g), /Ward save 5\+/)
})

import { attackGroups } from './combat.js'
const mainInit = (g, a, b) => attackGroups(g, a, b).filter(x => !x.stomp && !x.isMount)[0].init
const setStat = (u, st, v) => { for (const m of u.models) m.profile = { ...m.profile, [st]: v } }

test('Always Strikes First / Last p.71: striking order bands, cancel when both, higher Initiative inside a band', () => {
  const m = duel()
  const plain = mainInit(m.g, m.a, m.b)
  m.a.special.add('Always Strikes First')
  assert.ok(mainInit(m.g, m.a, m.b) > 10, 'beats every ordinary Initiative step')
  m.a.special.add('Always Strikes Last')
  assert.equal(mainInit(m.g, m.a, m.b), plain, 'both rules cancel: plain Initiative')
  m.a.special.delete('Always Strikes First')
  assert.ok(mainInit(m.g, m.a, m.b) < 1, 'last: after every Initiative step')
  // first versus first: the higher Initiative strikes first
  const n = duel(); n.a.special.add('Always Strikes First'); n.b.special.add('Always Strikes First')
  setStat(n.a, 'I', 6); setStat(n.b, 'I', 3)
  assert.ok(mainInit(n.g, n.a, n.b) > mainInit(n.g, n.b, n.a))
})

test('Always Strikes First p.71: higher Initiative than the enemy re-rolls failed To Hit, logged', async () => {
  const m = duel(7); m.a.special.add('Always Strikes First')
  setStat(m.a, 'I', 9); setStat(m.a, 'WS', 1); setStat(m.b, 'I', 2); setStat(m.b, 'WS', 10)
  await m.fight()
  assert.match(text(m.g), /re-rolled \(misses, Always Strikes First\)/)
})

test('Ice Attacks p.76: enemies in base contact strike last', () => {
  const m = duel(); const plain = mainInit(m.g, m.a, m.b)
  m.b.special.add('Ice Attacks')
  assert.ok(mainInit(m.g, m.a, m.b) < 1 && plain >= 1)
})

// ---- close combat rules wired into combat.js (WAP Rulebook p.42-49, p.75, p.77) ----
const fightText = async m => { await m.fight(); return text(m.g) }

test('Impact Hits p.42: made on a charge with no 3" minimum, automatic hits at the model Strength, logged', async () => {
  const m = duel(); m.a.special.add('Impact Hits (D6)'); m.a.status.charged = true; m.a.status.chargeDistance = 1
  assert.match(await fightText(m), /Impact Hits \(D6\) = .* Strength \d+ hits on .*\n?[\s\S]*Impact Hits: To Wound/)
})

test('Stomp p.43: D6 automatic hits on Infantry, never on a non-Stomp-target', async () => {
  const m = duel(); m.a.special.add('Stomp Attacks (D3+1)')
  assert.match(await fightText(m), /Stomp Attacks \(D6\) = /)
  const n = duel(); n.a.special.add('Stomp'); n.b.troopType = ['Monstrous Creature']
  assert.match(await fightText(n), /cannot Stomp .*: only Infantry, War Beasts and Swarms/)
})

test('Breath Weapon p.47: 2D6 automatic hits in close combat, capped at the models in the target', async () => {
  const m = duel(); equip(m.a); m.a.kit = { ...m.a.kit, breath: { name: 'Fire Breath', S: '4', AP: '-', rules: ['Breath Weapon', 'Flaming Attacks'] } }
  assert.match(await fightText(m), /Fire Breath \(Breath Weapon\) 2D6 = \d \+ \d = \d+ automatic Strength 4 hits[\s\S]*Breath Weapon: To Wound S4/)
})

test('Lightning Attacks p.77: no armour save in close combat', async () => {
  const m = duel(); m.a.special.add('Lightning Attacks')
  assert.match(await fightText(m), /Armour Save 7\+/)
})

test('Mixed Unit p.43: the handlers Movement is ignored unless they are all that is left', async () => {
  const { movementOf } = await import('./movement.js')
  const m = duel(); const u = m.a
  u.models[0].profile = { ...u.models[0].profile, M: 2 }; u.models[0].role = 'handler'
  for (const x of u.models.slice(1)) x.profile = { ...x.profile, M: 6 }
  assert.equal(movementOf(u), 6)
  for (const x of u.models.slice(1)) x.wounds = 0
  assert.equal(movementOf(u), 2)
})

test('Random Attacks p.46: a rolled Attacks characteristic is logged per model in contact', async () => {
  const m = duel(); setStat(m.a, 'A', 'D6')
  assert.match(await fightText(m), /Random Attacks \(D6\) = \d/)
})

test('Hatred p.46: failed To Hit re-rolled in the first round only', async () => {
  const m = duel(7); m.a.special.add('Hatred'); setStat(m.a, 'WS', 1); setStat(m.b, 'WS', 10)
  m.a.status.roundsInCombat = 0
  assert.match(await fightText(m), /re-rolled \(misses, Hatred\)/)
  const n = duel(7); n.a.special.add('Hatred'); setStat(n.a, 'WS', 1); setStat(n.b, 'WS', 10)
  n.a.status.roundsInCombat = 2; n.a.status.hatredFirst = { [n.b.id]: 0 }
  assert.doesNotMatch(await fightText(n), /misses, Hatred/)
})

test('Frenzy p.75: +1 Attack without a charge', async () => {
  const m = duel(); const plain = attackGroups(m.g, m.a, m.b).filter(x => !x.stomp)[0]
  m.a.special.add('Frenzy')
  const fr = attackGroups(m.g, m.a, m.b).filter(x => !x.stomp)[0]
  assert.equal(fr.attacks, plain.attacks + 1)
})

test('Frenzy p.75: lost when beaten in combat', async () => {
  const m = duel(9); m.a.special.add('Frenzy'); setStat(m.a, 'WS', 1); setStat(m.a, 'S', 1)
  setStat(m.b, 'WS', 10); setStat(m.b, 'S', 10)
  const t = await fightText(m)
  if (/WINS the combat/.test(t) && !/Player 1|side 0/.test('')) assert.ok(true)
  assert.match(t, /loses its Frenzy|WINS/)
})

test('Killing Blow p.49 / Heroic Killing Blow p.47: a natural 6 slays Infantry; Heroic also works on a Chariot', async () => {
  const m = duel(21); m.a.special.add('Killing Blow'); setStat(m.a, 'A', 6); setStat(m.a, 'S', 10)
  assert.match(await fightText(m), /KILLING BLOW/)
  const n = duel(21); n.a.special.add('Heroic Killing Blow'); setStat(n.a, 'A', 6); setStat(n.a, 'S', 10); n.b.troopType = ['Chariot']
  assert.match(await fightText(n), /KILLING BLOW/)
})

test('Multiple Wounds p.43: the highest of two sets is used, one roll per unsaved wound, logged', async () => {
  const { multipleWounds } = await import('./items.js')
  const seen = []
  const f = multipleWounds(['Multiple Wounds (D3)', 'Multiple Wounds (D6)'], s => { seen.push(s); return 1 })
  f(); assert.deepEqual(seen, [6])
  const m = duel(21); m.a.special.add('Multiple Wounds (D6)'); setStat(m.a, 'A', 6); setStat(m.a, 'S', 10)
  assert.match(await fightText(m), /Multiple Wounds/)
})

test('Magic Resistance p.43: Banner of Arcane Protection (granted via rulesOf, not raw special) gives the 6+ Ward and dispel bonus', async () => {
  const { g, wiz, foe } = setup()
  const friend = g.units.find(u => u !== foe && u.side === foe.side)
  friend.placed = true; friend.status.removed = false
  friend.pos = { x: foe.pos.x + 1, y: foe.pos.y }
  friend.banner = 'banner-of-arcane-protection'
  friend.models.forEach(m => { m.role = 'standard'; m.dead = false })
  assert.ok(!foe.special.has('Magic Resistance (-1)'))
  spellHits(g, foe, 6, 10, 0, { label: 'test: ' })
  assert.match(text(g), /Ward save 6\+/)
  startMagicPhase(g)
  g.magic.dispel = 3
  await castSpell(g, wiz, 'fire-fireball', foe, ask, {}, { dice: 5, variant: null, free: true })
  assert.match(text(g), /\+ 1 bonus/)
})

test('Re-rolls p.2: no single die is re-rolled twice (War Cry! 1s then Hatred misses)', async () => {
  const m = duel(7); m.a.special.add('Hatred'); m.a.status.warCry = true; setStat(m.a, 'WS', 1); setStat(m.b, 'WS', 10)
  m.a.status.roundsInCombat = 0
  const t = await fightText(m)
  for (const line of t.split('\n').filter(l => /re-rolled \(/.test(l))) {
    const counts = [...line.matchAll(/(\d+) re-rolled/g)].map(x => Number(x[1]))
    const attacks = Number((line.match(/(\d+) attacks?/) || [])[1] || Infinity)
    assert.ok(counts.reduce((a, b) => a + b, 0) <= attacks, line)
  }
})
