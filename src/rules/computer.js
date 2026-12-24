// THE COMPUTER PLAYER: one side of a battle played by rules of thumb, at one difficulty (hard). It decides nothing
// about the rules: it only chooses among the things a player may do, as actions (rules/actions.js), and answers the
// questions put to its side. It works with whatever army it is given: shooting (holds its line and lets them come),
// close combat (rushes), magic, Vanguard, Scouts and Ambushers, in any mix.
// Pure, no rendering, and no dice of its own (game.rng is never touched), so a saved battle plays back the same.

import { TABLE } from './table.js'
import { pointInPoly, polysOverlap } from './geometry.js'
import { kindOf } from './terrain.js'
import { whoDeploys, deployable, deployUnit, unitsOf, onTable } from './game.js'
import { centre, distanceBetween, isDead, hasRule, modelCount } from './units.js'
import { rangedWeaponsOf } from './damage.js'
import { canDeclareCharge, chargeChance } from './charge.js'
import { canShoot, shootingTargets } from './shooting.js'
import { checkMove, movementOf, applyStep, snapshot, restore } from './movement.js'
import { castable, spellTargets, vortexPointOk, needsPoint, baseRange } from './magic.js'
import { combatsToFight } from './combat.js'
import { vanguardUnits } from './vanguard.js'
import { canReserve, inReserve, placeReinforcement, isGreenKnight } from './ambush.js'
import { randomMovers, randomContactTargets } from './randomMovement.js'
import { isWarMachine, machineTargets } from './warMachines.js'
import { isCharacter, hostOf } from './joining.js'

// ---- what a unit is ----
const alive = u => !u.status.removed && !isDead(u)
const worth = u => (u.cost || 1) + (u.joined || []).filter(alive).reduce((n, c) => n + (c.cost || 0), 0)
const wounds = u => u.models.reduce((n, m) => n + Math.max(0, m.wounds), 0) || 1
const isShooter = u => isWarMachine(u) || rangedWeaponsOf(u).length > 0
// (a unit that fights with its bows rather than its swords: it stands and shoots)
const standsBack = u => isShooter(u) && !/Cavalry|Monster/.test((u.troopType || []).join(' '))
const isWizard = u => !!u.wizard || (u.joined || []).some(c => alive(c) && c.wizard)
const mine = (game, side) => unitsOf(game, side).filter(u => !u.status.joinedTo)
const foes = (game, side) => onTable(game).filter(o => o.side !== side)
const nearest = (u, list) => list.slice().sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
// how much an enemy unit is worth hurting: its points per wound left, more for the ones that hurt from afar
const prize = t => (worth(t) / wounds(t)) * (isWarMachine(t) ? 2.5 : isWizard(t) ? 2 : isShooter(t) ? 1.4 : 1) * (t.status.fleeing ? 1.5 : 1)
// how this army fights: the share of its points that shoots. A gunline is one that out-shoots its enemy: the other
// has to come to it, so it waits
const shootingShare = (game, side) => {
  const all = game.units.filter(u => u.side === side && alive(u))
  return all.filter(standsBack).reduce((n, u) => n + (u.cost || 0), 0) / (all.reduce((n, u) => n + (u.cost || 0), 0) || 1)
}
export function armyStyle (game, side) {
  const mineShare = shootingShare(game, side)
  return mineShare >= 0.35 && mineShare > shootingShare(game, 1 - side) + 0.1 ? 'gunline' : mineShare >= 0.15 ? 'mixed' : 'assault'
}
const midY = () => TABLE.h / 2
const enemyHome = side => ({ x: TABLE.w / 2, y: side === 0 ? 4 : TABLE.h - 4 })

// ---- the war machines' line of fire ----
// how many enemies this side's war machines can hit between them, from where they stand
const sights = (game, side) => mine(game, side).filter(m => m.placed && isWarMachine(m)).reduce((n, m) => n + machineTargets(game, m).length, 0)
// the value of `look()` with `u` moved by `plan` (put back afterwards; no dice: a step only changes where it stands)
function after (u, plan, look) {
  const was = snapshot(u)
  for (const step of plan) applyStep(u, step, movementOf(u))
  try { return look() } finally { restore(u, was) }
}
// a war machine its own army stands in front of: the move that lets it see the most
function clearShot (game, m) {
  if (machineTargets(game, m).length) return null
  const reach = movementOf(m)
  let best = null
  for (const angle of [0, 0.8, -0.8, 1.4, -1.4]) {
    for (let d = reach; d >= 1; d -= 1) {
      const plan = [...(angle ? [{ type: 'wheel', angle }] : []), { type: 'forward', d }]
      if (!checkMove(game, m, plan).ok) continue
      const n = after(m, plan, () => machineTargets(game, m).length)
      if (n > (best?.n || 0)) best = { plan, n }
    }
  }
  return best?.plan || null
}

