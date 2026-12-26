// SPECIAL CHARACTERS' OWN GEAR IN CLOSE COMBAT (their army books; each cites its page). combat.js calls these at the
// points named; every roll goes to the log.
import { say } from './game.js'
import { alive, isDead, rulesOf } from './units.js'
import { joinedOf } from './joining.js'
import { itemFlag, itemName, itemWith } from './items.js'
import { rollDice } from './dice.js'
import { addEffect, statModFor } from './spells.js'

const flagOf = (x, f) => x && itemFlag(x, f, { personal: true })
const nameOf = (x, f) => itemName(itemWith(x, f))
const s = n => (n === 1 ? '' : 's')
const turnKey = game => `${game.round}:${game.active}`
const BIG = /Monstrous Creature|Monster|Behemoth|Character/

// the one model a weapon's special effect falls on: the duellist, or a lone model
export const loneVictim = (b, duel) => duel ? (duel.model ? null : duel.unit) : alive(b).length === 1 ? b : null

// WAP Ratmen p.55, Rod of Corruption (flag toughnessOrSlain): each model hit takes one Toughness test, however many times it
// was hit; failed, it is removed with no saves; passed, its hits roll To Wound as normal. Returns the hits left to roll and
// the Wounds taken.
export function toughnessOrSlain (game, a, b, g, hits, duel) {
  if (!hits || g.isMount || !g.wflags?.toughnessOrSlain && !flagOf(a, 'toughnessOrSlain')) return { hits, taken: 0 }
  const label = itemName(g.itemId) || nameOf(a, 'toughnessOrSlain')
  const v = duel ? duel.unit : b
  const models = duel ? [duel.model || alive(v)[0]].filter(Boolean) : alive(v).slice(0, hits)
  let left = hits; let taken = 0
  const per = models.length ? Math.ceil(hits / models.length) : 0
  for (const m of models) {
    const T = m.profile?.T ?? 3
    const d = rollDice(game.rng, 1)[0]
    const failed = d !== 1 && (d === 6 || d > T)
    say(game, failed ? 'bad' : 'roll', `${label}: a model of ${v.name} tests Toughness ${T}: ${d} — ${failed ? 'failed, removed with no saves' : 'passed'}.`)
    if (!failed) continue
    taken += m.wounds; m.wounds = 0; left = Math.max(0, left - per)
  }
  return { hits: left, taken }
}

// WAP Nippon p.39, Bishamonten's Might (flag hitDrainsAttack): for every hit, an enemy model in base contact loses an Attack.
// WAP Dark Elves p.38, Heartrender and the Darksword (flag hitDrainsStats): each hit on a Monstrous Creature, Monster or
// character: -1 Strength, Toughness and Attacks (to 1) for the rest of the Close Combat phase.
export function onGearHits (game, a, b, g, hits, duel) {
  if (!hits || g.isMount) return
  const wf = g.wflags || {}
  if (wf.hitDrainsAttack || flagOf(a, 'hitDrainsAttack')) {
    const v = duel ? duel.unit : b
    v.status.attacksDrained = { key: turnKey(game), n: (v.status.attacksDrained?.key === turnKey(game) ? v.status.attacksDrained.n : 0) + hits }
    say(game, 'roll', `${itemName(g.itemId)}: ${hits} hit${s(hits)} — ${v.name} loses ${hits} Attack${s(hits)} not yet struck this turn.`)
  }
  if (wf.hitDrainsStats || flagOf(a, 'hitDrainsStats')) {
    const v = loneVictim(b, duel) || (duel ? duel.unit : null)
    if (v && BIG.test((v.troopType || []).join(' '))) {
      addEffect(game, { kind: 'itemDrain', side: a.side, unitId: v.id, until: 'endOfTurn', revert: statModFor(game, v, ['S', 'T', 'A'], -hits, 1) })
      say(game, 'roll', `${itemName(g.itemId)}: ${v.name} suffers -${hits} Strength, Toughness and Attacks (to 1) for the rest of the turn.`)
    }
  }
}

// How many of the attacks about to be struck have been lost to a drain (the above).
export function takeDrained (game, a, attacks) {
  const d = a.status.attacksDrained
  if (!d || d.key !== turnKey(game) || !d.n) return 0
  const k = Math.min(d.n, attacks)
  d.n -= k
  return k
}

