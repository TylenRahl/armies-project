// Skaven war machines and weapon teams with their own misfire charts (WAP Skaven, sources/text/skaven.txt).
// Reached only through the army hook registry (skaven.js registers machineType / machineMisfire / machineFire).
// All dice through game.rng; every roll is said in the log. Distances in inches. Templates: small round 3" across, large 5"
// (WAP Rulebook p.8).
import { say, onTable, TABLE } from '../game.js'
import { d6, d3, rollDice, artilleryDie, scatterDie } from '../dice.js'
import { add, sub, mul, dist, pointInPoly, segDist } from '../geometry.js'
import { centre, modelSlots, isDead, arcOf } from '../units.js'
import { sightTo } from '../sight.js'
import { destroy } from '../charge.js'
import { applyWounds } from '../damage.js'
import { spellHits } from '../spells.js'
import { machineMisfire, autoHits, toHit, rangeTo, blast, nominate, slotSquare, squareHitBySegment, crewBS, WEAPON_TYPES } from '../warMachines.js'
import { afterShooting } from '../shooting.js'

const SMALL = 3; const LARGE = 5 // WAP Rulebook p.8: template diameters in inches
const dirAt = angle => { const r = (angle - 90) * Math.PI / 180; return { x: Math.cos(r), y: Math.sin(r) } }

// ---- the weapon profiles, as the book prints them ----
// WAP Skaven p.42 Plagueclaw Catapult: a stone thrower with the large round template, 12-48", S2, Ignores Armour Saves; any unit
// that takes one or more wounds takes a Panic test at once. Single Strength, so no centre-hole Multiple Wounds.
const PLAGUECLAW = { kind: 'stone', min: 12, range: 48, S: 2, holeS: 2, ap: 0, mw: null, template: LARGE, ignoresArmour: true, panicOnWound: true, misfireTable: 'skaven', chart: 'plagueclaw', page: 42 }
// WAP Skaven p.43 Warp Lightning Cannon: a cannon, 72", Strength = artillery dice, Lightning Attacks, Magical Attacks, Multiple Wounds (D6).
// The book prints no minimum range, so none is applied. Cannot fire grapeshot (its own kind, so grapeshot is never offered).
const WLC = { kind: 'lightning', min: 0, range: 72, S: 10, ap: 0, mw: 'D6', ignoresArmour: true, misfireTable: 'skaven', chart: 'wlc', fire: 'wlc', page: 43 }
// WAP Skaven p.44 Ratling Warpblaster: organ gun 15/30" (read as 30" maximum, like the Helblaster, WAP Empire p.42), S5, AP1,
// Magical Attacks, Rapid Fire up to 3 artillery dice.
const WARPBLASTER = { kind: 'organ', min: 0, range: 30, S: 5, ap: 1, mw: null, rapidFire: 3, misfireTable: 'skaven', chart: 'warpblaster', magical: true, page: 44 }
// WAP Skaven p.32 Ratling Gun: organ gun 12/24" (read as 24" maximum), S4, AP1, Magical Attacks, Rapid Fire, Ponderous.
const RATLING = { kind: 'organ', min: 0, range: 24, S: 4, ap: 1, mw: null, rapidFire: 3, misfireTable: 'skaven', chart: 'ratlinggun', magical: true, page: 32 }
// WAP Skaven p.31 Warpfire Thrower: a fire thrower, S4, AP1, Flaming, Magical, Multiple Wounds (D3).
const WARPFIRE = { kind: 'flame', min: 0, range: 0, S: 4, ap: 1, mw: 'D3', flaming: true, misfireTable: 'skaven', chart: 'warpfire', magical: true, page: 31 }
// WAP Skaven p.40 Brood Terror's warpfire thrower: S5, no AP, Flaming, Magical, Multiple Wounds (D3).
const BROOD = { ...WARPFIRE, S: 5, ap: 0, chart: 'brood', page: 40 }
Object.assign(WEAPON_TYPES, {})

