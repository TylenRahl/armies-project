// Hobgoblin army rules (WAP Hobgoblins, sources/text/hobgoblins.txt). Reaches the engine only through the registry (index.js).
// Cite as "WAP Hobgoblins p.N" (the book's printed pages).
//
// Mechanical now (registered hooks):
//   subPhaseEnd (charges) -> Treacherous Gits p.3 with the Treachery table, Quell Treachery p.3 (re-roll), Hiiyaaarrghh! rank bonus p.3
//   moveBan / shootBan    -> Treachery results that stop a unit moving / shooting this turn (p.3)
//   chargeRange           -> Hiiyaaarrghh! p.3 (+D3" for Hobgoblin units within 12", +D6" for the general and his unit)
//   toHit                 -> Cowardly Despoilers p.3 (same text as Chaos Dwarfs, reused)
//   toHitShot             -> Ded Shooty p.3 (no moving penalty for mounted models)
//   rulesOf               -> Khan's Guard (Stubborn), Kheshig Commander (Devastating Charge), Hiiyaaarrghh! 'Great Khan' (none)
//   turnStart             -> Slavedriver p.13 (Kharash Leadership test, D6 S3 hits per Slavedriver)
// Pure functions, written and tested but NOT wired: see 'NEEDS HOOK' at the end.
import { registerArmy } from './index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { spellHits } from '../spells.js'
import { panicTest } from '../shooting.js'
import { leadershipTest } from '../leadership.js'
import { distanceBetween, modelCount, filesOf } from '../units.js'
import { animosityEligible, animosityTest } from './orcs-goblins.js'
import { despoilersBonus, treacheryRow, backstabberHits } from './chaos-dwarfs.js'
import { ARMIES } from '../../data/wap/adapter.js'

const SLUG = 'hobgoblins'
const norm = s => String(s).replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
const has = (u, n) => { const l = n.toLowerCase(); return [...(u?.special || [])].map(norm).some(r => { r = r.toLowerCase(); return r === l || r.startsWith(l + ' (') }) }
const alive = u => (u?.models || []).filter(m => m.wounds > 0)
const live = c => !!c && c.placed !== false && !c.status?.removed && alive(c).length > 0
const near = (a, b, r) => { try { return distanceBetween(a, b) <= r } catch { return false } }
const joinedLive = u => (u?.joined || []).filter(live)
const carriers = u => [u, ...joinedLive(u)]
const turnKey = g => `${g?.round}:${g?.active}`
const ranksOf = u => Math.floor(modelCount(u) / Math.max(1, filesOf(u)))
const hasMissiles = u => /bow|crossbow|throwing|thrown|pistol|handgun|javelin|sling/i.test([u.kit && JSON.stringify(u.kit), (u.equipment || []).join?.(' '), u.armsText].filter(Boolean).join(' '))

export { backstabberHits }

// ---------------------------------------------------------------- Hiiyaaarrghh!, p.3
// Once per game the Army General, having declared a charge, calls it (before charge reactions). That turn every friendly Hobgoblin unit within
// 12" adds +D3" to its charge move; the general and any unit he joins add +D6" instead; every friendly unit within 12" of him adds its rank
// bonus to its Treacherous Gits table roll (max 6). The caller (the charge declaration) runs callHiiyaaarrghh; the hooks below read the record.
export function callHiiyaaarrghh (game, general) {
  if (!has(general, 'Hiiyaaarrghh!') || !general.isGeneral) return { called: false, why: 'not the Army General with Hiiyaaarrghh!' }
  if (general.status?.hiiyaaarrghhUsed) return { called: false, why: 'once per game' }
  general.status ||= {}; general.status.hiiyaaarrghhUsed = true
  game.hiiyaaarrghh = { side: general.side, key: turnKey(game), general }
  say(game, 'good', `${general.name} calls a Hiiyaaarrghh!: Hobgoblin units within 12" add +D3" to their charge, he and his unit +D6" (WAP Hobgoblins p.3).`)
  return { called: true }
}
const calledNow = (g, u) => (g?.hiiyaaarrghh && g.hiiyaaarrghh.side === u.side && g.hiiyaaarrghh.key === turnKey(g) ? g.hiiyaaarrghh : null)
// p.3 rank bonus added to the Treacherous Gits table roll: units within 12" of the Army General when he has called it.
export const hiiyaaarrghhTableBonus = (g, u) => {
  const h = calledNow(g, u)
  return h && (carriers(u).includes(h.general) || near(h.general, u, 12)) ? Math.min(ranksOf(u), 5) : 0
}

