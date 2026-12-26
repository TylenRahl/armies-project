// Arcane items and other magic items that act on spells and Wizards (magic-item__*.md). The casting and
// dispelling steps they change are in magic.js; this file holds their own effects.

import { chaliceLd } from './knightland.js'
import { say } from './game.js'
import { d6, rollDice } from './dice.js'
import { isDead, distanceBetween, alive } from './units.js'
import { addEffect } from './spells.js'
import { hostOf } from './joining.js'
import { spendItem, itemLeft } from './items.js'
import { applyWounds, saveFor } from './damage.js'
import { testLeadership } from './dice.js'

// tow: magic-item__becalming-orb.md — its Bound spell (Hex, 8+, Self; Power Level 1): until your next Start of
// Turn, enemy Wizards within 15" of the caster add 2 to the casting value of any spell they attempt.
export function becalm (game, u, { radius = 15, spell = 'Becalming Orb' } = {}) {
  addEffect(game, { kind: 'becalm', category: 'Hex', spell, radius, side: u.side, casterId: u.id, until: 'nextStartOfTurn', say: `The ${spell} fades: the Winds of Magic blow freely again.` })
  say(game, 'good', `${u.name}'s ${spell}: enemy Wizards within ${radius}" add 2 to their casting values until its next Start of Turn.`)
}
// tow: special-rules__storm-call.md — a Dragon Ogre Elder's Bound spell (Magic Missile, 7+, Self; Power Level 1), cast
// even while engaged: every unit within 6" of it (friend or foe, engaged or not, itself too) suffers D3 S4 hits, AP -1
// tow: magic-item__master-rune-of-calm.md — its Bound spell (Hex, 8+/11+, Self; Power Level 2): enemy Wizards within
// 18" (36" at 11+) add 2 to their casting values until your next Start of Turn
// The casting value a Wizard must reach for a spell (the Becalming Orb raises it)
export function castingValueFor (game, u, s) {
  const orb = (game.effects || []).some(e => e.kind === 'becalm' && e.side !== u.side && (() => { const c = game.units.find(x => x.id === e.casterId); return c && !c.status.removed && !isDead(c) && distanceBetween(hostOf(game, c) || c, hostOf(game, u) || u) <= (e.radius || 15) })())
  // tow: spell__drain-magic.md: within 24" of an enemy caster with Drain Magic in play, +2
  const drain = (game.effects || []).some(e => e.kind === 'drainMagic' && e.side !== u.side && (() => { const c = game.units.find(x => x.id === e.casterId); return c && !c.status.removed && !isDead(c) && distanceBetween(hostOf(game, c) || c, hostOf(game, u) || u) <= 24 })())
  return s.castingValue + (orb ? 2 : 0) + (drain ? 2 : 0)
}

// tow: magic-item__scroll-of-transmogrification.md — the casting Wizard, failing a D6 roll of its Level or less,
// becomes a frog: no casting or dispelling, no equipment, every characteristic but Wounds 1; each Start of
// Turn a D6, 4+ and it returns to normal.
export function transmogrify (game, w) {
  if (w.status.frog || w.status.removed || isDead(w)) return
  w.status.frog = { profiles: w.models.map(m => m.profile), kit: w.kit, mount: w.mount }
  for (const m of w.models) m.profile = Object.fromEntries(Object.entries(m.profile).map(([k, v]) => [k, k === 'W' || typeof v !== 'number' ? v : 1]))
  w.kit = { ...w.kit, melee: [], ranged: [], shield: false, barding: false, armourBase: 7, armourBonus: 0, fixedArmour: null, breath: null }
  say(game, 'bad', `${w.name} is turned into a FROG: no spells, no equipment, every characteristic but Wounds 1.`)
}
export function frogsRecover (game, side) {
  for (const w of game.units.filter(u => u.side === side && u.status.frog && !u.status.ladyFrog && !u.status.removed && !isDead(u))) {
    const r = d6(game.rng)
    if (r < 4) { say(game, 'roll', `${w.name} (a frog): D6 = ${r}, needs 4+ — still a frog.`); continue }
    const f = w.status.frog
    w.models.forEach((m, i) => { m.profile = { ...f.profiles[i] } })
    w.kit = f.kit
    w.status.frog = null
    say(game, 'good', `${w.name} (a frog): D6 = ${r} — it returns to normal (but keeps a love of water).`)
  }
}

