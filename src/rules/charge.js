import { panicTest } from './shooting.js'
import { spellShield, idolNear, spellCharged, spellMoved } from './armySpells.js'
import { isStampeder, stampedeRun } from './gearUnits.js'
import { cloakRoll, cloakedFrom, chargedInto } from './gearMore.js'
// Charges, charge reactions, fleeing and running down — the first two sub-phases of the
// Movement phase, and the flee moves of the Compulsory Moves sub-phase.
//
// WAP Rulebook p.9-16 (declaring, reactions, charge range, failed charge, flank/rear, multiple
// charges, charging a fleeing enemy) and p.43-44 (Fire & Flee), p.83 (Swiftstride).
// Distances are inches. Every roll goes through game.rng and is written to the log.
// Note: the engine still carries some earlier-edition extras (magic items, spells, Frenzy, Impetuous);
// those are not WAP rules and are left until their own pages are converted.

import { slaaneshSpeed } from './daemons.js'
import { scurries } from './ratmen.js'
import { danceOfDeath } from './darkelves.js'
import { traps, insignificant } from './ogres.js'
import { resolute, firstToTheFray, grudgeBound } from './dwarfs.js'
import { isPhalanx } from './renegade.js'
import { panicFromFriend } from './shooting.js'
import { loseBlessing } from './knightland.js'
import { dangerousHere } from './terrain.js'
import { dangerousTerrainTests } from './movement.js'
import { sweptThroughVortices } from './spells.js'
import { holyFervour } from './leadership.js'
import { temperamental } from './vehicles.js'
import { armyHooks } from './armies/index.js'
import { itemFlag, itemName, itemWith } from './items.js'
import { hasRandomMovement } from './randomMovement.js'
import { sweptThroughFanatics } from './fanatics.js'
import { add, sub, mul, dirOf, rightOf, dot, angleOf, normAngle, dist, polysOverlap } from './geometry.js'
import { corners, centre, depth, width, arcOfUnit, chargeZone, sideOf, distanceBetween, modelCount, isDead, hasRule, modelSlots, lanceRows } from './units.js'
import { rollDice, sumDice, rollTarget, d6 } from './dice.js'
import { say, onTable, TABLE, solid } from './game.js'
import { movementOf, isMarchingColumn, flyMovement } from './movement.js'
import { leadershipTest } from './leadership.js'
import { applyWounds, applyMultipleWounds, removeUnit, disengageAll } from './damage.js'
import { syncJoined } from './joining.js'
import { inAura, nearAura, addEffect, statModFor } from './spells.js'
import { assaultCharge, abandonAssault, garrisonReactions } from './buildings.js'
import { blazingBarricadeHits } from './terrainFeatures.js'
import { chargePathTerrain, onImpassable, defendedObstacle, inDifficult } from './terrain.js'
import { canSee } from './sight.js'
import { unitStrength } from './troops.js'

// ---- declaring ----

const standingAt = t => ({ x: t.pos.x, y: t.pos.y, facing: t.facing })
// WAP Rulebook p.13: if the charged unit's position changes as a result of its charge reaction, the arc the charger is
// in is checked again before it moves.
function recheckArc (game, u, decl, t) {
  const was = decl.targetAt
  if (!was || !t || t.status.fleeing || t.status.removed) return
  if (Math.hypot(t.pos.x - was.x, t.pos.y - was.y) < 0.01 && Math.abs(Math.atan2(Math.sin(t.facing - was.facing), Math.cos(t.facing - was.facing))) < 0.01) return
  const arc = settleArc(game, u, t, zoneOf(t, u))
  if (arc !== decl.arc) say(game, '', `${t.name} has moved since the charge was declared: ${u.name} now charges into its ${arc} (WAP Rulebook p.13).`)
  decl.arc = arc
  decl.targetAt = standingAt(t)
}

// Can `u` declare a charge against `t`? { ok, reason, arc }
export function canDeclareCharge (game, u, t) {
  { const why = spellShield(game, u, t); if (why) return { ok: false, reason: why } }
  if (u.status.held) return { ok: false, reason: 'a spell holds it where it is' }
  if (cloakedFrom(u, t)) return { ok: false, reason: 'it is more than 12" from the Cloak of Shadows' }
  if (u.side === t.side) return { ok: false, reason: 'that is a friendly unit' }
  if (u.status.garrison) return { ok: false, reason: 'a garrison cannot charge out of a building (WAP Rulebook p.79)' }
  // tow: special-rules__the-grudgestone.md: once set, no moving but to Give Ground, follow up or reform
  if (grudgeBound(u)) return { ok: false, reason: 'the Grudgestone is set: it moves only to Give Ground, follow up or reform' }
  if (t.status.fanatic) return { ok: false, reason: 'a Fanatic cannot be charged (special-rules__release-the-fanatics.md)' }
  if (u.status.fanatic) return { ok: false, reason: 'a Fanatic does not declare charges' }
  // (spell__raise-dead.md: Risen Zombies cannot declare a charge the turn they were raised)
  if (u.status.cannotCharge === `${game.round}:${game.active}`) return { ok: false, reason: 'it was raised from the dead this turn' }
  if (u.status.itemBan?.move) return { ok: false, reason: `${u.status.itemBan.from}: it cannot move voluntarily until the start of the enemy's next turn` }
  if (u.status.chargeLdFailed === `${game.round}:${game.active}`) return { ok: false, reason: `it failed its Leadership test to charge (${u.status.chargeLdFrom})` }
  // tow: special-rules__random-movement.md: it cannot declare a charge (it bounds into contact in Compulsory Moves)
  // WAP Rulebook p.51 (Vanguard): a unit that made a Vanguard move cannot charge in the first turn if its army goes first
  if (u.status.vanguarded && game.round === 1 && game.first === u.side) return { ok: false, reason: 'it made a Vanguard move: no charge in the first turn (its side goes first)' }
  // tow: special-rules__scouts.md: deployed as Scouts, no charge in its first turn
  // WAP Rulebook p.45 (Scouts): set up outside its zone, it cannot declare a charge in the first turn if its side goes first
  if (u.status.scouted && game.round === 1 && game.first === u.side) return { ok: false, reason: 'it was deployed as Scouts: no charge in the first turn (its side goes first)' }
  if (hasRandomMovement(u)) return { ok: false, reason: 'a Random Movement unit cannot declare a charge; it may bound into contact in Compulsory Moves' }
  if (u.status.fleeing) return { ok: false, reason: 'it is fleeing' }
  if (u.status.stupid) return { ok: false, reason: 'it is Stupid this turn' }
  if (u.status.engaged) return { ok: false, reason: 'it is engaged in combat' }
  if (u.status.rallied) return { ok: false, reason: 'it rallied this turn' }
  if (u.status.declaredCharge) return { ok: false, reason: 'it has already declared a charge' }
  if (u.status.chargeFailed) return { ok: false, reason: 'it has already failed a charge this turn' }
  if (u.status.noChargeSpell) return { ok: false, reason: 'a spell stops it charging this turn' }
  if (/war machine/.test(u.category)) return { ok: false, reason: 'war machines cannot charge' }
  if (!inFrontArc(u, t)) return { ok: false, reason: `${t.name} is not in its front arc` }
  if (!canSee(game, u, t)) return { ok: false, reason: `it cannot see ${t.name}` }
  // tow: the-movement-phase__who-can-charge.md: no impossible charge — beyond the maximum possible range
  if (distanceBetween(u, t) > maxChargeRange(u, game)) return { ok: false, reason: `${t.name} is ${distanceBetween(u, t).toFixed(1)}" away, beyond its maximum possible charge range of ${maxChargeRange(u, game)}"` }
  const z = zoneOf(t, u)
  return { ok: true, arc: z.arc, tied: z.tied }
}

// WAP Rulebook p.13 (Flank and Rear Charges): the side of `t` that `u` charges, from where it stands: nobody chooses it.
// The zone it is in; straddling two, the zone holding the majority of its front rank ({ tied } lists them when there is
// no majority, for the dice). A Skirmish unit is charged on the side the charger meets (contactPlacement puts it there),
// so the log, the combat arcs and the place it ends agree.
export const zoneOf = (t, u) => (t.formation === 'skirmish' ? { arc: sideOf(t, centre(u)), tied: [] } : chargeZone(t, u))