// Which machine a Skaven unit is (the machineType hook). Text from the book's equipment line.
export function machineType (game, u) {
  const text = String(u.equipmentText || '')
  const id = u.entryId || ''
  if (/plagueclaw catapult is a stone thrower/i.test(text)) return [{ type: 'plagueclaw catapult', spec: PLAGUECLAW }]
  if (/warp lightning cannon is a cannon/i.test(text)) return [{ type: 'warp lightning cannon', spec: WLC }]
  if (id === 'ratling-warpblaster' || /ratling warpblaster/i.test(u.name || '')) return [{ type: 'ratling warpblaster', spec: WARPBLASTER }]
  if (/ratling gun is an organ gun/i.test(text)) return [{ type: 'ratling gun', spec: RATLING }]
  if (id === 'brood-terror') return [{ type: 'brood warpfire thrower', spec: BROOD }]
  if (/warpfire thrower is a fire thrower/i.test(text)) return [{ type: 'warpfire thrower', spec: WARPFIRE }]
  return []
}

// ---- helpers ----
// Models of unit o touched by a round template (centre `at`, radius r), and how many sit under the centre.
export function touched (o, at, r) {
  let hole = 0; let low = 0
  for (const sl of modelSlots(o)) {
    const sq = slotSquare(sl.at, o)
    const touch = pointInPoly(at, sq) || sq.some(p => dist(p, at) <= r) || sq.some((p, i) => segDist(sq[i], sq[(i + 1) % 4], at, at) <= r)
    if (!touch) continue
    if (pointInPoly(at, sq)) hole++; else low++
  }
  return { hole, low, n: hole + low }
}
// Every unit on the table touched by the template, except `except`.
const underTemplate = (game, at, r, except) => onTable(game).filter(o => o !== except).map(o => ({ o, ...touched(o, at, r) })).filter(x => x.n)

// Hit unit o with n hits at S, AP (positive as printed), through the engine's wound and save steps.
function hit (game, o, n, S, ap, opts = {}) {
  if (!n || isDead(o) || o.status.removed) return 0
  const r = spellHits(game, o, n, S, -ap, { label: opts.label || '', multipleWounds: opts.mw || null, flaming: !!opts.flaming, noArmour: !!opts.noArmour, template: !!opts.template })
  return r
}

// ---- Warpfire Thrower and Brood Terror (the engine's fire thrower template does the shot; this is the Misfire) ----
// WAP Skaven p.31 Warpfire Thrower Misfire chart. The "Whompfff" explosion: the large round template over the thrower, every model
// touched suffers a Hit from the warpfire thrower; the team is then removed.
function whompfff (game, u, w) {
  const at = centre(u)
  say(game, 'bad', `Whompfff: the large round template is placed over ${u.name}.`)
  game.lastShot = { kind: 'template', at, r: LARGE / 2 }
  for (const x of underTemplate(game, at, LARGE / 2, u)) hit(game, x.o, x.n, w.S, w.ap, { mw: w.mw, flaming: true, template: true, label: 'Whompfff: ' })
  say(game, 'bad', `${u.name} is removed from play as a casualty.`)
  destroy(game, u, 'misfire')
}
function warpfireChart (game, u, w, ctx) {
  const die = d6(game.rng)
  if (die <= 2) { say(game, 'bad', `MISFIRE! Warpfire Thrower Misfire chart: rolled ${die} - Whompfff.`); ctx.row = 'whompfff'; whompfff(game, u, w) } else if (die <= 4) {
    const sc = scatterDie(game.rng); const angle = sc.hit ? Math.floor(game.rng() * 360) : sc.angle
    const two = d6(game.rng) + d6(game.rng) // a Skaven team flees 2D6" (Scurry Away: WAP Skaven p.3)
    const to = add(u.pos, mul(dirAt(angle), two))
    say(game, 'bad', `MISFIRE! Warpfire Thrower Misfire chart: rolled ${die} - Fuel Leak. The team flees ${two}" towards ${angle} degrees, then explodes.`)
    u.pos = { x: Math.min(TABLE.w, Math.max(0, to.x)), y: Math.min(TABLE.h, Math.max(0, to.y)) }
    ctx.row = 'fuel leak'; whompfff(game, u, w)
  } else { say(game, 'bad', `MISFIRE! Warpfire Thrower Misfire chart: rolled ${die} - Pppphhtt. It may not fire this turn.`); ctx.row = 'pppphhtt' }
}
// WAP Skaven p.40 (Brood Terror): a misfire inflicts D6 automatic hits on the closest friendly unit in the front arc within 12";
// no such unit and it does not fire.
function broodMisfire (game, u, w, ctx) {
  const mine = onTable(game).filter(o => o !== u && o.side === u.side && arcOf(u, centre(o)) === 'front' && rangeTo(u, o) <= 12).sort((a, b) => rangeTo(u, a) - rangeTo(u, b))[0]
  ctx.row = 'brood misfire'
  if (!mine) { say(game, 'bad', `MISFIRE! ${u.name}'s warpfire thrower: no friendly unit within 12" in the front arc - it does not fire.`); return }
  const n = d6(game.rng)
  say(game, 'bad', `MISFIRE! ${u.name}'s warpfire thrower hits ${mine.name} with D6 = ${n} automatic hits.`)
  hit(game, mine, n, w.S, w.ap, { mw: w.mw, flaming: true, template: true, label: 'Brood warpfire: ' })
}

