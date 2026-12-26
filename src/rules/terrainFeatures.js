// Named mysterious terrain: the examples of WAP Rulebook p.74-81, as data plus effect hooks.
//
// A table feature is { id, kind, at, size, poly, feature: 'anvil-of-forgefather' }; `kind` is the base kind (terrain.js) and
// `feature` names the entry below. `terrain` overrides what the base kind says (terrain.js kindOf). `near` is an aura:
// units within `range` inches of the feature gain `rules`. The page says nothing of rolling which mystery a feature
// is, so rollFeature just picks one of a group from the seeded rng (our own method).
// Not done (page too vague or needs later steps): garrisons of arcane architecture (step 29), Haunted Mansion's
// garrison Fear, Blessed Bulwark/Blood Forest walking details beyond the page text.
// Distances in inches; every roll goes through game.rng.

import { polyDist } from './geometry.js'
import { corners } from './units.js'
import { rollDice, d3, characteristicTest } from './dice.js'
import { say } from './game.js'
import { spellHits } from './spells.js'
import { removeUnit } from './damage.js'
import { shareInFeature } from './terrain.js'

// Order armies: WAP p.133. Destruction: the armies that are neither Order nor Non-Aligned (p.134) - read by elimination.
const ORDER = ['albion', 'amazons', 'knightland', 'cathay', 'dwarfs', 'empire', 'estalia', 'halflings', 'high-elves', 'kingdoms-of-ind', 'frostland', 'lizardmen', 'nippon', 'wood-elves']
const DESTRUCTION = ['beastmen', 'chaos-dwarfs', 'chaos-daemons', 'dark-elves', 'orcs-goblins', 'ratmen']
const isOrder = u => ORDER.includes(u.army)
const isDestruction = u => DESTRUCTION.includes(u.army)
const isUndead = u => u.special?.has?.('Undead') || /vampire|tomb|desert-dead/.test(u.army || '')

