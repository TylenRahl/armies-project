// The Empire's army rules, as the army book writes them (WAP Empire, sources/text/empire.txt).
// Pure: works on the unit record (u.special, u.joined, u.models) and never calls rulesOf (rulesOf calls this).
// Reaches the engine only through the registry (armies/index.js): rulesOf -> empireGrants; hates -> crushTheWeak;
// testDice -> Cold-blooded (Hold the Line); chargeRange -> pantherCharge. (regiments.js -> State Troops.)
// Still missing hooks (see end of file): Black Bear Leadership re-rolls and Outnumber, Griffon charge-reaction/challenge bans,
// Encarmine rank loss, Implacable/Old Reliable/Von Zeppel weapons. (Founder's Hammer's re-roll of 1s on armour: rerollArmour1s below.)

import { registerArmy } from './index.js'
import { say } from '../game.js'
import { d3, rollDice, artilleryDie, testLeadership } from '../dice.js'
import { addEffect } from '../spells.js'
import { hostOf } from '../joining.js'
import { leadershipTest } from '../leadership.js'
import { canStandAndShoot, declareCharge, resolveCharge } from '../charge.js'
import { standAndShoot } from '../shooting.js'
import { rankBonus } from '../combat.js'
import { applyWounds } from '../damage.js'
import { spellHits } from '../spells.js'
import { distanceBetween } from '../units.js'
import { currentGame } from '../knightland.js'

const has = (u, name) => [...(u?.special || [])].some(r => r === name || r.startsWith(name + ' (') || r.startsWith(name))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]

// WAP Empire p.5 (Knightly Orders): the rules each Order gives its models. The chosen Order's name lands in u.special
// (adapter.js sends the Knightly Order choice there). Orders with a conditional effect are in their own functions below.
export const ORDER_RULES = {
  'Palace Guard Knights': ['Stubborn'], // p.5
  'Knights of the White Wolf': ['Crush the Weak', 'White Wolf Cloak'], // p.5
  'Black Guard of Gravefather': ['Fear', 'Independent'], // p.5
  'Knights Griffon': ['Disciplined'], // p.5 (also: no Flee reaction, no refusing a challenge, ignore Swiftstride when fleeing)
  'Knights of the Everlasting Light': ['Magical Attacks'], // p.5
  "Knights of Founder's Blood": ['Inspiring Presence (6)'], // p.5
  'Knights of the Twin-Tailed Orb': ['Flaming Attacks', 'Frenzy'] // p.5
}
// The Order a unit (or a model-carrying character) belongs to, by the name the builder put in u.special.
export const orderOf = u => Object.keys(ORDER_RULES).concat(['Knights Panther', 'Knights of the Blazing Sun', 'Knights of the Black Bear', 'Knights Encarmine', 'Sons of Seafather']).find(n => u?.special?.has?.(n)) || null

// WAP Empire p.14 (Commanders, Hold the Line): a model with it in a unit with State Troops gives the unit Cold-blooded
// when taking Break tests. Leader of Men (Emperor, p.?): his Hold the Line also affects units of Palace Guard Knights.
// (The Cold-blooded rule's own text is not in the extracted rulebook; the engine reads it as 3D6, highest discarded, as the
// Valorous Standard does, combat.js Break test.)
export function holdTheLine (u) {
  const cs = withJoined(u)
  const state = has(u, 'State Troops')
  const reiks = u?.special?.has?.('Palace Guard Knights') && cs.some(c => has(c, 'Leader of Men'))
  return (state || reiks) && cs.some(c => has(c, 'Hold the Line'))
}

// Rules granted to a unit by the above; `joined` as rulesOf passes it. Called from rulesOf (units.js).
export function empireGrants (u, joined = []) {
  const out = []
  const o = orderOf(u)
  if (o && ORDER_RULES[o]) out.push(...ORDER_RULES[o])
  if (holdTheLine(u)) out.push('Cold-blooded (Break tests)')
  // WAP Empire p.4 (Priests of Wolffather): High Priests/Warrior Priests of Wolffather have Crush the Weak and White Wolf Cloak.
  // p.4 (Warriors of Wolffather): Crush the Weak replaces the Militia special rule.
  if (has(u, 'Battle Prayers of Wolffather') || has(u, 'Warriors of Wolffather')) out.push('Crush the Weak')
  if (has(u, 'Battle Prayers of Wolffather')) out.push('White Wolf Cloak')
  // p.5 (Founder's Hammer upgrade): Impact Hits (2D6)
  if (u?.equipment === "Founder's Hammer" && has(u, 'Steam Engine')) out.push('Impact Hits (2D6)')
  return out
}