// At least partly in the front arc: any corner of the target, or the middle of any of its
// edges, in front of the charger's front edge between the 45-degree lines from its corners.
export function inFrontArc (u, t) {
  const f = dirOf(u.facing); const r = rightOf(u.facing)
  const [fl, fr] = corners(u)
  const pts = corners(t)
  const mids = pts.map((p, i) => mul(add(p, pts[(i + 1) % 4]), 0.5))
  return [...pts, ...mids, centre(t)].some(p => {
    const a = dot(sub(p, fl), f)
    return a >= 0 && dot(sub(p, fl), r) >= -a && dot(sub(p, fr), r) <= dot(sub(p, fr), f)
  })
}

// The arc a charge goes into once declared: the zone holding most of the charger's front rank; straddling two with no majority, a
// dice decides (WAP Rulebook p.13). Used when a charge is declared, redirected, re-checked or bounded into.
export function settleArc (game, u, t, c) {
  if (!(c.tied?.length > 1)) return c.arc
  const d = d6(game.rng)
  const arc = c.tied[Math.min(c.tied.length - 1, Math.floor((d - 1) * c.tied.length / 6))]
  say(game, 'roll', `${u.name}'s front rank straddles ${t.name}'s ${c.tied.join(' and ')} zones with no majority (WAP Rulebook p.13): D6 ${d} — it charges into the ${arc}.`)
  return arc
}
export function declareCharge (game, u, t) {
  const c = canDeclareCharge(game, u, t)
  if (!c.ok) return c
  if (!cloakRoll(game, u, t, 'charge')) return { ok: false, reason: 'the Cloak of Shadows hides it' }
  // (an item making the target test for Panic as the charge is declared)
  if (!t.status.fleeing && [u, ...(u.joined || [])].some(c => itemFlag(c, 'panicOnDeclare', { personal: true }))) panicTest(game, t, u, `${u.name} declares a charge on it`)
  // WAP Rulebook p.44 (Terror, Run for Your Lives!): the unit charged takes a Panic test at once and must flee if it
  // fails. A unit that causes Fear or Terror, or is immune, treats it as no worse than Fear.
  if (hasRule(u, 'Terror') && !t.status.fleeing && !t.status.engaged && !t.status.stupid && !['Frenzy', 'Immunity (Psychology)', 'Fear', 'Terror', 'Immunity (Fear)', 'Immunity (Fear/Terror)', 'Immunity (Terror)'].some(r => hasRule(t, r))) {
    if (!panicTest(game, t, u, `${u.name}, which causes Terror, declares a charge on it`, { testOnly: true })) { t.status.mustFlee = true; say(game, 'bad', `${t.name} must flee from the charge (WAP Rulebook p.44).`) }
  }
  // (the Thunderhorn, WAP Dwarfs p.42: blown at the start of this turn, units within 24" of Horn Lord must pass a Leadership test
  // to declare charges this turn — one test a unit; commandItems.js marks them)
  if (u.status.chargeLdTest === `${game.round}:${game.active}`) {
    u.status.chargeLdTest = null
    const lt = leadershipTest(game, u, { label: `${u.name} — Leadership test to declare a charge (${u.status.chargeLdFrom})` })
    say(game, 'roll', lt.text)
    if (!lt.passed) { u.status.chargeLdFailed = `${game.round}:${game.active}`; return { ok: false, reason: `it failed its Leadership test to charge (${u.status.chargeLdFrom})` } }
  }
  // WAP has no Fear test to declare a charge (p.10: only line of sight, front arc and range are required)
  // tow: magic-item__the-gore-banner.md: charging its unit, a Leadership test first; failed, a failed charge
  if (itemFlag(t, 'gore') && !hasRule(u, 'Immune to Psychology')) {
    const lt = leadershipTest(game, u, { label: `${u.name} — Leadership test to charge the Gore Banner` })
    say(game, 'roll', lt.text)
    if (!lt.passed) { u.status.declaredCharge = null; u.status.chargeFailed = true; u.status.moved = true; say(game, 'bad', `${u.name} quails before the Gore Banner: it does not move this turn (a failed charge).`); return { ok: true, failedFear: true } }
  }
  // WAP Rulebook p.13: straddling two zones with no clear majority of its front rank, a dice decides
  const arc = settleArc(game, u, t, c)
  // WAP Rulebook p.23 (Charging More Than One Unit): with no way at all to finish the charge without touching another enemy
  // unit, the charger must declare against that unit too; each answers with a charge reaction of its own
  const also = clippedUnits(game, u, t, arc)
  u.status.declaredCharge = { target: t.id, arc, targetAt: standingAt(t), also: also.map(o => o.id) }
  for (const o of also) say(game, '', `${u.name} cannot reach ${t.name} without touching ${o.name}: it must charge ${o.name} too (WAP Rulebook p.23).`)
  // (flag chargeTargetMinusWSBS: the target of its charge suffers -1 Weapon Skill and Ballistic Skill for the turn — the Knights
  // of the Blazing Sun, WAP Estalia p.21; once a turn on a unit)
  if (itemFlag(u, 'chargeTargetMinusWSBS') && t.status.blazingSun !== `${game.round}:${game.active}`) {
    t.status.blazingSun = `${game.round}:${game.active}`
    const back = [statModFor(game, t, ['WS'], -1), statModFor(game, t, ['BS'], -1)]
    addEffect(game, { kind: 'itemStat', side: u.side, unitId: t.id, until: 'endOfTurn', revert: () => back.forEach(f => f()) })
    say(game, 'roll', `${t.name} is charged by ${u.name} (${itemName(itemWith(u, 'chargeTargetMinusWSBS'))}): -1 Weapon Skill and Ballistic Skill this turn.`)
  }
  say(game, '', `${u.name} declares a charge against ${t.name} (into its ${arc}${arc === 'front' ? '' : ' arc'}). ${distanceBetween(u, t).toFixed(1)}" away; its maximum charge range is ${maxChargeRange(u, game)}".`)
  return { ok: true, arc }
}

// The other enemy units the charge's landing place against `t` (into `arc`) would touch.
export function clippedUnits (game, u, t, arc) {
  if (u.formation === 'skirmish' || t.formation === 'skirmish') return []
  // (the landing place the charge really uses: contactPlacement, nearest the charger's centre)
  const ghost = { ...u, ...contactPlacement(u, t, arc) }
  const mine = corners(ghost)
  return solid(game).filter(o => o !== u && o !== t && o.side !== u.side && !o.status.fleeing && polysOverlap(mine, corners(o), 0.02))
}

// ---- reactions ----

export function reactionsFor (game, t, charger) {
  if (t.status.garrison) return garrisonReactions(['hold', ...(canStandAndShoot(game, t, charger) ? ['stand'] : [])]) // WAP Rulebook p.79: a garrison only Holds or Stands and Shoots
  if (t.status.fleeing || t.status.mustFlee) return ['flee']
  if (t.status.engaged || t.status.stupid) return ['hold']
  // tow: special-rules__frenzy.md / immune-to-psychology.md: such units cannot choose to Flee
  // (special-rules__oathstone.md, the-grudgestone.md: a unit with such a character cannot choose to Flee)
  const noFlee = hasRule(t, 'Frenzy') || hasRule(t, 'Unbreakable') /* WAP Rulebook p.44 */ || hasRule(t, 'Immune to Psychology') || [t, ...(t.joined || []).filter(c => !c.status?.removed)].some(c => hasRule(c, 'Oathstone') || c.status.grudgestone || itemFlag(c, 'giantbreaker', { personal: true }))
  const out = ['hold']
  // magic-item__banner-of-plainsmarch.md: no Stand & Shoot against a unit carrying it
  if (canStandAndShoot(game, t, charger) && !itemFlag(charger, 'noStandShoot')) out.push('stand')
  // WAP Rulebook p.43: Fast Cavalry with missile weapons may fire (as Stand & Shoot) then flee
  if ((hasRule(t, 'Fire & Flee') || hasRule(t, 'Fast Cavalry')) && t.ranged && !noFlee && canSee(game, t, charger) && canStandAndShoot(game, t, charger)) out.push('fireflee')
  // (Counter Charge is an earlier-edition reaction; WAP p.9-10 has only Hold, Stand & Shoot and Flee)
  if (!noFlee) out.push('flee')
  // registry 'chargeReactionBan' hook (Griffon, Oath Stone): the unit may not choose a reaction; Hold is always left
  // (an item whose bearer, and whatever it charges, never chooses to flee)
  const neverFlee = [charger, t].some(x => x && [x, ...(x.joined || [])].some(c => itemFlag(c, 'noFleeReaction', { personal: true })))
  return out.filter(r => r === 'hold' || (!(neverFlee && /flee/.test(r)) && !armyHooks.chargeReactionBan(game, t, { reaction: r, charger })))
}