// `p`: the rulebook page (WAP Rulebook p.N).
export const FEATURES = {
  // ---- hills (p.74)
  'temple-of-skulls': { name: 'Temple of Skulls', group: 'hill', p: 74, base: 'hill' },
  'anvil-of-forgefather': { name: 'Anvil of Forgefather', group: 'hill', p: 74, base: 'hill', near: { range: 6, rules: ['Flaming Attacks', 'Magical Attacks'] } },
  'scree-slope': { name: 'Scree Slope', group: 'hill', p: 74, base: 'hill', terrain: { dangerous: 'all' } },
  // ---- forests (p.74-75)
  'ancient-forest': { name: 'Ancient Forest', group: 'forest', p: 75, base: 'wood', terrain: { difficult: true } },
  'abyssal-wood': { name: 'Abyssal Wood', group: 'forest', p: 75, base: 'wood' },
  'blood-forest': { name: 'Blood Forest', group: 'forest', p: 75, base: 'wood' },
  'fungus-forest': { name: 'Fungus Forest', group: 'forest', p: 75, base: 'wood', inRules: ['Stupidity'] },
  'venom-thicket': { name: 'Venom Thicket', group: 'forest', p: 75, base: 'wood', terrain: { dangerous: 'any' }, inRules: ['Poisoned Attacks'] },
  wildwood: { name: 'Wildwood', group: 'forest', p: 75, base: 'wood' },
  // ---- rivers (p.75-76)
  'boiling-flood': { name: 'Boiling Flood', group: 'river', p: 75, base: 'stream' },
  'necrotic-ooze': { name: 'Necrotic Ooze', group: 'river', p: 75, base: 'stream', terrain: { dangerous: 'all' } },
  'raging-torrent': { name: 'Raging Torrent', group: 'river', p: 75, base: 'stream', terrain: { dangerous: 'all', failOn: 2 } },
  'river-of-blood': { name: 'River of Blood', group: 'river', p: 75, base: 'stream' },
  'river-of-light': { name: 'River of Light', group: 'river', p: 75, base: 'stream' },
  // ---- marshland (p.76)
  'earthblood-mere': { name: 'Earthblood Mere', group: 'marsh', p: 76, base: 'marsh', inRules: ['Regeneration (6+)'] },
  'great-quicksand': { name: 'Great Quicksand', group: 'marsh', p: 76, base: 'marsh', terrain: { quicksand: true } },
  'mist-wreathed-swamp': { name: 'Mist-Wreathed Swamp', group: 'marsh', p: 76, base: 'marsh', terrain: { cover: 'hard' } },
  // ---- obstacles (p.77)
  'blazing-barricade': { name: 'Blazing Barricade', group: 'obstacle', p: 77, base: 'fence' },
  'blessed-bulwark': { name: 'Blessed Bulwark', group: 'obstacle', p: 77, base: 'wall' },
  'ghost-fence': { name: 'Ghost Fence', group: 'obstacle', p: 77, base: 'fence' },
  // ---- mystical monuments (p.77-78)
  'altar-of-murder': { name: 'Altar of Murder', group: 'monument', p: 77, base: 'monument', near: { range: 6, rules: ['Frenzy'] } },
  'arcane-ruins': { name: 'Arcane Ruins', group: 'monument', p: 77, base: 'monument' },
  'bane-stone': { name: 'Bane Stone', group: 'monument', p: 77, base: 'monument' },
  'charnel-pit': { name: 'Charnel Pit', group: 'monument', p: 77, base: 'monument' },
  'idol-of-brawn': { name: 'Idol of Brawn', group: 'monument', p: 78, base: 'monument' },
  'elven-waystone': { name: 'Elven Waystone', group: 'monument', p: 78, base: 'monument' },
  'magic-circle': { name: 'Magic Circle', group: 'monument', p: 78, base: 'monument', near: { range: 6, rules: ['Magic Resistance (2)'] } },
  'wyrding-well': { name: 'Wyrding Well', group: 'monument', p: 78, base: 'monument' },
  'sinister-statue': { name: 'Sinister Statue', group: 'monument', p: 78, base: 'monument' },
  'sorcerous-portal': { name: 'Sorcerous Portal', group: 'monument', p: 78, base: 'monument' },
  // ---- arcane architecture (p.81)
  'acropolis-of-heroes': { name: 'Acropolis of Heroes', group: 'arcane', p: 81, base: 'arcane', near: { range: 6, rules: ['Stubborn'] } },
  'dwarf-brewhouse': { name: 'Dwarf Brewhouse', group: 'arcane', p: 81, base: 'arcane', near: { range: 6, rules: ['Immunity (Psychology)', 'Stubborn'] } },
  'grail-chapel': { name: 'Grail Chapel', group: 'arcane', p: 81, base: 'arcane', near: { range: 6, rules: ['Regeneration (6+)'], who: isOrder } },
  'haunted-mansion': { name: 'Haunted Mansion', group: 'arcane', p: 81, base: 'arcane' },
  'nehekharan-sphynx': { name: 'Nehekharan Sphynx', group: 'arcane', p: 81, base: 'arcane' },
  'faithful-shrine': { name: 'Faithful Shrine', group: 'arcane', p: 81, base: 'arcane' },
  'tower-of-blood': { name: 'Tower of Blood', group: 'arcane', p: 81, base: 'arcane', near: { range: 6, rules: ['Hatred'] } },
  'wizards-tower': { name: "Wizard's Tower", group: 'arcane', p: 81, base: 'arcane' }
}
// The sorts of auras whose recipients depend on the unit
FEATURES['grail-chapel'].near.who = isOrder
FEATURES['tower-of-blood'].extraNear = { range: 6, rules: ['Frenzy'], who: isDestruction }
FEATURES['charnel-pit'].extraNear = { range: 6, rules: ['Regeneration (6+)'], who: isUndead }

// A seeded pick of one named feature from a group ('hill', 'forest', 'river', 'marsh', 'obstacle', 'monument', 'arcane')
export function rollFeature (rng, group) {
  const ids = Object.keys(FEATURES).filter(id => FEATURES[id].group === group)
  return ids[Math.floor(rng() * ids.length)]
}
// Make a table feature of a named kind from a base feature record
export const makeFeature = (f, id) => ({ ...f, kind: FEATURES[id].base, feature: id })

// every hit goes through spellHits (spells.js); a test may put its own recorder in game.hitFn
const hit = (game, ...a) => (game.hitFn || spellHits)(game, ...a)
const live = u => u.placed && !u.status?.removed && u.models?.some(m => m.wounds > 0)
const named = (game, id) => (game.terrain || []).filter(f => f.feature === id)
const within = (u, f, r) => polyDist(corners(u), f.poly) <= r
const near = (game, u, id, r) => named(game, id).filter(f => within(u, f, r))
const inside = (u, f) => polyDist(corners(u), f.poly) < 1e-6 // touching or in
const units = game => game.units.filter(live)