// ---- where to put a unit down ----
function grid (step = 2) {
  const out = []
  for (let y = 1; y < TABLE.h; y += step) for (let x = 2; x < TABLE.w - 1; x += step) out.push({ x, y })
  return out
}
// every spot it may stand, the best first by `score`
function bestSpot (game, u, score, facingAt = () => u.facing) {
  const widths = [u.files, Math.ceil(u.files / 2), u.files * 2, 1].map(f => Math.max(1, Math.min(f, modelCount(u))))
  for (const [step, files] of [[2, widths[0]], ...widths.map(w => [1, w])]) {
    const spots = grid(step).map(p => ({ p, s: score(p) })).sort((a, b) => b.s - a.s)
    for (const { p } of spots) { const facing = facingAt(p); if (deployUnit(game, u, { pos: p, facing, files, dry: true }).ok) return { pos: p, files, facing } }
  }
  return null
}
// IMPASSABLE GROUND IN FRONT (Thomas, 2026-12-23: "ai shouldn't move its units in front of impassable terrain when deploying, it completely got itself
// caught"): a spot is marked down by what stands in its way — rocks, a building or a monument within 1.5" of the unit or in the lane straight
// ahead of it (4" is close, 14" is far). With the 1" rule (WAP p.17) a unit cannot come nearer than 1" to such ground, so one set down facing it
// can only wheel round it, and a line of them can be stuck for the whole battle.
export function inTheWay (game, u, p, facing) {
  const walls = (game.terrain || []).filter(f => f.poly && kindOf(f).impassable)
  if (!walls.length) return 0
  const dir = { x: Math.cos(facing), y: Math.sin(facing) }
  const side = { x: -dir.y, y: dir.x }
  const half = Math.max(2, (u.base?.w || 1) * Math.max(1, u.files || 1) / 2) + 1.5
  const lane = (from, to) => [[from, -half], [to, -half], [to, half], [from, half]].map(([k, w]) => ({ x: p.x + dir.x * k + side.x * w, y: p.y + dir.y * k + side.y * w }))
  const near = lane(-1.5, 4); const far = lane(4, 14)
  let pen = 0
  for (const f of walls) {
    if (polysOverlap(near, f.poly, 0)) pen += 90
    else if (polysOverlap(far, f.poly, 0)) pen += 35
  }
  return pen
}
function deploySpot (game, u, side) {
  const style = armyStyle(game, side)
  const placed = game.units.filter(o => o.side === side && o.placed && alive(o) && !o.status.joinedTo)
  const enemy = game.units.filter(o => o.side !== side && o.placed && alive(o) && !o.status.joinedTo)
  const fromMiddle = p => Math.abs(p.y - midY())
  // Scouts: as near the enemy's shooters and war machines as the rules allow
  if (hasRule(u, 'Scouts')) {
    const marks = enemy.filter(isShooter)
    const gap = (p, m) => Math.hypot(centre(m).x - p.x, centre(m).y - p.y)
    const near = p => (marks.length ? marks : enemy).slice().sort((a, b) => gap(p, a) - gap(p, b))[0]
    const facingAt = p => { const m = near(p); return m ? Math.atan2(centre(m).y - p.y, centre(m).x - p.x) : u.facing }
    return bestSpot(game, u, p => (near(p) ? -gap(p, near(p)) : -fromMiddle(p)) - inTheWay(game, u, p, facingAt(p)), facingAt)
  }
  const back = standsBack(u)
  // war machines and shooters at the back (a gunline further back still), fighters to the front; fast units on the wings
  const depthScore = back ? fromMiddle : p => -fromMiddle(p) - (style === 'gunline' ? Math.max(0, 14 - fromMiddle(p)) * 2 : 0)
  const fast = movementOf(u) >= 7
  const wantX = fast ? (placed.filter(o => movementOf(o) >= 7).length % 2 ? TABLE.w * 0.82 : TABLE.w * 0.18)
    : enemy.length ? enemy.reduce((n, o) => n + centre(o).x, 0) / enemy.length : TABLE.w / 2
  const apart = p => placed.length ? Math.min(8, Math.min(...placed.map(o => Math.hypot(centre(o).x - p.x, centre(o).y - p.y)))) : 8
  const machines = placed.filter(isWarMachine)
  const forward = side === 0 ? -1 : 1
  // (in front of a machine, or so near level with it that it shoots across this spot)
  const blocks = p => machines.filter(m => Math.abs(centre(m).x - p.x) < 9 && (p.y - centre(m).y) * forward > -3).length * 25
  const onHill = p => isWarMachine(u) && (game.terrain || []).some(f => f.kind === 'hill' && pointInPoly(p, f.poly)) ? 30 : 0
  return bestSpot(game, u, p => depthScore(p) * (back ? 1 : 1.5) - Math.abs(p.x - wantX) * 0.6 + apart(p) - blocks(p) + onHill(p) - inTheWay(game, u, p, u.facing))
}
// where an Ambusher comes on: a table edge as near the enemy's war machines, wizards and shooters as it may
function arrivalPoint (game, u) {
  const marks = foes(game, u.side)
  if (!marks.length) return null
  const edge = []
  for (let x = 2; x < TABLE.w; x += 2) edge.push({ x, y: 0.5 }, { x, y: TABLE.h - 0.5 })
  for (let y = 2; y < TABLE.h; y += 2) edge.push({ x: 0.5, y }, { x: TABLE.w - 0.5, y })
  const score = p => Math.max(...marks.map(m => prize(m) / (4 + Math.hypot(centre(m).x - p.x, centre(m).y - p.y))))
  // (the Green Knight comes out of a wood, marsh or stream, not from an edge)
  if (isGreenKnight(u)) edge.splice(0, edge.length, ...grid(1))
  return edge.sort((a, b) => score(b) - score(a)).find(p => placeReinforcement(game, u, p, { dry: true }).ok) || null
}