// WAP Empire p.4 (Crush the Weak): Hatred against enemy models with a lower WS, S, T or Ld than they have.
// Compared on the rank-and-file models of each side (a character joined to a unit counts for its own models only).
const front = u => (u?.models || []).find(m => m.wounds > 0 && m.role === 'rank') || (u?.models || []).find(m => m.wounds > 0)
export function crushTheWeak (a, b) {
  const holders = withJoined(a).filter(c => has(c, 'Crush the Weak'))
  if (!holders.length) return false
  const foe = front(b)?.profile
  if (!foe) return false
  return holders.some(h => {
    const me = front(h)?.profile
    return me && ['WS', 'S', 'T', 'Ld'].some(k => typeof me[k] === 'number' && typeof foe[k] === 'number' && foe[k] < me[k])
  })
}

// WAP Empire p.5 (Knights Panther): a unit where all models have the upgrade adds an extra D3" to its charge distance.
export const pantherCharge = u => !!u && has(u, 'Knights Panther') && withJoined(u).every(c => has(c, 'Knights Panther'))

// WAP Empire p.3 (State Troops): when an enemy declares a charge against a State Troops unit and it Holds or Stands &
// Shoots, each non-fleeing, unengaged State Troops unit within 3" may make a Support Fire or Support Charge action (Ld test,
// re-rolled if the unit has a Leader); once per unit per turn for Support Fire / Stand & Shoot / Support Charge.
export const isStateTroops = u => has(u, 'State Troops')
export function canSupport (d, charged, dist, { turn, reaction }) {
  return isStateTroops(d) && d !== charged && isStateTroops(charged) && ['hold', 'standAndShoot'].includes(reaction) &&
    dist <= 3 && !d.status?.fleeing && !d.status?.engaged && d.status?.supportTurn !== turn
}
// Support Fire only if a model has a missile weapon and the range to the charger exceeds the charger's Movement (p.3).
export const canSupportFire = (d, rangeToCharger, chargerMove) => !!d.ranged && rangeToCharger > chargerMove

// WAP Empire p.47-48 (Steam Tank, Steam Engine). Pure: `rng` is the game's seeded source returning rolls.
export const STEAM_MAX = 6 // p.47: declare 0 to 6 Steam Points
export const STEAM_MOVE_CAP = 3 // p.47: at most 3 Points in the engine, +4" Movement each
// p.47-48 (Founder's Hammer): may use up to 4 Steam Points in each Movement phase instead of 3 (it has no cannon or gun)
export const steamMoveCap = u => u?.equipment === "Founder's Hammer" ? 4 : STEAM_MOVE_CAP
export const steamMove = (points, cap = STEAM_MOVE_CAP) => 4 * Math.min(points, cap)
// p.47: steam cannon range 12" for the first Point, +12" per further one, to 36"
export const steamCannonRange = points => points <= 0 ? 0 : Math.min(36, 12 * points)
// p.47: steam gun Strength 2 with one Point, +1 per further Point, to 4
export const steamGunStrength = points => points <= 0 ? 0 : Math.min(4, 1 + points)
// p.47: roll an artillery dice; greater than current Wounds, or a misfire, means roll the Boiler Mishap chart
export function boilerCheck (artillery, misfire, wounds) { return misfire || artillery > wounds }
// p.47-48 Steam Boiler Mishap chart: roll D6 + Steam Points currently held
export function boilerMishap (d6, points) {
  const t = d6 + points
  if (t <= 4) return { total: t, result: 'Minor Leak', losePoints: 1 }
  if (t <= 6) return { total: t, result: 'Valve Locked', noEngine: true }
  if (t <= 8) return { total: t, result: 'Emergency Vent', losePointsD3: true, hits: { n: '2D6', S: 2 } }
  if (t <= 10) return { total: t, result: 'Dangerous Overpressure', d3GainPointsLoseWounds: true }
  return { total: t, result: 'Kaboom', hits: { n: '2D6', S: 4, range: 6 }, removed: true }
}