// ---------------------------------------------------------------- Treacherous Gits, p.3
// Same test as the Chaos Dwarfs' (p.4 there), except: Quell Treachery re-rolls a failed test (p.3), and the Hiiyaaarrghh! rank bonus.
// Eligibility is the p.3 list (under 5 models, declared a charge, in combat, garrisoning, fleeing or off the board: no test).
function eligible (u) {
  return live(u) && modelCount(u) >= 5 && !u.status?.declaredCharge && !u.status?.charged && !u.status?.engaged && !u.status?.garrison && !u.status?.fleeing
}
export const treacheryRowFor = (roll, bonus = 0) => treacheryRow(Math.min(6, roll + bonus)) // p.3: "to a maximum of 6"
export function treacheryTest (game, u) {
  u.status ||= {}
  let roll = d6(game.rng)
  const quell = joinedLive(u).some(c => has(c, 'Quell Treachery')) || has(u, 'Quell Treachery')
  say(game, 'roll', `${u.name} Treachery test: D6 = ${roll}, needs 2+ (WAP Hobgoblins p.3).`)
  if (roll < 2 && quell) { const r2 = d6(game.rng); say(game, 'roll', `Quell Treachery re-roll: D6 = ${r2} (WAP Hobgoblins p.3).`); roll = r2 }
  const out = { unit: u, roll, passed: roll >= 2, result: null }
  if (out.passed) return out
  const raw = d6(game.rng); const bonus = hiiyaaarrghhTableBonus(game, u)
  out.table = raw; out.bonus = bonus; out.result = treacheryRowFor(raw, bonus)
  const key = turnKey(game)
  const rankHits = () => { let h = 0; for (let i = 0; i < ranksOf(u); i++) h += d3(game.rng); return h }
  say(game, 'bad', `${u.name} fails Treachery: table D6 = ${raw}${bonus ? ` + rank bonus ${bonus}` : ''} -> ${out.result} (p.3).`)
  if (out.result === 'traitor') {
    u.status.treacheryHold = key; u.status.treacheryNoShoot = key; u.status.noPanicFrom = key
    const friend = (game.units || []).filter(f => f !== u && f.side === u.side && live(f)).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
    if (hasMissiles(u) && friend) say(game, 'bad', `Traitor! ${u.name} shoots at the nearest friendly unit (${friend.name}): resolve that round of shooting by hand (p.3).`)
    else { const h = rankHits(); out.hits = h; say(game, 'roll', `Traitor! ${h} Strength 3 hits on ${u.name} itself (no Panic test) (p.3).`); spellHits(game, u, h, 3, 0, { label: 'Traitor!: ', nonMagical: true }) }
  } else if (out.result === 'betterView') {
    const foe = (game.units || []).filter(f => f.side !== u.side && live(f) && !f.status?.fleeing).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
    if (foe) panicTest(game, u, foe, "We'll get a better view from further back!", { forced: true })
    if (!u.status.fleeing) u.status.treacheryHold = key
  } else if (out.result === 'stay') u.status.treacheryHold = key
  else if (out.result === 'bloodyMurder') { const h = rankHits(); out.hits = h; u.status.noPanicFrom = key; say(game, 'roll', `Bloody Murder! ${h} Strength 3 hits on ${u.name} (no Panic test); it may move as normal (p.3).`); spellHits(game, u, h, 3, 0, { label: 'Bloody Murder: ', nonMagical: true }) }
  else { u.status.treacheryAdvance = key; say(game, 'bad', `${u.name}: Cut 'em good! Pivot to the nearest visible enemy, move straight at it, then declare a charge if possible (p.3). Move it by hand.`) }
  return out
}
export function hobgoblinCharges (game) {
  const out = []
  for (const u of (game.units || []).filter(x => x.side === game.active && x.army === SLUG)) {
    if (has(u, 'Animosity') && animosityEligible(game, u)) out.push(animosityTest(game, u))
    else if (has(u, 'Treacherous Gits') && eligible(u)) out.push(treacheryTest(game, u))
  }
  return out
}

