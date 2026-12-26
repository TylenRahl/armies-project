// Characters joining units. WAP Rulebook p.61-64 (Characters and Units).
//   p.61: a character joins Infantry, Cavalry, Monstrous Infantry, Monstrous Beasts or Monstrous Cavalry, but not a unit
//   whose troop type has a HIGHER Unit Strength than his own; not Monsters, Chariots, Swarms, war machines or flyers
//   (unless also flyers); a war machine, monster, or a character riding a monster or chariot cannot join; not a unit in
//   combat or fleeing. Joining means moving into base contact in the Movement phase; afterwards neither can move.
//   p.62: placed in the front rank, rank and file displaced to the second; different-sized bases (joinedPlaces).
//   p.62-63: a combined unit moves at the slowest model's Movement; Leadership tests use the highest value in it.
//   p.63-64: leaving a unit (canLeave); Make Way! (makeWay); p.64 lone characters.
//   p.63-64: shooting at characters: characterHits.js.
//
// HOW IT IS HELD: the character stays its own unit record. `char.status.joinedTo` is the host's
// id, and `host.joined` lists the characters. A joined character is off the table for targeting
// and blocking (game.js onTable) and follows its host's position (syncJoined).

import { armyHooks } from './armies/index.js'
import { daemonJoinProblem } from './daemons.js'
import { undeadJoinProblem } from './vampires.js'
import { elfJoinProblem } from './highelves.js'
import { treeSpiritJoinProblem } from './woodelves.js'
import { bretonnianJoinProblem } from './knightland.js'
import { itemFlag } from './items.js'
import { isMercenary } from './mercenaries.js'
import { say } from './game.js'
import { distanceBetween, isDead, hasRule, modelSlots, alive, filesOf } from './units.js'
import { troopType } from './troops.js'
import { add, mul, dirOf, rightOf } from './geometry.js'
import { effects } from './alliances.js'
import { movementOf } from './movement.js'

export const isCharacter = u => (u.troopType || []).includes('Character')
export const joinedOf = host => (host.joined || []).filter(c => !c.status.removed && !isDead(c))
export const hostOf = (game, c) => c.status.joinedTo ? game.units.find(u => u.id === c.status.joinedTo) : null

// WAP Rulebook p.61: the troop types a character may join
const JOINABLE = new Set(['Infantry', 'Cavalry', 'Monstrous Infantry', 'Monstrous Beasts', 'Monstrous Cavalry'])
// The reason a character of troop type `c` may not join a unit of troop type `host` by troop type alone, or null.
export function troopJoinProblem (c, host) {
  const ct0 = troopType(c); const ht = troopType(host)
  // (a mounted character's mount row makes the data call it a War Beast: he is cavalry, Unit Strength 2)
  const ct = ct0.name === 'War Beasts' && (c.troopType || []).includes('Character') ? { ...troopType({ troopType: ['Cavalry'] }) } : ct0
  if (!JOINABLE.has(ct.name)) return `${c.name} is a ${ct.name}: it cannot join a unit (WAP p.61)`
  // p.55: a Shrine may join Infantry
  if (!JOINABLE.has(ht.name)) return `${host.name} (${ht.name}) cannot be joined (WAP p.61)`
  if (ht.us > ct.us) return `${host.name} is ${ht.name} (Unit Strength ${ht.us}), higher than ${c.name}'s ${ct.name} (${ct.us}): a character cannot join a unit of higher Unit Strength (WAP p.61)`
  return null
}