// WAP Empire p.5 (Knights of the Blazing Sun): when a unit where the majority of models have the upgrade declares a charge,
// the unit charged has -1 Weapon Skill for the turn. Applied here to close combat to-hit against the charger (toHitAgainst);
// the -1 Ballistic Skill part is not wired (no hook for the defender's shooting).
export function blazingSunPenalty (u) {
  if (!u?.status?.charged) return 0
  const cs = withJoined(u); const total = cs.reduce((a, c) => a + c.models.filter(m => m.wounds > 0).length, 0)
  const sun = cs.filter(c => c.special?.has?.('Knights of the Blazing Sun')).reduce((a, c) => a + c.models.filter(m => m.wounds > 0).length, 0)
  return sun * 2 > total ? -1 : 0
}
// WAP Empire p.5 (Sons of Seafather): the models (not their mounts) gain +1 To Hit in the first round of close combat.
export const sonsOfManannHit = (u, ctx) => !ctx?.shooting && !ctx?.isMount && u?.special?.has?.('Sons of Seafather') && (u.status?.roundsInCombat || 0) === 0 ? 1 : 0
// WAP Empire p.5 (Knights Encarmine): may re-roll 1's To Hit (the Parry re-roll, and the loss of rank bonus/Steadfast, are not wired).
export const encarmineRerollOnes = u => !!u?.special?.has?.('Knights Encarmine')

// WAP Empire p.5 (White Wolf Cloak, p.4 rules text): the wearer has Natural Armour (6+) against missile attacks only. The
// rulesOf hook cannot see the attack, so it grants the rule while the game is in the Shooting phase (the only phase where
// missile saves are made); saveFor then combines it as normal Natural Armour (WAP Rulebook p.46).
export const whiteWolfCloak = (u, game) => !!game && game.phase === 'shooting' && (has(u, 'White Wolf Cloak') || u?.special?.has?.('Knights of the White Wolf'))
// WAP Empire p.5 (Knights of the Black Bear): always counts as having one more rank for Steadfast (steadfastRank hook).
export const blackBearRank = u => !!u?.special?.has?.('Knights of the Black Bear')
// WAP Empire p.5 (Knights of the Blazing Sun, the Ballistic Skill part): the unit charged by a Blazing Sun unit has -1 BS for
// the turn. Read for the shooter: true when a Blazing Sun unit that charged it this turn is in play (toHitShot).
export function blazingSunBS (game, shooter) {
  return !!game && game.units.some(o => o.side !== shooter.side && !o.status?.removed && o.status?.declaredCharge?.target === shooter.id && blazingSunPenalty(o) < 0)
}

// ---------------------------------------------------------------------------------------------------------------
// Steam Engine wired into the turn (WAP Empire p.47-48). At the start of the Movement phase of its owner's turn each
// Steam Tank declares its Steam Points, rolls the boiler check, and spends the Points. The split is the plan in
// u.status.steamPlan = { generate, engine, cannon, gun } (the view sets it before the phase; the default is the one
// below). Points left over are lost at the end of the turn (p.47). The Engine Points set u.status.steamBonus, which the
// engine adds to Movement (the Steam Tank's printed M is '*', so its Movement is 4" per Engine Point, max 3 Points, p.47).
const isSteamTank = u => has(u, 'Steam Engine') && !u.status?.removed && u.models?.some(m => m.wounds > 0)
export const DEFAULT_STEAM_PLAN = { generate: 6, engine: 3, cannon: 2, gun: 1 }
const woundsOf = u => u.models.filter(m => m.wounds > 0).reduce((a, m) => a + m.wounds, 0)
const touching = (game, u) => game.units.filter(o => o !== u && !o.status?.removed && (u.engagedWith?.[o.id] || o.engagedWith?.[u.id]))