// tow: magic-item__staff-of-quietude.md — in its Command sub-phase, a Leadership test: passed, every Remains in
// Play spell in play is dispelled, friendly ones too.
// tow: magic-item__arch-lightning-rod.md — single use, in its Command sub-phase and not engaged, a test of its own
// unmodified Leadership: passed, enemy units cannot use Fly (X) until your next Start of Turn.
// (magic-item__falcon-horn-of-the-founder-knight.md works as the Arch-Lightning Rod does)
export const ARCANE_COMMAND = ['staff-of-quietude', 'arch-lightning-rod', 'falcon-horn-of-the-founder-knight']
const ownLd = u => Math.max(...alive(u).map(m => m.profile.Ld ?? 0))
export function useArcaneCommand (game, u, id) {
  const t = testLeadership(game.rng, chaliceLd(game, u, ownLd(u)))
  if (id === 'staff-of-quietude') {
    u.status.quietudeTurn = `${game.round}:${game.active}`
    say(game, 'roll', `${u.name} raises the Staff of Quietude: Leadership test ${t.dice.join('+')} = ${t.total} against ${ownLd(u)} — ${t.passed ? 'passed' : 'failed'}.`)
    if (!t.passed) return { ok: true }
    const rip = (game.effects || []).filter(e => e.until === 'casterGone' || e.kind === 'hexRIP' || e.kind === 'vortex' || e.rip)
    for (const e of rip) { if (e.revert) e.revert(); if (e.say) say(game, '', e.say) }
    game.effects = (game.effects || []).filter(e => !rip.includes(e))
    say(game, 'good', `Staff of Quietude: ${rip.length} Remains in Play spell${rip.length === 1 ? '' : 's'} dispelled.`)
    return { ok: true }
  }
  spendItem(u, id)
  say(game, 'roll', `${u.name} raises the ${id === 'falcon-horn-of-founderKnight' ? 'Falcon-horn of the Founder Knight' : 'Arch-Lightning Rod'} (single use): Leadership test ${t.dice.join('+')} = ${t.total} against ${ownLd(u)} — ${t.passed ? 'passed' : 'failed'}.`)
  if (!t.passed) return { ok: true }
  const enemies = game.units.filter(x => x.side !== u.side)
  for (const x of enemies) x.status.grounded = (x.status.grounded || 0) + 1 // (counted: two such effects end one at a time)
  addEffect(game, { kind: 'grounded', side: u.side, casterId: u.id, until: 'nextStartOfTurn', revert: () => { for (const x of enemies) x.status.grounded = Math.max(0, (x.status.grounded || 0) - 1) }, say: 'The Arch-Lightning Rod falls quiet: enemy fliers may Fly again.' })
  say(game, 'good', `Arch-Lightning Rod: no enemy unit may Fly until ${u.name}'s next Start of Turn.`)
  return { ok: true }
}
export function arcaneCommandItems (game, u) {
  if (game.sub !== 'start' || u.side !== game.active || u.status.removed || !u.placed || u.status.frog) return []
  const out = []
  if ((u.items || []).includes('staff-of-quietude')) out.push({ id: 'staff-of-quietude', name: 'Staff of Quietude', why: u.status.quietudeTurn === `${game.round}:${game.active}` ? 'already used this turn' : null })
  if ((u.items || []).includes('falcon-horn-of-the-founder-knight') && itemLeft(u, 'falcon-horn-of-the-founder-knight') > 0) out.push({ id: 'falcon-horn-of-the-founder-knight', name: 'Falcon-horn of the Founder Knight', why: u.status.engaged || hostOf(game, u)?.status.engaged ? 'not while engaged in combat' : null })
  if ((u.items || []).includes('arch-lightning-rod') && itemLeft(u, 'arch-lightning-rod') > 0) out.push({ id: 'arch-lightning-rod', name: 'Arch-Lightning Rod', why: u.status.engaged || hostOf(game, u)?.status.engaged ? 'not while engaged in combat' : null })
  return out
}

// tow: magic-item__feedback-scroll.md — used instead of a Wizardly dispel; the spell is cast as normal, then two
// D6: for each 4+ the casting Wizard loses a single Wound.
export function feedback (game, caster) {
  const r = rollDice(game.rng, 2)
  const n = r.filter(d => d >= 4).length
  say(game, 'roll', `Feedback Scroll: ${r.join(', ')} — ${caster.name} loses ${n} Wound${n === 1 ? '' : 's'}.`)
  if (n) applyWounds(game, caster, n, 'the Feedback Scroll')
}
// tow: magic-item__scroll-of-transmogrification.md — then a D6 equal to or under the caster's Level, or a frog
export function transmogrificationRoll (game, caster, level) {
  const r = d6(game.rng)
  say(game, 'roll', `Scroll of Transmogrification: ${caster.name} rolls ${r}, needs ${level} or less — ${r <= level ? 'it keeps its shape' : 'it fails'}.`)
  if (r > level) transmogrify(game, caster)
}

// tow: magic-item__twin-tailed-wand.md — a miscast: instead of the Miscast table, D3 wounds with no armour or
// Regeneration save (Ward as normal)
export function wandBackfire (game, u) {
  const n = Math.ceil(d6(game.rng) / 2)
  const sv = saveFor(u, { magical: true, autoHit: true })
  let un = n
  if (sv.ward) { const d = rollDice(game.rng, n); const k = d.filter(x => x >= sv.ward).length; say(game, 'roll', `${u.name} Ward save ${sv.ward}+: [${d.join(' ')}] — ${k} saved.`); un -= k }
  say(game, 'bad', `${u.name} miscasts with the Twin-tailed Wand: overwhelmed by the Winds of Magic, D3 = ${n} wounds (no armour or Regeneration save) — ${un} suffered.`)
  if (un) applyWounds(game, u, un, 'the Twin-tailed Wand')
}

export const glowyAmulet = (game, w, target) => !w.status?.frog && (w.items || []).includes('glowy-green-amulet') && itemLeft(w, 'glowy-green-amulet') > 0 && !!target?.id && (target === w || hostOf(game, w) === target)

