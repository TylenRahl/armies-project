// Chaos Dwarfs army rules (WAP Chaos Dwarfs, sources/text/chaos-dwarfs.txt). Reaches the engine only through the registry (index.js).
// Mechanical now (registered hooks):
//   rulesOf        -> Hellbound p.3 (Fear, Magical Attacks); Blackshard Armour p.3 and Blazing Body p.3 (Immunity (Flaming Attacks)); Blazing Body Flaming Attacks
//   wards          -> Hellbound Magical Ward (6+) p.3; Daemonic Magical Ward (5+) p.3 (the non-magical half is daemons.js)
//   leadership     -> Resolute p.3 (+1 on Break tests = counts as having lost by 1 less)
//   ignoresPanicFrom -> Contempt p.3 (friendly Orcs, Goblins, Hobgoblins are Expendable: they cause no Panic)
//   toHit          -> Cowardly Despoilers p.3 (+1 in the turn it charged into flank or rear)
//   turnStart      -> Burning Bright p.3 (Toughness test from game turn 2, fail = D3 Wounds no saves)
//   miscast        -> Sorcerer's Curse p.3 (Toughness test after a Miscast; fail = a Wound, no saves)
//   subPhaseEnd    -> Animosity p.4 (Orc/Goblin Slaves); Treacherous Gits p.4 (Hobgoblins), end of the Declare Charges sub-phase
// Already in the engine, not repeated: Daemonic Instability and Unbreakable (daemons.js via units.js rulesOf), Blazing Body's hits (chaosdwarfs.js,
// old rules), Expendable.
// Pure functions written and tested but NOT wired (no hook point exists): see 'NEEDS HOOK' at the end of the file.
import { registerArmy } from './index.js'
import { WAP_ARMIES } from '../../data/wap/index.js'
import { d3, d6 } from '../dice.js'
import { say } from '../game.js'
import { spellHits } from '../spells.js'
import { applyWounds } from '../damage.js'
import { panicTest } from '../shooting.js'
import { distanceBetween, modelCount, filesOf } from '../units.js'
import { animosityEligible, animosityTest } from './orcs-goblins.js'
import { instabilityTest } from './daemons-of-chaos.js'

const SLUG = 'chaos-dwarfs'
const has = (u, n) => [...(u?.special || [])].some(r => r === n || r.startsWith(n + ' ('))
const live = c => c && !c.status?.removed && c.models?.some(m => m.wounds > 0)
const withJoined = u => [u, ...(u?.joined || []).filter(live)]
const turnKey = g => `${g?.round}:${g?.active}`
const tagsOf = u => WAP_ARMIES[u?.army]?.units?.find(e => e.id === u.entryId)?.troopTags || []
// wears light, medium or heavy armour: bought (u.armour) or listed in its equipment line
const armoured = u => (!!u?.armour && !/no armour/i.test(u.armour)) || /\b(light|medium|heavy) armour/i.test(u?.equipmentText || '')
const toughness = u => { const n = {}; for (const m of u.models || []) if (m.wounds > 0) n[m.profile.T] = (n[m.profile.T] || 0) + 1; return Number(Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 3) }

// p.3 (Blackshard Armour): Immunity (Flaming Attacks) when wearing light, medium or heavy armour.
export const blackshardImmune = u => has(u, 'Blackshard Armour') && armoured(u)
// p.3 (Hellbound): Fear, Magical Attacks, Magical Ward (6+). Once per game an artillery weapon may re-roll one scatter or artillery dice;
// a Misfire roll suffers -1 (see hellboundMisfire / NEEDS HOOK).
export const hellboundRules = u => (has(u, 'Hellbound') ? ['Fear', 'Magical Attacks'] : [])
export const hellboundMisfire = (u, roll) => (has(u, 'Hellbound') ? roll - 1 : roll)
// p.3 (Blazing Body): Flaming Attacks and Immunity (Flaming Attacks); non-magical attacks suffer -1 Strength against the model.
export const blazingBodyStrength = (u, S, magical) => (has(u, 'Blazing Body') && !magical ? S - 1 : S)
// p.3 (Contempt): friendly Hobgoblins, Goblins and Orcs count as Expendable.
export const contemptFor = (u, source) => withJoined(u).some(c => has(c, 'Contempt')) && !!source && source !== u && source.side === u.side &&
  (['orcs-goblins', 'hobgoblins'].includes(source.army) || tagsOf(source).some(t => /^(Orc|Goblin|Hobgoblin|Black Orc)/.test(t)))