// Stand & Shoot needs a missile weapon, and the unit may do it once a turn.
// WAP Rulebook p.10: needs missile weapons, once per Charge sub-phase, enemy further than its Move.
// tow: special-rules__cumbersome.md: Cumbersome weapons cannot Stand & Shoot.
export function canStandAndShoot (game, t, charger) {
  if (t.status.stoodAndShot) return false
  if (/war machine/.test(t.category)) return false
  const w = t.ranged
  if (!w) return false
  const rules = w.rules || []
  if (rules.includes('Cumbersome')) return false
  // WAP Rulebook p.10 (Stand and Shoot): only if the range to the enemy is GREATER than the
  // charging unit's Move characteristic (equal is not enough).
  // WAP Rulebook p.48 (Quick to Fire): such a weapon can always Stand and Shoot, even if the charger is too close
  if (rules.includes('Quick to Fire') || rules.includes('Quick Shot') || hasRule(t, 'Quick to Fire')) return true
  if (distanceBetween(t, charger) <= movementOf(charger)) return false
  return true
}

// WAP Rulebook p.11 (Redirecting the Charge): when the target flees or is destroyed the charger may either
// complete the charge against it or take a Leadership test to redirect to another viable target. Failed:
// it must stay with the original target. Each unit may redirect once a turn. Returns { ok, passed }.
export function redirectCharge (game, u, newTarget) {
  if (u.status.redirected === `${game.round}:${game.active}`) return { ok: false, reason: 'it has already redirected a charge this turn' }
  const prior = u.status.declaredCharge
  u.status.declaredCharge = null
  const c = canDeclareCharge(game, u, newTarget)
  u.status.declaredCharge = prior
  if (!c.ok) return { ok: false, reason: c.reason }
  u.status.redirected = `${game.round}:${game.active}`
  const lt = leadershipTest(game, u, { label: `${u.name} — Leadership test to redirect its charge to ${newTarget.name}`, kind: 'redirect' })
  say(game, 'roll', lt.text)
  if (!lt.passed) return { ok: true, passed: false }
  const arc = settleArc(game, u, newTarget, c) // (a tie is rolled for a redirected charge too: it was skipped before)
  u.status.declaredCharge = { target: newTarget.id, arc, targetAt: standingAt(newTarget) }
  say(game, '', `${u.name} redirects its charge against ${newTarget.name}.`)
  return { ok: true, passed: true, arc }
}

// ---- the charge move ----

// Where the charger ends if it reaches: front edge flush against the target's edge in the arc
// it charges, centred as near its own centre as the edge allows.
export function contactPlacement (u, t, arc, frac = null) {
  if (t.formation === 'skirmish') arc = sideOf(t, centre(u))
  const cs = corners(t)
  // the target's edge, as two points, and the direction pointing out of that edge
  const edge = { front: [cs[0], cs[1]], right: [cs[1], cs[2]], rear: [cs[2], cs[3]], left: [cs[3], cs[0]] }[arc]
  const along = sub(edge[1], edge[0])
  const L = Math.hypot(along.x, along.y)
  const ax = mul(along, 1 / L)
  const out = { x: ax.y, y: -ax.x } // outward normal (the corners run clockwise on screen)
  // the point on the edge nearest the charger's centre, kept so the charger's frontage overlaps
  const cu = centre(u)
  let s = dot(sub(cu, edge[0]), ax)
  const hw = width(u) / 2
  if (L >= 2 * hw) s = frac == null ? Math.max(hw, Math.min(L - hw, s)) : hw + (L - 2 * hw) * frac
  else s = L / 2
  const contact = add(edge[0], mul(ax, s))
  const facing = angleOf(mul(out, -1))
  return { pos: add(contact, mul(out, 0.0)), facing }
}

// How far the charger has to go: straight to the contact point, plus the wheel it needs to
// face its target (the outside corner's arc, as every wheel is measured).
export function chargeDistance (u, t, arc) {
  const place = contactPlacement(u, t, arc)
  const turn = Math.abs(normAngle(place.facing - u.facing))
  const wheel = turn * width(u) * 0.5 // the charge wheels once; aligning at the end is free
  const straight = distanceBetween(u, t)
  return { place, needed: straight + Math.min(wheel, straight), wheelAngle: turn }
}

