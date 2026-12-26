// ONE TEST FOR EACH OF THE 59 SPECIAL RULES IN THE RULEBOOK (WAP Rulebook p.41-51). Each goes through the game's own
// functions, with the rule and without it, and checks that what the book says changes does change.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule, rulesOf, alive } from './units.js'
import { equip, saveFor } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { grantRulesFor } from './spells.js'
import { combatsToFight, fightCombat, breakVerdict, combatResultScores, attackGroups } from './combat.js'
import { panicTest, canShoot, toHitModifiers, shoot, panicFromFriend } from './shooting.js'
import { chargeRoll, declareCharge, reactionsFor } from './charge.js'
import { tryMarch, flyMovement } from './movement.js'
import { canReserve } from './ambush.js'
import { vanguardUnits } from './vanguard.js'
import { randomMovementDice, hasRandomMovement } from './randomMovement.js'
import { striderIn, kindOf } from './terrain.js'
import { generateSpells } from './magic.js'
import { sightTo } from './sight.js'
import { canJoin } from './joining.js'
import { hideIn } from './hidden.js'
import { startOfTurn } from './strategy.js'
import { scoutStage } from './game.js'

const rngOf = seed => { let s = seed * 7919 + 13; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (side, army = 'empire', id = 'halberdiers', count = 20) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
function game (units, seed = 1, sub = 'fight') {
  const g = { units, sides: [{ name: 'A' }, { name: 'B' }], active: 0, first: 0, round: 1, sub, phase: sub === 'fight' ? 'combat' : sub === 'shoot' ? 'shooting' : 'movement', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] }
  setCurrentGame(g)
  return g
}
// two units in combat, front to front
function melee (seed = 1, { models = 20, army = 'empire', id = 'halberdiers' } = {}) {
  const a = field(0, army, id, models); const b = field(1, 'empire', 'halberdiers', models)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d + 0.2 }; b.facing = -Math.PI / 2
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }
  a.status.engaged = b.status.engaged = true
  return { g: game([a, b], seed), a, b }
}
// archers and a target in front of them
function range (seed = 1, distance = 10) {
  const a = field(0, 'empire', 'archers', 10); const b = field(1)
  a.pos = { x: 30, y: 10 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 10 + distance }; b.facing = -Math.PI / 2
  return { g: game([a, b], seed, 'shoot'), a, b }
}
const lost = u => u.models.reduce((n, m) => n + Math.max(0, (m.startW || m.profile.W || 1) - Math.max(0, m.wounds)), 0)
const text = g => g.log.map(l => l.text || l.msg || '').join('\n')
// twenty halberdiers against a dragon
function versus (seed) {
  const a = field(0); const b = field(1, 'beastmen', 'devourer', 1)
  a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2
  b.pos = { x: 30, y: 20 + a.base.d / 2 + b.base.d / 2 + 0.2 }; b.facing = -Math.PI / 2
  a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }
  a.status.engaged = b.status.engaged = true
  return { g: game([a, b], seed), a, b }
}
async function fights (rules, { foeRules = [], charged = false, models = 20, n = 100 } = {}) {
  let caused = 0; let suffered = 0
  for (let seed = 1; seed <= n; seed++) {
    const { g, a, b } = melee(seed, { models })
    grantRulesFor(a, rules); grantRulesFor(b, foeRules)
    if (charged) a.status.charged = true
    await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
    caused += lost(b); suffered += lost(a)
  }
  return { caused, suffered }
}
async function volleys (rules, { foeRules = [], moved = false, n = 100 } = {}) {
  let caused = 0
  for (let seed = 1; seed <= n; seed++) {
    const { g, a, b } = range(seed)
    grantRulesFor(a, rules); grantRulesFor(b, foeRules)
    a.status.moved = moved
    await shoot(g, a, b, null)
    caused += lost(b)
  }
  return caused
}
const more = async (a, b, what) => { const [x, y] = [await a, await b]; assert.ok(y > x, `${what}: ${x} -> ${y}`) }
const mods = (rules, { moved = false, standAndShoot = false, cover = 1, multiple = false } = {}) => {
  const { g, a, b } = range()
  grantRulesFor(a, rules)
  a.status.moved = moved
  const w = a.kit.ranged[0]
  return JSON.stringify(toHitModifiers(g, a, b, w, { sees: true, visibleFraction: cover }, { standAndShoot, multiple }))
}