export function canJoin (game, c, host, { deploying = false } = {}) {
  if (!isCharacter(c)) return { ok: false, reason: 'only characters join units' }
  if (c.status.joinedTo) return { ok: false, reason: 'it is already with a unit' }
  if (host.side !== c.side) return { ok: false, reason: 'that is an enemy unit' }
  if (isCharacter(host)) return { ok: false, reason: 'two characters cannot join one another' }
  // WAP Rulebook p.85 (Allied Armies): only Bound by Blood allies may have characters join their units
  { const jc = armyHooks.joinCheck(game, c, { character: c, host }); if (jc.length) return { ok: false, reason: jc.join('; ') } } // registry 'joinCheck' hook (Murder Cult, unaligned Daemons, Knightly joining)
  if (!effects(game, c, host).join) return { ok: false, reason: `${c.name} is from an allied army that is not Bound by Blood: allied characters cannot join ${host.name}` }
  const tp = troopJoinProblem(c, host)
  if (tp) return { ok: false, reason: tp }
  // WAP Rulebook p.43 (Mixed Unit): characters cannot join one, unless a rule of theirs says they may
  if (hasRule(host, 'Mixed Unit') && !hasRule(c, 'Beastmaster') && !hasRule(c, 'Slavemaster')) return { ok: false, reason: `${host.name} are a Mixed Unit: characters cannot join them (WAP Rulebook p.43)` }
  // tow: special-rules__zealot.md / fanatical-zeal.md: a Zealot joins only Fanatical Zeal units, and those
  // take only a Lector or Priest of Founder (or a Zealot)
  if (hasRule(c, 'Zealot') && !hasRule(host, 'Fanatical Zeal')) return { ok: false, reason: `${c.name} is a Zealot: it joins only Flagellants` }
  if (hasRule(host, 'Fanatical Zeal') && !hasRule(c, 'Zealot') && !/^(lector|priest)-of-founder$/.test(c.entryId || '')) return { ok: false, reason: `only a Lector or Priest of Founder may join ${host.name}` }
  // tow: special-rules__mercenaries.md / mercenary-commander.md: no joining Mercenaries, but Hans as the General
  if (isMercenary(host) && !(c.isGeneral && hasRule(c, 'Mercenary Commander'))) return { ok: false, reason: `${host.name} are Mercenaries: only Hans von Löwenhacke, as the General, may join them` }
  // Knightland: Peasantry and the Vows (knightland.js)
  const brp = bretonnianJoinProblem(c, host) || elfJoinProblem(c, host) || treeSpiritJoinProblem(c, host) || undeadJoinProblem(c, host) || daemonJoinProblem(c, host)
  if (brp) return { ok: false, reason: brp }
  // tow: special-rules__largely-insignificant.md: joined only by a character with it
  if (hasRule(host, 'Largely Insignificant') && !hasRule(c, 'Largely Insignificant')) return { ok: false, reason: `${host.name} are Largely Insignificant: only a character with the rule may join them` }
  // tow: special-rules__loner.md: a Loner character joins only a Loner unit, and the other way round
  // magic-item__flying-carpet.md: its bearer cannot join a unit
  if (itemFlag(c, 'noJoin', { personal: true })) return { ok: false, reason: `${c.name} rides a Flying Carpet: it cannot join a unit` }
  // tow: special-rules__king-of-the-slayer-hold.md: Slayer King may join Hammerers or Slayers, though no Loner
  const slayerKing = hasRule(c, 'King of the Slayer Hold') && /^(hammerers|slayers)/.test(host.entryId || '')
  if (!slayerKing && hasRule(c, 'Loner') !== hasRule(host, 'Loner')) return { ok: false, reason: hasRule(c, 'Loner') ? `${c.name} is a Loner` : `${host.name} are Loners: only a Loner character may join them` }
  // tow: special-rules__fly.md: a character that can Fly joins only a unit that can, and vice versa
  if (hasRule(c, 'Fly') !== hasRule(host, 'Fly')) return { ok: false, reason: hasRule(c, 'Fly') ? 'a flying character joins only a unit that can Fly' : 'a character that cannot Fly cannot join a unit that can' }
  if (host.status.engaged || host.status.fleeing) return { ok: false, reason: `${host.name} is ${host.status.engaged ? 'engaged in combat' : 'fleeing'}` }
  if (!deploying) {
    if (c.status.moved || c.status.engaged || c.status.fleeing) return { ok: false, reason: `${c.name} has already moved, or cannot move` }
    // it moves into base contact: the closest distance must be within its Movement
    const M = movementOf(c)
    const d = distanceBetween(c, host)
    if (d > M) return { ok: false, reason: `${host.name} is ${d.toFixed(1)}" away, more than its Movement of ${M}"` }
  }
  return { ok: true }
}

export function join (game, c, host, { deploying = false } = {}) {
  const r = canJoin(game, c, host, { deploying })
  if (!r.ok) return r
  c.status.joinedTo = host.id
  c.joinedHost = host // (for rules that depend on the unit it is with: units.js rulesOf)
  host.joined = [...joinedOf(host), c]
  if (!deploying) {
    c.status.joinedOn = `${game.round}:${game.active}` // (WAP p.64: it cannot leave on the turn it joined)
    c.status.moved = true
    // the unit cannot move after being joined (it counts as moved only if it already had)
    host.status.joinedThisTurn = true
  }
  syncOne(c, host)
  say(game, '', `${c.name} joins ${host.name}.`)
  return { ok: true }
}

// WAP Rulebook p.64 (Leaving a Unit): in Remaining Moves, before the unit moves; not the turn he joined; not if the unit
// is fleeing, in combat, has made a failed charge, or cannot move.
export function canLeave (game, c) {
  const host = hostOf(game, c)
  if (!host) return { ok: false, reason: 'it is not with a unit' }
  if (c.status.cannotLeave) return { ok: false, reason: `${c.name} cannot leave ${host.name}` }
  if (c.status.joinedOn === `${game.round}:${game.active}`) return { ok: false, reason: `${c.name} joined ${host.name} this turn and cannot leave it` }
  if (host.status.chargeFailed) return { ok: false, reason: `${host.name} made a failed charge` }
  if (host.status.moved || host.status.engaged || host.status.fleeing || host.status.stupid || host.status.charged) return { ok: false, reason: `${host.name} has moved or cannot move this phase` }
  return { ok: true }
}