// WAP Rulebook p.11: a normal Charge roll is 2D6 keeping the HIGHEST die; charge range = Move + that.
// WAP Rulebook p.83 (Swiftstride): a unit entirely of Swiftstride models with Move 7+ rolls 3D6, drops the
// lowest and adds the rest to its Move when charging; Move 6 or lower rolls 2D6 and adds both.
// The same dice apply when fleeing or pursuing (p.83 table: 3D6 drop lowest / 2D6).
export function swiftstrideRoll (game, u, move = movementOf(u)) {
  const fast = move >= 7
  const dice = rollDice(game.rng, fast ? 3 : 2)
  const sorted = [...dice].sort((a, b) => b - a)
  const kept = fast ? sorted.slice(0, 2) : sorted
  return { dice, total: kept.reduce((a, b) => a + b, 0), fast }
}
// THE CHANCE A CHARGE ARRIVES, for the Charge pips (ui/phases.js chargeMode): the share of all the charge rolls that
// reach `t` from where `u` stands now, counted exactly over every way the dice can fall. WAP Rulebook p.11-13: charge
// range = Movement + the highest of 2D6; with Swiftstride (p.83) the sum of 2D6, or of the best two of 3D6 for
// Movement 7 or more; flying uses the Fly move (p.42); starting in marshland -1 Movement (p.76). Bonuses rolled on top
// (D3 from 'Ere We Go!, banners, prayers) and re-rolls are left out, so the real chance is never lower than this.
// Rolls nothing. Returns { chance (0 to 1), needed (inches), M, swift, arc (front, flank or rear: p.13) } or null.
export function chargeChance (game, u, t) {
  if (!t) return null
  const zone = zoneOf(t, u)
  const arc = zone.arc // (WAP Rulebook p.13: as declared; a tie's dice is rolled only on declaring)
  const { needed } = chargeDistance(u, t, arc)
  const startsSlowed = inDifficult(game, u) && !hasRule(u, 'Move Through Cover')
  const groundM = startsSlowed ? Math.max(1, movementOf(u) - 1) : movementOf(u)
  const flies = flyMovement(u) > 0 && flyMovement(u) >= groundM
  const M = flies ? flyMovement(u) : groundM
  const swift = hasRule(u, 'Swiftstride') || flies || [u, ...(u.joined || [])].some(c => itemFlag(c, 'chargeSwiftstride', { personal: true }))
  const n = swift && M >= 7 ? 3 : 2
  const needs = zone.tied?.length > 1 ? zone.tied.map(a => chargeDistance(u, t, a).needed) : [needed]
  let hit = 0; let all = 0
  const roll = (dice) => {
    if (dice.length < n) { for (let f = 1; f <= 6; f++) roll([...dice, f]); return }
    const sorted = [...dice].sort((a, b) => b - a)
    const kept = swift ? sorted[0] + sorted[1] : sorted[0]
    // (a tie's dice may give any of the tied zones: each counts for its share)
    all++; hit += needs.filter(x => M + kept + 1e-6 >= x).length / needs.length
  }
  roll([])
  // (`reach`: of tied zones, those the best roll gets to, so the preview names no flank that is out of reach; the tie's dice
  // still picks among all of `tied`)
  const tied = zone.tied || []
  const reach = tied.filter(a => chargeDistance(u, t, a).needed <= M + (swift ? 12 : 6) + 1e-6)
  const shownNeeded = tied.length > 1 && reach.length ? chargeDistance(u, t, reach[0]).needed : needed
  return { chance: hit / all, needed: shownNeeded, M, swift, arc, tied, reach }
}
// WAP Rulebook p.42 (Fly): a unit that makes a flying charge uses its Fly move as its Movement, with Swiftstride.
export function chargeRoll (game, u, { difficult = false, flying = false } = {}) {
  // (an item giving Swiftstride for the charge roll only: WAP Wood Elves p.41 Drum of Orcskin, Ogre Clans p.45 Bullplate)
  const swift = hasRule(u, 'Swiftstride') || flying || [u, ...(u.joined || [])].some(c => itemFlag(c, 'chargeSwiftstride', { personal: true }))
  const dice = swift ? swiftstrideRoll(game, u, flying ? flyMovement(u) : movementOf(u)).dice : rollDice(game.rng, 2)
  let panther = null
  // magic-item__da-banner-of-da-nomadz.md: any dice that roll a natural 1 re-rolled, before discarding
  // (special-rules__finest-warhorses.md: the same, for Knightly knights)
  // (flag chargeReroll1, the same: Swift as the Wind, a Pegasus upgrade, WAP Empire p.20 and Estalia p.11)
  if ((itemFlag(u, 'nomadz') || hasRule(u, 'Finest Warhorses') || itemFlag(u, 'chargeReroll1')) && dice.includes(1)) { const k = dice.filter(d => d === 1).length; const again = rollDice(game.rng, k); let j = 0; for (let i = 0; i < dice.length; i++) if (dice[i] === 1) dice[i] = again[j++]; panther = `${k} natural 1 re-rolled (${hasRule(u, 'Finest Warhorses') ? 'Finest Warhorses' : itemName(itemWith(u, itemFlag(u, 'nomadz') ? 'nomadz' : 'chargeReroll1'))}): ${again.join(', ')}` }
  // WAP Rulebook p.11-13 (Calculating Charge Range) and p.73-76: terrain never changes which charge dice are kept; its
  // price is the Dangerous Terrain test (p.73) and, for a unit partly in marshland, -1 Movement (p.76). The old
  // "keep the lowest dice" rule was from another edition and is gone.
  // (WAP p.83: Swiftstride keeps the sum of its dice instead of the highest one)
  let kept = swift ? [...dice].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) : Math.max(...dice)
  let extra = 0
  // 'Ere We Go! (spell__ere-we-go.md): +D3 to the Charge roll
  const ere = inAura(game, 'ereWeGo', u) ? Math.ceil(rollDice(game.rng, 1)[0] / 2) : 0
  extra += ere
  // magic-item__war-cry-banner.md: +D3 to the Charge roll; special-rules__prayers-of-wolffather.md, Battle Howl: +D3 too
  const banner = itemFlag(u, 'waaaghBanner') ? Math.ceil(rollDice(game.rng, 1)[0] / 2) : 0
  extra += banner
  const howl = u.status.battleHowl ? Math.ceil(rollDice(game.rng, 1)[0] / 2) : 0
  extra += howl
  // magic-item__virtue-of-the-impetuous-knight.md: the model and its unit +D3 to the Charge roll
  const knight = [u, ...(u.joined || [])].some(x => itemFlag(x, 'impetuousKnight', { personal: true })) ? Math.ceil(rollDice(game.rng, 1)[0] / 2) : 0
  extra += knight
  // per-army extra charge distance through the registry (e.g. WAP Empire p.5 Knights Panther: an extra D3")
  const army = { d3: () => Math.ceil(rollDice(game.rng, 1)[0] / 2), dice: [...dice], kept, swift, rollDie: () => rollDice(game.rng, 1)[0] }
  const pan = armyHooks.chargeRange(game, u, army)
  // (an army rule that rolled charge dice again leaves the new ones here: they are the roll, also when the charge fails)
  if (army.rerolled) { dice.splice(0, dice.length, ...army.rerolled.dice); kept = army.rerolled.kept }
  extra += pan
  // tow: special-rules__first-to-the-fray.md: the Doomseeker +D3 (dwarfs.js)
  const fray = firstToTheFray(u) || (u.items || []).includes('battle-hunger') ? Math.ceil(rollDice(game.rng, 1)[0] / 2) : 0
  extra += fray
  // (special-rules__daemon-of-excess.md: +1 to the Charge roll — daemons.js)
  const excess = slaaneshSpeed(u) ? 1 : 0
  return { dice, kept, swiftstride: swift, extra: extra + excess, result: kept + extra + excess, swift: !!ere || !!banner || !!howl || !!knight || !!fray || !!pan, pan, ere, banner, howl, knight, fray, panther }
}

// (magic-item__war-cry-banner.md: its unit's maximum possible charge range is 3" more)
// (a flier charges through the air with its Fly move, with Swiftstride: WAP Rulebook p.42)
// (special-rules__daemon-of-excess.md: +1" to its maximum charge range)
export const maxChargeRange = (u, game = null) => Math.max(movementOf(u), flyMovement(u)) + 6 + (slaaneshSpeed(u) ? 1 : 0) + (hasRule(u, 'Swiftstride') || flyMovement(u) > 0 ? 6 : 0) + (firstToTheFray(u) ? 3 : 0) + ((u.items || []).includes('battle-hunger') ? 2 : 0) + (game && inAura(game, 'ereWeGo', u) ? 3 : 0) + (itemFlag(u, 'waaaghBanner') ? 3 : 0) + (u.status.battleHowl ? 3 : 0) + ([u, ...(u.joined || [])].some(x => itemFlag(x, 'impetuousKnight', { personal: true })) ? 3 : 0)