export function steamStart (game, u) {
  const plan = { ...DEFAULT_STEAM_PLAN, ...(u.status.steamPlan || {}) }
  let points = Math.max(0, Math.min(STEAM_MAX, plan.generate)) // p.47: 0 to 6 Steam Points
  say(game, 'h', `${u.name}: generates ${points} Steam Points (p.47).`)
  let valveLocked = false
  // p.47: roll an artillery dice; greater than current Wounds, or a misfire, means roll the Steam Boiler Mishap chart
  const a = artilleryDie(game.rng)
  const misfire = a === 'misfire'
  const wounds = woundsOf(u)
  if (boilerCheck(a === 'misfire' ? 0 : a, misfire, wounds)) {
    const d = rollDice(game.rng, 1)[0]
    const m = boilerMishap(d, points)
    say(game, 'bad', `${u.name}: boiler check, artillery dice ${a} against ${wounds} Wounds. Mishap chart D6 ${d} + ${points} Points = ${m.total}: ${m.result} (p.47-48).`)
    if (m.losePoints) points = Math.max(0, points - m.losePoints)
    if (m.noEngine) valveLocked = true
    if (m.losePointsD3) {
      const n = d3(game.rng); points = Math.max(0, points - n)
      say(game, 'roll', `Emergency Vent: loses ${n} Steam Points; units in base contact take 2D6 Strength 2 hits.`)
      for (const o of touching(game, u)) spellHits(game, o, rollDice(game.rng, 2).reduce((x, y) => x + y, 0), 2, 0, { label: 'Emergency Vent: ', nonMagical: true })
    }
    if (m.d3GainPointsLoseWounds) {
      const n = d3(game.rng); points += n
      say(game, 'roll', `Dangerous Overpressure: D3 = ${n}: gains ${n} Steam Points and loses ${n} Wounds.`)
      applyWounds(game, u, n, 'Steam Boiler overpressure')
    }
    if (m.removed) {
      say(game, 'bad', 'Kaboom: every unit within 6" suffers 2D6 Strength 4 hits.')
      for (const o of game.units) if (o !== u && !o.status?.removed && distanceBetween(u, o) <= 6) spellHits(game, o, rollDice(game.rng, 2).reduce((x, y) => x + y, 0), 4, 0, { label: 'Kaboom: ', nonMagical: true })
      applyWounds(game, u, woundsOf(u), 'Steam Boiler Kaboom'); u.status.removed = true
      return null
    }
  } else say(game, 'roll', `${u.name}: boiler check, artillery dice ${a} against ${woundsOf(u)} Wounds: no mishap.`)
  // spend: Engine first (max 3, nothing if the Valve is Locked), then cannon, then gun
  const hammer = u.equipment === "Founder's Hammer" // p.47-48: no steam cannon or steam gun, up to 4 Points in the Engine
  const cap = steamMoveCap(u)
  const engine = valveLocked ? 0 : Math.min(hammer ? Math.max(plan.engine, 4) : plan.engine, cap, points); points -= engine
  const cannon = hammer ? 0 : Math.min(plan.cannon, points); points -= cannon
  const gun = hammer ? 0 : Math.min(plan.gun, points); points -= gun
  u.status.steam = { engine, cannon, gun, cannonRange: steamCannonRange(cannon), gunStrength: steamGunStrength(gun), lost: points }
  u.status.steamBonus = steamMove(engine, cap)
  say(game, 'h', `${u.name}: Engine ${engine} (Movement ${steamMove(engine, cap)}"), steam cannon ${cannon} (range ${steamCannonRange(cannon)}"), steam gun ${gun} (Strength ${steamGunStrength(gun) || '-'}).`)
  return u.status.steam
}

// ---------------------------------------------------------------------------------------------------------------
// Auras of the Empire's rare chariots, read from the book (each within 6", a friendly unit includes the chariot itself).
const near6 = (game, u, rule) => !!game && game.units.some(c => c.side === u.side && c.placed && !c.status?.removed && has(c, rule) && (c === u || distanceBetween(c, u) <= 6))
// WAP Empire p.23 (War Altar, Magical Ward (4+)) and p.45 (Luminark, Aura of Protection: Magical Ward (6+) for the
// Luminark and friendly units within 6"). Wards combine through damage.js and never past 4+ (WAP Rulebook p.28).
export function empireWards (game, u) {
  const out = []
  // (the printed Magical Ward (4+) of the War Altar is read by damage.js, the one reader of that rule)
  if (near6(game, u, 'Aura of Protection')) out.push({ value: 6, source: 'Aura of Protection (WAP Empire p.45)' })
  return out
}
// WAP Empire p.46 (Storm Engine, Locus of Sky): +1 power dice per friendly Hurricanum at the start of your Magic phase.
// p.45 (Luminark, Locus of Light): +1 dispel dice per friendly Luminark at the start of the enemy Magic phase.
export function locusDice (game, side, kind) {
  const rule = kind === 'power' ? 'Locus of Sky' : 'Locus of Light'
  const n = game.units.filter(c => c.side === side && c.placed && !c.status?.removed && has(c, rule)).length
  return n
}
// WAP Empire p.46 (Portents of Battle): the Hurricanum and friendly units within 6" re-roll 1's To Hit. Wired for close combat
// (rerollHit1); the registry has no shooting re-roll of 1s yet.
export const portents = (game, u) => near6(game, u, 'Portents of Battle')
// WAP Empire p.23 (Holy Fervour): friendly Human units within 6" of the War Altar have Righteous Fury.
const HUMAN_NOT = /Monster|Chariot|War Machine|Beast|Swarm/
export const holyFervour = (game, u) => !!game && !(u.troopType || []).some?.(t => HUMAN_NOT.test(t)) && near6(game, u, 'Holy Fervour')

