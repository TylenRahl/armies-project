// UPGRADES THAT PUT MORE INTO A UNIT or give it a new thing to do (data/wap/upgradeEffects.js gives each its flag; the
// army book page is named at each). Every roll goes to the log.
import { say, onTable, TABLE } from './game.js'
import { d3, d6, rollDice } from './dice.js'
import { alive, isDead, distanceBetween, centre, modelSlots } from './units.js'
import { itemFlag } from './items.js'
import { applyWounds, removeUnit } from './damage.js'
import { spellHits, addEffect, statModFor } from './spells.js'
import { leadershipTest } from './leadership.js'

const has = (u, f) => u && itemFlag(u, f, { personal: true })
const live = u => u && !u.status.removed && !isDead(u)
const turn = game => `${game.round}:${game.active}`
const val = (u, k) => alive(u)[0]?.profile?.[k] ?? 3
const s2 = n => (n === 1 ? '' : 's')
const size = u => (u.models || []).length

// ---- the extra fighters (combat.js attackGroups) ----
const isMain = g => !g.isMount && !g.stomp && !g.vomit && !g.giant && !g.breath && !g.treeWhack && !g.motherly && !g.isChamp && !/supporting|second rank|more in the fighting rank/.test(g.label || '')
export function memberGroups (game, a, b, groups) {
  const main = groups.find(isMain)
  let out = [...groups]
  // WAP Chaos Dwarfs p.27 (the Iron Daemon's Grind Attack): a Stomp of D6 hits against units to its front; 2D6 with a Skullcracker
  if (a.entryId === 'iron-daemon' && !out.some(g => g.stomp) && (a.engagedWith?.[b.id] || 'front') === 'front') out.push({ stomp: true, spec: has(a, 'skullcracker') ? '2D6' : 'D6', label: 'Grind Attack', n: 1, attacks: 1, init: 0, ws: 0, s: val(a, 'S'), ap: 0, rules: [], weapon: 'grinding' })
  // (a Steam Tank has no blows of its own to copy: the extra fighters then strike at Initiative 3)
  const plain = { ...(main || { n: 1, attacks: 1, ws: 3, s: 3, ap: 0, init: 3 }), isChamp: false, itemId: null, wflags: {}, isMount: false }
  // WAP O&G p.30 (Big Stabbas): two Savage Orcs carry one, one for every 10 models: it has Multiple Wounds (D3). (Its Mighty
  // Blow (2) is a rule neither book defines, so it adds nothing here.) They are the last to fall.
  // (its Mighty Blow (2): +2 Strength on the charge, the house rule)
  if (has(a, 'bigStabbas') && main && /upgraded to Savage Orcs/i.test((a.options || []).join(' '))) {
    const n = Math.min(Math.floor(size(a) / 10), Math.floor(alive(a).length / 2), main.n)
    if (n > 0) {
      out = out.map(g => (g === main ? { ...g, n: Math.max(0, g.n - n) } : g)).filter(g => g.n > 0 || !isMain(g))
      out.push({ ...plain, n, rules: ['Multiple Wounds (D3)'], s: (plain.s ?? 3) + (a.status.charged ? 2 : 0), weapon: 'Big Stabba', label: 'Big Stabbas' })
    }
  }
  // WAP O&G p.33 (Nasty Skulkers): one for every 10 models, two hand weapons; Always Strikes First and Armour Piercing (1)
  // in the turn they are revealed (their first turn of fighting) or their unit charged a flank or rear
  // (against one enemy only, so that a unit fighting two does not use its Skulkers twice)
  const firstFoe = Object.keys(a.engagedWith || {}).find(id => live(game.units.find(o => o.id === id || String(o.id) === id)))
  if (has(a, 'skulkers') && (firstFoe == null || String(firstFoe) === String(b.id))) {
    const n = skulkers(a)
    if (n > 0) {
      a.status.skulkersOut = a.status.skulkersOut || turn(game)
      const flank = a.status.charged && ['left', 'right', 'rear'].includes(b.engagedWith?.[a.id])
      const surprise = a.status.skulkersOut === turn(game) || flank
      out.push({ ...plain, n, attacks: 2, ap: surprise ? -1 : 0, rules: surprise ? ['Armour Piercing (1)'] : [], ...(surprise ? { init: 100 + (val(a, 'I') || 3) } : {}), weapon: 'two hand weapons', label: `Nasty Skulkers${surprise ? ' (surprise)' : ''}` })
    }
  }
  // WAP Bretonnia p.26 (the Reliquae's own 4 Attacks) and WAP Dwarfs p.22 (the cart's Draft Pony)
  const shrine = role => (a.models || []).some(m => m.role === role && m.wounds > 0)
  if (has(a, 'alwaysBlessed') && shrine('reliquae')) out.push({ ...plain, n: 1, attacks: 4, ws: 3, s: 3, ap: 0, rules: [], weapon: 'hand weapons', label: 'the Grail Reliquae' })
  if (has(a, 'minersCart') && shrine('cart')) out.push({ ...plain, n: 1, attacks: 1, ws: 3, s: 3, ap: 0, rules: [], weapon: 'hooves', label: 'the Draft Pony' })
  // WAP Norsca p.17 (the Slaver): one more fighter with its own profile
  if (has(a, 'slaver')) out.push({ ...plain, n: 1, attacks: 1, ws: 3, s: 3, ap: 0, rules: [], weapon: 'whip', label: 'the Slaver' })
  // WAP Empire p.47 (Von Zeppel): six crew on a fighting platform
  if (has(a, 'platformCrew')) out.push({ ...plain, n: Number(has(a, 'platformCrew')), attacks: 1, ws: 3, s: 3, ap: 0, rules: [], weapon: 'hand weapons', label: 'the platform crew' })
  return out
}