// ---- Plagueclaw (WAP Skaven p.42) ----
// 1-2 Twang: destroyed. 3-5 Suspiciously Off Target: the opposing player moves the template anywhere within 3D6" of the intended
// spot (the shot is then resolved); played here as the spot that does the opposing side the least harm. 6 Accident: no fire this turn.
export function offTargetPoint (game, u, aim, reach) {
  const foes = onTable(game).filter(o => o.side !== u.side); const mine = onTable(game).filter(o => o.side === u.side && o !== u)
  const score = p => foes.reduce((a, o) => a + touched(o, p, LARGE / 2).n, 0) * -1 + mine.reduce((a, o) => a + touched(o, p, LARGE / 2).n, 0)
  // the opponent's pick: least harm to themselves (their units are `foes` of the shooter), most to the shooter's own
  let best = aim; let bs = score(aim)
  for (let k = 0; k < 16; k++) for (let f = 0.25; f <= 1.001; f += 0.25) {
    const p = add(aim, mul(dirAt(k * 22.5), reach * f))
    if (p.x < 0 || p.y < 0 || p.x > TABLE.w || p.y > TABLE.h) continue
    const s = score(p); if (s < bs) { bs = s; best = p }
  }
  return best
}
function plagueclawChart (game, u, w, ctx) {
  const die = d6(game.rng)
  if (die <= 2) { say(game, 'bad', `MISFIRE! Plagueclaw Misfire chart: rolled ${die} - Twang. ${u.name} is destroyed.`); ctx.row = 'twang'; destroy(game, u, 'misfire') } else if (die <= 5) {
    const reach = d6(game.rng) + d6(game.rng) + d6(game.rng)
    say(game, 'bad', `MISFIRE! Plagueclaw Misfire chart: rolled ${die} - Suspiciously Off Target. The opposing player may reposition the template within 3D6 = ${reach}" of the target.`)
    ctx.row = 'off target'
    if (ctx.aim) { const at = offTargetPoint(game, u, ctx.aim, reach); say(game, 'roll', `The template is placed ${dist(at, ctx.aim).toFixed(1)}" from the intended spot.`); blast(game, u, at, w) }
  } else { say(game, 'bad', `MISFIRE! Plagueclaw Misfire chart: rolled ${die} - Accident. The Plagueclaw Catapult cannot fire this turn.`); ctx.row = 'accident' }
}

