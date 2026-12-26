// Desert Dead army rules (WAP Desert Dead, sources/text/desert-dead.txt). Reaches the engine only through the registry (index.js).
// Mechanical here: Undead (Animated Construct, Fear, Unstable), the Hierophant (Regeneration (6+) for it and its unit, Grand Hierophant 5+,
//   its fall: Leadership tests at the end of the phase and at each friendly turn start, replacement by a Leadership test),
//   Indomitable (via the engine's Unstable code), Stone Shaper / Master Stone Shaper (Regeneration and Indomitable for monstrous
//   units within 12"), Wrath of the Creator, Frantic Fervour, Covenant of Power (+1 Power die per Casket), Spirit Conduit
//   (+1 to cast), Necromantic Reservoir (+1 to cast per 5 Bastethi), Hieroglyphs of Protection (Magical Ward 6+),
//   Entombed Beneath the Sands (Ambushers + exported emerge/mishap functions), the Casket Guard / Tomb Guard Crew "only" rules.
// Also wired via the engine-hooks round: My Will Be Done (stat hook, the passive WAP version; the old Command-phase version in
//   tombkings.js/ui still exists beside it).
// WIRED in the shared-engine gaps round: Curse of the Necropolis (modelsSlain), Unleashed Souls, Curse of the Fallen, Curse of Imperishable King (unitDestroyed).
//   Still missing: Scarab Prince Scarab Prince death hits (Poisoned S1), the killer is unknown for Unstable/spell sources.
// NEEDS HOOK (still missing): Arrows of Aspqueen (toHitShot is a sum and does not see the other modifiers, so "ignore all but item/spell"
//   cannot be expressed), Cloud of Dust (no hook reads the TARGET's army on a shooting roll: toHitShot runs for the shooter's army, and
//   shooting.js never reads toHitAgainst/enemyAura 'toHit'), Curse of the Necropolis (no hook on a model removed by shooting/spells;
//   deathblow is close-combat only, and the old tombkings.js version still fires in damage.js, so wiring would double it),
//   Banner of the King and Indomitable reduction of the engine's own Unstable wounds (no hook; they only feed the Hierophant's fall here),
//   Sworn Bodyguard (no wound-allocation hook), Screaming Skulls panic (no hook on a war machine's casualties), Unstoppable Assault
//   (extra Attacks must appear mid-combat as wounds are inflicted; extraAttacks is read once per attack group), Unleashed Souls (no hook
//   on a unit being destroyed), Entombed arrival (ambush marker/scatter is not driven by any deployment hook; entombedRoll is not called),
//   Curse of the Fallen / Imperishable King / Scarab Prince death hits (no on-death hook).
// NOT mechanical (logged text for the players): Light of Death / Protection, Wards of the Gods, Great Titan special attacks and
//   Shrine of Eternities, Master Artisan, The Stone Host of White City, Scythan Warriors, Imperishable King's Champion (challenge ward), the Lore of
//   Old Desert spells (data/wap/lores.js).
import { registerArmy } from './index.js'
import { say } from '../game.js'
import { rollDice, d3, scatterDie, artilleryDie } from '../dice.js'
import { distanceBetween } from '../units.js'
import { itemFlag } from '../items.js'
import { wizardLevel } from '../magic.js'
import { leadershipTest } from '../leadership.js'
import { applyWounds } from '../damage.js'
import { spellHits } from '../spells.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r.toLowerCase() === n.toLowerCase() || r.toLowerCase().startsWith(n.toLowerCase() + ' ('))
const alive = u => !!u && !u.status?.removed && (u.models || []).some(m => m.wounds > 0)
const liveModels = u => (u?.models || []).filter(m => m.wounds > 0).length
const joinedAlive = u => (u?.joined || []).filter(alive)
const isTK = u => u?.army === 'desert-dead'
const sideUnits = (g, side) => (g?.units || []).filter(u => u.side === side && isTK(u))
const isCharacter = u => (u?.troopType || []).includes('Character') || u?.category === 'characters'
const isMonstrous = u => (u?.troopType || []).some(t => /^Monst(rous|er)/.test(t))
const near = (g, a, b, r) => !!g && a.placed && b.placed && distanceBetween(a, b) <= r

// ---------------------------------------------------------------------------------------------------------------------
// WAP Desert Dead p.4 (The Hierophant): the army's Wizard with the highest Wizard Level (ties: the player's choice, here the first in
// the list) is the Hierophant. It and all models in its unit have Regeneration (6+). Grand Hierophant (p.34): Regeneration (5+) instead.
export function designateHierophant (g, side) {
  if (sideUnits(g, side).some(u => u.status?.hierophant) || g.tkHierophant?.[side]?.fallen) return null // (already chosen: alive, or fallen)
  const wiz = sideUnits(g, side).filter(u => alive(u) && wizardLevel(u) > 0)
  wiz.sort((a, b) => wizardLevel(b) - wizardLevel(a))
  const best = wiz[0]
  if (best) best.status.hierophant = true
  return best || null
}
const hierophantOf = u => [u, ...joinedAlive(u)].find(c => c.status?.hierophant) || null
const hostOf = (g, c) => (g?.units || []).find(h => (h.joined || []).includes(c)) || null
// the Regeneration value a unit has from the Hierophant (null if none): 'Grand Hierophant of Sand City' (p.34) makes it 5+
export function hierophantRegen (u) {
  const h = hierophantOf(u)
  if (!h) return null
  return has(h, 'Grand Hierophant of Sand City') ? '5+' : '6+'
}
// Wounds a unit loses when it fails the Hierophant-fallen Leadership test: the margin, less Indomitable (p.4) and Banner of the King (p.4)
export const fallenWounds = (margin, { indomitable = 0, banner = 0 } = {}) => Math.max(0, margin - indomitable - banner)

// p.4 (The Hierophant): the end of the phase it fell, and the start of every friendly turn after: each friendly Undead unit that is
// not a character takes a Leadership test; the failed margin in Wounds, no saves, spread as from shooting. A replacement
// (a friendly Old Desert Wizard character passing a Leadership test at the start of the turn) ends it.
export function hierophantFallen (g, side) {
  const st = (g.tkHierophant ||= {})
  return !!st[side]?.fallen
}
export function checkHierophantFall (g, side, { turnStart = false } = {}) {
  const st = (g.tkHierophant ||= {})
  const mine = sideUnits(g, side)
  const h = mine.find(u => u.status?.hierophant)
  if (h && !(alive(h)) && !st[side]?.fallen) {
    st[side] = { fallen: true, by: h.name }
    say(g, 'bad', `${h.name}, the Hierophant, is slain: the magic holding the army together unravels.`)
    return testUnits(g, side)
  }
  if (turnStart && st[side]?.fallen) {
    // p.4: a friendly Wizard character who knows the Lore of Old Desert may become the new Hierophant by passing a Leadership test
    const cand = mine.filter(u => alive(u) && !u.status.fleeing && isCharacter(u) && wizardLevel(u) > 0).sort((a, b) => wizardLevel(b) - wizardLevel(a))[0]
    if (cand) {
      const t = leadershipTest(g, cand, { label: `${cand.name} - becoming the new Hierophant (WAP Desert Dead p.4)` })
      say(g, 'roll', t.text)
      if (t.passed) { for (const u of mine) delete u.status.hierophant; cand.status.hierophant = true; st[side] = { fallen: false }; say(g, 'good', `${cand.name} is the new Hierophant.`); return 0 }
    }
    return testUnits(g, side)
  }
  return 0
}
function testUnits (g, side) {
  let lost = 0
  for (const u of sideUnits(g, side).filter(u => alive(u) && u.placed && !isCharacter(u) && has(u, 'Undead'))) {
    const t = leadershipTest(g, u, { label: `${u.name} - the Hierophant has fallen (WAP Desert Dead p.4)` })
    say(g, 'roll', t.text)
    if (t.passed) continue
    const margin = Math.max(0, (t.total ?? 0) - (t.need ?? 0))
    const ind = unstableReduction(g, u)
    const n = fallenWounds(margin, ind)
    say(g, 'bad', `${u.name} failed by ${margin}${ind.indomitable || ind.banner ? `, less ${ind.indomitable + ind.banner}` : ''}: ${n} Wound${n === 1 ? '' : 's'}, no saves.`)
    if (n) lost += applyWounds(g, u, n, 'the Hierophant has fallen')
  }
  return lost
}

// WAP Desert Dead p.4 (Indomitable, Banner of the King): Indomitable models (the unit, or a joined character) suffer 1 Wound less from
// Unstable or the Hierophant's fall; units within 12" of the army's battle standard suffer D3 less (the higher of the two applies).
// `roll` is injectable for tests (the D3).
export function unstableReduction (g, u, roll = () => d3(g.rng)) {
  const indomitable = [u, ...joinedAlive(u)].some(c => has(c, 'Indomitable')) ? 1 : 0
  const bsb = (g?.units || []).find(c => isTK(c) && c.side === u.side && c.isBSB && alive(c) && c.placed && (c === u || (u.joined || []).includes(c) || near(g, hostOf(g, c) || c, u, 12)))
  const banner = bsb ? Math.max(0, roll() - indomitable) : 0
  return { indomitable: bsb && banner > 0 ? 0 : indomitable, banner: bsb && banner > 0 ? banner + indomitable : 0 }
}

// ---------------------------------------------------------------------------------------------------------------------
// WAP Desert Dead p.4 (My Will Be Done): an Undead unit accompanied by a character with the rule uses that character's unmodified
// Weapon Skill (the highest if several), no effect on mounts or other characters except Tomb Heralds. Pure: the WS the unit's
// rank and file fight with. Wired through the 'stat' hook below (combat.js reads WS for attacker and defender).
export function willBeDoneWS (u, game = null) {
  // (flag willAura6: the rule reaches every friendly Undead unit within 6" of its bearer, not just the unit he joined — the
  // Crown of Old Desert, WAP Desert Dead p.31)
  const far = game ? (game.units || []).filter(c => c.side === u.side && c.placed && !c.status?.removed && c.models?.some(m => m.wounds > 0) && has(c, 'My Will Be Done') && itemFlag(c, 'willAura6', { personal: true }) && !joinedAlive(u).includes(c) && distanceBetween(game.units.find(h => h.id === c.status?.joinedTo) || c, u) <= 6) : []
  const kings = [...joinedAlive(u).filter(c => has(c, 'My Will Be Done')), ...far]
  if (!has(u, 'Undead') || !kings.length) return null
  return Math.max(...kings.map(c => Math.max(0, ...(c.models || []).filter(m => m.wounds > 0 && m.role !== 'mount').map(m => m.profile?.WS ?? 0))))
}

// WAP Desert Dead p.3 (Arrows of Aspqueen): shooting ignores every to-hit modifier that is not from a magic item or spell.
// Pure: given the modifiers [{value, source:'item'|'spell'|'other'}] returns the total to apply. Not wired (no shooting modifier hook).
export const arrowsOfAsaphMods = mods => mods.filter(m => m.source === 'item' || m.source === 'spell').reduce((s, m) => s + m.value, 0)

// WAP Desert Dead p.15 (Necrolith Bone Dragon, Cloud of Dust): -1 To Hit for enemy missile attacks. Pure; not wired.
export const cloudOfDust = (target, shooting) => (shooting && has(target, 'Cloud of Dust') ? -1 : 0)

// WAP Desert Dead p.3 (Curse of the Necropolis): a model removed from play: the responsible enemy unit takes D6 S5 (Tomb King),
// D6 S4 (Tomb Prince) or D3 S3 (Mummy) hits, Ignores Armour Saves. A character killer takes them alone. Returns {n, s}. Pure.
export function curseOfNecropolis (u, rng) {
  const m = (u.models || [])[0]
  const name = `${u.entryId} ${u.name}`.toLowerCase()
  if (/king|imperishable[ -]king|asp[ -]queen/.test(name)) return { n: rollDice(rng, 1)[0], s: 5 }
  if (/prince|boy[ -]prince/.test(name)) return { n: rollDice(rng, 1)[0], s: 4 }
  return { n: d3(rng), s: 3, m }
}
export function applyCurse (g, victim, killers, rng = g.rng) {
  if (!has(victim, 'Curse of the Necropolis')) return 0
  let total = 0
  const c = curseOfNecropolis(victim, rng)
  for (const k of killers) { say(g, 'bad', `The Curse of the Necropolis falls on ${k.name}: ${c.n} Strength ${c.s} hits (WAP Desert Dead p.3).`); total += spellHits(g, k, c.n, c.s, 0, { noArmour: true, nonMagical: true, label: 'Curse of the Necropolis: ' }) }
  return total
}

// WAP Desert Dead p.12 (Sworn Bodyguard): a Wound on a Tomb King/Prince in the Herald's unit (not in a challenge): D6, 2+ it goes to the
// Herald, at most one per Herald each phase. Pure: returns whether it is intercepted. Not wired (no wound allocation hook).
export function sworn (g, king, herald, roll, { challenge = false } = {}) {
  if (challenge || !has(herald, 'Sworn Bodyguard')) return false
  const key = `${g.round}:${g.phase}`
  if (herald.status.swornPhase === key) return false
  const r = roll()
  if (r < 2) return false
  herald.status.swornPhase = key
  return true
}

// WAP Desert Dead p.25 (Screaming Skulls): a unit suffering casualties from the catapult takes a Panic test, at -1 Leadership on Heavy Casualties.
export const screamingSkullsPanic = heavy => ({ panic: true, ldMod: heavy ? -1 : 0 })

// WAP Desert Dead p.29 (Unstoppable Assault): in the turn it charges, each unsaved Wound gives +1 Attack, to a maximum of +5.
export const unstoppableAssaultAttacks = (charged, unsavedWounds) => (charged ? Math.min(5, unsavedWounds) : 0)

// WAP Desert Dead p.27 (Unleashed Souls): the Casket destroyed: a D6 per unit within 12" (friend or foe), 4+ = D6 S6 hits, Ignores Armour, Magical.
export function unleashedSouls (g, casket) {
  for (const o of (g.units || []).filter(o => o !== casket && o.placed && alive(o) && distanceBetween(o, casket) <= 12)) {
    const r = rollDice(g.rng, 1)[0]
    if (r < 4) { say(g, 'roll', `Unleashed Souls pass ${o.name} by (D6 = ${r}).`); continue }
    const n = rollDice(g.rng, 1)[0]
    say(g, 'bad', `UNLEASHED SOULS strike ${o.name} (D6 = ${r}): ${n} Strength 6 hits, no armour saves (WAP Desert Dead p.27).`)
    spellHits(g, o, n, 6, 0, { noArmour: true, label: 'Unleashed Souls: ' })
  }
}

// WAP Desert Dead p.3 (Entombed Beneath the Sands): scatter die + artillery die from a marker; Hit = stays; arrow = moves the artillery
// number of inches; a misfire (or no room) is a Mishap: 1-2 destroyed, 3-4 delayed a turn, 5-6 enters from a random board edge.
// Pure: returns {hit, inches, misfire, dir} from the dice; Scarab Prince (p.33 Desert Revenant) may re-roll the artillery die.
export function entombedRoll (g, u) {
  const sc = scatterDie(g.rng)
  let ar = artilleryDie(g.rng)
  if (has(u, 'Desert Revenant') || joinedAlive(u).some(c => has(c, 'Desert Revenant'))) { const r = artilleryDie(g.rng); say(g, 'roll', `Desert Revenant: artillery die re-rolled (${ar} -> ${r}).`); ar = r }
  return { scatter: sc, artillery: ar, misfire: ar === 'misfire', stays: !!sc.hit, inches: sc.hit || ar === 'misfire' ? 0 : ar, angle: sc.angle }
}
export const mishapResult = roll => (roll <= 2 ? 'destroyed' : roll <= 4 ? 'delayed' : 'edge')

// ---------------------------------------------------------------------------------------------------------------------
// WAP Desert Dead p.31 (Curse of the Fallen, Great Titan p.? / Imperishable King's Curse): death hits on enemy units near the slain model, Ignores Armour.
function deathHits (g, u, radius, n, S, label) {
  for (const o of (g.units || []).filter(o => o.side !== u.side && o.placed && alive(o) && distanceBetween(o, u) <= radius)) {
    say(g, 'bad', `${label} strikes ${o.name}: ${n} Strength ${S} hits, Ignores Armour Saves (WAP Desert Dead).`)
    spellHits(g, o, n, S, 0, { noArmour: true, label: `${label}: ` })
  }
}
registerArmy('desert-dead', {
  // p.3 Curse of the Necropolis: each model with it removed by an identifiable enemy unit costs that unit hits (modelsSlain hook)
  modelsSlain: (g, u, ctx) => { if (ctx?.killer && alive(ctx.killer) && has(u, 'Curse of the Necropolis')) for (let i = 0; i < ctx.slain; i++) applyCurse(g, u, [ctx.killer], g.rng) },
  // p.27 Unleashed Souls (Casket), Curse of the Fallen (Great Titan: 2D6 S2 within 6"), Curse of Imperishable King (2D6 S2 within 2D6")
  unitDestroyed: (g, u) => {
    if (has(u, 'Unbound Spirits') || has(u, 'Unleashed Souls') || /casket/i.test(u.entryId || '')) unleashedSouls(g, u)
    if (has(u, 'Curse of the Fallen')) deathHits(g, u, 6, rollDice(g.rng, 2).reduce((a, b) => a + b, 0), 2, 'Curse of the Fallen')
    if (has(u, 'The Curse of Imperishable King')) deathHits(g, u, rollDice(g.rng, 2).reduce((a, b) => a + b, 0), rollDice(g.rng, 2).reduce((a, b) => a + b, 0), 2, 'The Curse of Imperishable King')
  },
  // p.4 My Will Be Done: the host unit's own models (not mounts, not the joined characters, which are separate units) use the king's WS
  stat: (g, u, ctx) => {
    if (ctx?.stat !== 'WS' || !ctx.model || ctx.model.role === 'mount' || !(u.models || []).includes(ctx.model)) return 0
    const ws = willBeDoneWS(u, g), own = ctx.model.profile?.WS
    return ws != null && typeof own === 'number' ? ws - own : 0
  },
  // p.28 Great War Sphinx / p.27 Casket of Souls: "Killing Blow (Tomb Guard Crew only)", "Magical Attacks (Casket Guard only)": the parsed
  // unit set holds the plain rule too, which would cover the monster. Drop the plain one when a restricted form exists (same as Dark Elves).
  fieldUnit: (g, u) => {
    for (const r of [...(u.special || [])]) {
      const m = /^(.*) \((?:[\w' ]+ )?only\)$/.exec(norm(r))
      if (m && u.special.has(m[1])) u.special.delete(m[1])
    }
  },
  rulesOf: (g, u, ctx) => {
    const out = []
    const joined = ctx?.joined || u.joined || []
    // p.4 Undead: Animated Construct, Fear, Unstable (they also ignore Independent: left to the engine/log, see report)
    if (has(u, 'Undead')) out.push('Animated Construct', 'Fear', 'Unstable')
    // p.3 Entombed Beneath the Sands: Ambushers (the marker arrival is entombedRoll, not wired)
    if (has(u, 'Entombed Beneath the Sands')) out.push('Ambushers')
    // p.4 The Hierophant, p.34 Grand Hierophant of Sand City: Regeneration (6+) / (5+) for it and all models in its unit
    const rg = hierophantRegen(u)
    if (rg) out.push(`Regeneration (${rg})`)
    // p.13 / p.38 Wrath of the Creator: the Necrotect confers Hatred on its unit; p.38 Frantic Fervour: Visionary Architect confers Frenzy
    if (joined.some(c => alive(c) && has(c, 'Wrath of the Creator'))) out.push('Hatred')
    if (joined.some(c => alive(c) && has(c, 'Frantic Fervour'))) out.push('Frenzy')
    // p.13 Stone Shaper, p.37 Master Stone Shaper: monstrous units within 12": Regeneration (6+) / (5+) and one Wound less from Unstable
    const game = g || ctx?.game
    if (game && u.placed && isMonstrous(u)) {
      const shapers = game.units.filter(c => c.side === u.side && c.placed && alive(c) && (has(c, 'Stone Shaper') || has(c, 'Master Stone Shaper')) && (c === u || near(game, hostOf(game, c) || c, u, 12)))
      if (shapers.length) { out.push(shapers.some(c => has(c, 'Master Stone Shaper')) ? 'Regeneration (5+)' : 'Regeneration (6+)'); out.push('Indomitable') }
    }
    return out
  },
  // p.26 Hieroglyphs of Protection (Tomb Barque): itself and friendly units within 6" of a Barque: Magical Ward (6+)
  wards: (g, u) => {
    if (has(u, 'Hieroglyphs of Protection')) return [{ value: 6, source: 'Hieroglyphs of Protection, Magical Ward (6+) (WAP Desert Dead p.26)' }]
    if (g && (g.units || []).some(c => c.side === u.side && alive(c) && c.placed && has(c, 'Hieroglyphs of Protection') && near(g, c, u, 6))) return [{ value: 6, source: 'Hieroglyphs of Protection, Magical Ward (6+) (WAP Desert Dead p.26)' }]
    return []
  },
  // p.27 Covenant of Power: +1 Power die per Casket of Souls in the army
  magicPool: (g, u, ctx) => (ctx.kind === 'power' ? (g.units || []).filter(c => isTK(c) && c.side === ctx.side && alive(c) && has(c, 'Covenant of Power')).length : 0),
  // p.29 Hierotitan, Spirit Conduit: friendly Wizards within 12": +1 casting. p.24 Bastethi, Necromantic Reservoir: +1 per 5 models in the unit
  castModifier: (g, u) => {
    let n = has(u, 'Necromantic Reservoir') ? Math.floor(liveModels(u) / 5) : 0
    if (g && wizardLevel(u) > 0 && u.placed && (g.units || []).some(c => c.side === u.side && c !== u && alive(c) && c.placed && has(c, 'Spirit Conduit') && near(g, hostOf(g, c) || c, u, 12))) n += 1
    return n
  },
  // p.4 The Hierophant: choose it when the army is deployed; its fall is checked at the end of every phase and at each friendly turn start
  deployment: (g, u) => { designateHierophant(g, u.side) },
  phaseEnd: g => { for (const side of [0, 1]) if (sideUnits(g, side).length) checkHierophantFall(g, side) },
  turnStart: g => { if (sideUnits(g, g.active).length) { designateHierophant(g, g.active); checkHierophantFall(g, g.active, { turnStart: true }) } }
})