// Resolve one declared charge. `react` is the target's reaction, already declared.
export function resolveCharge (game, u) {
  const from = { pos: { ...u.pos }, facing: u.facing }
  try { return resolveChargeInner(game, u) } finally { sweptThroughFanatics(game, u, from); sweptThroughVortices(game, u, from); syncJoined(game) }
}
function resolveChargeInner (game, u) {
  const decl = u.status.declaredCharge
  if (!decl) return { result: 'failed' } // (it panicked at the Stand & Shoot and fled: shooting.js)
  const t = game.units.find(x => x.id === decl.target)
  const target0 = game.units.find(x => x.id === decl.target)
  recheckArc(game, u, decl, target0)
  // WAP Rulebook p.42 (Fly): a unit of flyers may charge on the ground with its Movement or fly over units and terrain
  // (given Line of Sight); here it flies whenever its Fly move is the greater, or the ground route is impassable
  const ground = target0 ? chargePathTerrain(game, u, contactPlacement(u, target0, decl.arc)) : { difficult: false, impassable: false }
  // WAP Rulebook p.76 (Marshland and Movement): a unit at least partly in marshland starts with -1 to its Movement value.
  // Only where the charger stands counts; crossing terrain on the way costs a Dangerous Terrain test (p.73), not distance.
  const startsSlowed = inDifficult(game, u) && !hasRule(u, 'Move Through Cover')
  const groundM = startsSlowed ? Math.max(1, movementOf(u) - 1) : movementOf(u)
  const flies = flyMovement(u) > 0 && (flyMovement(u) >= groundM || ground.impassable)
  const pathT = flies ? { difficult: false, impassable: false } : ground
  const difficult = startsSlowed && !flies
  const M = flies ? flyMovement(u) : groundM
  if (flies) say(game, '', `${u.name} charges through the air (Fly ${flyMovement(u)}).`)
  const roll = chargeRoll(game, u, { difficult, flying: flies })
  // tow: special-rules__temperamental.md: a natural 1 on a Steam Tank's Charge roll — Bang! or Phweee! (its
  // player chose beforehand, ui/phases.js: status.temperChoice); halted, it does not move: a failed charge
  if (temperamental(game, u, roll.dice.filter(d => d === 1).length, u.status.temperChoice || 'bang')) {
    say(game, 'bad', `${u.name} halts: its charge fails where it stands.`)
    u.status.chargeFailed = true
    u.status.moved = true
    return { result: 'failed' }
  }
  if (u.status.removed || isDead(u)) return { result: 'failed' }
  let range = M + roll.result
  // WAP Rulebook p.12: a failed charge moves the highest score rolled (not the bonuses; Swiftstride: the kept dice)
  const failMove = roll.swiftstride ? roll.kept : Math.max(...roll.dice)
  let rollText = `${difficult ? 'Starting in marshland (-1 Movement, WAP p.76): ' : ''}Charge roll ${roll.dice.join(', ')}${roll.panther ? ` (Knights Panther, ${roll.panther})` : ''}, keep the highest ${roll.kept}${roll.swift ? `, +${roll.extra} (${[roll.ere && "'Ere We Go!", roll.banner && 'War Cry! Banner D3', roll.howl && 'Battle Howl D3', roll.knight && 'Impetuous Knight D3', roll.pan && 'Knights Panther D3 (WAP Empire p.5)', roll.fray && ((u.items || []).includes('battle-hunger') ? 'Battle Hunger D3' : 'First to the Fray D3')].filter(Boolean).join(', ')})` : ''}; charge range ${M}+${roll.result} = ${range}"`
  if (!t || isDead(t) || t.status.removed) {
    say(game, 'roll', `${u.name}: its target is gone. ${rollText}.`)
    u.status.moved = true
    return { result: 'gone' }
  }
  // WAP Rulebook p.79 (Assaulting a Building): a charge on a garrison is measured to the building
  if (t.status.garrison) return assaultCharge(game, u, t, { M, roll, failMove, rollText })
  // WAP Rulebook p.15 (Charging a Fleeing Enemy): a charger that reaches a fleeing unit runs it down. The
  // fleeing unit takes 2 Wounds, no saves of any kind, per point of the charging unit's Unit Strength. If any
  // models survive, the charger stops 1" behind the remains. The charger then tests Leadership to reform.
  // Out of reach it is an ordinary failed charge (p.12): it moves the highest die rolled towards the target.
  if (t.status.fleeing) {
    const need = distanceBetween(u, t)
    if (range >= need) {
      const wounds = 2 * unitStrength(u)
      say(game, 'roll', `${u.name} chases ${t.name}: ${rollText}, needs ${need.toFixed(1)}" — CAUGHT. ${t.name} takes ${wounds} wounds (2 x Unit Strength ${unitStrength(u)}), no saves.`)
      applyWounds(game, t, wounds, 'run down')
      if (!t.status.removed && !isDead(t)) {
        moveToward(game, u, centre(t), Math.max(0, need - 1))
        say(game, '', `${t.name} survives as a remnant; ${u.name} stops 1" behind it.`)
      } else {
        const place = contactPlacement(u, t, zoneOf(t, u).arc)
        const was = { pos: u.pos, facing: u.facing }
        Object.assign(u, place)
        if (overlapsOthers(game, u, [t])) Object.assign(u, was)
      }
      u.status.charged = true
      u.status.moved = true
      const lt = leadershipTest(game, u, { label: `${u.name} — Leadership test to reform after running down ${t.name}` })
      say(game, 'roll', lt.text + (lt.passed ? ' (it may make a reform manoeuvre)' : ', it may not reform.'))
      return { result: 'ranDown', wounds }
    }
    say(game, 'roll', `${u.name} chases ${t.name}: ${rollText}, needs ${need.toFixed(1)}" — FAILED CHARGE, the enemy got away; ${u.name} moves ${roll.result}" towards it.`)
    moveToward(game, u, centre(t), failMove)
    u.status.chargeFailed = true
    u.status.moved = true
    return { result: 'escaped' }
  }
  // tow: the-movement-phase__who-can-charge.md: a Marching Column can declare a charge but cannot make the charge move
  if (isMarchingColumn(u)) {
    say(game, 'bad', `${u.name} is in Marching Column (deeper than it is wide): it declared the charge but cannot make the charge move.`)
    u.status.chargeFailed = true
    u.status.moved = true
    return { result: 'column' }
  }
  const { place, needed } = chargeDistance(u, t, decl.arc)
  // tow: special-rules__warband.md: a Warband may re-roll its Charge roll (done when it falls short)
  // magic-item__rampaging-banner.md: may re-roll its Charge roll (done when it falls short)
  const rerollWhy = (u.options || []).includes('Blessed Spawning of Sunserpent') ? 'the Blessed Spawning of Sunserpent' : hasRule(u, 'Warband') ? 'the Warband' : itemFlag(u, 'rerollCharge') ? itemName(itemWith(u, 'rerollCharge')) : idolNear(game, u) ? 'the Great Idol' : armyHooks.chargeReroll(game, u, {}) ? 'an army rule' : null // (the Rampaging Banner, a Belligerent Charger)
  if (range + 1e-6 < needed && rerollWhy && !roll.rerolled) {
    const again = chargeRoll(game, u, { difficult })
    say(game, 'roll', `${u.name}: ${rollText} — short of the ${needed.toFixed(1)}" needed; ${rerollWhy} re-rolls its Charge roll: ${again.dice.join(', ')}${again.swift ? ` +${again.extra}` : ''}.`)
    roll.rerolled = true
    Object.assign(roll, again)
    range = M + roll.result
    rollText = `re-rolled Charge roll, keep ${roll.kept}${roll.swift ? ` +${roll.extra}` : ''}; charge range ${M}+${roll.result} = ${range}"`
  }
  if (range + 1e-6 < needed) {
    say(game, 'roll', `${u.name} charges ${t.name}: ${rollText}, needs ${needed.toFixed(1)}" — FAILED CHARGE. It moves ${failMove}" towards the enemy.`)
    moveToward(game, u, centre(t), failMove)
    u.status.chargeFailed = true
    u.status.moved = true
    return { result: 'failed' }
  }
  const was = { pos: u.pos, facing: u.facing }
  Object.assign(u, place)
  // impassable terrain in the way of the charge: it cannot get round (impassable-terrain.md)
  if (pathT.impassable || overlapsOthers(game, u, [t, ...alsoUnits(game, decl)])) {
    // no room flush against the target: stop 1" short in the line of the charge (a disordered charge, roughly)
    Object.assign(u, was)
    say(game, 'roll', `${u.name} charges ${t.name}: ${rollText}, needs ${needed.toFixed(1)}" — in range, but another unit is in the way where it would align. The charge is halted.`)
    moveToward(game, u, centre(t), Math.max(0, distanceBetween(u, t) - 1))
    u.status.moved = true
    return { result: 'blocked' }
  }
  say(game, 'roll', `${u.name} charges ${t.name}: ${rollText}, needs ${needed.toFixed(1)}" — CONTACT, into its ${decl.arc}.`)
  // battlefield-terrain__dangerous-terrain.md: tests for each dangerous feature on the way
  for (const f of pathT.dangerous || []) if (!u.status.removed) dangerousTerrainTests(game, u, f, [was, ...Array.from({ length: 8 }, (_, i) => ({ pos: { x: was.pos.x + (u.pos.x - was.pos.x) * (i + 1) / 8, y: was.pos.y + (u.pos.y - was.pos.y) * (i + 1) / 8 }, facing: u.facing }))])
  if (u.status.removed || isDead(u)) return { result: 'failed' }
  u.status.charged = true
  u.status.moved = true
  u.status.chargeDistance = needed
  u.status.chargedUnit = t.id // WAP Rulebook p.57: lances and spears only count against the unit charged
  chargedInto(game, u, t, decl.arc) // (the Shield of Aeons, stakes, traps: gearMore.js)
  spellCharged(game, u, t)
  spellMoved(game, u)
  if (u.status.removed || isDead(u)) return { result: 'failed' } // (slain by them: it joins no combat)
  t.status.wasCharged = `${game.round}:${game.active}`
  if (t.status.assaulting) abandonAssault(game, t) // WAP Rulebook p.79: a unit assaulting a building that is charged abandons the assault
  // tow: spell__earthen-ramparts.md + battlefield-terrain__defended-low-linear-obstacles.md: a disordered charge
  // tow: special-rules__entrenchment.md: an Entrenched unit defends a low linear obstacle — a disordered charge (dwarfs.js)
  // tow: magic-item__rune-of-confusion.md: a charge into its front makes a disordered charge
  if (decl.arc === 'front' && itemFlag(t, 'confusion')) { u.status.disordered = true; say(game, '', `${t.name}'s Rune of Confusion: ${u.name}'s charge into its front is disordered.`) }
  // tow: magic-item__master-rune-of-hesitation.md: a unit charging its front does not count as having charged
  u.status.hesitated = decl.arc === 'front' && !!itemFlag(t, 'hesitation')
  if (u.status.hesitated) say(game, '', `${t.name}'s Master Rune of Hesitation: ${u.name} does not count as having charged.`)
  if (t.status.entrenched && !t.status.ramparts) { u.status.disordered = true; say(game, '', `${t.name} is Entrenched: ${u.name}'s charge is disordered (no Initiative bonus).`) }
  // WAP Rulebook p.76 (Obstacles and Close Combat): charging a unit touching an obstacle loses all charging bonuses
  { const ob = defendedObstacle(game, t); u.status.obstacleCharge = ob ? ob.id : null; if (ob) say(game, '', `${t.name} defends ${ob.id}: ${u.name} loses its charging bonuses and strikes at -1 To Hit.`) }
  // WAP Rulebook p.77 (Blazing Barricade): completing a charge on a defended one is one Strength 4 hit on each charging model touching it
  { const ob = defendedObstacle(game, t); if (ob?.feature === 'blazing-barricade' && !isDead(u)) blazingBarricadeHits(game, u, Math.min(u.files || 1, u.models.filter(m => m.wounds > 0).length)) }
  if (t.status.ramparts) { u.status.disordered = true; say(game, '', `${t.name} stands behind Earthen Ramparts: ${u.name}'s charge is disordered (no Initiative bonus).`) }
  // tow: special-rules__dance-of-death.md (darkelves.js)
  danceOfDeath(game, u, t)
  // tow: special-rules__first-charge.md: the first successful charge of the game disrupts the target
  if (hasRule(u, 'First Charge') && !u.status.firstChargeUsed) {
    u.status.firstChargeUsed = true
    // (special-rules__phalanx.md: a Phalanx charged by it is not Disrupted)
    if (isPhalanx(t)) say(game, '', `${t.name} is a Phalanx: ${u.name}'s First Charge does not Disrupt it.`)
    else { t.status.disruptedUntilEndOfCombat = true; say(game, '', `${u.name}'s First Charge: ${t.name} is Disrupted until the end of this Combat phase.`) }
  }
  // tow: special-rules__the-lance-in-combat.md (Blunting the Lance): a Lance that makes a disordered charge, or that is
  // charged and does not Counter Charge, is blunted — it reforms into Close Order, as wide as its complete ranks
  if (u.formation === 'lance' && u.status.disordered) bluntLance(game, u)
  // (special-rules__lance-formations-and-skirmishers.md: Skirmishers cannot blunt a Lance)
  if (t.formation === 'lance' && t.status.reaction !== 'counter' && u.formation !== 'skirmish') bluntLance(game, t)
  // tow: unusual-formations__formed-units-charging-skirmishers.md: the charger does not align; the Skirmishers form
  // up against its fighting rank (no model moving further than its Movement; those that cannot reach form up behind)
  if (t.formation === 'skirmish' && u.formation !== 'skirmish' && formUpAgainst(game, t, u)) {
    // (forming up is not a charge reaction: others charging them keep the side they declared)
    for (const o of game.units) if (o !== u && o.status.declaredCharge?.target === t.id) o.status.declaredCharge.targetAt = standingAt(t)
    engage(game, u, t, 'front'); snared(game, u, t); return { result: 'contact' }
  }
  // WAP Rulebook p.25 (Aligning to the Enemy): a charged unit under Unit Strength 5 hit by one of Unit Strength 10 or more
  // aligns to the charger, rather than the charger aligning to it
  if (unitStrength(t) < 5 && unitStrength(u) >= 10 && !t.status.engaged) alignSmallTarget(game, u, t)
  engage(game, u, t, decl.arc)
  // (p.23: the other units it had to charge are in the combat too, on the side it touches them)
  for (const o of alsoUnits(game, decl)) { if (!o.status.removed && !isDead(o)) { o.status.wasCharged = `${game.round}:${game.active}`; engage(game, u, o, zoneOf(o, u).arc) } }
  snared(game, u, t)
  return { result: 'contact' }
}