// Rules a unit gets from named features near it (called from units.js rulesOf). WAP p.74-81.
export function terrainRules (game, u) {
  if (!game?.terrain?.some(f => f.feature) || !u.placed) return []
  const out = []
  for (const f of game.terrain) {
    const d = FEATURES[f.feature]
    if (!d) continue
    for (const a of [d.near, d.extraNear]) if (a && (!a.who || a.who(u)) && within(u, f, a.range)) out.push(...a.rules)
    if (d.inRules && inside(u, f) && u.placed) out.push(...d.inRules)
  }
  return out
}

// p.77 Bane Stone: hits against units within 6" have +1 to wound
export const woundBonus = (game, t) => near(game, t, 'bane-stone', 6).length ? 1 : 0
// p.77 Arcane Ruins: a wizard within 6" may re-roll failed channel and dispel dice
export const rerollsMagicDice = (game, w) => near(game, w, 'arcane-ruins', 6).length > 0
// p.78 Elven Waystone: +1 to channelling attempts within 6"
export const channelBonus = (game, w) => near(game, w, 'elven-waystone', 6).length ? 1 : 0
// p.78 Idol of Brawn: a unit that starts the turn within 6" may re-roll a failed charge distance
export const mayRerollCharge = (game, u) => near(game, u, 'idol-of-brawn', 6).length > 0
// p.77 Charnel Pit -1 Leadership within 6"; p.75 Abyssal Wood -1 Leadership for a unit mostly in it (not Immunity (Psychology))
export function leadershipMod (game, u) {
  let m = near(game, u, 'charnel-pit', 6).length ? -1 : 0
  if (named(game, 'abyssal-wood').some(f => inside(u, f)) && !(u.special?.has?.('Immunity (Psychology)'))) m -= 1
  return m
}
// p.81 Acropolis of Heroes: a unit garrisoning it gets +1 to hit in close combat (garrisons: buildings.js)
export const acropolisGarrison = (game, u) => !!u.status?.garrison && named(game, 'acropolis-of-heroes').some(f => f.id === u.status.garrison)
// p.75 Blood Forest: called when a spell is cast by or at a model in it; runs bloodForestTriggered for each such forest
export function bloodForestCast (game, caster, target) {
  for (const f of named(game, 'blood-forest')) if ((caster?.placed && inside(caster, f)) || (target?.placed && target.models && inside(target, f))) bloodForestTriggered(game, f)
}
// p.81 Faithful Shrine: Destruction units within 6" must re-roll successful ward saves
export const rerollSuccessfulWards = (game, u) => isDestruction(u) && near(game, u, 'faithful-shrine', 6).length > 0
// p.81 Wizard's Tower: a wizard within 3" at the start of the Magic phase gets Loremaster for the phase; if several, one
// is chosen at random
export function wizardsTowerHolder (game, wizards) {
  for (const f of named(game, 'wizards-tower')) {
    const c = wizards.filter(w => within(w, f, 3))
    if (c.length) return c[Math.floor(game.rng() * c.length)]
  }
  return null
}
// p.75 River of Blood: a unit moving or charging through it causes Fear until the end of the following player turn
export function riverOfBlood (game, u) {
  u.status.fearUntil = game.round + 1
  say(game, '', `${u.name} wades the River of Blood and causes Fear until the end of the following player turn.`)
}
// p.75 Necrotic Ooze: a unit that moves through it has Poisoned Attacks until the end of the following player turn
export function necroticOoze (game, u) { u.status.poisonedUntil = game.round + 1; say(game, '', `${u.name} is coated in necrotic ooze: Poisoned Attacks until the end of the following player turn.`) }
// p.77 Blazing Barricade: a unit completing a charge on a defended one takes a S4 hit per model in contact with it
export function blazingBarricadeHits (game, charger, n) {
  say(game, 'roll', `${charger.name} charges through a Blazing Barricade: ${n} Strength 4 hit${n === 1 ? '' : 's'}.`)
  return hit(game, charger, n, 4, 0, { label: 'Blazing Barricade: ' })
}
// p.75 Boiling Flood: a model at least partly in it at the end of any turn takes a S4 hit, no armour saves (not vs Flaming immunity)
// p.75 Wildwood: end of the Movement phase, 4+ for a unit partly inside: D6 S4 hits
// p.76 Mist-Wreathed Swamp: end of Movement, an Initiative test or D6 Infantry dragged off (not done: needs model choice)
export function endOfMovement (game) {
  for (const f of game.terrain || []) {
    // WAP Rulebook p.76 (Mist-Wreathed Swamp): the unit (majority of models wholly in the swamp) takes an Initiative test at the
    // end of each Movement phase; failed, D6 Infantry models are dragged away. The page text breaks off before saying who picks
    // the victims, so they are taken from the back of the unit (our own choice).
    if (f.feature === 'mist-wreathed-swamp') for (const u of units(game)) {
      if (shareInFeature(u, f) <= 0.5 || !(u.troopType || []).includes('Infantry')) continue
      const I = Math.max(...u.models.filter(m => m.wounds > 0).map(m => m.profile?.I ?? 0))
      const t = characteristicTest(game.rng, I)
      say(game, 'roll', `Mist-Wreathed Swamp: ${u.name} Initiative test, rolled ${t.die ?? '-'}, needs ${I} or less: ${t.passed ? 'passed' : 'FAILED'}.`)
      if (!t.passed) {
        const n = rollDice(game.rng, 1)[0]
        const alive = u.models.filter(m => m.wounds > 0)
        const gone = alive.slice(Math.max(0, alive.length - n))
        for (const m of gone) m.wounds = 0
        say(game, 'bad', `The Bog Folk seize ${n} Infantry models of ${u.name} (${gone.length} removed).`)
        if (!u.models.some(m => m.wounds > 0)) removeUnit(game, u, 'dragged under in the Mist-Wreathed Swamp')
      }
    }
    // WAP Rulebook p.78 (Wyrding Well): a unit within 3" and not in combat may drink at the end of its Movement phase.
    // Drinking is a choice, so it happens only for units whose player set status.drinkWell (the UI/AI sets it).
    if (f.feature === 'wyrding-well') for (const u of units(game)) if (u.status.drinkWell && u.side === game.active && !u.status.engaged && within(u, f, 3)) {
      u.status.drinkWell = false
      const r = wyrdingWell(game, u)
      if (r.out === 'poisoned') u.status.noVoluntaryUntil = game.round + 1
    }
    if (f.feature !== 'wildwood') continue
    for (const u of units(game)) if (inside(u, f)) {
      const r = rollDice(game.rng, 1)[0]
      say(game, 'roll', `Wildwood: ${u.name} rolls ${r}, needs 4+.`)
      if (r >= 4) { const n = rollDice(game.rng, 1)[0]; say(game, 'roll', `The Wildwood lashes ${u.name}: ${n} Strength 4 hits.`); hit(game, u, n, 4, 0, { label: 'Wildwood: ' }) }
    }
  }
}
export function endOfTurnHits (game) {
  for (const f of named(game, 'boiling-flood')) for (const u of units(game)) if (inside(u, f) && !u.special?.has?.('Immunity (Flaming Attacks)')) {
    say(game, 'roll', `${u.name} is scalded by the Boiling Flood: a Strength 4 hit, no armour save.`)
    hit(game, u, 1, 4, 0, { noArmour: true, label: 'Boiling Flood: ' })
  }
}
// p.81 Haunted Mansion: end of the Shooting phase, units within 6" take D6 S1 hits, no armour saves; none for the Undead
export function endOfShooting (game) {
  for (const f of named(game, 'haunted-mansion')) for (const u of units(game)) if (within(u, f, 6) && !isUndead(u)) {
    const n = rollDice(game.rng, 1)[0]
    say(game, 'roll', `Haunted Mansion: ${n} Strength 1 hits on ${u.name}, no armour saves.`)
    hit(game, u, n, 1, 0, { noArmour: true, label: 'Haunted Mansion: ' })
  }
}
// p.78 Sinister Statue, start of each player turn: a die per unit within 6", 1-3 = D6 S4 hits
export function startOfTurn (game) {
  for (const f of named(game, 'sinister-statue')) for (const u of units(game)) if (within(u, f, 6)) {
    const r = rollDice(game.rng, 1)[0]
    say(game, 'roll', `Sinister Statue: ${u.name} rolls ${r} (1-3 is struck).`)
    if (r <= 3) { const n = rollDice(game.rng, 1)[0]; say(game, 'roll', `Beams from the statue: ${n} Strength 4 hits on ${u.name}.`); hit(game, u, n, 4, 0, { label: 'Sinister Statue: ' }) }
  }
}
// p.74 Temple of Skulls: a character on it may embrace the Chaos Gods: D6, 2-6 = one random characteristic +D3, 1 = removed.
// `chooseStat` is injectable for tests; returns what happened.
const STATS = ['WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld']
export function templeOfSkulls (game, u, killModel) {
  const r = rollDice(game.rng, 1)[0]
  if (r === 1) { say(game, 'bad', `${u.name} embraces the Chaos Gods and rolls a 1: they take its soul.`); killModel?.(u); return { roll: r, died: true } }
  const stat = STATS[Math.floor(game.rng() * STATS.length)]; const by = d3(game.rng)
  for (const m of u.models) if (m.profile && m.profile[stat] != null) m.profile[stat] += by
  say(game, 'roll', `${u.name} embraces the Chaos Gods: rolls ${r}, ${stat} +${by}.`)
  return { roll: r, died: false, stat, by }
}
// p.78 Wyrding Well table (D6)
export function wyrdingWell (game, u) {
  const r = rollDice(game.rng, 1)[0]
  const out = r === 1 ? 'poisoned' : r <= 4 ? 'healed' : 'oblivion'
  if (out === 'healed') { const w = rollDice(game.rng, 2).reduce((a, b) => a + b, 0); say(game, 'roll', `Wyrding Well: ${u.name} rolls ${r}, recovers ${w} wounds' worth of models.`); return { roll: r, out, wounds: w } }
  if (out === 'oblivion') { u.special.add?.('Stupidity'); u.special.add?.('Unbreakable') }
  say(game, 'roll', `Wyrding Well: ${u.name} rolls ${r}: ${out}.`)
  return { roll: r, out }
}
// p.78 Sorcerous Portal table (2D6)
export const PORTAL_SPELLS = [[4, 'Soulblight (Lore of Death)'], [6, "Wyssan's Wildform (Lore of Beasts)"], [7, 'Plague of Rust (Lore of Metal)'], [9, 'The Speed of Light (Lore of Light)'], [12, 'Fireball (Lore of Fire)']]
export function portalSpell (game) {
  const dice = rollDice(game.rng, 2); const t = dice[0] + dice[1]
  const spell = PORTAL_SPELLS.find(([hi]) => t <= hi)[1]
  say(game, 'roll', `Sorcerous Portal: [${dice.join(' ')}] = ${t}: ${spell}, cast automatically (it cannot be dispelled).`)
  return { dice, total: t, spell }
}
// p.81 Nehekharan Sphynx: a character within 6" takes an Initiative test; fail = a wound, no save; pass = a random rule
export const SPHYNX_RULES = ['Devastating Charge', 'Heroic Killing Blow', 'Loremaster (Death)']
export function sphynxRiddle (game, passedInitiative) {
  if (!passedInitiative) return { wound: 1 }
  return { rule: SPHYNX_RULES[Math.floor(game.rng() * 3)] }
}
// p.75 Blood Forest: when a spell is cast by or at a model in it, units in it take D6 S4 hits and it walks 2D6" at random
export function bloodForestTriggered (game, f) {
  const n = rollDice(game.rng, 1)[0]
  for (const u of units(game)) if (inside(u, f)) hit(game, u, n, 4, 0, { label: 'Blood Forest: ' })
  const dice = rollDice(game.rng, 2); const d = dice[0] + dice[1]; const a = game.rng() * Math.PI * 2
  const dx = Math.cos(a) * d; const dy = Math.sin(a) * d
  f.at = { x: f.at.x + dx, y: f.at.y + dy }; f.poly = f.poly.map(p => ({ x: p.x + dx, y: p.y + dy }))
  say(game, 'roll', `Blood Forest: ${n} Strength 4 hits on each unit in it, then it walks ${d}" away.`)
  return { hits: n, distance: d }
}
