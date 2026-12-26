// The six pitched battles. WAP Rulebook p.87-89. Pure rules: inches, one seeded dice source, every roll in the log.
//
// READING THE PAGES (the text extraction of p.87-88 interleaves two scenarios' lines; this is how they were untangled):
//  - p.87 opens with the common format and the Battleline scenario (Battleline: > 12" from the centre line, alternating units,
//    roll-off for the first turn with +1 to whoever finished deploying first, six turns, victory points, no special rules).
//  - Dawn Attack (p.87-88): the roll-off winner deploys the WHOLE army first; before each unit a D6 gives the zone (the table on
//    p.88). Its Scenario Special Rules are the "after deployment the player that set up second rolls a D6" first-turn rule
//    (6: they choose who goes first; 1-5: the player that set up first chooses). Six turns, victory points.
//  - Battle for the Pass (p.88): the "Bottleneck" special rule, "fought down the length of the table", "more than 12" from the centre
//    line", alternating units, first turn by roll-off with +1, six turns, victory points.
//  - Blood and Glory (p.88): "more than 9" from the centre line, and more than 9" away from either narrow table edge", first turn by
//    roll-off with +1, ends after turn six or as soon as an army breaks (Breaking Point and Fortitude special rules).
//    (The 12" line belongs to the Pass and the 9" line to Blood and Glory: each follows its own Armies/Battlefield text.)
//  - Meeting Engagement and The Watchtower (p.89) are separate blocks; the Reserves rule (p.89) is Meeting Engagement's.
//
// SIMPLIFICATIONS (comment, not guess): the colours keep their table sides (blue near/bottom, red far/top; in the Pass blue left,
// red right), so "which player picks the half" changes nothing on these symmetric tables and is not rolled; where the page has the
// roll-off winner deploy first, the engine rolls that off (logged) and the winner deploys first.

import { d6 } from './dice.js'
import { say, rollOff, TABLE } from './game.js'
import { hasRule, isDead } from './units.js'
import { troopType } from './troops.js'

const rect = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]

export const SCENARIOS = {
  battleline: { id: 'battleline', name: 'Battleline', page: 87, d6: 1, rounds: 6, blurb: 'Deploy more than 12" from the centre line, alternating units. Roll-off for the first turn (+1 to whoever finished deploying first). Six turns; victory points.' },
  'dawn-attack': { id: 'dawn-attack', name: 'Dawn Attack', page: 88, d6: 2, rounds: 6, blurb: 'The roll-off winner deploys the whole army first; each unit rolls where it may deploy (left flank, right flank, centre, or choose). After deployment the second player rolls: a 6 chooses who goes first, otherwise the first player chooses. Six turns; victory points.' },
  'battle-for-the-pass': { id: 'battle-for-the-pass', name: 'Battle for the Pass', page: 88, d6: 3, rounds: 6, blurb: 'Fought down the length of the table, deploying more than 12" from the centre line. Bottleneck: the long edges are impassable cliffs. Roll-off for the first turn with +1. Six turns; victory points.' },
  'blood-and-glory': { id: 'blood-and-glory', name: 'Blood and Glory', page: 88, d6: 4, rounds: 6, blurb: 'Deploy more than 9" from the centre line and from both narrow edges. The battle ends when an army breaks (Fortitude at or below its Breaking Point) or after turn six; otherwise victory points.' },
  'meeting-engagement': { id: 'meeting-engagement', name: 'Meeting Engagement', page: 89, d6: 5, rounds: 6, blurb: 'The table is split corner to corner; deploy more than 6" from the diagonal. Each unit rolls: a 1 is held back as reserves. The first-turn choice is rolled for as in Dawn Attack. Six turns; victory points.' },
  watchtower: { id: 'watchtower', name: 'The Watchtower', page: 89, d6: 6, rounds: 9, blurb: 'A building stands at the centre. Whoever controls it may garrison a Core infantry unit; the other side deploys first and takes the first turn. From turn 4 a D6 plus the turn number of 10 or more ends the game; the side with most Unit Strength within 6" of the tower wins.' }
}
export const SCENARIO_LIST = Object.values(SCENARIOS)
export const DEFAULT_SCENARIO = 'battleline'

// WAP Rulebook p.87 (the Pitched battle table): roll a D6.
export function rollScenario (game) {
  const r = d6(game.rng)
  const s = SCENARIO_LIST.find(x => x.d6 === r)
  say(game, 'roll', `Pitched battle table (WAP Rulebook p.87): D6 = ${r} — ${s.name}.`)
  return s.id
}

// ---- zones ----
// Is point p inside the convex polygon (a corner on its edge counts)?
export function pointInConvex (p, poly, eps = 1e-6) {
  let pos = false; let neg = false
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length]
    const c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    if (c / l > eps) pos = true
    if (c / l < -eps) neg = true
  }
  return !(pos && neg)
}