// ---------------------------------------------------------------------------------------------------------------
// BATTLE PRAYERS (WAP Empire p.17 Warrior Priests, p.4 Priests of Wolffather; named characters p.2x-6x).
// Per priest: ONE prayer attempt at the start of each of your turns (p.17), on the priest's own unmodified Leadership
// (2D6, equal or under passes, WAP Rulebook p.3); the Amber Fang (p.9) allows two. Not while fleeing. A friendly unit
// can be under only one Battle Prayer at a time (p.17; Amber Fang overrides). Effects last until the start of your next
// turn (the effect list ends them in endEffects). The prayer is chosen by u.status.prayerChoice (an id, or an array for
// the Amber Fang); with no choice nothing is resolved. The War Altar/Wolffather (p.23 The Power of Founder/Wolffather) also targets
// every friendly unit within 6".
export const PRAYERS = {
  hammer: { name: 'Hammer of Founder', god: 'Founder' }, // p.17
  shield: { name: 'Shield of Faith', god: 'Founder' }, // p.17
  soulfire: { name: 'Soulfire', god: 'Founder' }, // p.17
  unbending: { name: 'Unbending Righteousness', god: 'Founder', only: 'Warrior Prophet' }, // Warrior Prophet, Fiery Demagogue (p.62)
  howl: { name: 'Battle Howl', god: 'Wolffather' }, // p.4
  wrath: { name: 'Wrath of Winter', god: 'Wolffather' }, // p.4
  chill: { name: "Winter's Chill", god: 'Wolffather' } // p.4
}
const turnKey = g => `${g.round}:${g.active}`
export function prayersOf (u) {
  const out = []
  if ([...(u?.special || [])].some(r => r.startsWith('Battle Prayers of Founder'))) out.push('hammer', 'shield', 'soulfire')
  if ([...(u?.special || [])].some(r => r.startsWith('Battle Prayers of Wolffather'))) out.push('howl', 'wrath', 'chill')
  if (/warrior prophet/i.test(u?.name || '') && out.length) out.push('unbending')
  return out
}
const itemIds = u => (u?.items || []).map(String)
export const prayerLimit = u => itemIds(u).some(i => /amber-fang/.test(i)) ? 2 : 1 // p.9 Amber Fang (Priest of Wolffather)
// p.9 Ice Dagger (+rank bonus of the unit), p.62 Absolute Faith (Sisters of Faith: +1 Ld per 5 Sisters in the unit)
function prayerLd (game, u, host) {
  const m = u.models.filter(x => x.wounds > 0)
  let ld = Math.max(...m.map(x => x.profile.Ld ?? 0))
  const bits = []
  if (itemIds(u).some(i => /ice-dagger/.test(i)) && host) { const r = rankBonus(game, host); if (r > 0) { ld += r; bits.push(`Ice Dagger +${r}`) } }
  if (host && [...(host.special || [])].some(r => /Absolute Faith/.test(r))) { const n = Math.floor(host.models.filter(x => x.wounds > 0).length / 5); if (n) { ld += n; bits.push(`Absolute Faith +${n}`) } }
  return { ld, bits }
}
// re-roll failed prayer tests: Grand Theogonist, Grand Matriarch, Outlaw Captain (named rules, pages above), Book of Uncommon Prayer (p.10, one dice)
const prayerReroll = u => /grand[ -]theogonist|grand[ -]matriarch|outlaw captain/i.test(u.name || '') || itemIds(u).some(i => /uncommon-prayer/.test(i))

export const activePrayers = (game, u) => (game.effects || []).filter(e => e.kind === 'empirePrayer' && e.unitIds.includes(u?.id))
export const underPrayer = (game, u, id) => !!game && activePrayers(game, u).some(e => e.prayer === id)
const hasStatus = (u, k) => !!currentGame() && underPrayer(currentGame(), u, k)

