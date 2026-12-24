import './armyWiring.js'
import { TABLE, setTable } from './table.js'
import { addCompanions } from './gearCompanions.js'
import { itemFlag } from './items.js'
import { growAcorn } from './gearMore.js'
import { setupGearWizard, gearSpells } from './gearMagic.js'
// The game: who is playing, whose turn and which phase it is, the units, the dice and the
// log. Pure JavaScript, no rendering; the view reads `game` and calls these functions.
//
// Every resolution writes to game.log what was rolled and what was needed, so every result
// can be checked from the log alone; the visible arithmetic is the game.

import { placeHerdstone } from './beastmen.js'
import { entrench } from './dwarfs.js'
import { setCurrentGame } from './bretonnia.js'
import { misbehavingMercenaries } from './mercenaries.js'
import { createRng, d6 } from './dice.js'
import { armyHooks } from './armies/index.js'
import { fieldUnit, corners, isDead, distanceBetween, hasRule as hasRuleU } from './units.js'
import { equip } from './damage.js'
import { join } from './joining.js'
import { generateTerrain, TERRAIN_KINDS, onImpassable, generateMoreTerrain } from './terrain.js'
import { wizardLevel, generateSpells, loreSpells } from './magic.js'
import { covenSpell } from './woodelves.js'
import { covenOfDoom } from './darkelves.js'
import { generatePloys } from './ploys.js'
import { polysOverlap, pointInPoly } from './geometry.js'
import { MAPS, mapTerrain } from './maps.js'
import { rollFeature, FEATURES } from './terrainFeatures.js'
import { initAlliance } from './alliances.js'
import { setupScenario, scenarioZone, pointInConvex, DEFAULT_SCENARIO } from './scenarios.js'

// tow: warhammer-battles__*.md — the battlefield. A 6' x 4' table, the usual size.
export { TABLE }

// WAP Rulebook p.7
export const PHASES = ['movement', 'magic', 'shooting', 'combat']
export const PHASE_NAMES = { deploy: 'Deployment', movement: 'Movement', magic: 'Magic', shooting: 'Shooting', combat: 'Combat', over: 'Battle over' }

// Orcs & Goblins Netters (p.34): the data has no option for them, so the list builder keeps a count on the selection
// (sel.netters, ui/lists.js); the battle copies it onto the fielded unit's status.netters, where the engine
// (rules/armies/orcs-goblins.js netEntangle) reads it. The entries that may carry them:
export const NETTER_ENTRIES = ['goblin-gitz', 'squig-hunters']