// The small unit `t` turns to face the big charger `u`: its front edge against the charger's front, centred on it. Left as
// it was when there is no room.
function alignSmallTarget (game, u, t) {
  const was = { pos: t.pos, facing: t.facing }
  t.facing = normAngle(u.facing + Math.PI)
  t.pos = { ...u.pos }
  if (onImpassable(game, t) || overlapsOthers(game, t, [u]) || !onTheTableC(t)) { Object.assign(t, was); return }
  say(game, '', `${t.name} (Unit Strength ${unitStrength(t)}) turns to face ${u.name} (Unit Strength ${unitStrength(u)}) — the smaller unit aligns to the larger (WAP Rulebook p.25).`)
  for (const o of game.units) if (o !== u && o.status.declaredCharge?.target === t.id) o.status.declaredCharge.targetAt = standingAt(t)
}

const alsoUnits = (game, decl) => (decl.also || []).map(id => game.units.find(x => x.id === id)).filter(o => o && !o.status.removed && !o.status.fleeing)

export function engage (game, a, b, arcOnB) {
  // WAP Rulebook p.29: a unit not yet in combat starts a new one, so its first round is still to come
  if (!a.status.engaged) a.status.roundsInCombat = 0
  if (!b.status.engaged) b.status.roundsInCombat = 0
  a.status.engaged = true
  b.status.engaged = true
  a.engagedWith = a.engagedWith || {}
  b.engagedWith = b.engagedWith || {}
  a.engagedWith[b.id] = 'front'
  b.engagedWith[a.id] = arcOnB
}

export { disengageAll }

function overlapsOthers (game, u, except = []) {
  const mine = corners(u)
  if (onImpassable(game, u)) return true
  return solid(game).some(o => o !== u && !except.includes(o) && polysOverlap(mine, corners(o), 0.02))
}

// The Skirmishers `t` form up facing the charger `u`, their front rank against its front edge, as wide as fits
// (the rest behind). Returns false, changing nothing, when they cannot (no room, or too far for their Movement).
function formUpAgainst (game, t, u) {
  const was = { pos: t.pos, facing: t.facing, files: t.files }
  const c0 = centre(t)
  const fit = Math.max(1, Math.floor((width(u) + 1e-6) / t.base.w))
  t.files = Math.max(1, Math.min(modelCount(t), fit))
  t.facing = normAngle(u.facing + Math.PI)
  t.pos = { ...u.pos }
  // (judged from the unit's centre: no model may go further than its Movement, roughly)
  const far = dist(c0, centre(t)) > movementOf(t) + Math.max(width(t), depth(t)) / 2
  if (far || onImpassable(game, t) || overlapsOthers(game, t, [u]) || !onTheTableC(t)) { Object.assign(t, was); return false }
  say(game, '', `${t.name} (Skirmishers) form up against ${u.name}'s fighting rank, ${t.files} wide.`)
  return true
}
const onTheTableC = t => corners(t).every(p => p.x >= -1e-6 && p.y >= -1e-6 && p.x <= TABLE.w + 1e-6 && p.y <= TABLE.h + 1e-6)

export function bluntLance (game, u) {
  if (u.formation !== 'lance') return
  const complete = lanceRows(modelCount(u)).filter((k, i) => k === i + 1).length
  u.formation = 'close'
  u.files = Math.max(1, complete)
  say(game, 'bad', `${u.name}'s Lance is BLUNTED: it reforms into Close Order, ${u.files} wide.`)
}

// Move straight towards a point, stopping short of anything in the way and 1" from enemies.
function moveToward (game, u, to, d) {
  const c = centre(u)
  const ang = angleOf(sub(to, c))
  const was0 = { pos: u.pos, facing: u.facing }
  u.facing = ang
  u.pos = add(c, mul(dirOf(ang), depth(u) / 2))
  // no room to turn towards it (rocks, another unit): it stays where it is
  if (overlapsOthers(game, u)) { Object.assign(u, was0); return }
  const step = 0.1
  for (let gone = 0; gone + step <= d + 1e-9; gone += step) {
    const was = { ...u.pos }
    u.pos = add(u.pos, mul(dirOf(ang), step))
    const tooClose = solid(game).some(o => o.side !== u.side && o !== u && distanceBetween(u, o) < 1)
    if (tooClose || overlapsOthers(game, u)) { u.pos = was; break } // overlapsOthers includes rocks
  }
}

export function destroy (game, u, how) { removeUnit(game, u, how) }

// ---- fleeing ----