// p.3 (Resolute): in Break tests counts as having lost by 1 less = +1 Leadership.
export const resoluteBonus = (u, ctx) => (ctx?.kind === 'break' && withJoined(u).some(c => has(c, 'Resolute')) ? 1 : 0)
// p.3 (Relentless): units entirely of such models need no Leadership test to march.
export const relentlessMarch = u => [u, ...(u?.joined || [])].every(c => has(c, 'Relentless'))
// p.3 (Cowardly Despoilers): +1 To Hit in the first round if it charged an enemy in the rear or flank.
export const despoilersBonus = (u, shooting) => (!shooting && has(u, 'Cowardly Despoilers') && u.status?.charged && ['flank', 'left', 'right', 'rear'].includes(u.status?.declaredCharge?.arc) ? 1 : 0)
// p.3 (Backstabbers): restraining from pursuit: D6 S3 hits per complete rank (max 3D6) on the fleeing unit, before it moves.
export function backstabberHits (game, u) {
  if (!has(u, 'Backstabbers')) return 0
  const ranks = Math.min(3, Math.floor(modelCount(u) / Math.max(1, filesOf(u))))
  let n = 0; for (let i = 0; i < ranks; i++) n += d6(game.rng)
  say(game, 'roll', `${u.name}: Backstabbers - ${ranks} rank${ranks === 1 ? '' : 's'}, ${n} Strength 3 hits on the fleeing unit (WAP Chaos Dwarfs p.3).`)
  return n
}
// p.3 (Daemonic): the Magical Ward (5+) -- magical half only; daemons.js already gives the non-magical 5+.
const daemonicMagicWard = u => (has(u, 'Daemonic') ? [{ value: 5, magicalOnly: true, source: 'Daemonic, Magical Ward (5+) (WAP Chaos Dwarfs p.3)' }] : [])

// p.3 (Burning Bright): from the second game turn, at the start of each of your turns a Toughness test per unit; failed = D3 Wounds, no saves.
// A Toughness test: D6 at or under T passes; a 6 always fails, a 1 always passes (WAP Rulebook, Characteristic tests).
export const toughnessTest = (game, u) => { const T = toughness(u); const roll = d6(game.rng); return { roll, T, passed: roll === 1 || (roll !== 6 && roll <= T) } }
export function burningBright (game, side) {
  const out = []
  if ((game.round ?? 1) < 2) return out
  for (const u of game.units || []) {
    if (u.side !== side || u.army !== SLUG || !has(u, 'Burning Bright') || !live(u) || u.status?.removed) continue
    const t = toughnessTest(game, u)
    say(game, 'roll', `${u.name}: Burning Bright Toughness test D6 = ${t.roll}, needs ${t.T} or less (a 6 fails) - ${t.passed ? 'passed' : 'FAILED'} (WAP Chaos Dwarfs p.3).`)
    let wounds = 0
    if (!t.passed) { wounds = d3(game.rng); say(game, 'bad', `${u.name} suffers ${wounds} Wound${wounds === 1 ? '' : 's'}, no saves allowed.`); applyWounds(game, u, wounds, 'Burning Bright') }
    out.push({ unit: u, ...t, wounds })
  }
  return out
}
// p.3 (Sorcerer's Curse): after a Miscast resolved on the model, a Toughness test; failed = one Wound, no saves.
export function sorcerersCurse (game, u) {
  if (!has(u, "Sorcerer's Curse")) return null
  const t = toughnessTest(game, u)
  say(game, 'roll', `${u.name}: Sorcerer's Curse Toughness test D6 = ${t.roll}, needs ${t.T} or less - ${t.passed ? 'passed' : 'FAILED: a Wound, no saves'} (WAP Chaos Dwarfs p.3).`)
  if (!t.passed) applyWounds(game, u, 1, "Sorcerer's Curse")
  return t
}

// p.3 weapon profiles (fireglaive, flamehurler, napthabombs)
export const WEAPONS = {
  fireglaive: { melee: { sBonus: 1, rules: ['Requires Two Hands'] }, shooting: { min: 0, range: 9, longRange: 18, S: 5, rules: ['Ponderous'] } },
  flamehurler: { range: 6, longRange: 12, S: 4, rules: ['Armour Piercing (2)', 'Flaming Attacks', 'Quick Shot'], physical: false },
  napthaBombs: { range: 6, longRange: 9, S: 4, rules: ['Flaming Attacks', 'Ignores Armour Saves', 'Magical Attacks', 'March & Shoot', 'Quick Shot'], physical: false }
}