// ---- Warp Lightning Cannon (WAP Skaven p.43) ----
// Misfire on the first artillery dice: 1-2 Meltdown (destroyed). 3-5 Energy Overload: scatter dice turns the cannon; a Strength 10
// shot travels 4D6" along the ground and ends in a large round template. 6 Spluttering Fizzle: no fire this turn only.
function wlcChart (game, u, w, ctx) {
  const die = d6(game.rng)
  if (die <= 2) { say(game, 'bad', `MISFIRE! Warp Lightning Misfire chart: rolled ${die} - Meltdown. ${u.name} is removed as a casualty.`); ctx.row = 'meltdown'; destroy(game, u, 'misfire') } else if (die <= 5) {
    const sc = scatterDie(game.rng); const angle = sc.hit ? Math.floor(game.rng() * 360) : sc.angle
    const four = rollDice(game.rng, 4); const reach = four.reduce((a, b) => a + b, 0)
    u.facing = (angle - 90) * Math.PI / 180
    const from = u.pos; const end = add(from, mul(dirAt(angle), reach))
    say(game, 'bad', `MISFIRE! Warp Lightning Misfire chart: rolled ${die} - Energy Overload. The cannon turns to ${angle} degrees; a Strength 10 shot runs 4D6 [${four.join(' ')}] = ${reach}" and ends in a large round template.`)
    ctx.row = 'energy overload'
    game.lastShot = { kind: 'template', at: end, r: LARGE / 2 }
    const hitBy = new Set()
    for (const o of onTable(game).filter(x => x !== u)) {
      const n = modelSlots(o).filter(s => squareHitBySegment(s.at, o, from, end)).length
      if (n) { hitBy.add(o); hit(game, o, n, 10, 0, { mw: 'D6', noArmour: true, label: 'Energy Overload line: ' }) }
    }
    for (const x of underTemplate(game, end, LARGE / 2, u)) hit(game, x.o, x.n, 10, 0, { mw: 'D6', noArmour: true, template: true, label: 'Energy Overload template: ' })
  } else { say(game, 'bad', `MISFIRE! Warp Lightning Misfire chart: rolled ${die} - Spluttering Fizzle. It cannot fire this turn but shoots as normal next turn.`); ctx.row = 'fizzle' }
}

// Firing the Warp Lightning Cannon (p.43): "fires like the normal cannon" with these exceptions: a misfire on the first artillery dice is
// the chart; a misfire on the bounce means no hits at all; otherwise the small round template is centred where the shot first lands,
// before the bounce, and every model touched by the template or the bounce is hit at a Strength equal to the bounce dice result;
// only the model under the template's centre and the bounce itself suffer Multiple Wounds (D6). Lightning Attacks (WAP Rulebook
// p.43): no armour saves.
export function wlcFire (game, u, t, w, click) {
  const from = u.pos
  const aim = nominate(t, from, click)
  const a = artilleryDie(game.rng); const sc = scatterDie(game.rng)
  if (a === 'misfire') { say(game, 'roll', 'Warp Lightning Cannon: first artillery dice MISFIRE.'); machineMisfire(game, u, w); return }
  let land = aim
  if (sc.hit) say(game, 'roll', `Warp Lightning Cannon: scatter dice Hit! - the shot lands on the marker over ${t.name}.`)
  else { land = add(aim, mul(dirAt(sc.angle), a / 2)); say(game, 'roll', `Warp Lightning Cannon: scatter arrow ${sc.angle} degrees, artillery dice ${a}: the marker moves ${a / 2}".`) }
  const b = artilleryDie(game.rng)
  if (b === 'misfire') { say(game, 'roll', 'Warp Lightning Cannon: the bounce dice is a MISFIRE - no hits at all are suffered.'); return }
  const line = sub(land, from); const dir = mul(line, 1 / (dist(land, from) || 1))
  const end = add(land, mul(dir, b))
  say(game, 'roll', `Warp Lightning Cannon bounce: artillery dice ${b} - Strength ${b} hits; the small template at ${land.x.toFixed(1)},${land.y.toFixed(1)} and a bounce of ${b}".`)
  game.lastShot = { kind: 'cannon', from, aim, strike: land, end }
  game.onShot?.({ kind: 'cannon', shooter: u, from, strike: land, end, weapon: w.name })
  for (const o of onTable(game).filter(x => x !== u)) {
    let tmpl = 0; let centreHit = 0; let bounce = 0
    for (const sl of modelSlots(o)) {
      const sq = slotSquare(sl.at, o)
      const inTemplate = pointInPoly(land, sq) || sq.some(p => dist(p, land) <= SMALL / 2) || sq.some((p, i) => segDist(sq[i], sq[(i + 1) % 4], land, land) <= SMALL / 2)
      if (inTemplate) { if (pointInPoly(land, sq)) centreHit++; else tmpl++ } else if (squareHitBySegment(sl.at, o, land, end)) bounce++
    }
    const total = tmpl + centreHit + bounce
    if (!total) continue
    say(game, 'roll', `${o.name}: ${centreHit} under the template's centre, ${tmpl} otherwise under it, ${bounce} in the bounce path (all Strength ${b}).`)
    if (centreHit + bounce) hit(game, o, centreHit + bounce, b, 0, { mw: 'D6', noArmour: true, template: true, label: 'Warp lightning (Multiple Wounds): ' })
    if (tmpl) hit(game, o, tmpl, b, 0, { noArmour: true, template: true, label: 'Warp lightning template: ' })
    afterShooting(game, o, u)
  }
}