export function createGame (opts) {
  const { lists, seed = 1, rounds = 6, terrain = true, map = null, channelling = false, arcane = false, scenario = DEFAULT_SCENARIO, diagonal = 'down' } = opts
  // the battle's table: the chosen map's (a bigger table has its own layouts, maps.js), else 6' x 4'
  setTable(map && Object.hasOwn(MAPS, map) ? MAPS[map].table : null)
  const rng = createRng(seed)
  // (the options the battle was made from, as plain data: the same options and the same actions make the same
  // battle — rules/actions.js replay, online play. A player's own map, saved only in this browser, goes with them
  // whole, so a copy of the battle where that map was never saved lays the same table.)
  let setup
  try { setup = JSON.parse(JSON.stringify(opts)) } catch (e) { throw new Error(`createGame: the battle's options must be plain data (JSON) so the battle can be made again: ${e.message}`) }
  const mapRecord = opts.mapData || (map && MAPS[map]) || null
  if (mapRecord && (opts.mapData || mapRecord.custom)) setup.mapData = { id: map, name: mapRecord.name, points: mapRecord.points, features: JSON.parse(JSON.stringify(mapRecord.features)) }
  const game = {
    seed,
    rng,
    setup,
    // every action the players have taken, in order, with the answers given (rules/actions.js act)
    actions: [],
    // the next unit id in this battle (units.js fieldUnit): the same in every copy of the same battle
    nextUnitId: 1,
    // the next Risen Zombies unit's list key (vampires.js risenZombies)
    nextRisen: 1,
    // the game size: the larger points limit of the two lists (WAP Rulebook p.20: Winds of Magic dice grow per 2000 points)
    points: Math.max(2000, ...lists.map(l => l.points || 0)),
    rounds,
    // the size of the battle: the points the armies were built to (WAP Rulebook p.86: the Victory Points difference is divided by it)
    battleSize: Math.max(1, ...lists.map(l => l.points || 0)),
    round: 0,
    active: 0,
    first: 0,
    phase: 'deploy',
    sub: null,
    sides: lists.map((l, i) => ({ index: i, name: l.name, army: l.army, colour: i === 0 ? 'blue' : 'red' })),
    units: [],
    // WAP Rulebook p.84-85: allied contingents on a side (alliances.js)
    alliance: initAlliance(lists),
    log: [],
    prompt: null,
    listeners: new Set(),
    deploy: { turn: 0, zoneDepth: TABLE.h / 2 - 12, group: null, finishedFirst: null },
    // the optional Winds of Magic rules in use (magic__utilising-the-winds-of-magic.md)
    options: { channelling, arcane }
  }
  setCurrentGame(game)
  // (the Green Knight slumbers: he is not deployed — ambush.js)
  const greenSleeps = () => { for (const u of game.units) if (u.special.has('Guardian of the Sacred Sites') && !u.placed && !u.reserve) { u.reserve = true; say(game, '', `${u.name} slumbers: he will awaken during the battle.`) } }
  lists.forEach((l, side) => {
    // (a Map: a list's keys are its own text, and a key such as "__proto__" or "toString" must find nothing)
    const byKey = new Map()
    // (a Herdstone is a terrain feature, not a unit: placed with the terrain below — beastmen.js)
    for (const sel of l.units) { if (sel.entryId === 'herdstone') { game.herdstoneSides = [...(game.herdstoneSides || []), side]; continue } const u = fieldUnit(l.army, sel, side, null, game); equip(u); if (sel.netters && NETTER_ENTRIES.includes(sel.entryId)) u.status.netters = Math.min(sel.netters, u.models?.length || sel.netters); game.units.push(u); if (sel.key) byKey.set(sel.key, u); u._detachmentOf = sel.detachmentOf || null }
    // a detachment knows its regimental unit, and the regiment its detachments (regiments.js)
    for (const u of game.units.filter(x => x.side === side && x._detachmentOf)) {
      const reg = byKey.get(u._detachmentOf)
      if (reg) { u.regiment = reg; reg.detachments = [...(reg.detachments || []), u]; u.name = `${u.name} (detachment)` }
      delete u._detachmentOf
    }
  })
  addCompanions(game)
  say(game, 'h', `A new battle: ${game.sides[0].name} (blue, the near edge) against ${game.sides[1].name} (red, the far edge). Seed ${seed}.${channelling ? ' Winds of Magic: Channelling.' : ''}${arcane ? ' Winds of Magic: Arcane Magic.' : ''}`)
  // the battlefield is set up before spells and deployment (terrain.js)
  // (a named map, maps.js: its features in place of the random ones; the seed still makes every roll)
  const mapped = map ? mapTerrain(map, opts.mapData) : null
  game.map = mapped ? map : null
  game.terrain = mapped || (terrain ? generateTerrain(rng, TABLE) : [])
  if (terrain && !mapped) game.terrain.push(...generateMoreTerrain(createRng((seed ^ 0x5eed5) >>> 0), game.terrain, TABLE))
  // WAP Rulebook p.74-81: a piece marked `mysterious` (a map says so) is rolled for which named feature it is. Rolled here, at game
  // start, from its own seeded stream so the other dice of the seed are unchanged; logged.
  const GROUP = { hill: 'hill', wood: 'forest', stream: 'river', marsh: 'marsh', wall: 'obstacle', fence: 'obstacle', monument: 'monument', arcane: 'arcane' }
  { const mr = createRng((seed ^ 0xfea7) >>> 0); for (const f of game.terrain) if (f.mysterious && !f.feature && GROUP[f.kind]) { f.feature = rollFeature(mr, GROUP[f.kind]); say(game, 'roll', `Mysterious terrain (${TERRAIN_KINDS[f.kind].name} ${f.id}) is revealed as ${FEATURES[f.feature].name} (WAP Rulebook p.${FEATURES[f.feature].p}).`) } }
  for (const side of game.herdstoneSides || []) placeHerdstone(game, side, TABLE, polysOverlap)
  if (game.terrain.length) say(game, '', `The battlefield: ${game.terrain.map(f => TERRAIN_KINDS[f.kind].name).join(', ')} (${mapped ? `the map ${mapRecord.name}` : 'placed at random from the seed'}).`)
  // Misbehaving Mercenaries are rolled before deployment (mercenaries.js)
  misbehavingMercenaries(game)
  greenSleeps()
  // WAP Rulebook p.87-89: the scenario sets the zones, who deploys first, the game length and its special rules (scenarios.js)
  setupScenario(game, scenario, { diagonal })
  // tow: magic__spells-and-spell-generation-magic.md: spells are generated before deployment
  growAcorn(game, TABLE)
  for (const u of game.units) setupGearWizard(game, u)
  // WAP Rulebook p.34: the player picks the order his Wizards choose in, so those whose spells were picked in the army
  // list go first and nobody takes theirs at random before them
  for (const u of [...game.units].sort((a, b) => !!b.chosenSpells - !!a.chosenSpells)) if (wizardLevel(u)) { generateSpells(game, u); gearSpells(game, u) }
  // tow: special-rules__deepwood-coven.md: a unit of Sisters of the Thorn knows a single random spell (woodelves.js)
  for (const u of game.units) if (u.special?.has('Deepwood Coven')) covenSpell(game, u, loreSpells)
  // tow: special-rules__cursed-coven.md: the Doomfire Warlocks' spell (darkelves.js)
  for (const u of game.units) if (u.special?.has('Cursed Coven')) covenOfDoom(game, u, loreSpells)
  // tow: magic__mastering-arcane-magic.md: the ploys are generated after the spells
  if (arcane) generatePloys(game)
  return game
}