// ---------------------------------------------------------------- unit rules
// Khan's Guard p.14 and p.19 (Kheshig): joined by a character with Quell Treachery they are Stubborn.
// Kheshig Commander (Sobutai) p.30: a joined-to Kheshig unit gains Devastating Charge.
export const kheshigRules = u => [
  ...(has(u, "Khan's Guard") && joinedLive(u).some(c => has(c, 'Quell Treachery')) ? ['Stubborn'] : []),
  ...(joinedLive(u).some(c => has(c, 'Kheshig Commander')) && /kheshig/i.test(`${u.entryId} ${u.name}`) ? ['Devastating Charge'] : [])
]
// Slavedriver (Kharash) p.13: Leadership test at the start of each of their turns; failed = D6 Strength 3 hits per Slavedriver.
export function slavedriverTest (game, u) {
  const drivers = alive(u).filter(m => /slavedriver/i.test(m.name || m.role || m.profile?.name || '')).length
  if (!drivers) return null
  const lt = leadershipTest(game, u, { label: `${u.name} Slavedriver Leadership test` })
  say(game, 'roll', lt.text)
  let hits = 0
  if (!lt.passed) { for (let i = 0; i < drivers; i++) hits += d6(game.rng); spellHits(game, u, hits, 3, 0, { label: 'Slavedriver: ', nonMagical: true }) }
  return { passed: lt.passed, hits, drivers }
}
// Dirty, Rotten, Sneaky (Sneaky Gits): after each round of combat they fight in one extra rank per turn in combat. NEEDS HOOK (rank fighting is in combat.js).
export const extraRanksAfter = turnsInCombat => Math.max(0, turnsInCombat - 1) // first round: no extra; "after one turn, one additional rank"
// Deft Hands (Mangudai): Multiple Shots even after marching. NEEDS HOOK (shooting.js march check).
export const deftHandsMayShoot = (u, marched) => !marched || has(u, 'Deft Hands')
// Scavenger (Corpseripper Vulture): each unsaved Wound caused, D6: 6 recovers a Wound.
export function scavenger (game, u, unsavedWounds = 1) {
  let regained = 0; const dice = []
  for (let i = 0; i < unsavedWounds; i++) { const r = d6(game.rng); dice.push(r); if (r === 6) regained++ }
  say(game, 'roll', `${u.name}: Scavenger D6 [${dice.join(',')}]: ${regained} Wound${regained === 1 ? '' : 's'} regained.`)
  return { dice, regained }
}
// Preying on the Weak: Heroic Killing Blow against models on half or less of their starting Wounds.
export const preyingOnTheWeak = (u, foeModel) => has(u, 'Preying on the Weak') && foeModel.wounds <= (foeModel.profile?.W ?? foeModel.maxWounds ?? 1) / 2
// Gust Charge (Wind Daemons): the charged unit is Disrupted in the first round. NEEDS HOOK.
export const gustChargeDisrupts = (u, target) => has(u, 'Gust Charge') && !!target
// Slipshod (Bolt Throwa): a natural 1 To Hit misfires on the Stone Thrower table. NEEDS HOOK (machineMisfire has no to-hit trigger).
export const slipshodMisfires = (u, naturalRoll) => has(u, 'Slipshod') && naturalRoll === 1
// War Cry of the Steppes (Raider Khan): charged unit cannot Stand and Shoot or Flee (not vs Immunity (Psychology)). NEEDS HOOK (charge reaction).
export const warCryDenies = (charger, target) => carriers(charger).some(c => has(c, 'War Cry of the Steppes')) && !has(target, 'Immunity (Psychology)')
// Great Shaman of the Steppes (Nergui): re-roll one power die (not a 1) per casting attempt. NEEDS HOOK (casting dice).
export const mayRerollPowerDie = (u, die) => has(u, 'Great Shaman of the Steppes') && die !== 1
// The Great Khan (Hobgobla Khan): must be the Army General; Kheshig Wolf Riders are Core.
export const kheshigCategory = (general, cat) => (has(general, 'The Great Khan') && cat === 'SPECIAL UNITS' ? 'CORE UNITS' : cat)
export const mustBeGeneral = u => has(u, 'The Great Khan')
// WAP Hobgoblins p.26 The Great Khan (Hobgobla Khan entry): list problems when Hobgobla Khan is fielded without the General command option.
export function greatKhanProblems (list) {
  const out = []
  for (const lu of list?.units || []) {
    const e = ARMIES[list.army || SLUG]?.units.find(x => x.id === lu.entryId)
    if (!e || e.id !== 'hobgobla-khan') continue
    if (!(lu.command || []).some(i => /^general$/i.test(e.command?.[i]?.name || ''))) out.push(`${e.name} must always be the Army General (WAP Hobgoblins p.26 The Great Khan)`)
  }
  return out
}
// Cunning Retreat offered to a unit shot at (the shooter may let it make a Feigned Flight first). NEEDS HOOK (shooting declaration).
export const cunningRetreatOffered = u => has(u, 'Cunning Retreat') && !u.status?.fleeing