// Make the attempt(s). Returns [{prayer, passed}]; logged with the dice and the Leadership needed (observable rolls).
export function usePrayers (game, u) {
  const out = []
  if (u.status?.fleeing || u.status?.removed) return out
  const known = prayersOf(u); if (!known.length) return out
  const host = hostOf(game, u)
  const targets = [u, ...(host ? [host] : [])]
  let choices = u.status?.prayerChoice; choices = Array.isArray(choices) ? choices : choices ? [choices] : [] // no default pick: only a choice made by the player is resolved
  for (const id of choices.slice(0, prayerLimit(u))) {
    if (!known.includes(id)) continue
    const p = PRAYERS[id]
    // p.23: on the War Altar every friendly unit within 6" is a target too
    const altar = [...(u.special || [])].some(r => /The Power of (Founder|Wolffather)/.test(r)) || [...(host?.special || [])].some(r => /The Power of (Founder|Wolffather)/.test(r))
    const who = [...targets, ...(altar ? game.units.filter(o => o.side === u.side && o.placed && !o.status?.removed && !targets.includes(o) && distanceBetween(host || u, o) <= 6) : [])]
    const free = who.filter(x => !activePrayers(game, x).length || prayerLimit(u) > 1) // p.17: one Battle Prayer at a time (Amber Fang p.9 overrides)
    const { ld, bits } = prayerLd(game, u, host)
    let t = testLeadership(game.rng, ld); let note = ''
    if (!t.passed && prayerReroll(u)) { const r = testLeadership(game.rng, ld); note = ` re-rolled (${t.dice.join('+')}=${t.total}) -> ${r.dice.join('+')}=${r.total}`; t = r }
    if (!t.passed && itemIds(u).some(i => /fang-of-the-winter-wolf/.test(i)) && !u.status.fangUsed) { u.status.fangUsed = true; t = { ...t, passed: true }; note += ' (Fang of the Winter Wolf: automatic success, p.9)' }
    say(game, 'roll', `${u.name} prays for ${p.name}: Leadership test on ${ld}${bits.length ? ` (${bits.join(', ')})` : ''}, rolled ${t.dice.join('+')}=${t.total}${note}: ${t.passed ? 'ANSWERED' : 'NOT answered'} (WAP Empire p.${p.god === 'Wolffather' ? 4 : 17}).`)
    out.push({ prayer: id, passed: t.passed })
    if (!t.passed) continue
    if (!free.length) { say(game, 'bad', `${p.name}: every target is already under a Battle Prayer (one at a time, p.17).`); continue }
    addEffect(game, { kind: 'empirePrayer', prayer: id, side: u.side, unitId: u.id, unitIds: free.map(x => x.id), until: 'nextStartOfTurn', say: `${p.name} ends.` })
    if (id === 'hammer') for (const x of free) addEffect(game, { kind: 'mod', mod: 'reroll', what: 'toWound', which: 'failed', unitId: x.id, side: u.side, until: 'nextStartOfTurn', spellId: p.name })
    say(game, 'good', `${p.name}: ${free.map(x => x.name).join(', ')} until the start of your next turn.`)
    if (id === 'soulfire') soulfireHits(game, u)
  }
  return out
}
// p.17 Soulfire: when answered, every enemy model in base contact with the priest takes a Strength 4 Hit (Magical Attacks);
// Strength 5 for Daemons, Undead and Vampires.
function soulfireHits (game, u) {
  const at = hostOf(game, u) || u
  for (const o of game.units) {
    if (o.side === u.side || o.status?.removed || !(at.engagedWith?.[o.id] || o.engagedWith?.[at.id])) continue
    const bad = [...(o.special || [])].some(r => /^(Daemon|Undead|Vampire)/i.test(r)) || /daemon|undead|vampire/i.test((o.troopType || []).join(' ') + ' ' + (o.category || '') + ' ' + (o.race || ''))
    const S = bad ? 5 : 4
    say(game, 'roll', `Soulfire: ${o.name} suffers a Strength ${S} Hit (Magical Attacks, p.17).`)
    spellHits(game, o, 1, S, 0, { label: 'Soulfire: ' })
  }
}
// Rules a prayer gives the unit while it lasts
export function prayerGrants (game, u) {
  const out = []
  if (!game) return out
  for (const e of activePrayers(game, u)) {
    if (e.prayer === 'soulfire') out.push('Flaming Attacks', 'Magical Attacks') // p.17
    if (e.prayer === 'wrath') out.push('Multiple Wounds (2)') // p.4
    if (e.prayer === 'unbending') out.push('Stubborn') // p.62
  }
  return out
}
// p.17 Shield of Faith: Magical Ward (5+) in close combat (damage.js passes no phase for combat saves: the game phase is read)
export const prayerWards = (game, u) => game && game.phase === 'combat' && underPrayer(game, u, 'shield') ? [{ value: 5, source: 'Shield of Faith (WAP Empire p.17)' }] : []
// p.4 Battle Howl: D6" added to charge moves (a D6, logged)
export function howlCharge (game, u) {
  if (!underPrayer(game, u, 'howl')) return 0
  const n = rollDice(game.rng, 1)[0]
  say(game, 'roll', `Battle Howl: ${u.name} adds D6 = ${n}" to its charge (WAP Empire p.4).`)
  return n
}
// p.4 Winter's Chill: a unit in base contact with the priest suffers -1 to hit. Applied to the attacker's close-combat roll when
// the attacker is in contact with a unit that is under the prayer and has the priest (its own, or its host's, status).
export const chillPenalty = (game, u) => game && underPrayer(game, u, 'chill') ? -1 : 0