// ---- the log ----
export function say (game, kind, text) {
  game.log.push({ kind, text })
  for (const fn of game.listeners) fn({ kind, text })
}
export const sideName = (game, s) => `${game.sides[s].name} (${game.sides[s].colour})`
export const unitById = (game, id) => game.units.find(u => u.id === id)
export const unitsOf = (game, side) => game.units.filter(u => u.side === side && !isDead(u) && !u.status.removed)
export const enemiesOf = (game, side) => unitsOf(game, 1 - side)
// joined characters (joining.js) are inside their units: not separate targets or obstacles
export const onTable = game => game.units.filter(u => u.placed && !isDead(u) && !u.status.removed && !u.status.joinedTo)
// Units that block movement and keep others 1" away: everything on the table but Fanatics, which
// other units may move through and which ignore the 1" rule (special-rules__release-the-fanatics.md)
export const solid = game => onTable(game).filter(u => !u.status.fanatic)

// ---- deployment ----
// tow: warhammer-battles__*.md — the deployment zones: each army deploys within its own
// zone, the long table edge to `zoneDepth` inches in (12" in the standard battle, so the armies
// start 24" apart), placing one unit at a time, alternately.
export function deployZone (game, side, unit = null) {
  return scenarioZone(game, side, unit) // WAP Rulebook p.87-89: each scenario has its own zones
}