// Pivot about the centre to face directly away from `from` (a unit), then flee 2D6.
// WAP Rulebook p.10: a Flee reaction turns the unit about its centre to face directly away from the charger's
// centre (free), then flees 2D6". keepHighest: earlier-edition Fall Back in Good Order (not a WAP rule).
// WAP Rulebook p.43-44 (Fast Cavalry, Feigned Flight) and p.50 (Skirmishers, Feigned Flight): a Fast Cavalry or Skirmisher
// unit that flees as a charge reaction (`reaction`) causes no Panic in friends it flees through and may re-roll a failed
// rally test. Models with Fly cannot use it (p.42, p.50).
export const feignedFlightFor = u => (hasRule(u, 'Fast Cavalry') || u.formation === 'skirmish') && !hasRule(u, 'Fly')
export function fleeFrom (game, u, from, { label = 'flees', keepHighest = false, noSwift = false, reaction = false } = {}) {
  // (a War Elephant that fails a Panic or Break test stampedes off in a random direction, WAP Kingdoms of Ind p.25)
  if (isStampeder(u) && !reaction && !keepHighest) { disengageAll(game, u); u.status.fledTurn = u.status.fledTurn || `${game.round}:${game.active}`; stampedeRun(game, u); return }
  if (u.status.fledThisPhase) {
    say(game, '', `${u.name} has already fled this phase; it flees 0".`)
    u.status.fleeing = true
    u.status.fledTurn = u.status.fledTurn || `${game.round}:${game.active}`
    return
  }
  const c = centre(u)
  const away = angleOf(sub(c, centre(from)))
  u.facing = away
  u.pos = add(c, mul(dirOf(away), depth(u) / 2))
  u.status.fledFrom = from.id
  return fleeMove(game, u, { label, keepHighest, noSwift, feigned: reaction && feignedFlightFor(u) })
}