// ---- Ratling Gun (p.32) and Ratling Warpblaster (p.44) organ gun charts ----
// Called from the engine's organ gun loop (warMachines.js organGun) when an artillery dice shows a Misfire. Each outcome resolves the
// shots from the dice rolled before it (the engine does that after this handler), and no further artillery dice are rolled.
// 1-2 Slam: then the gun is removed as a casualty. 3-4: the gun fires D6 shots at every unit in sight (Ratling Gun: within 24" all
// round, "Spins Wildly"; Warpblaster: within the front arc, "Uncontrollable Recoil"), rolled separately for each. 5-6 Bbbbrrrrrttt: the
// last dice is ignored.
function organChart (game, u, w, ctx) {
  const die = d6(game.rng); const gun = w.chart === 'warpblaster'
  const name = gun ? 'Warpblaster Misfire chart' : 'Ratling Gun Misfire chart'
  ctx.stop = true
  if (die <= 2) { say(game, 'bad', `MISFIRE! ${name}: rolled ${die} - Slam. The shots so far are resolved, then ${u.name} is removed as a casualty.`); ctx.row = 'slam'; ctx.destroyed = true } else if (die <= 4) {
    say(game, 'bad', `MISFIRE! ${name}: rolled ${die} - ${gun ? 'Uncontrollable Recoil' : 'Spins Wildly'}. The shots so far are resolved, then it fires D6 shots at each unit ${gun ? 'in its front arc' : 'within 24"'} in sight.`)
    ctx.row = gun ? 'recoil' : 'spins'
    ctx.after.push(() => {
      for (const o of onTable(game).filter(x => x !== u)) {
        if (rangeTo(u, o) > w.range) continue
        if (gun && arcOf(u, centre(o)) !== 'front') continue
        const s = sightTo(game, u, o); if (!s.sees) continue
        const n = d6(game.rng)
        say(game, 'roll', `${w.name} sprays ${o.name}: D6 = ${n} shots.`)
        const r = toHit(game, u, o, n, s)
        if (r.hits) autoHits(game, u, o, r.hits, w.S, w, null, `${w.name}: `)
        afterShooting(game, o, u)
      }
    })
  } else { say(game, 'bad', `MISFIRE! ${name}: rolled ${die} - Bbbbrrrrrttt. The shots so far are resolved; the last artillery dice is ignored.`); ctx.row = 'bbbrrt' }
}

// The machineMisfire hook: dispatch by the weapon's chart.
export function misfireHook (game, u, ctx) {
  const w = ctx.weapon; if (!w?.chart) return false
  if (w.chart === 'plagueclaw') plagueclawChart(game, u, w, ctx)
  else if (w.chart === 'wlc') wlcChart(game, u, w, ctx)
  else if (w.chart === 'warblaster' || w.chart === 'warpblaster' || w.chart === 'ratlinggun') organChart(game, u, w, ctx)
  else if (w.chart === 'warpfire') warpfireChart(game, u, w, ctx)
  else if (w.chart === 'brood') broodMisfire(game, u, w, ctx)
  else return false
  return true
}
export const fireHook = (game, u, ctx) => { if (ctx.weapon?.fire === 'wlc') { wlcFire(game, u, ctx.target, ctx.weapon, ctx.click); return true } return false }
void d3; void applyWounds; void crewBS