export function inZone (game, unit) {
  const z = deployZone(game, unit.side, unit)
  return corners(unit).every(c => pointInConvex(c, z))
}

export function onTheTable (unit) {
  return corners(unit).every(c => c.x >= -1e-6 && c.x <= TABLE.w + 1e-6 && c.y >= -1e-6 && c.y <= TABLE.h + 1e-6)
}

// Would `unit`, standing where it stands now, overlap any other unit on the table?
export function overlapping (game, unit) {
  const mine = corners(unit)
  return solid(game).filter(o => o !== unit && polysOverlap(mine, corners(o)))
}

// tow: warhammer-battles__alternating-units.md: players take turns, each deploying a single
// non-character unit, saving characters until last. All of an army's war machines are deployed
// at the same time (one turn), and all of its characters last, at the same time.
const isCharacter = u => (u.troopType || []).includes('Character')
const isMachine = u => /war machine/i.test(u.category)
// tow: special-rules__scouts.md: Scouts may be deployed after all other units from both armies, anywhere more than
// 12" from an enemy model (then no charge in their first turn); with Scouts on both sides a roll-off says who
// places the first, and the players alternate. (A character with the rule — a Trailblazer's Hauberk — too.)
const isScout = u => hasRuleU(u, 'Scouts')
const pending = u => !u.placed && !u.status.removed && !u.reserve
const normalLeft = game => game.units.some(u => pending(u) && !isScout(u))
export const scoutStage = game => !normalLeft(game) && game.units.some(u => pending(u) && isScout(u))
export function deployable (game, side) {
  const left = game.units.filter(u => u.side === side && pending(u) && (scoutStage(game) || !isScout(u)))
  if (scoutStage(game)) return left
  const g = game.deploy.group
  if (g && g.side === side) return left.filter(u => g.kind === 'machines' ? isMachine(u) : g.kind === 'regiment' ? u.regiment?.id === g.id : isCharacter(u))
  // tow: warhammer-armies__regimental-deployment.md: detachments go down with their regiment
  const others = left.filter(u => !isCharacter(u) && !u.regiment)
  return others.length ? others : left
}
export function whoDeploys (game) {
  if (scoutStage(game)) {
    const has = s => game.units.some(u => u.side === s && pending(u) && isScout(u))
    if (game.deploy.scoutTurn == null) game.deploy.scoutTurn = has(0) && has(1) ? rollOff(game, 'to deploy Scouts first') : has(0) ? 0 : 1
    const t = game.deploy.scoutTurn
    return has(t) ? t : has(1 - t) ? 1 - t : null
  }
  const g = game.deploy.group
  if (g && deployable(game, g.side).length) return g.side
  const left = s => game.units.some(u => u.side === s && pending(u) && !isScout(u))
  const d = game.deploy.turn
  if (left(d)) return d
  if (left(1 - d)) return 1 - d
  return null
}