// ---------------------------------------------------------------- Lore of da Hiiyaaarrghh!, p.4 (manual spells as pure functions)
// Sneaky Stealin' (lore attribute): after a successful cast of a Hiiyaaarrghh! spell, D6: 6 moves one dispel die from the foe's pool to yours.
export function sneakyStealin (game, myPool, foePool) {
  const roll = d6(game.rng)
  if (roll === 6 && foePool.dispel > 0) { foePool.dispel--; myPool.power++; say(game, 'good', 'Sneaky Stealin\': D6 = 6: a dispel die is stolen into the power pool (WAP Hobgoblins p.4).'); return { roll, stolen: true } }
  return { roll, stolen: false }
}
// Itchy Nuisance (p.4): D6 taken from Movement and Initiative (minimum 1) until the caster's next Magic phase.
export function itchyNuisance (game, target) {
  const roll = d6(game.rng)
  for (const m of target.models || []) m.profile = { ...m.profile, M: Math.max(1, (m.profile.M ?? 4) - roll), I: Math.max(1, (m.profile.I ?? 3) - roll) }
  say(game, 'roll', `Itchy Nuisance: D6 = ${roll}: ${target.name} loses ${roll} Movement and Initiative (WAP Hobgoblins p.4).`)
  return { roll }
}
// The Hand of Brawn-khan (p.4): the target may be moved within 4D6" of where it stood, as a summoning spell.
export function handOfGorkKhan (game) { const dice = [d6(game.rng), d6(game.rng), d6(game.rng), d6(game.rng)]; return { dice, range: dice.reduce((a, b) => a + b, 0) } }
// Oi! Gerroff! (p.4): pushed 2D3" directly away; blocked = stops 1" short and both units take D6 Strength 3 hits.
export const oiGerroffPush = game => d3(game.rng) + d3(game.rng)
// The Great Green Spite (p.4): D6 Strength 4 AP(1) hits per 10 points of Unit Strength (caster and his unit), max 4D6.
export const greatGreenSpiteDice = unitStrength => Math.min(4, Math.floor(unitStrength / 10))
// Nikkit! Nikkit! (p.4): one random item of the target; stolen on a 3+ (caster gains it if free, else destroyed); then D3 S4 hits, no armour.
export const nikkitStolen = roll => roll >= 3