// ---- moving ----
// the best move towards `goal`: a wheel and a march or advance, ending as near the goal as the rules allow and
// never nearer than `keep` inches to it
function planMove (game, u, goal, options = {}) {
  const seen = isWarMachine(u) ? 0 : sights(game, u.side)
  if (!seen) return findMove(game, u, goal, options)
  return findMove(game, u, goal, { ...options, leaves: plan => after(u, plan, () => sights(game, u.side)) >= seen }) || findMove(game, u, goal, options)
}
function findMove (game, u, goal, { march = false, random = false, keep = 0, cap = null, leaves = null } = {}) {
  const c = centre(u)
  const want = Math.atan2(goal.y - c.y, goal.x - c.x)
  const off = Math.atan2(Math.sin(want - u.facing), Math.cos(want - u.facing))
  const reach = cap ?? (random ? u.status.randomMove?.rolled || 0 : movementOf(u) * (march ? 2 : 1))
  const now = Math.hypot(goal.x - c.x, goal.y - c.y)
  let best = null
  for (const turn of [off, off * 0.6, off * 0.3, 0, 0.8, -0.8, ...(leaves ? [1.4, -1.4] : [])]) {
    const angle = Math.max(-1.4, Math.min(1.4, turn))
    for (let d = reach; d >= 0.5; d -= 0.5) {
      const heading = u.facing + angle
      const left = Math.hypot(goal.x - (c.x + Math.cos(heading) * d), goal.y - (c.y + Math.sin(heading) * d))
      if (left < keep || left >= now - 0.4 || (best && left >= best.left)) continue
      const plan = [...(Math.abs(angle) > 0.05 ? [{ type: 'wheel', angle }] : []), { type: 'forward', d }]
      if (checkMove(game, u, plan, { march, random }).ok && (!leaves || leaves(plan))) { best = { plan, left }; break }
    }
  }
  return best?.plan || null
}
// a reform to face `goal`, when it is well off the unit's front
function turnPlan (game, u, goal) {
  const c = centre(u)
  const facing = Math.atan2(goal.y - c.y, goal.x - c.x)
  if (Math.abs(Math.atan2(Math.sin(facing - u.facing), Math.cos(facing - u.facing))) < 0.6) return null
  const plan = [{ type: 'reform', facing, files: u.files }]
  return checkMove(game, u, plan).ok ? plan : null
}
// where a unit wants to go in Remaining Moves, and how close it dares (null: it stays)
function goalFor (game, u) {
  const enemies = foes(game, u.side)
  if (!enemies.length) return null
  const close = nearest(u, enemies)
  const gap = distanceBetween(u, close)
  // shooters stand while something is in range; a wizard or other lone weakling keeps its distance
  if (standsBack(u)) return canShoot(game, u).ok && shootingTargets(game, u).length ? null : { at: centre(close), keep: 16 }
  if (u.wizard && modelCount(u) === 1) return { at: centre(close), keep: 16 }
  // a gunline lets them come: its fighters wait unless the enemy is near or does not shoot back
  if (armyStyle(game, u.side) === 'gunline' && gap > 16 && game.round < 4) return null
  // hunt the best prize that is not much further off than the nearest enemy
  const target = enemies.slice().sort((a, b) => prize(b) / (6 + distanceBetween(u, b)) - prize(a) / (6 + distanceBetween(u, a)))[0]
  return { at: centre(target), keep: 0 }
}