// WAP Rulebook p.63-64: only one character may charge out of a unit per turn (the unit itself then cannot declare a charge).
export function canChargeOut (game, c) {
  const host = hostOf(game, c)
  if (!host) return { ok: false, reason: 'it is not with a unit' }
  const r = canLeave(game, c)
  if (!r.ok) return r
  if (joinedOf(host).some(o => o !== c && o.status.chargedOutOn === `${game.round}:${game.active}`)) return { ok: false, reason: 'only one character may charge out of a unit per turn' }
  return { ok: true }
}

// Leave: the character steps out beside the unit's front corner, and may then make its own move.
export function leave (game, c) {
  const r = canLeave(game, c)
  if (!r.ok) return r
  const host = hostOf(game, c)
  host.joined = joinedOf(host).filter(x => x !== c)
  c.status.joinedTo = null
  c.joinedHost = null
  const f = dirOf(host.facing); const right = rightOf(host.facing)
  const hw = (Math.min(host.files, host.models.length) * host.base.w) / 2
  c.facing = host.facing
  c.pos = add(add(host.pos, mul(right, -(hw + c.base.w / 2 + 1.05))), mul(f, 0))
  say(game, '', `${c.name} leaves ${host.name}.`)
  return { ok: true }
}

function syncOne (c, host) {
  c.pos = { ...host.pos }
  c.facing = host.facing
  c.placed = host.placed
}

// After anything moves: joined characters go where their units went and share their fate.
export function syncJoined (game) {
  for (const c of game.units) {
    if (!c.status.joinedTo || c.status.removed) continue
    const host = game.units.find(u => u.id === c.status.joinedTo)
    if (!host) { c.status.joinedTo = null; c.joinedHost = null; continue }
    if (host.status.removed || isDead(host)) {
      const how = host.status.destroyed || ''
      if (/run down|off the table|abandon/.test(how)) {
        c.status.removed = true
        c.status.destroyed = `with ${host.name} (${how})`
        // (nobody may stay engaged with it)
        for (const o of game.units) if (o.engagedWith?.[c.id]) { delete o.engagedWith[c.id]; if (!Object.keys(o.engagedWith).length) o.status.engaged = false }
        c.engagedWith = {}
        say(game, 'bad', `${c.name} is lost with ${host.name}.`)
      } else {
        // its unit is gone around it: it stands alone where the unit stood
        c.status.joinedTo = null
        c.joinedHost = null
        // (no longer one of the unit's characters: combat would otherwise fight it as one, 2026-10-07)
        host.joined = (host.joined || []).filter(x => x !== c)
        c.pos = { ...host.pos }
        c.facing = host.facing
        if (!c.status.keepEngaged) {
          c.status.engaged = false; c.engagedWith = {}
          // (nobody may stay engaged with it)
          for (const o of game.units) if (o.engagedWith?.[c.id]) { delete o.engagedWith[c.id]; if (!Object.keys(o.engagedWith).length) o.status.engaged = false }
        }
        c.status.keepEngaged = false
        say(game, '', `${c.name} is left standing alone where ${host.name} fell.`)
      }
      continue
    }
    syncOne(c, host)
    c.status.fleeing = host.status.fleeing
    c.status.engaged = host.status.engaged
    c.status.charged = host.status.charged
    c.status.chargeDistance = host.status.chargeDistance
    c.status.disordered = host.status.disordered
    c.status.followedUp = host.status.followedUp
    c.engagedWith = host.engagedWith
    c.status.moved = c.status.moved || host.status.moved
  }
}