// ---------------------------------------------------------------------------------------------------------------
// STATE TROOPS SUPPORT ACTIONS (WAP Empire p.3), driven by the view/AI through these functions (not regiments.js).
// When an enemy declares a charge on a State Troops unit that Holds or Stands & Shoots, each non-fleeing, unengaged State
// Troops unit within 3" may try a Support Fire or Support Charge: a Leadership test, re-rolled if the unit has a Leader.
const sKey = g => `${g.round}:${g.active}`
const hasLeader = u => u.models.some(m => m.wounds > 0 && m.role === 'champion') || has(u, 'Leader')
export function supportersOf (game, charged, reaction) {
  if (!isStateTroops(charged) || !['hold', 'standAndShoot'].includes(reaction)) return [] // p.3: no charge reaction, no support
  return game.units.filter(d => d.side === charged.side && d.placed && !d.status?.removed && d !== charged && distanceBetween(d, charged) <= 3 &&
    canSupport(d, charged, distanceBetween(d, charged), { turn: sKey(game), reaction }))
}
// choice 'fire' | 'charge' | 'none'. Fire needs a missile weapon and range to the charger > its Movement (p.3).
export async function supportAction (game, d, charged, charger, choice) {
  if (choice === 'none') return { ok: true, done: false }
  const dist = distanceBetween(d, charged)
  if (!canSupport(d, charged, dist, { turn: sKey(game), reaction: 'hold' })) return { ok: false, reason: 'cannot support' }
  const t = leadershipTest(game, d, { label: `${d.name}: Leadership test for a Support ${choice === 'fire' ? 'Fire' : 'Charge'} (p.3)` })
  let r = t
  if (!t.passed && hasLeader(d)) { r = leadershipTest(game, d, { label: `${d.name}: Leader re-roll (p.3)` }) }
  if (!r.passed) { say(game, 'bad', `${d.name} fails the Leadership test and does not support ${charged.name} (p.3).`); d.status.supportTurn = sKey(game); return { ok: true, done: false } }
  if (choice === 'fire') {
    if (!canSupportFire(d, distanceBetween(d, charger), charger.profile?.M ?? charger.models?.[0]?.profile?.M ?? 0) || !canStandAndShoot(game, d, charger)) return { ok: false, reason: 'cannot Support Fire (needs a missile weapon and range greater than the charger Movement, p.3)' }
    d.status.supportTurn = sKey(game); d.status.stoodAndShot = true
    say(game, '', `${d.name} gives SUPPORT FIRE for ${charged.name} (p.3).`)
    await standAndShoot(game, d, charger)
    return { ok: true, done: true }
  }
  d.status.supportTurn = sKey(game); d.status.supportCharge = charged.id
  say(game, '', `${d.name} will make a SUPPORT CHARGE for ${charged.name} after the enemy has moved all its chargers (p.3).`)
  return { ok: true, done: true }
}
// Support Charge targets: an enemy unit that has completed a charge against the charged unit (p.3)
export const supportChargeTargets = (game, d) => {
  const reg = game.units.find(u => u.id === d.status?.supportCharge)
  if (!reg || d.status.engaged || d.status.fleeing || d.status.removed) return []
  return game.units.filter(e => e.side !== d.side && e.status.charged && e.status.declaredCharge?.target === reg.id && !e.status.removed && e.engagedWith?.[reg.id])
}
// The out-of-sequence charge: no charge reaction for the enemy, all normal charge rules apply (p.3)
export function supportCharge (game, d, t) {
  d.status.supportCharge = null
  const c = declareCharge(game, d, t)
  if (!c.ok) { say(game, 'bad', `${d.name} cannot make its Support Charge at ${t.name}: ${c.reason}.`); return { ok: false } }
  say(game, 'h', `${d.name} makes a SUPPORT CHARGE at ${t.name} (p.3).`)
  const result = resolveCharge(game, d); d.status.declaredCharge = null
  return { ok: true, result }
}