// ---- the Skulkers as their own target ----
// how many Nasty Skulkers a unit still has
export const skulkers = u => (has(u, 'skulkers') ? Math.max(0, Math.min(Math.floor(size(u) / 10) - (u.status.skulkersDead || 0), alive(u).length)) : 0)
// WAP O&G p.33: once revealed they may be targeted separately from their unit, as characters are. Each enemy unit
// fighting them says where its blows go (combat.js, before anyone strikes).
export async function aimAtSkulkers (game, plan, ask) {
  if (!ask) return
  // (one answer for each attacking unit against each unit with Skulkers, and room for two attackers at each Skulker)
  const room = new Map()
  for (const p of [...plan]) {
    if (p.duel || p.g.isMount || p.g.stomp || p.g.breath || p.g.vomit || p.g.giant || !p.b.status?.skulkersOut || !skulkers(p.b)) continue
    const key = `${p.a.id}>${p.b.id}`
    if (!room.has(key)) {
      const yes = await ask(`${p.a.name}: strike ${p.b.name}, or its ${skulkers(p.b)} Nasty Skulker${s2(skulkers(p.b))}?`, [['The unit', false], ['The Nasty Skulkers', true]], { side: p.a.side }) === true
      room.set(key, yes ? skulkers(p.b) * 2 : 0)
    }
    const take = Math.min(p.g.n, room.get(key))
    if (!take) continue
    room.set(key, room.get(key) - take)
    // (those with no room beside the Skulkers strike the unit as usual)
    if (take < p.g.n) plan.push({ ...p, g: { ...p.g, n: p.g.n - take } })
    p.g = { ...p.g, n: take }
    p.atSkulkers = true
  }
}
// Blows at the Skulkers (Weapon Skill 3, Toughness 3, one Wound, no armour). Returns how many fell.
export function strikeSkulkers (game, a, b, g, n) {
  const left = skulkers(b)
  if (!left) return 0
  const attacks = n * g.attacks
  const hitOn = g.ws > 3 ? 3 : g.ws < 2 ? 5 : 4
  const hits = rollDice(game.rng, attacks).filter(d => d >= hitOn).length
  const woundOn = Math.max(2, Math.min(6, 4 - ((g.s ?? 3) - 3)))
  const wounds = rollDice(game.rng, hits).filter(d => d >= woundOn).length
  const dead = Math.min(left, wounds)
  say(game, 'roll', `${a.name} strikes the Nasty Skulkers: ${attacks} attacks, ${hits} hit (${hitOn}+), ${wounds} wound (${woundOn}+): ${dead} slain.`)
  if (dead) { b.status.skulkersDead = (b.status.skulkersDead || 0) + dead }
  return dead
}