// WHERE EACH JOINED CHARACTER STANDS. WAP Rulebook p.99-100 (Position in the Unit, Different Sized Bases): in the
// front rank, "rank-and-file models (including the command group)" moving back to make room. A base that is exactly
// several of the unit's takes those places; one that does not fit stands beside the front rank. HOUSE RULING: a base
// near the unit's own size (up to half as big again, a 25mm hero among 20mm troops) counts as fitting one place.
// Which place in the front rank is not printed; here each character takes the rank-and-file place nearest the command
// group (the middle without one), a tie to the right. Returns { front: [{ c, file, model }] (the file it holds and the
// rank-and-file model it displaced), flank: [c], rear: [c] }. Combat (combat.js attackGroupsInner) counts the rank and
// file in the fighting rank without these places; the table draws them there (view/joinedSlots.js).
const COMMAND_ROLES = new Set(['champion', 'standard', 'musician'])
// How many places in the front rank, and how many ranks deep, a character's base takes in a unit (WAP Rulebook p.99-100).
// A man on a base near the unit's own size (a 25mm hero among 20mm troops) takes one place. A base that is exactly
// several of the unit's (a rider among foot, a 40mm among 20mm) takes those. null: it does not fit, and stands beside.
export function placesTaken (c, host) {
  const w = c.base.w / host.base.w
  const d = c.base.d / host.base.d
  if (w <= 1.55 && d <= 1.55) return { wide: 1, deep: 1 }
  const whole = x => Math.abs(x - Math.round(x)) < 0.05 && Math.round(x) >= 1
  return whole(w) && whole(d) ? { wide: Math.round(w), deep: Math.round(d) } : null
}
export function joinedPlaces (host) {
  const out = { front: [], flank: [], rear: [], row: [] }
  const chars = joinedOf(host).filter(c => alive(c).length)
  if (!chars.length) return out
  if (host.formation === 'lance' || host.formation === 'skirmish') { out.flank.push(...chars); return out }
  const files = filesOf(host)
  // the front rank left to right: { model } for the unit's own, { c } for a character
  const row = modelSlots(host).filter(s => s.rank === 0).sort((a, b) => a.file - b.file).map(s => ({ model: s.model }))
  const displaced = new Map()
  for (const c of chars) {
    const takes = placesTaken(c, host)
    if (!takes || takes.wide > row.length) { out.flank.push(c); continue }
    // WAP Rulebook p.63 (Make Way!): a character that swapped into another front-rank place keeps it
    const want = c.status.frontIndex
    if (takes.wide === 1 && want != null && row[want]?.model && !displaced.has(c)) { displaced.set(c, [row[want].model]); row[want] = { c, wide: 1, deep: takes.deep }; continue }
    const cmdAt = row.map((e, i) => e.model && COMMAND_ROLES.has(e.model.role) ? i : -1).filter(i => i >= 0)
    const mid = cmdAt.length ? (cmdAt[0] + cmdAt[cmdAt.length - 1]) / 2 : (row.length - 1) / 2
    if (takes.wide > 1 || takes.deep > 1) {
      // the run of its own width nearest the middle that holds no other character, the command group left where it is if it can be
      const runs = row.map((_, i) => row.slice(i, i + takes.wide)).map((run, i) => ({ run, i })).filter(({ run }) => run.length === takes.wide && run.every(e => e.model))
      if (!runs.length) { out.rear.push(c); continue }
      const cost = ({ run, i }) => run.filter(e => COMMAND_ROLES.has(e.model.role)).length * 100 + Math.abs(i + (takes.wide - 1) / 2 - mid)
      const best = runs.reduce((a, b) => (cost(b) < cost(a) ? b : a))
      displaced.set(c, best.run.map(e => e.model))
      row.splice(best.i, takes.wide, ...best.run.map((_, k) => ({ c, extra: k > 0, wide: takes.wide, deep: takes.deep })))
      continue
    }
    if (row.length < files) {
      // room in a rank that is not full: it steps in beside the command (the right-hand side), displacing nobody
      const at = cmdAt.length ? cmdAt[cmdAt.length - 1] + 1 : Math.ceil(mid + 0.5)
      let j = Math.min(row.length, at)
      while (row[j]?.extra) j++ // (never into the middle of a wide character)
      row.splice(j, 0, { c })
      continue
    }
    // WAP Rulebook p.99: rank and file, "including the command group", move back to make room; the command only if need be
    let free = row.map((e, i) => e.model && !COMMAND_ROLES.has(e.model.role) ? i : -1).filter(i => i >= 0)
    if (!free.length) free = row.map((e, i) => (e.model ? i : -1)).filter(i => i >= 0)
    if (!free.length) { out.rear.push(c); continue }
    const i = free.reduce((b, j) => Math.abs(j - mid) < Math.abs(b - mid) || (Math.abs(j - mid) === Math.abs(b - mid) && j > b) ? j : b)
    displaced.set(c, [row[i].model])
    row[i] = { c }
  }
  // the places on the front rank as it stands with the characters in it, centred like any rank (units.js modelSlots)
  const offset = (files - Math.min(files, row.length)) / 2
  const handed = new Map()
  row.forEach((e, i) => {
    if (!e.c) return
    const k = handed.get(e.c) || 0
    handed.set(e.c, k + 1)
    out.front.push({ c: e.c, file: offset + i, model: displaced.get(e.c)?.[k] || null, wide: e.wide || 1 })
  })
  out.row = row
  return out
}