// ---- charging ----
function chargeFor (game, u) {
  if (standsBack(u) || isWarMachine(u) || u.status.engaged || u.status.fleeing || (u.wizard && modelCount(u) === 1)) return null
  let best = null
  for (const t of foes(game, u.side)) {
    if (!canDeclareCharge(game, u, t).ok) continue
    const chance = chargeChance(game, u, t)?.chance ?? (distanceBetween(u, t) <= movementOf(u) + 7 ? 0.6 : 0)
    if (chance < 0.45) continue
    // (not into something far stronger on its own: easy marks, an enemy already fighting, or a fair match)
    const easy = t.status.fleeing || t.status.engaged || isWarMachine(t) || standsBack(t) || isWizard(t)
    if (!easy && worth(u) < worth(t) * 0.55) continue
    const score = chance * prize(t) * (easy ? 1.5 : 1)
    if (!best || score > best.score) best = { t, score }
  }
  return best?.t || null
}

// ---- magic ----
const harms = s => ['Magic Missile', 'Assailment', 'Magical Vortex'].includes(s.category) || /damage|missile|hex|vortex/i.test(s.spellType || '')
function castFor (game, w, s) {
  if (s.category === 'Conveyance' || /conveyance|summon/i.test(s.spellType || '')) return null
  const at = { type: 'cast', unit: w.id, spell: s.slug }
  // a template or fixed-point spell: the best enemy within range that has no friend beside it
  if (needsPoint(s) && s.category !== 'Magical Vortex') {
    const from = centre(hostOf(game, w) || w)
    const range = baseRange(s) + (w.wizard?.rangeBonus || 0) // 0 = any point
    const friends = onTable(game).filter(o => o.side === w.side)
    const t = foes(game, w.side).filter(t => (!range || Math.hypot(centre(t).x - from.x, centre(t).y - from.y) <= range) && friends.every(f => distanceBetween(f, t) > 4))
      .sort((a, b) => prize(b) - prize(a))[0]
    return t ? { ...at, point: { x: centre(t).x, y: centre(t).y } } : null
  }
  if (/self/i.test(s.range)) return { ...at, target: (hostOf(game, w) || w).id }
  if (s.category === 'Magical Vortex') {
    const t = nearest(w, foes(game, w.side)); if (!t) return null
    const from = centre(hostOf(game, w) || w); const to = centre(t)
    const d = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const range = vortexPointOk(game, w, s, from).range || 0
    for (let k = Math.min(range, d - 1.5); k >= 2; k -= 1) {
      const p = { x: from.x + (to.x - from.x) * k / d, y: from.y + (to.y - from.y) * k / d }
      if (vortexPointOk(game, w, s, p).ok) return { ...at, point: p }
    }
    return null
  }
  const ts = spellTargets(game, w, s).filter(t => t.placed !== false && alive(t))
  const friends = ts.filter(t => t.side === w.side).sort((a, b) => (b.status.engaged ? 1 : 0) - (a.status.engaged ? 1 : 0) || worth(b) - worth(a))
  const enemies = ts.filter(t => t.side !== w.side).sort((a, b) => prize(b) - prize(a))
  const t = harms(s) || !friends.length ? enemies[0] : friends[0]
  return t ? { ...at, target: t.id } : null
}