// ---- at the start of a round of close combat (gearMore.js gearRoundStart) ----
export function membersRoundStart (game, x, foes) {
  if (!foes.length) return
  const ahead = foes.filter(o => (x.engagedWith?.[o.id] || 'front') === 'front')
  // WAP O&G p.33 (Netters): one for every 5 models rolls a D6; 4+ an enemy model loses an Attack, a 1 one of their own does
  if ((has(x, 'netters') || x.status.netters) && ahead.length) {
    const n = Math.min(x.status.netters || Math.floor(size(x) / 5), alive(x).length)
    if (n > 0) {
      const dice = rollDice(game.rng, n)
      const them = dice.filter(d => d >= 4).length; const us = dice.filter(d => d === 1).length
      say(game, 'roll', `${x.name}'s Netters [${dice.join(' ')}]: ${them} enemy model${s2(them)} entangled, ${us} of their own.`)
      if (them) ahead[0].status.attacksDrained = { key: turn(game), n: them }
      if (us) x.status.attacksDrained = { key: turn(game), n: us }
    }
  }
  // WAP O&G p.33 (the Jester): a D6
  if (has(x, 'jester')) {
    const d = d6(game.rng)
    const mock = u => addEffect(game, { kind: 'mod', mod: 'toHitCombat', delta: -1, unitId: u.id, side: x.side, until: 'endOfTurn' })
    if (d === 1) { mock(x); say(game, 'bad', `Jester ${d}, Oh Dear!: ${x.name} is at -1 To Hit this turn.`) }
    else if (d >= 4) {
      const got = foes.filter(o => !(o.special?.has('Immunity (Psychology)') || o.special?.has('Immune to Psychology')))
      for (const o of got) mock(o)
      say(game, 'good', `Jester ${d}, You Annoying Little...!: ${got.map(o => o.name).join(', ') || 'nobody'} at -1 To Hit this turn.`)
    } else say(game, 'roll', `Jester ${d}: nothing happens.`)
  }
}

// ---- Stampede and the Mahout (shooting.js panicTest) ----
// WAP Kingdoms of Ind p.25: a War Elephant that fails the test flees in a random direction; D3 Strength 5 hits on each unit
// it runs through. A Mahout Expert re-rolls the failed test.
export const isStampeder = u => u.special?.has('Stampede')
export function stampede (game, u, from) {
  let t = leadershipTest(game, u, { kind: 'panic', label: `${u.name}: Stampede test` })
  say(game, 'roll', t.text)
  if (!t.passed && has(u, 'mahout')) { say(game, 'roll', `${u.name}'s Mahout Expert re-rolls the failed Stampede test.`); t = leadershipTest(game, u, { kind: 'panic', label: `${u.name}: Stampede test, re-rolled` }); say(game, 'roll', t.text) }
  if (!t.passed) stampedeRun(game, u)
}
// the run itself, also how it flees when it fails any Panic or Break test (charge.js fleeFrom)
export function stampedeRun (game, u) {
  const a = Math.floor(game.rng() * 360) * Math.PI / 180
  const go = d6(game.rng) + d6(game.rng)
  const start = { ...u.pos }
  const hit = new Set()
  u.facing = a
  u.status.fleeing = true
  const inside = () => { const c = centre(u); return c.x >= 0 && c.y >= 0 && c.x <= TABLE.w && c.y <= TABLE.h }
  const onTop = () => onTable(game).some(o => o !== u && distanceBetween(u, o) <= 0.05)
  // (it runs its distance, and on past anyone it would end on top of; off the table it is gone)
  for (let step = 1; step <= go || (onTop() && step <= go + 40); step++) {
    u.pos = { x: start.x + Math.cos(a) * step, y: start.y + Math.sin(a) * step }
    if (!inside()) break
    for (const o of onTable(game)) if (o !== u && !hit.has(o.id) && distanceBetween(u, o) <= 0.05) { hit.add(o.id); const n = d3(game.rng); say(game, 'roll', `The elephant runs through ${o.name}: D3 = ${n} Strength 5 hits.`); spellHits(game, o, n, 5, 0, { label: 'Stampede: ' }) }
  }
  say(game, 'bad', `${u.name} STAMPEDES ${go}" in a random direction.`)
  if (!inside()) removeUnit(game, u, 'fled off the table')
}

// ---- Slime Spray (specialShots.js breathe) ----
// WAP Hobgoblins p.23: every unit under the flame template passes an Initiative test or moves 2" less in its next turn.
export function slime (game, u, poly, inPoly) {
  for (const o of onTable(game)) {
    if (o === u || !modelSlots(o).some(sl => inPoly(sl.at, poly))) continue
    const I = val(o, 'I'); const d = d6(game.rng)
    const failed = d !== 1 && (d === 6 || d > I)
    say(game, 'roll', `Slime Spray: ${o.name} tests Initiative ${I}: ${d} — ${failed ? 'failed, -2" Movement next turn' : 'passed'}.`)
    if (failed) addEffect(game, { kind: 'itemStat', side: u.side, unitId: o.id, until: 'nextStartOfTurn', revert: statModFor(game, o, ['M'], -2, 1) })
  }
}