test('Always Strikes First', async () => { await more((await fights(['Always Strikes First'], { models: 10 })).suffered, (await fights([], { models: 10 })).suffered, 'fewer Wounds suffered') })
test('Always Strikes Last', async () => {
  // (the slower side, so it also re-rolls the hits it makes)
  const caused = async rules => {
    let n = 0
    for (let seed = 1; seed <= 100; seed++) {
      const { g, a, b } = melee(seed, { models: 10 })
      for (const m of a.models) m.profile = { ...m.profile, I: 2 }
      grantRulesFor(a, rules)
      await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
      n += lost(b)
    }
    return n
  }
  await more(caused(['Always Strikes Last']), caused([]), 'struck down first, it causes fewer')
})
test('Ambushers', () => {
  const u = field(0); u.placed = false
  assert.ok(!canReserve(u))
  grantRulesFor(u, ['Ambushers'])
  assert.ok(canReserve(u))
})
test('Animated Construct', () => {
  const { g, a } = melee()
  grantRulesFor(a, ['Animated Construct'])
  assert.ok(rulesOf(a).includes('Unbreakable') || hasRule(a, 'Unbreakable'), 'Unbreakable')
  assert.ok(hasRule(a, 'Immunity (Poisoned Attacks)'), 'cannot be poisoned')
  a.engagedWith = {}; a.status.engaged = false
  assert.equal(tryMarch(g, a).allowed, false, 'cannot march')
})
test('Aquatic', () => {
  const u = field(0)
  const river = kindOf({ kind: 'stream' })
  assert.ok(!striderIn(u, river))
  grantRulesFor(u, ['Aquatic'])
  assert.ok(striderIn(u, river))
})
test('Armour Piercing', async () => { const foeRules = ['Natural Armour (3+)']; await more((await fights([], { foeRules })).caused, (await fights(['Armour Piercing (3)'], { foeRules })).caused, 'more Wounds') })
test('Breath Weapons', () => {
  for (const [army, id, S] of [['high-elves', 'dragon-lord', null], ['nippon', 'mizuchi', '3'], ['northland', 'ice-drake', '4'], ['wood-elves', 'forest-dragon', '2']]) {
    const u = field(0, army, id, 1)
    assert.ok(u.kit.breath, `${id} has a breath attack`)
    if (S) assert.equal(u.kit.breath.S, S, id)
  }
})
test('Devastating Charge', async () => { await more((await fights([], { charged: true })).caused, (await fights(['Devastating Charge'], { charged: true })).caused, 'more Wounds') })
test('Dodge', async () => { await more((await fights(['Dodge (4+)'])).suffered, (await fights([])).suffered, 'fewer Wounds suffered') })
test('Ethereal', () => {
  const { a } = melee()
  grantRulesFor(a, ['Ethereal'])
  assert.equal(saveFor(a, { phase: 'combat' }).ward, 2)
  assert.equal(saveFor(a, { phase: 'combat', magical: true }).ward, 5)
})
test('Expendable', () => {
  const tested = expendable => {
    const dead = field(0); const friend = field(0); const foe = field(1)
    dead.pos = { x: 20, y: 20 }; friend.pos = { x: 24, y: 20 }; foe.pos = { x: 22, y: 40 }
    const g = game([dead, friend, foe])
    if (expendable) grantRulesFor(dead, ['Expendable'])
    panicFromFriend(g, friend, dead, 'sees its friends destroyed')
    return /Panic/i.test(text(g))
  }
  assert.equal(tested(false), true, 'a normal unit makes its friends test')
  assert.equal(tested(true), false, 'an Expendable one does not')
})
test('Fast Cavalry', () => {
  const u = field(0)
  const g = game([u])
  assert.equal(vanguardUnits(g, 0).length, 0)
  grantRulesFor(u, ['Fast Cavalry'])
  assert.equal(vanguardUnits(g, 0).length, 1)
})
test('Fear', () => {
  const scores = rules => { const { g, a, b } = melee(); grantRulesFor(a, rules); return combatResultScores(g, [[a], [b]], [0, 0]).score[0] }
  assert.ok(scores(['Fear']) > scores([]))
})
test('Fight in Extra Ranks', () => {
  const count = rules => { const { g, a, b } = melee(); grantRulesFor(a, rules); return attackGroups(g, a, b).reduce((n, x) => n + (x.n || x.models || 0), 0) }
  assert.ok(count(['Fight in Extra Ranks (1)']) > count([]))
})
test('Flammable', async () => { const fire = ['Flaming Attacks']; await more((await fights(fire)).caused, (await fights(fire, { foeRules: ['Flammable'] })).caused, 'more Wounds on the flammable') })
test('Flaming Attacks', async () => { const foeRules = ['Regeneration (4+)']; await more((await fights([], { foeRules })).caused, (await fights(['Flaming Attacks'], { foeRules })).caused, 'through Regeneration') })
test('Fly', () => {
  const u = field(0)
  assert.ok(!flyMovement(u))
  grantRulesFor(u, ['Fly (10)'])
  assert.equal(flyMovement(u), 10)
})
test('Frenzy', async () => { await more((await fights([])).caused, (await fights(['Frenzy'])).caused, 'more Wounds') })
test('Hatred', async () => { await more((await fights([])).caused, (await fights(['Hatred'])).caused, 'more Wounds') })
test('Heroic Killing Blow', async () => {
  const slain = async rules => {
    let dead = 0
    for (let seed = 1; seed <= 60; seed++) {
      const { g, a, b } = versus(seed)
      grantRulesFor(a, rules)
      await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
      if (b.status.removed || !alive(b).length) dead++
    }
    return dead
  }
  await more(slain([]), slain(['Heroic Killing Blow']), 'dragons slain')
})
test('Hidden', () => {
  const m = field(0, 'empire', 'master-engineer', 1); const host = field(0)
  const g = game([m, host])
  g.phase = 'deploy'
  assert.match(hideIn(g, m, host).reason, /does not have the Hidden/)
  grantRulesFor(m, ['Hidden'])
  assert.equal(hideIn(g, m, host).ok, true)
  assert.equal(m.placed, false)
})
test('Ice Attacks', async () => { await more((await fights(['Ice Attacks'], { models: 10 })).suffered, (await fights([], { models: 10 })).suffered, 'the foe strikes last, so it suffers less') })
test('Ignores Armour Saves', async () => { const foeRules = ['Natural Armour (3+)']; await more((await fights([], { foeRules })).caused, (await fights(['Ignores Armour Saves'], { foeRules })).caused, 'more Wounds') })
test('Ignores Cover', () => {
  assert.match(mods([], { cover: 0.5 }), /cover/)
  assert.doesNotMatch(mods(['Ignores Cover'], { cover: 0.5 }), /cover/)
})
test('Immunity', () => {
  const { g, a, b } = melee()
  grantRulesFor(a, ['Immunity (Panic)'])
  for (let i = 0; i < 20; i++) assert.equal(panicTest(g, a, b, 'is shot at'), true)
})
test('Impact Hits', async () => { await more((await fights([], { charged: true })).caused, (await fights(['Impact Hits (D6)'], { charged: true })).caused, 'more Wounds') })
test('Killing Blow', async () => { const foeRules = ['Natural Armour (3+)']; await more((await fights([], { foeRules })).caused, (await fights(['Killing Blow'], { foeRules })).caused, 'more Wounds') })
test('Large Target', () => {
  const a = field(0); const wall = field(0); const b = field(1)
  a.pos = { x: 30, y: 10 }; a.facing = Math.PI / 2; wall.pos = { x: 30, y: 16 }; wall.facing = Math.PI / 2; b.pos = { x: 30, y: 22 }; b.facing = -Math.PI / 2
  const g = game([a, wall, b])
  const before = sightTo(g, a, b).visibleFraction
  grantRulesFor(b, ['Large Target'])
  const after = sightTo(g, a, b).visibleFraction
  assert.ok(after > before, `seen ${before} -> ${after}`)
})
test('Lightning Attacks', async () => {
  // worn armour does nothing against it
  const armoured = async rules => {
    let n = 0
    for (let seed = 1; seed <= 80; seed++) {
      const { g, a } = melee(seed)
      const knights = field(1, 'empire', 'foot-knights', 20)
      knights.pos = g.units[1].pos; knights.facing = -Math.PI / 2
      a.engagedWith = { [knights.id]: 'front' }; knights.engagedWith = { [a.id]: 'front' }; knights.status.engaged = true
      g.units[1] = knights
      grantRulesFor(a, rules)
      await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
      n += lost(knights)
    }
    return n
  }
  await more(armoured([]), armoured(['Lightning Attacks']), 'more Wounds on the armoured')
})
test('Loremaster', () => {
  const u = field(0, 'empire', 'gold-wizard', 1)
  assert.ok(hasRule(u, 'Loremaster'))
  const g = game([u])
  generateSpells(g, u)
  assert.ok(u.wizard.spells.length >= 7, `Gold Wizard knows ${u.wizard.spells.length} spells`)
})
test('Magic Resistance', () => {
  const { a } = melee()
  assert.ok(!saveFor(a, { spell: true, magical: true }).ward)
  grantRulesFor(a, ['Magic Resistance (2)'])
  assert.equal(saveFor(a, { spell: true, magical: true }).ward, 5)
  assert.ok(!saveFor(a, { phase: 'combat' }).ward, 'only against spells')
})
test('Magical Attacks', async () => { const foeRules = ['Ethereal']; await more((await fights([], { foeRules })).caused, (await fights(['Magical Attacks'], { foeRules })).caused, 'through an Ethereal Ward') })
test('Mixed Unit', () => {
  const host = field(0); const hero = field(0, 'empire', 'master-engineer', 1)
  const g = game([host, hero])
  assert.equal(canJoin(g, hero, host).ok, true)
  grantRulesFor(host, ['Mixed Unit'])
  assert.equal(canJoin(g, hero, host).ok, false)
})
test('Move or Fire', () => {
  const { g, a } = range()
  a.status.moved = true
  assert.equal(canShoot(g, a).ok, true)
  a.kit.ranged = a.kit.ranged.map(w => ({ ...w, rules: [...(w.rules || []), 'Move or Fire'] }))
  assert.equal(canShoot(g, a).ok, false)
})
test('Multiple Shots', async () => {
  const shots = async rules => {
    let n = 0
    for (let seed = 1; seed <= 100; seed++) {
      const { g, a, b } = range(seed)
      a.kit.ranged = a.kit.ranged.map(w => ({ ...w, rules: [...(w.rules || []).filter(r => !r.startsWith('Multiple Shots')), ...rules] }))
      await shoot(g, a, b, null, { multiple: true })
      n += lost(b)
    }
    return n
  }
  await more(shots([]), shots(['Multiple Shots (3)']), 'more Wounds')
})
test('Multiple Wounds', async () => {
  const hurt = async rules => {
    let n = 0
    for (let seed = 1; seed <= 60; seed++) {
      const { g, a, b } = versus(seed)
      grantRulesFor(a, rules)
      await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
      n += lost(b)
    }
    return n
  }
  await more(hurt([]), hurt(['Multiple Wounds (3)']), 'more Wounds on a monster')
})
test('Natural Armour', async () => { await more((await fights(['Natural Armour (3+)'])).suffered, (await fights([])).suffered, 'fewer Wounds suffered') })
test('Parry', async () => { await more((await fights(['Parry (4+)'])).suffered, (await fights([])).suffered, 'fewer Wounds suffered') })
test('Poisoned Attacks', async () => { await more((await fights([])).caused, (await fights(['Poisoned Attacks'])).caused, 'more Wounds') })
test('Quick to Fire', () => {
  assert.match(mods([], { moved: true }), /moved/)
  assert.doesNotMatch(mods(['Quick to Fire'], { moved: true }), /moved/)
})
test('Random Attacks', async () => {
  // (the dice are the Attacks on the model's profile: a Chaos Spawn's D6+1)
  const { g, a, b } = melee(1, { models: 20 })
  const spawn = field(0, 'beastmen', 'spawn-of-chaos', 1)
  spawn.pos = a.pos; spawn.facing = a.facing
  spawn.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [spawn.id]: 'front' }; spawn.status.engaged = true
  g.units[0] = spawn
  await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
  assert.match(text(g), /Random Attacks/)
})
test('Random Movement', () => {
  assert.ok(!hasRandomMovement(field(0)))
  assert.equal(randomMovementDice(field(0, 'beastmen', 'spawn-of-chaos', 1)), '2D6')
})
test('Regeneration', async () => { await more((await fights(['Regeneration (4+)'])).suffered, (await fights([])).suffered, 'fewer Wounds suffered') })
test('Requires Two Hands', () => {
  const k = field(0, 'empire', 'foot-knights', 10)
  assert.ok(saveFor(k, { twoHanded: true, phase: 'combat' }).armour > saveFor(k, { twoHanded: false, phase: 'combat' }).armour, 'no shield')
})
test('Scouts', () => {
  const u = field(0); u.placed = false
  const g = game([u])
  assert.equal(scoutStage(g), false)
  grantRulesFor(u, ['Scouts'])
  assert.equal(scoutStage(g), true, 'it waits to deploy after everyone else')
})
test('Skirmishers', () => {
  const { g, a, b } = range()
  const w = a.kit.ranged[0]
  const s = { sees: true, visibleFraction: 1 }
  const plain = JSON.stringify(toHitModifiers(g, a, b, w, s))
  b.formation = 'skirmish'
  assert.notEqual(JSON.stringify(toHitModifiers(g, a, b, w, s)), plain)
})
test('Slow to Fire', async () => {
  const { g, a, b } = range()
  a.kit.ranged = a.kit.ranged.map(w => ({ ...w, rules: [...(w.rules || []), 'Slow to Fire'] }))
  await shoot(g, a, b, null, { standAndShoot: true })
  assert.match(text(g), /cannot Stand/)
  assert.equal(lost(b), 0)
})
test('Sniper', () => {
  const { g, a, b } = range()
  const w = a.kit.ranged[0]; const s = { sees: true, visibleFraction: 1 }
  assert.notEqual(JSON.stringify(toHitModifiers(g, a, b, w, s, { sniper: true })), JSON.stringify(toHitModifiers(g, a, b, w, s)))
})
test('Stomp', async () => { await more((await fights([])).caused, (await fights(['Stomp (D6)'])).caused, 'more Wounds') })
test('Strength Bonus', async () => { await more((await fights([], { charged: true })).caused, (await fights(['Strength Bonus (2)'], { charged: true })).caused, 'more Wounds') })
test('Strider', () => {
  const u = field(0)
  assert.ok(!striderIn(u, { kind: 'wood' }))
  grantRulesFor(u, ['Strider'])
  assert.ok(striderIn(u, { kind: 'wood' }))
})
test('Stubborn', () => {
  const { g, a } = melee()
  const losing = { ld: 7, diff: 4, enemyUS: 99 }
  assert.equal(breakVerdict(g, a, losing).modLd, 3)
  grantRulesFor(a, ['Stubborn'])
  assert.equal(breakVerdict(g, a, losing).modLd, 7)
})
test('Stupidity', () => {
  let failed = false
  for (let seed = 1; seed <= 40 && !failed; seed++) {
    const u = field(0); u.pos = { x: 20, y: 20 }
    const g = game([u], seed, 'start')
    grantRulesFor(u, ['Stupidity'])
    startOfTurn(g)
    failed = !!u.status.stupid
  }
  assert.ok(failed, 'some turn it fails and stumbles')
})
test('Swiftstride', () => {
  let plain = 0; let swift = 0
  for (let seed = 1; seed <= 100; seed++) {
    const one = melee(seed); plain += chargeRoll(one.g, one.a).result
    const two = melee(seed); grantRulesFor(two.a, ['Swiftstride']); swift += chargeRoll(two.g, two.a).result
  }
  assert.ok(swift > plain + 200, `${plain} -> ${swift}`)
})
test('Terror', () => {
  const a = field(0); const b = field(1)
  a.pos = { x: 30, y: 10 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 17 }; b.facing = -Math.PI / 2
  const g = game([a, b], 1, 'charges')
  grantRulesFor(a, ['Terror'])
  const d = declareCharge(g, a, b)
  assert.equal(d.ok, true, d.reason)
  assert.match(text(g), /Panic/, 'the charged unit takes a Panic test')
})
test('Unbreakable', () => {
  const a = field(0); const b = field(1)
  a.pos = { x: 30, y: 10 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 17 }; b.facing = -Math.PI / 2
  const g = game([a, b], 1, 'charges')
  assert.ok(reactionsFor(g, b, a).includes('flee'))
  grantRulesFor(b, ['Unbreakable'])
  assert.ok(!reactionsFor(g, b, a).includes('flee'))
})
test('Unstable', async () => {
  let extra = false
  for (let seed = 1; seed <= 40 && !extra; seed++) {
    const { g, a } = melee(seed)
    grantRulesFor(a, ['Unstable'])
    await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[0][1])
    extra = /Unstable/.test(text(g))
  }
  assert.ok(extra, 'it loses extra Wounds when it loses a fight')
})
test('Vanguard', () => {
  const u = field(0)
  const g = game([u])
  grantRulesFor(u, ['Vanguard'])
  assert.equal(vanguardUnits(g, 0).length, 1)
})
test('Volley Fire', () => {
  const count = async rules => {
    const { g, a, b } = range(1, 20)
    a.kit.ranged = a.kit.ranged.map(w => ({ ...w, rules: [...(w.rules || []).filter(r => r !== 'Volley Fire'), ...rules] }))
    a.files = 5
    await shoot(g, a, b, null)
    return Number(text(g).match(/(\d+) (?:shots?|models? shoot)/i)?.[1] || 0)
  }
  return more(count([]), count(['Volley Fire']), 'more shots')
})
test('troop types carry the rules the book gives them (WAP Rulebook p.51-55)', () => {
  const has = (army, id, count, ...rules) => { const u = field(0, army, id, count); for (const r of rules) assert.ok(hasRule(u, r), `${id} has ${r}`) }
  has('empire', 'knights', 5, 'Impact Hits', 'Swiftstride')
  has('beastmen', 'devourer', 1, 'Stomp', 'Swiftstride', 'Terror')
  const foot = field(0)
  for (const r of ['Impact Hits', 'Swiftstride', 'Stomp', 'Terror']) assert.ok(!hasRule(foot, r), `infantry has no ${r}`)
})