// A polygon cut to the side of a line at least `off` inches from it (Sutherland-Hodgman on one half-plane).
function clipHalf (poly, a, b, sign, off) {
  const n = { x: -(b.y - a.y), y: (b.x - a.x) }; const l = Math.hypot(n.x, n.y); n.x /= l; n.y /= l
  const dist = p => sign * ((p.x - a.x) * n.x + (p.y - a.y) * n.y) - off
  const out = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]; const q = poly[(i + 1) % poly.length]
    const dp = dist(p); const dq = dist(q)
    if (dp >= 0) out.push(p)
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }) }
  }
  return out
}

// The deployment zone of `side` (for `unit`, which only Dawn Attack's per-unit roll needs). A polygon, inches.
export function scenarioZone (game, side, unit = null) {
  const W = TABLE.w; const H = TABLE.h
  const id = game.scenario?.id || DEFAULT_SCENARIO
  const d = game.deploy.zoneDepth
  const strip = side === 0 ? rect(0, H - d, W, H) : rect(0, 0, W, d)
  switch (id) {
    case 'dawn-attack': {
      // WAP Rulebook p.88 (Deployment table): the unit's roll. "Left" is the player's own left as they face the enemy: blue faces
      // the far edge, so its left is the low-x narrow edge; red faces the other way.
      const kind = unit ? dawnKind(game, unit) : 'choose'
      const leftIsLowX = side === 0
      const y0 = side === 0 ? H - d : 0; const y1 = side === 0 ? H : d
      if (kind === 'left') return leftIsLowX ? rect(0, y0, 18, y1) : rect(W - 18, y0, W, y1)
      if (kind === 'right') return leftIsLowX ? rect(W - 18, y0, W, y1) : rect(0, y0, 18, y1)
      if (kind === 'centre') return rect(18, y0, W - 18, y1)
      return strip
    }
    case 'battle-for-the-pass':
      // WAP Rulebook p.88: down the length, more than 12" from the centre line (x = 36): blue the left end, red the right.
      return side === 0 ? rect(0, 0, W / 2 - 12, H) : rect(W / 2 + 12, 0, W, H)
    case 'blood-and-glory':
      // WAP Rulebook p.88: more than 9" from the centre line and more than 9" from either narrow edge.
      return side === 0 ? rect(9, H / 2 + 9, W - 9, H) : rect(9, 0, W - 9, H / 2 - 9)
    case 'meeting-engagement': {
      // WAP Rulebook p.89: halves from corner to corner, more than 6" from the centre line (the diagonal). Blue the half holding
      // the near (bottom) long edge, red the half holding the far one.
      const up = game.scenario.diagonal === 'up'
      const a = up ? { x: 0, y: H } : { x: 0, y: 0 }; const b = up ? { x: W, y: 0 } : { x: W, y: H }
      // the diagonal's normal points to the bottom-left half for `down`; pick the sign that holds the side's long edge
      const probe = side === 0 ? { x: W / 2, y: H } : { x: W / 2, y: 0 }
      const s = (-(b.y - a.y) * (probe.x - a.x) + (b.x - a.x) * (probe.y - a.y)) > 0 ? 1 : -1
      return clipHalf(rect(0, 0, W, H), a, b, s, 6)
    }
    default:
      return strip // Battleline and the Watchtower: more than 12" from the centre line (WAP Rulebook p.87, p.89)
  }
}

// ---- Dawn Attack ----
// WAP Rulebook p.88: before deploying each unit, roll a D6: 1 left flank, 2 right flank, 3-5 centre, 6 choose.
// Rolled the first time the unit is asked about (and kept), logged.
const DAWN = ['', 'left', 'right', 'centre', 'centre', 'centre', 'choose']
function dawnKind (game, unit) {
  const rolls = game.deploy.rolls || (game.deploy.rolls = {})
  if (!rolls[unit.id]) {
    // Scouts do not roll (p.88): they deploy by their own rule afterwards
    if (hasRule(unit, 'Scouts')) return 'choose'
    const r = d6(game.rng)
    rolls[unit.id] = { roll: r, kind: DAWN[r] }
    const txt = { left: 'LEFT FLANK: wholly within 18" of the narrow edge on its left', right: 'RIGHT FLANK: wholly within 18" of the narrow edge on its right', centre: 'CENTRE: more than 18" from both narrow edges', choose: 'CHOOSE: anywhere in its half more than 12" from the centre line' }[DAWN[r]]
    say(game, 'roll', `Dawn Attack (WAP Rulebook p.88): ${unit.name} rolls D6 = ${r} — ${txt}.`)
  }
  return rolls[unit.id].kind
}