// Put a unit down at pos/facing with `files` models in its front rank — or, for a character,
// `joinHost`: deploy it with that friendly unit (characters__characters-and-units.md).
// `dry`: only say whether it could go there (the deployment ghost's colour), and put nothing down
export function deployUnit (game, unit, { pos, facing, files, joinHost = null, dry = false }) {
  if (game.phase !== 'deploy') return { ok: false, reason: 'the battle has started' }
  const turn = whoDeploys(game)
  if (joinHost) {
    if (unit.side !== turn) return { ok: false, reason: `it is ${sideName(game, turn)}'s turn to deploy` }
    if (!joinHost.placed) return { ok: false, reason: `${joinHost.name} is not on the table yet` }
    // WAP Rulebook p.45 (Scouts): a character may join a unit deploying as Scouts only if it has the rule too
    if (joinHost.status.scouted && !isScout(unit)) return { ok: false, reason: `${joinHost.name} deployed as Scouts: only a character with Scouts may join it` }
    if (!unit.placed && !deployable(game, turn).includes(unit)) return { ok: false, reason: 'characters are deployed last' }
    if (game.units.some(x => x.stayNear?.id === unit.id && x.placed && distanceBetween(joinHost, x) > x.stayNear.within + 1e-6)) return { ok: false, reason: 'it must be deployed within 6" of its companion' }
    // (a dry run cannot try a join without making it: it says only that nothing above forbids it)
    if (dry) return { ok: true }
    const wasPlaced = unit.placed
    const r = join(game, unit, joinHost, { deploying: true })
    if (!r.ok) return r
    unit.placed = true
    if (!wasPlaced) afterPlacing(game, unit)
    return { ok: true }
  }
  if (unit.side !== turn) return { ok: false, reason: `it is ${sideName(game, turn)}'s turn to deploy` }
  if (!unit.placed && !deployable(game, turn).includes(unit)) return { ok: false, reason: game.deploy.group ? `finish placing your ${game.deploy.group.kind === 'machines' ? 'war machines' : game.deploy.group.kind === 'regiment' ? 'detachments' : 'characters'} first` : unit.regiment ? `a detachment is deployed with ${unit.regiment.name}` : 'characters are deployed last' }
  const was = { pos: unit.pos, facing: unit.facing, files: unit.files, placed: unit.placed }
  // (whether this is the Scouts' turn, judged before this unit is put down: it may be the last of them)
  const stage = scoutStage(game) || (was.placed && isScout(unit) && !normalLeft(game))
  Object.assign(unit, { pos, facing, files: files ?? unit.files, placed: true })
  let reason = null
  let scouting = false
  // (the checks look at the unit set down; should one throw, it must not stay half-placed)
  try {
    // Scouts: anywhere on the battlefield more than 12" from an enemy model
    scouting = isScout(unit) && stage && !inZone(game, unit)
    const tooNear = scouting ? onTable(game).find(o => o.side !== unit.side && o !== unit && distanceBetween(unit, o) <= 12) : null
    if (scouting && !onTheTable(unit)) reason = 'it is not wholly on the battlefield'
    // (flag noScoutsNear N: enemy Scouts may not use their deployment within N" — the Helm of the Prime Guardian, WAP Lizardmen)
    else if (scouting && onTable(game).some(o => o.side !== unit.side && [o, ...(o.joined || [])].some(c => itemFlag(c, 'noScoutsNear', { personal: true }) && distanceBetween(unit, o) <= 20))) reason = 'Scouts may not set up within 20" of the Helm of the Prime Guardian'
    else if (scouting && tooNear) reason = `Scouts deploy more than 12" from the enemy: ${tooNear.name} is ${distanceBetween(unit, tooNear).toFixed(1)}" away`
    else if (!scouting && !inZone(game, unit)) reason = isScout(unit) && !stage ? 'it is not wholly inside your deployment zone (Scouts deploy after every other unit: anywhere more than 12" from the enemy)' : 'it is not wholly inside your deployment zone'
    else if (game.units.some(x => x.stayNear?.id === unit.id && x.placed && distanceBetween(unit, x) > x.stayNear.within + 1e-6)) reason = 'it must be deployed within 6" of its companion'
    else if (unit.stayNear && (() => { const o = game.units.find(x => x.id === unit.stayNear.id); const at = o?.status.joinedTo ? game.units.find(h => h.id === o.status.joinedTo) : o; return at?.placed && distanceBetween(unit, at) > unit.stayNear.within + 1e-6 })()) reason = `it must be deployed within ${unit.stayNear.within}" of its owner`
    else if (overlapping(game, unit).length) reason = `it would stand on ${overlapping(game, unit)[0].name}`
    else if (onImpassable(game, unit)) reason = 'it would stand on impassable rocks'
    else if (unit.regiment?.placed && distanceBetween(unit, unit.regiment) > 3 + 1e-6) reason = `a detachment must be deployed within 3" of ${unit.regiment.name} (warhammer-armies__regimental-deployment.md)`
  } catch (e) { Object.assign(unit, was); throw e }
  if (reason || dry) { Object.assign(unit, was); return reason ? { ok: false, reason } : { ok: true } }
  unit.status.scouted = scouting
  // (a character who takes the field already with this unit stands in it as it is put down: Orion with his Hounds)
  for (const c of unit.joined || []) if (c.status.cannotLeave) Object.assign(c, { pos: { ...unit.pos }, facing: unit.facing, placed: true })
  say(game, '', `${sideName(game, unit.side)} deploys ${unit.name}${scouting ? ' as Scouts (no charge in its first turn)' : ''}.`)
  armyHooks.deployment(game, unit, { pos: unit.pos })
  if (!was.placed) afterPlacing(game, unit)
  return { ok: true }
}