// Registration: the only link between this file and the engine (see the hook list at the top of armies/index.js).
registerArmy('empire', {
  rulesOf: (game, u, ctx) => [...empireGrants(u, ctx?.joined || u?.joined || []), ...(whiteWolfCloak(u, game || currentGame()) ? ['Natural Armour (6+)'] : []), ...prayerGrants(game || currentGame(), u), ...(holyFervour(game || currentGame(), u) ? ['Righteous Fury'] : [])],
  wards: (game, u) => [...empireWards(game || currentGame(), u), ...prayerWards(game || currentGame(), u)],
  magicPool: (game, u, ctx) => locusDice(game, ctx.side, ctx.kind),
  subPhaseStart: (game, u, ctx) => { if (ctx.phase === 'movement' && ctx.sub === 'start') { for (const t of game.units) if (t.side === game.active && t.army === 'empire' && isSteamTank(t)) steamStart(game, t); } }, // (Battle Prayers are NOT made here: the player chooses in the Pray button, ui/phases.js -> usePrayers; WAP Empire p.17)
  turnEnd: (game) => { for (const t of game.units) if (t.army === 'empire' && t.status?.steam) t.status.steam = null }, // p.47: unused Steam Points are lost
  steadfastRank: (game, u) => blackBearRank(u),
  toHitShot: (game, u) => blazingSunBS(game, u) ? -1 : 0,
  hates: (game, u, ctx) => crushTheWeak(u, ctx.foe),
  testDice: (game, u, ctx) => ctx.kind === 'break' && holdTheLine(u),
  toHitAgainst: (game, u, ctx) => blazingSunPenalty(u) + chillPenalty(currentGame(), u),
  toHit: (game, u, ctx) => sonsOfManannHit(u, ctx),
  rerollHit1: (game, u) => encarmineRerollOnes(u) || portents(currentGame(), u),
  chargeRange: (game, u, ctx) => (pantherCharge(u) ? ctx.d3() : 0) + howlCharge(game || currentGame(), u)
})

// New hook points (missing-hooks round), WAP Empire p.5 (Knightly Orders).
// Black Bear: enemies cannot claim Outnumber against the unit, and it must RE-ROLL SUCCESSFUL Leadership tests for Marching within
// 6" of the enemy, Redirecting a Charge, Reforming from Defeat and Restraining from Pursuit (the new roll stands).
// Griffon: may not choose Flee as a charge reaction and may not refuse a challenge. Founder's Hammer: natural 1s on armour saves re-rolled
// (Empire p.5, the upgrade's armour rule as the engine's rerollArmour1s hook reads it).
const BLACK_BEAR_TESTS = ['march', 'redirect', 'reform', 'restrain']
export const blackBearReroll = (game, u, kind) => has(u, 'Knights of the Black Bear') && BLACK_BEAR_TESTS.includes(kind) &&
  (kind !== 'march' || !game || game.units.some(e => e.side !== u.side && e.placed && !e.status?.removed && distanceBetween(u, e) <= 6))
registerArmy('empire', {
  rerollSuccess: (game, u, ctx) => blackBearReroll(game, u, ctx?.kind),
  outnumberDenied: (game, u) => has(u, 'Knights of the Black Bear'),
  chargeReactionBan: (game, u, ctx) => has(u, 'Knights Griffon') && ctx?.reaction === 'flee',
  challengeBan: (game, u) => has(u, 'Knights Griffon'),
  rerollArmour1s: (game, u) => u?.equipment === "Founder's Hammer"
})