// ---- first turn ----
// WAP Rulebook p.88 (Dawn Attack), p.89 (Meeting Engagement): after deployment the player that set up second rolls a D6: a 6 lets
// them choose who has the first turn; on 1-5 the player that set up first chooses. The Watchtower (p.89): the player that does not
// control the tower has the first turn. Anything else: null (the normal roll-off, +1 to whoever finished deploying first).
// Returns { side } (fixed) or { chooser, roll, text } (that player chooses) or null.
export function scenarioFirstTurn (game) {
  const sc = game.scenario
  if (!sc) return null
  if (sc.id === 'watchtower') {
    say(game, 'roll', `The Watchtower (WAP Rulebook p.89): ${game.sides[1 - sc.controller].name} does not control the tower and takes the first turn.`)
    return { side: 1 - sc.controller }
  }
  if (sc.id === 'dawn-attack' || sc.id === 'meeting-engagement') {
    const first = sc.firstDeployer; const second = 1 - first
    const roll = d6(game.rng)
    const chooser = roll === 6 ? second : first
    const text = `${sc.name} (WAP Rulebook p.${sc.page}): ${game.sides[second].name}, who set up second, rolls D6 = ${roll} — ${roll === 6 ? 'a 6: they choose who has the first turn' : `1-5: ${game.sides[first].name}, who set up first, chooses who has the first turn`}.`
    say(game, 'roll', text)
    return { chooser, roll, text }
  }
  return null
}

// ---- setup, called by createGame after the terrain and units exist ----
export function setupScenario (game, id, { diagonal = 'down' } = {}) {
  const sc = SCENARIOS[id] || SCENARIOS[DEFAULT_SCENARIO]
  game.scenario = { id: sc.id, name: sc.name, page: sc.page, diagonal }
  game.rounds = sc.rounds
  say(game, 'h', `Scenario: ${sc.name} (WAP Rulebook p.${sc.page}). ${sc.blurb}`)
  const armyFirst = what => {
    const w = rollOff(game, what)
    game.scenario.firstDeployer = w
    game.deploy.turn = w
    game.deploy.armyFirst = w // WAP Rulebook p.88, p.89: this player deploys their entire army before the other starts
    game.deploy.fixedFirst = w
  }
  if (sc.id === 'dawn-attack') armyFirst('to deploy the whole army first (Dawn Attack, WAP Rulebook p.88)')
  if (sc.id === 'meeting-engagement') {
    armyFirst('to deploy first (Meeting Engagement, WAP Rulebook p.89)')
    // WAP Rulebook p.89: a D6 for each separate unit (each character and war machine too); a 1 is held back as Reserves.
    for (const s of [game.scenario.firstDeployer, 1 - game.scenario.firstDeployer]) {
      for (const u of game.units.filter(x => x.side === s && !x.reserve)) {
        const r = d6(game.rng)
        if (r === 1) { u.reserve = true; u.status.scenarioReserve = true }
        say(game, 'roll', `Meeting Engagement (WAP Rulebook p.89): ${u.name} rolls D6 = ${r} — ${r === 1 ? 'RESERVES: not deployed; it may enter on any turn its player chooses, from the long table edge of its deployment zone' : 'deploys normally'}.`)
      }
    }
  }
  if (sc.id === 'blood-and-glory') {
    game.scenario.breaking = [0, 1].map(s => breakingPoint(game, s))
    say(game, 'h', `Breaking Points (WAP Rulebook p.88): ${game.sides[0].name} ${game.scenario.breaking[0]}, ${game.sides[1].name} ${game.scenario.breaking[1]}. Fortitude now: ${fortitude(game, 0)} and ${fortitude(game, 1)}.`)
  }
  if (sc.id === 'battle-for-the-pass') game.scenario.bottleneck = true
  if (sc.id === 'watchtower') setupWatchtower(game)
  return game.scenario
}