// tow: special-rules__ambushers.md: held in reserve rather than deployed (ambush.js); it takes the place of
// deploying it, so the turn to deploy passes as if it had been put down
export function holdInReserve (game, unit) {
  if (game.phase !== 'deploy') return { ok: false, reason: 'the battle has started' }
  const turn = whoDeploys(game)
  if (unit.side !== turn) return { ok: false, reason: `it is ${sideName(game, turn)}'s turn to deploy` }
  if (!hasRuleU(unit, 'Ambushers') || unit.placed || !deployable(game, turn).includes(unit)) return { ok: false, reason: `${unit.name} cannot be held in reserve now` }
  unit.reserve = true
  say(game, '', `${sideName(game, unit.side)} holds ${unit.name} in reserve (Ambushers).`)
  afterPlacing(game, unit)
  return { ok: true }
}

function afterPlacing (game, unit) {
  if (isScout(unit) && !normalLeft(game)) {
    game.deploy.scoutTurn = 1 - unit.side
    if (whoDeploys(game) == null) say(game, 'h', 'Both armies are deployed. Press START BATTLE.')
    return
  }
  // a group (all the war machines, or all the characters) is one turn of deployment
    if ((unit.detachments || []).some(d => !d.placed && !d.status.removed)) game.deploy.group = { side: unit.side, kind: 'regiment', id: unit.id }
    else if (isMachine(unit) || (isCharacter(unit) && !game.units.some(u => u.side === unit.side && !u.placed && !u.reserve && !isCharacter(u)))) {
      game.deploy.group = { side: unit.side, kind: isMachine(unit) ? 'machines' : 'characters' }
    }
    const g = game.deploy.group
    const groupLeft = g && g.side === unit.side && game.units.some(u => u.side === unit.side && !u.placed && !u.reserve && (g.kind === 'machines' ? isMachine(u) : g.kind === 'regiment' ? u.regiment?.id === g.id : isCharacter(u)))
    if (!groupLeft) {
      game.deploy.group = null
      // WAP Rulebook p.88-89 (Dawn Attack, Meeting Engagement): the roll-off winner deploys the entire army before the other starts
      game.deploy.turn = game.deploy.armyFirst === unit.side ? unit.side : 1 - unit.side
      // WAP Rulebook p.80 (Scouts): they do not count toward who finished deploying first
      if (!game.units.some(u => u.side === unit.side && !u.placed && !u.reserve && !isScout(u)) && game.deploy.finishedFirst == null) game.deploy.finishedFirst = unit.side
  }
  if (whoDeploys(game) == null) say(game, 'h', 'Both armies are deployed. Press START BATTLE.')
}