// p.4 (Treacherous Gits): as Animosity, the same eligibility; D6 of 1 fails, then the Treachery table.
export const treacheryRow = r => (r <= 1 ? 'traitor' : r === 2 ? 'betterView' : r <= 4 ? 'stay' : r === 5 ? 'bloodyMurder' : 'cutEmGood')
const hasMissiles = u => /bow|crossbow|throwing|thrown|pistol|handgun|javelin|sling/i.test([u.kit && JSON.stringify(u.kit), (u.equipment || []).join?.(' '), u.armsText].filter(Boolean).join(' '))
export function treacheryTest (game, u) {
  let roll = d6(game.rng)
  const out = { unit: u, roll, passed: roll >= 2, result: null }
  say(game, 'roll', `${u.name} Treachery test: D6 = ${roll}, needs 2+ (WAP Chaos Dwarfs p.4).`)
  if (out.passed) return out
  const tr = d6(game.rng); out.table = tr; out.result = treacheryRow(tr)
  const key = turnKey(game)
  const ranks = Math.floor(modelCount(u) / Math.max(1, filesOf(u)))
  const rankHits = () => { let h = 0; for (let i = 0; i < ranks; i++) h += d3(game.rng); return h }
  say(game, 'bad', `${u.name} fails Treachery: table D6 = ${tr} -> ${out.result}.`)
  if (out.result === 'traitor') {
    u.status.treacheryHold = key; u.status.treacheryNoShoot = key; u.status.noPanicFrom = key // p.4 Traitor!: may not move, shoot or cast
    const friend = (game.units || []).filter(f => f !== u && f.side === u.side && f.placed !== false && live(f) && !f.status?.removed).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
    if (hasMissiles(u) && friend) say(game, 'bad', `Traitor! ${u.name} shoots at the nearest friendly unit (${friend.name}) - resolve that round of shooting by hand; it may not move, shoot or cast this turn (p.4).`)
    else { const h = rankHits(); out.hits = h; say(game, 'roll', `Traitor! ${h} Strength 3 hits on ${u.name} itself (no Panic test); it may not move, shoot or cast spells this turn (p.4).`); spellHits(game, u, h, 3, 0, { label: 'Traitor!: ', nonMagical: true }) }
  } else if (out.result === 'betterView') {
    const foe = (game.units || []).filter(f => f.side !== u.side && f.placed !== false && live(f) && !f.status?.fleeing).sort((a, b) => distanceBetween(u, a) - distanceBetween(u, b))[0]
    if (foe) panicTest(game, u, foe, "We'll get a better view from further back!", { forced: true })
    if (!u.status.fleeing) u.status.treacheryHold = key
  } else if (out.result === 'stay') u.status.treacheryHold = key
  else if (out.result === 'bloodyMurder') { const h = rankHits(); out.hits = h; u.status.noPanicFrom = key; say(game, 'roll', `Bloody Murder! ${h} Strength 3 hits on ${u.name} (no Panic test); it may move as normal (p.4).`); spellHits(game, u, h, 3, 0, { label: 'Bloody Murder: ', nonMagical: true }) }
  else { u.status.treacheryAdvance = key; say(game, 'bad', `${u.name}: Cut 'em good! - pivot to face the nearest visible enemy, make a full normal move straight at it, then declare a charge against the closest visible enemy if possible (p.4). Move it by hand.`) }
  return out
}
export function chaosDwarfCharges (game) {
  const mine = (game.units || []).filter(u => u.side === game.active && u.army === SLUG)
  const out = []
  for (const u of mine) {
    if (has(u, 'Animosity') && animosityEligible(game, u)) out.push(animosityTest(game, u))
    else if (has(u, 'Treacherous Gits') && treacherousEligible(game, u)) out.push(treacheryTest(game, u))
  }
  return out
}
function treacherousEligible (game, u) {
  return live(u) && u.placed !== false && modelCount(u) >= 5 && !u.status.declaredCharge && !u.status.charged && !u.status.engaged && !u.status.garrison && !u.status.fleeing
}