// ---------------------------------------------------------------- Hooks
registerArmy(SLUG, {
  rulesOf: (g, u) => kheshigRules(u),
  toHit: (g, u, ctx) => despoilersBonus(u, ctx?.shooting), // p.3 Cowardly Despoilers
  toHitShot: (g, u, ctx) => (has(u, 'Ded Shooty') && /Cavalry|Mounted|War Beast|Chariot/.test([u.troopType].flat().join(' ')) && ctx?.moved ? 1 : 0), // p.3 (cancels the -1)
  chargeRange: (g, u, ctx) => {
    const h = calledNow(g, u); if (!h) return 0
    const withGeneral = carriers(u).includes(h.general)
    if (withGeneral) { const r = d6(g.rng); say(g, 'roll', `${u.name}: Hiiyaaarrghh! +D6" = ${r}" (WAP Hobgoblins p.3).`); return r }
    if (u.army === SLUG && near(h.general, u, 12)) { const r = ctx.d3(); say(g, 'roll', `${u.name}: Hiiyaaarrghh! +D3" = ${r}" (WAP Hobgoblins p.3).`); return r }
    return 0
  },
  moveBan: (g, u) => (u.status?.treacheryHold === turnKey(g) ? ['Treachery: the unit may not voluntarily move this turn (WAP Hobgoblins p.3)'] : []),
  shootBan: (g, u) => (u.status?.treacheryNoShoot === turnKey(g) ? ['Traitor!: the unit may not shoot this turn (WAP Hobgoblins p.3)'] : []),
  subPhaseEnd: (g, u, ctx) => { if (ctx?.phase === 'movement' && ctx?.sub === 'charges') hobgoblinCharges(g) },
  // p.3 Backstabbers: a SUCCESSFUL restraint from pursuit = D6 S3 hits per rank on the fleeing unit (restrainResult fires after the test)
  restrainResult: (g, u, ctx) => { if (ctx?.passed && ctx.fleeing) { const n = backstabberHits(g, u); if (n > 0) spellHits(g, ctx.fleeing, n, 3, 0, { label: 'Backstabbers: ' }) } },
  turnStart: g => { for (const u of g?.units || []) if (u.army === SLUG && u.side === g.active && live(u) && has(u, 'Slavedriver')) slavedriverTest(g, u) },
  listCheck: (g, u, ctx) => greatKhanProblems(ctx?.list) // The Great Khan: must be the Army General
})

// Wired in the sweep: Backstabbers (restrainResult), The Great Khan must be General (listCheck).
// NEEDS HOOK (pure functions above, no engine call point yet; the hook list in armies/index.js has nothing at these points):
//  - Hiiyaaarrghh! (callHiiyaaarrghh): no charge-declaration hook (the call must come after the General declares a charge, before reactions).
//  - Dirty Rotten Sneaky (extra rank fighting is inside combat.js), Deft Hands (shooting.js march check), Gust Charge (no charge-resolution hook that Disrupts),
//    Slipshod (machineMisfire has no To Hit trigger), War Cry (charge reaction), Great Shaman of the Steppes (castModifier is a sum, not a die re-roll),
//    Cunning Retreat (shot declaration), Preying on the Weak (no per-model Killing Blow condition), Scavenger (modelsSlain runs for the victim's army, not the killer's).
//  - Kheshig Wolf Riders as Core under the Great Khan: the category change (kheshigCategory) has no list hook.
//  - Fall Over (Giant), Death From Below / Tunneller (Dread Maw): large, not implemented.
//  - Lore spells Itchy Nuisance, Hand of Brawn-khan, Oi! Gerroff!, Nikkit! Nikkit!, lore attribute: still 'manual' in lores.js (shared data).