export function fleeMove (game, u, opts = {}) {
  const from = { pos: { ...u.pos }, facing: u.facing }
  u._track = [{ pos: { ...u.pos }, facing: u.facing }]
  try { return fleeMoveInner(game, u, opts) } finally {
    const tr = u._track; u._track = null
    sweptThroughFanatics(game, u, from, tr); sweptThroughVortices(game, u, from, tr)
    // battlefield-terrain__dangerous-terrain.md: a flee through dangerous terrain tests too
    if (!u.status.removed && u.placed && tr?.length) { const seen = new Set(); for (const sn of tr) { const w = { pos: u.pos, facing: u.facing }; u.pos = sn.pos; u.facing = sn.facing; for (const f of dangerousHere(game, u)) seen.add(f); u.pos = w.pos; u.facing = w.facing } for (const f of seen) if (!u.status.removed) dangerousTerrainTests(game, u, f, tr) }
    syncJoined(game)
  }
}
function fleeMoveInner (game, u, { label = 'flees', dice = 2, keepHighest = false, noSwift = false, feigned = false } = {}) {
  // WAP Rulebook p.83 / p.44: Swiftstride flee roll is 3D6 drop lowest (Move 7+) or 2D6; not when it fires & flees.
  // The dice are rolled once; any re-roll rule below applies to the dice actually used.
  const swiftFlee = hasRule(u, 'Swiftstride') && !noSwift
  const swiftFast = swiftFlee && movementOf(u) >= 7
  const r = rollDice(game.rng, swiftFlee ? (swiftFast ? 3 : 2) : dice)
  // magic-item__da-banner-of-da-nomadz.md: natural 1s on the Flee roll re-rolled
  if ((itemFlag(u, 'nomadz') || hasRule(u, 'Finest Warhorses')) && r.includes(1)) { const again = rollDice(game.rng, r.filter(x => x === 1).length); let j = 0; for (let i = 0; i < r.length; i++) if (r[i] === 1) r[i] = again[j++]; say(game, 'roll', `${u.name}: natural 1s on its Flee roll re-rolled (${hasRule(u, 'Finest Warhorses') ? 'Finest Warhorses' : 'Da Banner of Da Nomadz'}): ${again.join(', ')}.`) }
  // tow: special-rules__blessings-of-the-lady.md: a unit that flees (not one falling back in good order) loses the Blessing
  if (!keepHighest) { loseBlessing(game, u, 'flees'); for (const c of (u.joined || [])) loseBlessing(game, c, 'flees with its unit') }
  let d = swiftFlee ? [...r].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) : keepHighest ? Math.max(...r) : r.reduce((a, b) => a + b, 0)
  if (resolute(u, d) !== d) { d = resolute(u, d); r.push('(Resolute -1)') }
  // tow: special-rules__scurry-away.md: +1 (ratmen.js)
  if (scurries(u)) { d += 1; r.push('(Scurry Away +1)') }
  { const af = armyHooks.flee(game, u, { from: u.status.fledFrom }); if (af) { d += af; r.push(`(army rule ${af > 0 ? '+' : ''}${af})`) } } // per-army flee modifier (registry)
  u.status.feigned = feigned
  if (feigned) say(game, '', `${u.name}: Feigned Flight (WAP Rulebook p.44): no Panic for friends it flees through; it may re-roll a failed rally test.`)
  u.status.fleeing = true
  u.status.fledTurn = `${game.round}:${game.active}` // WAP Rulebook p.16: a unit that started to flee this turn cannot rally
  u.status.fledThisPhase = true
  u.status.fleeRoll = d // WAP Rulebook p.35: a pursuer that rolls equal or higher catches it
  u.status.entrenched = false
  disengageAll(game, u)
  const throughEnemies = new Set()
  const throughFriends = new Set()
  const perilModels = new Set()
  const f = { ...dirOf(u.facing) }
  const step = 0.1
  let gone = 0
  for (; gone + step <= d + 1e-9; gone += step) {
    u.pos = add(u.pos, mul(f, step))
    if (u._track) u._track.push({ pos: { ...u.pos }, facing: u.facing })
    // tow: movement-in-detail__fleeing-through-terrain.md: meeting impassable terrain, it pivots
    // about its centre to go round it by the shortest way
    if (onImpassable(game, u)) {
      u.pos = add(u.pos, mul(f, -step))
      const c = centre(u)
      let turned = false
      for (const da of [0.26, -0.26, 0.52, -0.52, 0.79, -0.79, 1.05, -1.05, 1.31, -1.31, 1.57, -1.57]) {
        u.facing = normAngle(u.facing + da)
        u.pos = add(c, mul(dirOf(u.facing), depth(u) / 2))
        const nf = dirOf(u.facing)
        u.pos = add(u.pos, mul(nf, step))
        if (!onImpassable(game, u)) { f.x = nf.x; f.y = nf.y; turned = true; break }
        u.pos = add(u.pos, mul(nf, -step))
        u.facing = normAngle(u.facing - da)
        u.pos = add(c, mul(dirOf(u.facing), depth(u) / 2))
      }
      if (!turned) break
    }
    if (!corners(u).every(p => p.x > 0 && p.x < TABLE.w && p.y > 0 && p.y < TABLE.h)) {
      say(game, 'roll', `${u.name} ${label}: Flee roll ${r.join('+')}=${d}" — it runs off the table.`)
      destroy(game, u, 'fled off the table')
      return { d, off: true }
    }
    for (const o of solid(game)) {
      // (a friendly unit fled through tests for Panic once the move is over: the-psychology-of-war__common-causes-of-panic.md)
      if (o.side === u.side && o !== u && polysOverlap(corners(u), corners(o), 0.02)) throughFriends.add(o)
      if (o.side === u.side || o === u || !polysOverlap(corners(u), corners(o), 0.02)) continue
      throughEnemies.add(o)
      // which of its models passed through: their own squares over the enemy's footprint
      for (const sl of modelSlots(u)) if (polysOverlap(slotSquare(u, sl.at), corners(o), 0.02)) perilModels.add(sl.model)
    }
  }
  // ending on top of a unit: carry on until clear (and 1" past an enemy)
  let extra = 0
  while ((onImpassable(game, u) || solid(game).some(o => o !== u && (polysOverlap(corners(u), corners(o), 0.02) || (o.side !== u.side && distanceBetween(u, o) < 1)))) && extra < 30) {
    u.pos = add(u.pos, mul(f, step)); extra += step
    if (!corners(u).every(p => p.x > 0 && p.x < TABLE.w && p.y > 0 && p.y < TABLE.h)) {
      say(game, 'roll', `${u.name} ${label}: Flee roll ${r.join('+')}=${d}" — it cannot stop on the units in its path and runs off the table.`)
      destroy(game, u, 'fled off the table')
      return { d, off: true }
    }
  }
  say(game, 'roll', `${u.name} ${label}: Flee roll ${r.join('+')}=${d}"${extra ? ` (and ${extra.toFixed(1)}" more to get clear of the units in its path)` : ''}.`)
  // WAP Rulebook p.16 (Move Fleeing Units): a unit that flees through a non-fleeing enemy unit takes one automatic
  // Wound per point of that enemy's Unit Strength, no saves of any kind.
  const hitBy = [...throughEnemies].filter(o => !o.status.fleeing)
  if (hitBy.length) {
    const lost = hitBy.reduce((a, o) => a + unitStrength(o), 0)
    say(game, 'roll', `${u.name} fled through ${hitBy.map(o => `${o.name} (Unit Strength ${unitStrength(o)})`).join(', ')}: ${lost} automatic wound${lost === 1 ? '' : 's'}, no saves.`)
    applyWounds(game, u, lost, 'fled through enemies')
  }
  // Fled Through: only fleeing friends of Unit Strength 10 or more cause the test. WAP Rulebook p.41.
  if (!feigned && unitStrength(u) >= 10) for (const f of throughFriends) panicFromFriend(game, f, u, `${u.name} ${label.includes('falls back') ? 'fell back' : 'fled'} through it`)
  return { d }
}

// Which enemy to flee from when charged by several: the highest Unit Strength.
// tow: movement-in-detail__the-greater-the-danger.md
export function greatestDanger (game, list) {
  let best = null
  for (const o of list) {
    if (!best || unitStrength(o) > unitStrength(best) || (unitStrength(o) === unitStrength(best) && game.rng() < 0.5)) best = o
  }
  return best
}

export function sum2d6 (game) { return sumDice(game.rng, 2) }
export const dummyDist = dist

// magic-item__da-thinkin-orcs-at.md: the wearer, and any unit it has joined, is not Impetuous
const notImpetuous = u => [u, ...(u.joined || [])].some(x => !x.status.removed && itemFlag(x, 'notImpetuous', { personal: true }))

// tow: special-rules__impetuous.md: an Impetuous unit able to declare a charge tests Leadership
// (without its Warband bonus); failed, it must declare a charge.
// tow: special-rules__quell-impetuosity.md: within 6" of a friendly unit with Quell
// Impetuosity, it may re-roll that test.
export function impetuousTests (game) {
  const must = []
  // tow: special-rules__frenzy.md: a unit with a Frenzied model that can declare a charge must
  for (const u of onTable(game).filter(x => x.side === game.active && (hasRule(x, 'Frenzy') || itemFlag(x, 'berserkRage', { personal: true })))) {
    const targets = onTable(game).filter(t => t.side !== u.side && canDeclareCharge(game, u, t).ok)
    // WAP Rulebook p.75 (Berserk Rage): it must declare a charge unless it passes a Leadership test
    if (targets.length) {
      const lt = leadershipTest(game, u, { label: `${u.name} — Frenzy test`, noWarband: true })
      say(game, 'roll', lt.text)
      if (!lt.passed) { say(game, '', `${u.name} is Frenzied: it must declare a charge on the nearest viable enemy.`); must.push({ unit: u, targets }) }
    }
  }
  // a unit within 12" of an enemy Phantasmagoria is Impetuous too (spell__phantasmagoria.md)
  for (const u of onTable(game).filter(x => x.side === game.active && (hasRule(x, 'Impetuous') || nearAura(game, 'phantasmagoria', x, 12)) && !hasRule(x, 'Frenzy') && !notImpetuous(x))) {
    const targets = onTable(game).filter(t => t.side !== u.side && canDeclareCharge(game, u, t).ok)
    if (!targets.length) continue
    const quell = onTable(game).some(o => o.side === u.side && o !== u && hasRule(o, 'Quell Impetuosity') && distanceBetween(o, u) <= 6)
    const lt = leadershipTest(game, u, { label: `${u.name} — Impetuous test`, noWarband: true, reroll: quell ? 'Quell Impetuosity' : null })
    say(game, 'roll', lt.text)
    if (!lt.passed) must.push({ unit: u, targets })
  }
  return must
}

function slotSquare (u, at) {
  const f = dirOf(u.facing); const r = rightOf(u.facing)
  const hw = u.base.w / 2; const hd = u.base.d / 2
  return [add(add(at, mul(r, -hw)), mul(f, hd)), add(add(at, mul(r, hw)), mul(f, hd)), add(add(at, mul(r, hw)), mul(f, -hd)), add(add(at, mul(r, -hw)), mul(f, -hd))]
}

// Is there any enemy this unit could declare a charge against now?
export function anyChargeTarget (game, u) {
  return onTable(game).some(t => t.side !== u.side && canDeclareCharge(game, u, t).ok)
}

// The Counter Charge move: pivot about the centre to face the charger's centre, then D3+1"
// straight at it (stopping short of contact); both units count as having charged this turn.
export function counterCharge (game, t, charger) {
  t.status.counterCharged = true
  const c = centre(t)
  // (where it stood, saved BEFORE it turns: a pivot that would put it on impassable terrain is undone whole, facing
  // included — saving after the turn left a unit turned on the spot and standing on rocks, seed 30 of the thirty
  // automatic battles, 2026-11-04)
  const was0 = { pos: t.pos, facing: t.facing }
  t.facing = angleOf(sub(centre(charger), c))
  t.pos = add(c, mul(dirOf(t.facing), depth(t) / 2))
  const pivoted = !onImpassable(game, t)
  if (!pivoted) { Object.assign(t, was0); say(game, '', `${t.name} cannot pivot to face ${charger.name}: impassable terrain is in the way. It stays where it is.`) }
  const r = rollDice(game.rng, 1)[0]
  const d = Math.ceil(r / 2) + 1
  let gone = 0
  // (it moves only once it has pivoted to face the charger: "After pivoting, the unit moves D3+1" directly towards the
  // enemy unit" — special-rules__counter-charge.md, Rulebook p.167; the dice is still rolled, so the seed's later rolls
  // do not shift)
  for (; pivoted && gone + 0.1 <= d; gone += 0.1) {
    const was = t.pos
    t.pos = add(t.pos, mul(dirOf(t.facing), 0.1))
    if (onImpassable(game, t) || solid(game).some(o => o !== t && polysOverlap(corners(t), corners(o), 0.02))) { t.pos = was; break }
  }
  t.status.charged = true
  t.status.chargeDistance = gone
  t.status.chargedUnit = charger.id
  if (pivoted) say(game, 'roll', `${t.name} COUNTER CHARGES: D3+1 = ${Math.ceil(r / 2)}+1 = ${d}" towards ${charger.name} (moved ${gone.toFixed(1)}"). Both count as having charged.`)
  else say(game, 'roll', `${t.name} counter charges without moving (it could not pivot). Both count as having charged.`)
  syncJoined(game)
}

// tow: the-strategy-phase__rallied-units.md: upon rallying a unit may immediately make a free
// reform — used here, when a unit rallies at the end of a Fall Back in Good Order, to turn it about
// its centre to face the enemy it fell back from (keeping its frontage).
export function reformToFace (game, u, enemy) {
  if (!enemy || enemy.status?.removed) return
  const c = centre(u)
  const was = { pos: u.pos, facing: u.facing }
  u.facing = angleOf(sub(centre(enemy), c))
  u.pos = add(c, mul(dirOf(u.facing), depth(u) / 2))
  if (overlapsOthers(game, u) || !corners(u).every(p => p.x >= 0 && p.y >= 0 && p.x <= TABLE.w && p.y <= TABLE.h)) {
    Object.assign(u, was)
    say(game, '', `${u.name} rallies; there is no room to turn and face ${enemy.name}.`)
    return
  }
  say(game, '', `${u.name} rallies and makes a free reform to face ${enemy.name}.`)
  syncJoined(game)
}

// tow: special-rules__traps-and-snares.md — a charger ending its move in contact with Lesser Goblin Trappers tests Dangerous
// Terrain (here: one test for each of its models in the front rank, the models in contact — ogres.js)
function snared (game, u, t) {
  if (!traps(t) || u.status.removed) return
  const n = Math.min(modelCount(u), Math.max(1, u.files || 1))
  const dice = rollDice(game.rng, n)
  const ones = dice.filter(d => d === 1).length
  say(game, 'roll', `${u.name} charges into ${t.name}'s Traps & Snares: Dangerous Terrain tests [${dice.join(' ')}] — ${ones} model${ones === 1 ? '' : 's'} lose${ones === 1 ? 's' : ''} a Wound.`)
  if (ones) applyMultipleWounds(game, u, Array(ones).fill(1), 'Traps & Snares')
}