registerArmy(SLUG, {
  instability: instabilityTest, // WAP Chaos Dwarfs p.3 Daemonic: the same Daemonic Instability test as the Daemons

  rulesOf: (game, u) => {
    const out = [...hellboundRules(u)]
    if (blackshardImmune(u) || has(u, 'Blazing Body')) out.push('Immunity (Flaming Attacks)') // p.3
    if (has(u, 'Blazing Body')) out.push('Flaming Attacks') // p.3
    return out
  },
  wards: (game, u) => [...(has(u, 'Hellbound') ? [{ value: 6, source: 'Hellbound, Magical Ward (6+) (WAP Chaos Dwarfs p.3)' }] : []), ...daemonicMagicWard(u)],
  leadership: (game, u, ctx) => resoluteBonus(u, ctx),
  ignoresPanicFrom: (game, u, ctx) => contemptFor(u, ctx?.source) || (!!game && ctx?.source?.status?.noPanicFrom === turnKey(game)), // p.3 Contempt; p.4 Traitor!/Bloody Murder: the hits it takes cause no Panic
  toHit: (game, u, ctx) => despoilersBonus(u, ctx?.shooting),
  turnStart: game => { burningBright(game, game.active) },
  // p.3 Relentless: units entirely of such models need no Leadership test to march near the enemy
  testWaived: (game, u, ctx) => ctx?.kind === 'march' && relentlessMarch(u),
  // p.3 Hellbound: a Misfire roll suffers -1
  misfireMod: (game, u) => (has(u, 'Hellbound') ? -1 : 0),
  // p.3 Backstabbers: a SUCCESSFUL restraint from pursuit = D6 S3 hits per rank on the fleeing unit
  restrainResult: (game, u, ctx) => { if (ctx?.passed && ctx.fleeing) { const n = backstabberHits(game, u); if (n > 0) spellHits(game, ctx.fleeing, n, 3, 0, { label: 'Backstabbers: ' }) } },
  // p.3 Blazing Body: non-magical attacks against it suffer -1 Strength. Read as -1 Strength for an enemy in close combat with a Blazing Body
  // unit (the attack's magic status is not visible to statMod, so magical attacks are penalised too: known gap)
  enemyAura: (game, u) => (Object.keys(u.engagedWith || {}).some(id => { const f = (game?.units || []).find(x => x.id === id); return f && f.army === SLUG && has(f, 'Blazing Body') })
    ? [{ what: 'S', mod: -1, source: 'Blazing Body (WAP Chaos Dwarfs p.3)' }] : []),
  miscast: (game, u) => { sorcerersCurse(game, u); return false },
  // p.4 Treacherous Gits / Animosity: a unit that failed its test may not voluntarily move this turn (Traitor! also may not shoot)
  moveBan: (game, u) => (u.status?.treacheryHold === turnKey(game) || u.status?.animosityHold === turnKey(game) ? ['Treachery/Animosity: the unit may not voluntarily move this turn (WAP Chaos Dwarfs p.4)'] : []),
  shootBan: (game, u) => (u.status?.treacheryNoShoot === turnKey(game) ? ['Traitor!: the unit may not shoot this turn (WAP Chaos Dwarfs p.4)'] : []),
  subPhaseEnd: (game, u, ctx) => { if (ctx?.phase === 'movement' && ctx?.sub === 'charges') chaosDwarfCharges(game) }
})

// Also wired in the engine-hooks round: Treachery/Animosity movement bans (moveBan), Traitor! shooting ban (shootBan), no Panic from the
// Treachery hits (ignoresPanicFrom; only for Chaos Dwarf-army friends, the hook runs for the army of the unit that would panic).
// WIRED in the shared-engine gaps round: Relentless (testWaived), Backstabbers (restrainResult), Hellbound Misfire -1 (misfireMod), Blazing Body -1 Strength
// (enemyAura 'S', close combat only; magic-weapon exemption not expressible).
// NEEDS HOOK (pure functions above, no engine call point yet):
//  - Hellbound once-per-game artillery scatter/artillery dice re-roll: no re-roll hook.
//  - Traitor!/Treachery "may not cast spells": no casting ban hook.
//  - Old-World leftovers in shared engine files still run for this army (chaosdwarfs.js: Blackshard 5+ ward vs flames, Blazing Body hits, Backstab, Stampede).