// ---- Sky Bombs ----
// WAP Grand Cathay p.30: in the Remaining Moves, after flying over an unengaged enemy unit: the large template, scattered
// D3"; a natural 1 on the scatter D6 goes to the Bomb Misfire table.
export function noteFlyOver (game, u, from, to) {
  if (!has(u, 'skyBombs')) return
  const over = onTable(game).filter(o => o.side !== u.side && !o.status.engaged).filter(o => {
    const c = centre(o); const dx = to.x - from.x; const dy = to.y - from.y
    const k = Math.max(0, Math.min(1, ((c.x - from.x) * dx + (c.y - from.y) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(c.x - from.x - dx * k, c.y - from.y - dy * k) <= Math.max(1, (o.base?.w || 1) * 2)
  })
  u.status.flewOver = { key: turn(game), ids: over.map(o => o.id) }
}
export function bombTargets (game, u) {
  if (!has(u, 'skyBombs') || game.sub !== 'remaining' || u.side !== game.active || u.status.fleeing || u.status.charged || u.status.bombed === turn(game)) return []
  if (u.status.flewOver?.key !== turn(game)) return []
  return onTable(game).filter(o => u.status.flewOver.ids.includes(o.id) && !o.status.engaged)
}
export function dropBomb (game, u, t) {
  u.status.bombed = turn(game)
  const under = (c, r) => onTable(game).map(o => [o, modelSlots(o).filter(sl => Math.hypot(sl.at.x - c.x, sl.at.y - c.y) <= r + (o.base?.w || 1) / 2).length]).filter(([, n]) => n)
  const burst = (c, r, label) => {
    let first = true
    for (const [o, n] of under(c, r)) {
      if (first) { spellHits(game, o, 1, 6, 0, { multipleWounds: 'D3', label: `${label}, centre: ` }); first = false; if (n > 1 && live(o)) spellHits(game, o, n - 1, 4, 0, { label: `${label}: ` }) } else spellHits(game, o, n, 4, 0, { label: `${label}: ` })
    }
  }
  const check = d6(game.rng)
  if (check === 1) {
    const m = d6(game.rng)
    say(game, 'bad', `Sky Bomb misfire: ${m}.`)
    if (m === 1) spellHits(game, u, 1, 6, 0, { multipleWounds: 'D3', label: 'Premature Detonation: ' })
    else if (m <= 3) {
      // (the template is centred on the Lantern, then scatters)
      const off = d3(game.rng); const way = game.rng() * Math.PI * 2; const c0 = centre(u)
      say(game, 'bad', `Jammed Release: it drops by the Sky Lantern, scattering ${off}".`)
      burst({ x: c0.x + Math.cos(way) * off, y: c0.y + Math.sin(way) * off }, 1.5, 'Jammed bomb')
    }
    else spellHits(game, t, 1, 4, 0, { label: 'Dud: ' })
    return
  }
  const drift = d3(game.rng); const a = game.rng() * Math.PI * 2
  const c = centre(t)
  say(game, 'roll', `${u.name} drops a Sky Bomb on ${t.name}: it scatters D3 = ${drift}".`)
  burst({ x: c.x + Math.cos(a) * drift, y: c.y + Math.sin(a) * drift }, 2.5, 'Sky Bomb')
}

// ---- dying ----
export function unitDeath (game, u) {
  // WAP Dwarfs p.22 (the Miner's Cart): destroyed, the large template over it: Strength 4, Armour Piercing (1), Flaming
  if (has(u, 'minersCart') && !u.status.cartBurst) {
    u.status.cartBurst = true
    const c = centre(u)
    say(game, 'bad', `The Miner's Cart of ${u.name} explodes.`)
    for (const o of onTable(game)) {
      const n = o === u ? 0 : modelSlots(o).filter(sl => Math.hypot(sl.at.x - c.x, sl.at.y - c.y) <= 2.5 + (o.base?.w || 1) / 2).length
      if (n) spellHits(game, o, n, 4, -1, { flaming: true, label: "Miner's Cart: " })
    }
  }
  // WAP Chaos Dwarfs p.37 (Scaling Spikes): fallen across a wall or fence, it is crossed as open ground; fallen at the foot
  // of a building, those assaulting it there fight with +1 Combat Resolution
  if (has(u, 'scalingSpikes') && !u.status.spikesDown) {
    u.status.spikesDown = true
    const c = centre(u)
    const near = f => (f.poly || []).some(p => Math.hypot(p.x - c.x, p.y - c.y) <= 4) || (f.at && Math.hypot(f.at.x - c.x, f.at.y - c.y) <= 4)
    for (const f of [...(game.terrain || [])]) {
      if (['wall', 'fence'].includes(f.kind) && near(f)) { game.terrain = game.terrain.filter(x => x !== f); say(game, '', `The fallen Giant bridges the ${f.kind}: it is open ground now.`) }
      else if (/building|house|tower/.test(f.kind) && near(f)) { f.scaled = u.side; say(game, '', 'The fallen Giant lies against the building: those assaulting it get +1 Combat Resolution.') }
    }
  }
}