// After unsaved Wounds are caused by an attack. WAP Desert Dead p.35, Tomb Blade of Black Liche (flag healUnitOnWound): his unit
// recovers a Wound for each. WAP Desert Dead p.37, the Sacred Crook of Shapesh (flag storesWounds): they are stored, to be
// unleashed in the Shooting phase (rules/gearShooting.js).
export function onGearWounds (game, a, b, g, unsaved, host) {
  if (!unsaved || g.isMount) return
  const wf = g.wflags || {}
  if (wf.healUnitOnWound || flagOf(a, 'healUnitOnWound')) {
    const u = host || a
    let left = unsaved; let healed = 0
    for (const m of [...(u.models || []), ...(a === u ? [] : a.models)]) {
      const max = m.startW || m.profile?.W || 1
      if (!left || m.wounds >= max) continue
      // (a slain model of the unit stands again: its Wounds are recovered one at a time)
      const k = Math.min(left, max - Math.max(0, m.wounds))
      m.wounds = Math.max(0, m.wounds) + k; left -= k; healed += k
    }
    if (healed) say(game, 'good', `${itemName(g.itemId)}: ${u.name} recovers ${healed} Wound${s(healed)}.`)
  }
  if (wf.storesWounds || flagOf(a, 'storesWounds')) {
    a.status.storedWounds = (a.status.storedWounds || 0) + unsaved
    say(game, 'roll', `${itemName(g.itemId)} stores ${unsaved} Wound${s(unsaved)} (${a.status.storedWounds} held).`)
  }
}

// WAP Ogre Clans p.44, the Great Gutgouger (flag slayDisrupts): when Bragg slays his foe in a challenge, enemy units in
// base contact with him are Disrupted for the rest of the turn.
export function onChallengeSlain (game, winner, host) {
  if (!flagOf(winner, 'slayDisrupts')) return
  for (const o of game.units) {
    if (o.side === winner.side || o.status.removed || isDead(o)) continue
    if (!(host.engagedWith?.[o.id] || o.engagedWith?.[host.id])) continue
    o.status.disruptedTurn = turnKey(game)
    say(game, 'roll', `${winner.name}'s ${nameOf(winner, 'slayDisrupts')}: ${o.name} is Disrupted for the rest of the turn.`)
  }
}

// In a challenge: WAP Lizardmen p.37, the Key to the Eternity Chamber (flag challengeWard 5, challengeFoeLast): his Ward
// save, and his opponent Always Strikes Last.
export function challengeBlows (me, foe, g) {
  const who = [foe.unit, foe.model ? foe.host : null].filter(Boolean)
  if (!who.some(x => flagOf(x, 'challengeFoeLast'))) return g
  const I = g.init > 50 ? g.init - 100 : g.init
  return { ...g, init: 0.5 + Math.max(0, Math.min(10, I)) / 100, label: `${g.label} (Always Strikes Last)` }
}

// WAP Nippon p.40, the Red Daemon Armour (flag oneAttacker): only one enemy in base contact, chosen by the wearer, may
// direct its attacks at him. `plan` is the blows about to be struck; those at him are cut to one model's.
export async function oneAttackerOnly (game, plan, ask) {
  const wearers = [...new Set(plan.map(p => p.b).filter(b => flagOf(b, 'oneAttacker')))]
  for (const w of wearers) {
    const at = plan.filter(p => p.b === w && !p.g.stomp && !p.g.breath)
    if (!at.length) continue
    const label = p => `${p.a.name} (${p.g.attacks} Attack${s(p.g.attacks)}, Strength ${p.g.s})`
    const pick = at.length > 1 && ask ? await ask(`${w.name}'s ${nameOf(w, 'oneAttacker')}: which one enemy may strike?`, at.map(p => [label(p), p]), { side: w.side }) : at[0]
    for (const p of at) plan.splice(plan.indexOf(p), 1)
    plan.push({ ...(pick || at[0]), g: { ...(pick || at[0]).g, n: 1 } })
    say(game, 'roll', `${w.name}'s ${nameOf(w, 'oneAttacker')}: only one model, of ${(pick || at[0]).a.name}, may attack.`)
  }
}

// WAP Northland p.28, Dragonslayer (flag fearVsDragons): its wielder causes Fear in Dragons, immune or not.
export const frightensDragon = (u, e) => /Dragon/i.test(`${e.name} ${rulesOf(e).join(' ')} ${(e.troopType || []).join(' ')}`) && [u, ...joinedOf(u)].some(c => flagOf(c, 'fearVsDragons'))