// ---- The Watchtower, WAP Rulebook p.89 ----
const TOWER = { get x () { return TABLE.w / 2 }, get y () { return TABLE.h / 2 } } // the middle of the table (read when used: import cycle)
function setupWatchtower (game) {
  // a building at the centre of the table, the first terrain piece: anything the terrain placement put there is taken away
  const poly = rect(TOWER.x - 2.5, TOWER.y - 2, TOWER.x + 2.5, TOWER.y + 2)
  game.terrain = (game.terrain || []).filter(f => !f.poly.some(p => Math.abs(p.x - TOWER.x) < 5 && Math.abs(p.y - TOWER.y) < 5))
  const tower = { id: 'tower', kind: 'building', at: { ...TOWER }, size: 5, poly, watchtower: true }
  game.terrain.unshift(tower)
  const controller = rollOff(game, 'to control the watchtower (WAP Rulebook p.89)')
  game.scenario.controller = controller
  game.scenario.firstDeployer = 1 - controller
  game.deploy.turn = 1 - controller // alternating units starts with the player that does not control the tower
  game.deploy.fixedFirst = 1 - controller
  // may garrison a single Core infantry unit of no more than 20 models; it cannot leave before the first game turn is done.
  // (the choice is made for the player: the largest such unit; the setup screen has no garrison picker yet)
  const cands = game.units.filter(u => u.side === controller && !u.reserve && !u.status.removed && u.category === 'core' && troopType(u).name === 'Infantry' && !(u.troopType || []).includes('Character') && u.models.length <= 20)
    .sort((a, b) => b.models.length - a.models.length)
  const g = cands[0]
  if (g) {
    tower.garrison = g.id
    Object.assign(g, { placed: true, pos: { ...TOWER }, facing: controller === 0 ? -Math.PI / 2 : Math.PI / 2 })
    Object.assign(g.status, { garrison: 'tower', noLeaveUntilRound: 2, scenarioGarrison: true })
    game.scenario.garrison = g.id
    say(game, 'h', `${game.sides[controller].name} controls the watchtower and garrisons ${g.name} (${g.models.length} models) in it. It cannot leave until the first game turn is over.`)
  } else say(game, 'h', `${game.sides[controller].name} controls the watchtower but has no Core infantry unit of 20 models or fewer to garrison it.`)
}

// WAP Rulebook p.89 (Victory Conditions): Unit Strength of non-fleeing units within 6" of the tower, on each side; a garrison
// counts double (at most +20). Returns [us0, us1] or null when the scenario is not the Watchtower.
export function towerControl (game, { unitStrength, distanceTo }) {
  const t = (game.terrain || []).find(f => f.watchtower)
  if (!t) return null
  const us = [0, 0]
  for (const u of game.units) {
    if (isDead(u) || u.status.removed || u.status.fleeing || u.status.fanatic) continue
    const inTower = u.status.garrison === 'tower'
    if (!inTower && !(u.placed && distanceTo(u, t) <= 6)) continue
    const base = unitStrength(u)
    us[u.side] += inTower ? base + Math.min(base, 20) : base
  }
  return us
}

// WAP Rulebook p.89 (Game Length): from the end of game turn 4, a D6 plus the turn number; 10 or more ends the battle.
// Called at the end of a full game turn (both players have played). Returns true when the battle ends now.
export function endOfRoundEnds (game) {
  if (game.scenario?.id !== 'watchtower' || game.round < 4) return false
  const r = d6(game.rng)
  const total = r + game.round
  say(game, 'roll', `The Watchtower (WAP Rulebook p.89): end of game turn ${game.round}: D6 = ${r} + ${game.round} = ${total} — ${total >= 10 ? 'the battle ends now' : 'the battle goes on'} (needs 10 or more).`)
  return total >= 10
}

// ---- Blood and Glory, WAP Rulebook p.88 ----
// Breaking Point: one for every thousand points in the army, fractions rounded up.
export function breakingPoint (game, side) {
  const pts = game.units.filter(u => u.side === side && !u.status.fanatic).reduce((a, u) => a + (u.cost ?? 0), 0)
  return Math.max(1, Math.ceil(pts / 1000))
}
// Fortitude: the current number of standards in the army (the battle standard included) plus two for the General. Fleeing units and
// units only temporarily off the table (reserves, pursuing off the edge) still count; units destroyed or fled off the table do not.
export function fortitude (game, side) {
  let f = 0
  for (const u of game.units) {
    if (u.side !== side || u.status.fanatic || isDead(u) || u.status.removed || u.status.faySlain) continue
    if (u.models.some(m => m.role === 'standard')) f++
    if (u.isBSB && !u.models.some(m => m.role === 'standard')) f++
    if (u.isGeneral) f += 2
  }
  return f
}
// Has an army broken (Fortitude equal to or less than its Breaking Point)?
export const hasBroken = (game, side) => fortitude(game, side) <= (game.scenario?.breaking?.[side] ?? breakingPoint(game, side))

// ---- Battle for the Pass: Bottleneck, WAP Rulebook p.88 ----
// Pursuing or overrunning units, other than Ethereals and Flyers, must stop 1" from the long table edges.
export function stopsAtLongEdge (game, u, corners) {
  if (!game.scenario?.bottleneck || hasRule(u, 'Ethereal') || hasRule(u, 'Flyer')) return false
  return corners.some(p => p.y < 1 || p.y > TABLE.h - 1)
}
// Reinforcements may not enter by a long table edge (same page) unless Ethereal or a Flyer.
export const reinforcementsBarred = (game, u) => !!game.scenario?.bottleneck && !hasRule(u, 'Ethereal') && !hasRule(u, 'Flyer')