// A roll-off: each player rolls one D6, the higher wins, equal results are re-rolled. WAP Rulebook p.2
export function rollOff (game, what, bonus = null) {
  let a; let b
  const rounds = []
  do {
    a = d6(game.rng); b = d6(game.rng)
    rounds.push({ 0: a, 1: b })
  } while (a + (bonus === 0 ? 1 : 0) === b + (bonus === 1 ? 1 : 0))
  const ta = a + (bonus === 0 ? 1 : 0); const tb = b + (bonus === 1 ? 1 : 0)
  const winner = ta > tb ? 0 : 1
  say(game, 'roll', `Roll-off ${what}: ${game.sides[0].name} ${a}${bonus === 0 ? '+1' : ''}, ${game.sides[1].name} ${b}${bonus === 1 ? '+1' : ''} — ${game.sides[winner].name} wins.`)
  // (the dice of every round, for the roll-off card in the middle of the table: ui/rollOffCard.js; it decides nothing)
  game.lastRollOff = { what, rounds, bonus, winner }
  return winner
}

// tow: warhammer-battles__open-battle.md (and every pitched battle): after deployment the winner
// of a roll-off takes the first turn; the player that finished deploying first adds +1.
export function rollForFirstTurn (game) {
  return rollOff(game, 'for the first turn' + (game.deploy.finishedFirst != null ? ` (+1 to ${game.sides[game.deploy.finishedFirst].name}, who finished deploying first)` : ''), game.deploy.finishedFirst)
}

// tow: special-rules__strategic-mastery.md: Hans von Löwenhacke's player may apply +1 or -1 to their roll
// for the first turn. The roll in two steps so that player can see the dice first (ui/battle.js):
// firstTurnDice, then firstTurnWinner with the modifiers chosen (null: a tie, roll again).
export const strategist = (game, side) => game.units.some(u => u.side === side && !u.status.removed && !isDead(u) && hasRuleU(u, 'Strategic Mastery'))
export function firstTurnDice (game) {
  return { a: 1 + Math.floor(game.rng() * 6), b: 1 + Math.floor(game.rng() * 6) }
}
// `arrow`: +1 to a side whose opponent fired the Arrow of Kurnous (special-rules__the-arrow-of-kurnous.md, woodelves.js)
export function firstTurnWinner (game, { a, b }, mods = [0, 0], arrow = [0, 0]) {
  const f = game.deploy.finishedFirst
  const ta = a + (f === 0 ? 1 : 0) + mods[0] + arrow[0]; const tb = b + (f === 1 ? 1 : 0) + mods[1] + arrow[1]
  const part = (s, d, t) => `${game.sides[s].name} ${d}${f === s ? '+1' : ''}${mods[s] ? (mods[s] > 0 ? '+1' : '-1') + ' (Strategic Mastery)' : ''}${arrow[s] ? ` +${arrow[s]} (the Arrow of Kurnous)` : ''}${t !== d ? ` = ${t}` : ''}`
  const w = ta === tb ? null : ta > tb ? 0 : 1
  // (each round's dice and totals for the roll-off card, ui/rollOffCard.js; actions.js beginBattle starts the list)
  ;(game.firstTurnRoll ||= { rounds: [] }).rounds.push({ 0: a, 1: b, t0: ta, t1: tb, why: [part(0, a, ta), part(1, b, tb)] })
  say(game, 'roll', `Roll-off for the first turn${f != null ? ` (+1 to ${game.sides[f].name}, who finished deploying first)` : ''}: ${part(0, a, ta)}, ${part(1, b, tb)} — ${w == null ? 'a tie, roll again' : game.sides[w].name + ' wins'}.`)
  return w
}

export function startBattle (game, firstSide) {
  game.first = firstSide
  game.active = firstSide
  game.round = 1
  game.phase = 'movement'
  game.sub = 'start'
  // (Ambushers held in reserve stay off the table until they arrive: ambush.js)
  for (const u of game.units) if (!u.placed && !u.reserve) u.status.removed = true
  // tow: special-rules__entrenchment.md, prepared-positions.md: the Engineers' war machines dig in (dwarfs.js)
  for (const side of [0, 1]) entrench(game, side)
  say(game, 'h', `ROUND 1 — ${sideName(game, firstSide)} takes the first turn.`)
}