// ---- the player ----
// createComputer(): `next(game, side)` is the next action it takes (null: nothing for it to do), `answer` the index of
// its answer to a question, `point` its click on the table (or null). It remembers what it has already tried, so a
// thing the rules refuse is not tried again and the battle always goes on.
export function createComputer () {
  const tried = new Set()
  // true the first time only
  const once = (...k) => { const key = k.join(':'); if (tried.has(key)) return false; tried.add(key); return true }

  function deployAction (game, side) {
    const last = game.lastAction
    if (game.vanguard) {
      const u = vanguardUnits(game, side)[0]
      if (!u) return null
      // forward, but staying more than 12" from the enemy (WAP Rulebook p.50-51); shooters only if they have nothing in range
      const t = nearest(u, foes(game, side))
      if (t && once('vg', u.id) && !(standsBack(u) && shootingTargets(game, u).length)) {
        const room = distanceBetween(u, t) - 12.5
        const cap = Math.min(room, hasRule(u, 'Swiftstride') ? 12 : 6, movementOf(u))
        const plan = cap >= 0.5 ? planMove(game, u, centre(t), { cap }) : null
        if (plan) return { type: 'vanguardMove', unit: u.id, plan }
      }
      return { type: 'vanguardPass', unit: u.id }
    }
    if (last?.type === 'deployRollOff' && last.result === side) return { type: 'deployFirst', side }
    const chooser = last?.type === 'beginBattle' ? last.result?.winner ?? last.result?.chooser : null
    if (chooser === side) return { type: 'firstTurn', side }
    if (!game.actions.length && game.deploy.fixedFirst == null) return { type: 'deployRollOff' }
    const turn = whoDeploys(game)
    // (every unit down: Start battle is side 0's, as online, ui/lockstep.js controllerOf)
    if (turn == null) return side === 0 && once('begin', game.actions.length) ? { type: 'beginBattle' } : null
    if (turn !== side) return null
    const left = deployable(game, side)
    for (const u of left) {
      if (canReserve(u) && once('reserve', u.id)) return { type: 'reserve', unit: u.id }
      // a character joins a unit: a wizard the shooters or the biggest block, a fighter the biggest block
      if (isCharacter(u)) {
        const hosts = game.units.filter(h => h.side === side && h.placed && alive(h) && !h.status.joinedTo && !isCharacter(h) && !isWarMachine(h))
          .sort((a, b) => (u.wizard ? standsBack(b) - standsBack(a) : standsBack(a) - standsBack(b)) || modelCount(b) - modelCount(a))
        const host = hosts.find(h => once('join', u.id, h.id))
        if (host) return { type: 'deploy', unit: u.id, joinHost: host.id }
      }
      if (!once('deploy', u.id)) continue
      const spot = deploySpot(game, u, side)
      if (spot) return { type: 'deploy', unit: u.id, pos: spot.pos, facing: spot.facing, files: spot.files }
    }
    return null
  }

  function turnAction (game, side) {
    const here = [game.round, game.active, game.sub]
    const units = mine(game, side).filter(u => u.placed)
    switch (game.sub) {
      case 'magic':
        for (const w of game.units.filter(w => w.side === side && w.wizard && w.placed && alive(w))) {
          // (the hardest spells first, while the dice last)
          for (const s of castable(game, w).slice().sort((a, b) => (b.castingValue || 0) - (a.castingValue || 0))) {
            if (!once(...here, 'cast', w.id, s.slug)) continue
            const a = castFor(game, w, s)
            if (a) return a
          }
        }
        break
      case 'charges':
        for (const u of units) {
          if (!once(...here, 'charge', u.id)) continue
          const t = chargeFor(game, u)
          if (t) return { type: 'declareCharge', unit: u.id, target: t.id }
        }
        break
      case 'compulsory': {
        const roll = randomMovers(game)[0]
        if (roll && once(...here, 'roll', roll.id)) return { type: 'rollRandomMove', unit: roll.id }
        for (const u of units.filter(u => u.status.randomMove && !u.status.randomMove.done)) {
          const contact = randomContactTargets(game, u).sort((a, b) => prize(b.t) - prize(a.t))[0]
          if (contact && once(...here, 'contact', u.id)) return { type: 'randomContact', unit: u.id, target: contact.t.id }
          const t = nearest(u, foes(game, side))
          const plan = t && once(...here, 'random', u.id) ? planMove(game, u, centre(t), { random: true }) : null
          if (plan) return { type: 'move', unit: u.id, plan, random: true }
          if (once(...here, 'stay', u.id)) return { type: 'randomStay', unit: u.id }
        }
        break
      }
      case 'remaining':
        for (const m of units.filter(isWarMachine)) {
          if (m.status.moved || m.status.engaged || m.status.fleeing || !once(...here, 'move', m.id)) continue
          const plan = clearShot(game, m)
          if (plan) return { type: 'move', unit: m.id, plan }
        }
        for (const u of units) {
          if (u.status.moved || u.status.engaged || u.status.fleeing || u.status.charged || u.status.declaredCharge || isWarMachine(u) || tried.has([...here, 'move', u.id].join(':'))) continue
          const goal = goalFor(game, u)
          if (!goal) { once(...here, 'move', u.id); continue }
          const far = Math.hypot(goal.at.x - centre(u).x, goal.at.y - centre(u).y) > movementOf(u) + 4 && !standsBack(u)
          // (marching may need a Leadership test first: action 'march', then the move)
          if (far && u.status.marchTested == null && once(...here, 'march', u.id)) return { type: 'march', unit: u.id }
          let march = far && u.status.marchTested !== false
          once(...here, 'move', u.id)
          let plan = planMove(game, u, goal.at, { march, keep: goal.keep })
          if (!plan && march) { march = false; plan = planMove(game, u, goal.at, { keep: goal.keep }) }
          // (shooters that cannot get nearer, or need not, turn to face the enemy they cannot see)
          if (!plan && standsBack(u)) plan = turnPlan(game, u, goal.at)
          if (plan) return { type: 'move', unit: u.id, plan, march }
        }
        break
      case 'shoot':
        for (const u of units) {
          if (!once(...here, 'shoot', u.id) || !canShoot(game, u).ok) continue
          const t = shootingTargets(game, u).slice().sort((a, b) => prize(b.unit) * (b.long ? 0.7 : 1) - prize(a.unit) * (a.long ? 0.7 : 1))[0]
          if (t) return { type: 'shoot', unit: u.id, target: t.unit.id }
        }
        break
      case 'fight': {
        const c = combatsToFight(game)[0]
        if (c) return { type: 'fight', index: 0, label: c.label }
        break
      }
    }
    return { type: 'advance' }
  }

  return {
    next (game, side) {
      if (game.phase === 'over') return null
      return game.phase === 'deploy' ? deployAction(game, side) : turnAction(game, side)
    },
    // `labels`: the question's answers as the buttons say them; `cancel`: the index of its cancel answer, or -1
    answer (question, labels, cancel = -1) {
      const find = re => labels.findIndex(l => re.test(String(l)))
      // how many dice on a spell or a dispel: four to cast, as many as three to dispel
      const dice = labels.map(l => Number(String(l).match(/^(\d+) dic?e/)?.[1] || 0))
      if (dice.some(Boolean)) {
        const want = /dispel/i.test(question) ? 3 : 4
        let best = -1
        dice.forEach((n, i) => { if (n && (best < 0 || Math.abs(n - want) < Math.abs(dice[best] - want))) best = i })
        return best
      }
      // a spell offered at a moment of its own (not the Magic phase's list): take it
      if (labels.length > 1 && /^no spell/i.test(String(labels.at(-1)))) return 0
      // a Wizard does not offer a challenge
      if (/^no challenge/i.test(String(labels[0])) && labels.slice(1).every(l => /wizard|shaman|priest(ess)?$|mage|mago|damsel|sorcer|druid|sahir|alchemist|mantrik|oddgit|maiden|onmyoji|changecaster/i.test(String(l)) && !/warrior priest/i.test(String(l)))) return 0
      for (const re of [/stand (&|and) shoot/i, /^wizardly dispel/i, /dispel with/i, /^pursue/i, /^overrun/i, /^challenge with/i, /^accept with/i, /^use it/i, /^fire it/i, /^pray/i, /^re-?roll/i]) {
        const i = find(re)
        if (i >= 0) return i
      }
      return cancel >= 0 ? cancel : 0
    },
    // the one table click it can make: where its arriving Ambushers come on (`question` names the unit; any other
    // click asked of it is declined)
    point (game, side, question = '') {
      if (!/arrives \(Ambushers\)|awakens/.test(question)) return null
      const u = game.units.find(x => x.side === side && inReserve(x) && x.status.arriving && question.includes(x.name))
      return u && once(game.round, game.sub, 'arrive', u.id) ? arrivalPoint(game, u) : null
    },
    failed: 0
  }
}
