import { itemFlag } from './items.js'
import { wardenUse } from './gearUpgrades.js'
// War machines (WAP Rulebook p.67-73): the war machine troop type (split profile, crew, movement, close
// combat, panic) and the four weapon types the rulebook describes: Bolt Thrower, Cannon (and Great Cannon,
// with grapeshot), Stone Thrower and Fire Thrower. Army-book machines are mapped onto those types by their
// profile text and equipment (machineWeapon below); machines whose book gives them rules the rulebook does not
// (the Dreadquake Mortar, Lombard, Scorpion, special rockets, the Skaven engines...) are NOT mapped and cannot shoot yet.
//
// Everything is in inches. Every die goes through game.rng (dice.js); every roll is written to the log.
//
// WAP Rulebook p.67 (Split Profile): a war machine has two profiles. The crew's M, WS, BS, S, W, I, A and Ld are
//   used; the machine's Toughness is used against ranged attacks and the crew's against close combat; the crew's
//   armour save is used against both. Once all the crew are slain the machine is removed.
// WAP Rulebook p.67 (The Crew): when the machine suffers a wound a crew model is removed; the crew are only
//   counters for the remaining Wounds and the Attacks the machine makes. Here the machine is ONE model whose
//   `wounds` is the number of crew left (units.js sets that up from the book's CREW line).
// WAP Rulebook p.67 (Movement): the machine moves as a lone model using the crew's Movement; never marches or
//   charges; if charged it can only hold; if forced to flee it is destroyed (combat.js, charge.js, movement.js).
// WAP Rulebook p.68 (Shooting with War Machines): Move or Fire and Slow to Fire; pivoting in the Movement phase
//   counts as moving (movement.js sets `moved` for any move, a pivot included); before firing the machine pivots
//   to face its target; war machine weapons that use BS use the highest BS among the crew; no To Hit penalty for
//   moving or Multiple Shots.
// WAP Rulebook p.68 (War Machines and Panic): a failed Panic test does not make it flee; the crew cannot shoot in
//   their next Shooting phase (shooting.js panicTest calls diveForCover below).

import { say, onTable, solid } from './game.js'
import { d6, d3, rollDice, artilleryDie, scatterDie } from './dice.js'
import { add, sub, mul, dirOf, angleOf, len, dist, pointInPoly, segDist, polysOverlap } from './geometry.js'
import { corners, centre, alive, modelSlots, arcOf, isDead, modelCount } from './units.js'
import { sightTo } from './sight.js'
import { toWoundNeed, saveFor, armourNeed, applyMultipleWounds, applyWounds, itemSaveRerolls } from './damage.js'
import { rollToHit, targetToughness, afterShooting, skirmishersPenalty, sootCover, panicTest } from './shooting.js'
import { destroy } from './charge.js'
import { onImpassable, terrainOf, TERRAIN_KINDS } from './terrain.js'
import { flameTemplate } from './spells.js'
import { unitStrength } from './troops.js'
import { armyHooks } from './armies/index.js'

export const isWarMachine = u => /war machine/i.test(u.category + ' ' + (u.troopType || []).join(' '))

// ---- the weapon types (WAP Rulebook p.67-73) ----
// `ap` is the Armour Piercing value (positive, as the books print it). `mw` is the Multiple Wounds dice.
export const WEAPON_TYPES = {
  // p.68 Bolt Throwers: Range 48", Strength 6, Multiple Wounds (D3), Armour Piercing (1)
  'bolt thrower': { kind: 'bolt', min: 0, range: 48, S: 6, ap: 1, mw: 'D3', misfireTable: 'powder', page: 68 },
  // p.69 Cannons: 12-48", S10, Multiple Wounds (D6/D3): D6 on the direct hit, D3 on the bounce
  cannon: { kind: 'cannon', min: 12, range: 48, S: 10, ap: 0, mw: 'D6', bounceMw: 'D3', misfireTable: 'powder', page: 69 },
  // p.69 Great Cannon: 12-60", S10, Multiple Wounds (D6) on both direct hit and bounce (p.71 Direct Hit)
  'great cannon': { kind: 'cannon', min: 12, range: 60, S: 10, ap: 0, mw: 'D6', bounceMw: 'D6', misfireTable: 'powder', page: 69 },
  // p.71 Stone Throwers: 12-60", Strength 4(10), Multiple Wounds (D6) on the high-Strength hit only
  'stone thrower': { kind: 'stone', min: 12, range: 60, S: 4, holeS: 10, ap: 0, mw: 'D6', template: 3, misfireTable: 'stone', page: 71 },
  // p.73 Fire Throwers: no range, Strength 5, Flaming Attacks
  'fire thrower': { kind: 'flame', min: 0, range: 0, S: 5, ap: 0, mw: null, misfireTable: 'powder', page: 73 },
  // WAP Orcs & Goblins p.53 (Doom Diver Catapult): "a stone thrower that uses the following profile: Range 12-48", Strength 5,
  // Ignores Armour Saves"; a 32mm round template (32mm = 1.26") instead of the 3" one; its own Doom Diver Misfire table (p.53).
  // The profile has a single Strength, so there is no separate centre-hole hit and no Multiple Wounds.
  'doom diver': { kind: 'stone', min: 12, range: 48, S: 5, holeS: 5, ap: 0, mw: null, template: 32 / 25.4, ignoresArmour: true, doomDiver: true, misfireTable: 'doomdiver', page: 53 }
}
// p.71 Grapeshot: 12", Strength 5, Armour Piercing (1)
// WAP Empire p.42 (Helblaster Volley Gun): "an organ gun that uses the following profile: Range 12/24", Strength 5, Cumbersome;
// Multiple Shots (Artillery Dice+D6); Rapid Fire up to three times per Shooting phase. The rulebook has no organ gun chapter,
// so only what p.42 prints is encoded. The "12/24" is read as a 24" maximum range with no minimum (the book does not say what
// the 12 is; this is flagged, not verified).
WEAPON_TYPES['organ gun'] = { kind: 'organ', min: 0, range: 24, S: 5, ap: 0, mw: null, rapidFire: 3, misfireTable: 'powder', page: 42 }
// WAP Rulebook p.71 ("Unless otherwise specified, a stone thrower has the following profile"): the Empire Mortar (Empire p.40)
// gives no profile of its own, so it uses the default stone thrower one. House rule, see docs/rules/house-rules.md.
WEAPON_TYPES.mortar = { ...WEAPON_TYPES['stone thrower'], page: 71 }
// WAP Empire p.43 (Helstorm Rocket Battery): "a rocket launcher that scatter 3 templates from its target position rather
// than 1. When scattering any templates after the first, only the scatter dice is rolled; the result from the artillery
// dice first rolled applies to all shots fired that turn. ... all shots ... are fired indirectly." Profile: stone thrower
// default (p.71), by house rule.
WEAPON_TYPES.helstorm = { ...WEAPON_TYPES['stone thrower'], salvo: 3, alwaysIndirect: true, page: 43 }
// Machines whose book names only a weapon type and gives it no profile, no template and no rules of its own take the rulebook's
// default profile of the nearest type. House rules, see docs/rules/house-rules.md (each row names the page the profile is read from).
// WAP Rulebook p.68 (Bolt Throwers): a "repeater bolt thrower" (Dark Elf Reaper, Cathay Stormhurler, High Elf Eagle Claw) has no book
// text at all, so it is a plain bolt thrower: nothing about extra shots is invented.
WEAPON_TYPES['repeater bolt thrower'] = { ...WEAPON_TYPES['bolt thrower'], page: 68 }
// WAP Rulebook p.69 (Cannons): an "organ gun" with no profile (Dwarf Organ Gun, Dogs of War Ribault, Kislev Urugan Cannon) takes the
// cannon profile. (The Empire Helblaster's own profile, Empire p.42, is NOT borrowed: the books do not say other organ guns share it.)
WEAPON_TYPES['organ gun default'] = { ...WEAPON_TYPES.cannon, page: 69 }
// WAP Rulebook p.71 (Stone Throwers, "Unless otherwise specified"): a plain "rocket launcher" (Hobgoblin Rokkit Launcha, Kingdoms of
// Ind War Rocket) takes the stone thrower profile, as the Empire Helstorm does.
WEAPON_TYPES['rocket launcher'] = { ...WEAPON_TYPES['stone thrower'], page: 71 }
export const GRAPESHOT = { range: 12, S: 5, ap: 1, page: 71 }

// ---- mapping an army-book machine onto a type ----
// Books that give a machine its own misfire table, rules or template the rulebook does not describe are left unmapped.
const UNSUPPORTED = /misfire (table|chart) below|plagueclaw|warp lightning|if you roll a 1 to hit|unlike other stone throwers|place the small round template/i
const PROFILE = /Range:\s*Strength:\s*Special Rules:\s*(\d+)(?:\s*[-/]\s*(\d+))?\s*"?\s+(\d+)(?:\s*\((\d+)\))?\s*([^\n]*)/

// Why a machine is not mapped, or the type it is: { type } or { reason }.
export function warMachineType (u) {
  const text = String(u.equipmentText || '')
  // an army module (armies/index.js machineType hook) may map its own machines: it supplies the weapon spec
  const own = armyHooks.machineType(null, u, {})[0]
  if (own) { WEAPON_TYPES[own.type] ||= own.spec; return { type: own.type } }
  if (/doom diver catapult is a stone thrower/i.test(text)) return { type: 'doom diver' } // WAP O&G p.53
  if (/helblaster volley gun is an organ gun/i.test(text)) return { type: 'organ gun' } // WAP Empire p.42
  if (/helstorm rocket battery is a rocket launcher/i.test(text)) return { type: 'helstorm' } // WAP Empire p.43
  if (/^mortar$/i.test(String(u.name || '').trim()) && /\bmortar\b/i.test(text)) return { type: 'mortar' } // WAP Empire p.40
  if (UNSUPPORTED.test(text)) return { reason: 'its book gives it a misfire table or special shot the rulebook (p.67-73) does not describe' }
  // a machine that lists one of these weapons and nothing else about it (no profile, no special shot) uses the default above
  const eq = text.split(/\s*•/)[0].split(/,\s*/).map(x => x.trim().toLowerCase())
  if (!PROFILE.test(text) && !/following profile/i.test(text)) {
    if (eq.includes('repeater bolt thrower')) return { type: 'repeater bolt thrower' } // WAP Rulebook p.68
    if (eq.includes('organ gun')) return { type: 'organ gun default' } // WAP Rulebook p.69
    if (eq.includes('rocket launcher') && !eq.some(x => /rocket$/.test(x) && x !== 'rocket launcher')) return { type: 'rocket launcher' } // p.71
  }
  // "A Great Cannon is a cannon that uses...", "A field trebuchet is a stone thrower with...", "...are fire throwers that..."
  const named = text.match(/\b(?:is an?|are) (great cannon|cannon|stone thrower|fire thrower|bolt thrower)s?\b/i)
  const prof = text.match(PROFILE)
  if (named && named[1].toLowerCase() === 'bolt thrower' && prof && prof[2]) return { reason: 'its book gives a two-figure range the rulebook bolt thrower (p.68) does not have' }
  if (named) return { type: named[1].toLowerCase() }
  const tokens = text.split(/,\s*/).map(s => s.replace(/\s*•.*$/s, '').trim().toLowerCase())
  for (const t of ['great cannon', 'cannon', 'stone thrower', 'fire thrower', 'bolt thrower']) if (tokens.includes(t)) return { type: t }
  // a machine named for its type whose book lists no weapon (Albion's Stone Thrower)
  const byName = String(u.name || '').toLowerCase()
  if (['stone thrower', 'bolt thrower', 'cannon', 'great cannon'].includes(byName) && !tokens.some(t => /thrower|cannon/.test(t))) return { type: byName }
  const other = tokens.find(t => /thrower|cannon|gun|mortar|rocket|bombard|lombard|catapult|trebuchet|arrow|scorpion|culverin|falconet/.test(t))
  return { reason: other ? `"${other}" has no rules on p.67-73` : 'it has no shooting weapon' }
}

// The machine's weapon, or null when it is not a war machine or is not mapped.
// WAP Empire p.47 (Steam Tank): "A steam cannon is a cannon." Its maximum range is 12" per Steam Point spent in it (to 36"),
// read from u.status.steam (rules/armies/empire.js steamStart); no Points in it, or no Steam Engine declared yet, means no range.
// Move or Fire (Rulebook p.68) covers "war machine" weapons only; a Steam Tank is a chariot, not a war machine, so it may
// move and fire its cannon.
export const isSteamCannon = u => !isWarMachine(u) && u.army === 'empire' && /steam cannon is a cannon/i.test(String(u.equipmentText || ''))
export function machineWeapon (u) {
  // (an army's own weapon teams, armies/index.js machineType, may shoot as a machine without being a war machine)
  if (!isWarMachine(u) && !isSteamCannon(u) && !armyHooks.machineType(null, u, {}).length) return null
  const m = warMachineType(u)
  if (!m.type) return null
  const base = WEAPON_TYPES[m.type]
  const text = String(u.equipmentText || '')
  const p = text.match(PROFILE) // the book's own profile line replaces the rulebook's range and Strength
  const rules = p ? p[5] : ''
  const mwText = (rules.match(/Multiple Wounds \(([^)]+)\)/) || [])[1]
  const apText = (rules.match(/Armour Piercing \((\d+)\)/) || [])[1]
  // ("Multiple Wounds (D6/D3)", WAP Daemons p.46 Skull Cannon: the direct hit, then the bounce)
  const mwPair = mwText && mwText.includes('/') ? mwText.split('/').map(x => x.trim()) : null
  const mw = mwPair ? mwPair[0] : mwText || base.mw
  const w = {
    ...base,
    type: m.type,
    name: base.label || u.name,
    min: p && base.kind !== 'organ' ? (p[2] ? Number(p[1]) : 0) : base.min,
    range: p ? Number(p[2] || p[1]) : base.range,
    S: p ? Number(p[3]) : base.S,
    ...(p && p[4] ? { holeS: Number(p[4]) } : {}),
    ap: apText ? Number(apText) : base.ap,
    mw,
    // the book names one Multiple Wounds dice for a cannon: it applies to the direct hit and the bounce (p.71)
    ...(base.bounceMw ? { bounceMw: mwPair ? mwPair[1] : mwText || base.bounceMw } : {}),
    grapeS: Number((text.match(/grapeshot,? hits are resolved at Strength (\d)/i) || [])[1]) || GRAPESHOT.S,
    // "roll on the Black Powder Misfire Chart as normal, but subtract 1 from the result" (Bombard)
    misfireMod: /subtract 1 from the result|add -1 to the result/i.test(text) ? -1 : 0,
    flaming: /Flaming Attacks/.test(rules) || base.kind === 'flame' || !!base.flaming,
    ignoresArmour: /Ignores Armour Saves/i.test(rules) || !!base.ignoresArmour
  }
  // WAP Orcs & Goblins p.44 (Slipshod, Spear Chukka): a natural 1 To Hit is a misfire on the Stone Thrower Misfire table
  if ([...(u.special || [])].some(r => /^Slipshod/.test(r))) { w.slipshod = true; w.misfireTable = 'stone' }
  if (isSteamCannon(u)) {
    w.steamCannon = true
    w.range = u.status?.steam?.cannonRange || 0 // p.47: 12" for one Point, +12" per further Point, to 36"
    w.grapeshot = false // p.47: "The steam cannon cannot fire grapeshot."
    w.name = 'steam cannon'
    // (flag steamOrgan: Old Reliable's organ gun, an artillery dice + a D6 per Steam Point, to 3D6; flag steamMortar:
    // Implacable's mortar, 12" a Point to 36" — WAP Empire p.47)
    if (itemFlag(u, 'steamOrgan', { personal: true })) Object.assign(w, { kind: 'organ', name: 'organ gun', S: 5, AP: 0, ap: 0, mw: null, rapidFire: 1, min: 0, range: u.status?.steam?.cannon ? 24 : 0, steamShots: Math.min(3, u.status?.steam?.cannon || 0) })
    if (itemFlag(u, 'steamMortar', { personal: true })) Object.assign(w, { kind: 'stone', name: 'mortar', S: 4, holeS: 8, template: 3, mw: 'D3', min: 0 })
  }
  w.minRange = w.min
  w.holeS = w.holeS ?? w.S
  w.AP = w.ap
  w.key = m.type
  return w
}

// ---- the crew ----
// Highest Ballistic Skill among the crew (WAP Rulebook p.68).
export function crewBS (u) {
  const all = (u.crew || []).map(c => c.profile?.BS).filter(v => typeof v === 'number')
  return all.length ? Math.max(...all) : 3
}
// Crew left = the machine's Wounds (WAP Rulebook p.67 The Crew).
export const crewLeft = u => alive(u).reduce((a, m) => a + m.wounds, 0)

// ---- turns, for "cannot fire this turn or in the controlling player's next turn" ----
const turnNo = game => game.round * 2 + (game.active === game.first ? 0 : 1)

// WAP Rulebook p.68 (War Machines and Panic): the crew dive for cover and cannot shoot in their next Shooting phase.
export function diveForCover (game, u) {
  // the next turn of the machine's own side whose Shooting phase has not yet passed
  let t = turnNo(game)
  const mine = (n) => ((n % 2 === 0) ? game.first : 1 - game.first) === u.side
  const stillToCome = game.active === u.side && (game.phase === 'movement' || game.phase === 'magic' || game.phase === 'deploy')
  if (!(mine(t) && stillToCome)) { t++; if (!mine(t)) t++ }
  u.status.noShootTurn = t
  say(game, 'bad', `${u.name}'s crew dive for cover: it does not flee, but cannot shoot in its next Shooting phase (WAP Rulebook p.68).`)
}
export const divingForCover = (game, u) => u.status.noShootTurn === turnNo(game)

// ---- Misfire charts ----
// WAP Rulebook p.71 Black Powder Misfire Chart: 1-2 Destroyed; 3-4 Malfunction (no fire this turn or the
// controlling player's next); 5-6 May Not Shoot (this turn only).
// WAP Rulebook p.73 Stone Thrower Misfire Chart: 1 Destroyed; 2-3 Disabled (a wound, no armour saves, no fire this
// turn or next); 4-6 May Not Shoot.
export function misfireRow (table, roll) {
  if (table === 'stone') return roll === 1 ? 'destroyed' : roll <= 3 ? 'disabled' : 'may not shoot'
  return roll <= 2 ? 'destroyed' : roll <= 4 ? 'malfunction' : 'may not shoot'
}

// Roll the chart for `u` and apply the row. Returns the row name. Regardless of the row, the machine does not shoot this turn.
export function machineMisfire (game, u, w, ctx = {}) {
  const table = w.misfireTable
  // (WAP Daemons, Ku'gath's Necrotic Missiles, and the like: "in the event of a misfire, the shot has no effect")
  if (w.misfireNothing) { game.onShot?.({ kind: 'explode', unit: u, row: 'may not shoot', weapon: w.name }); say(game, 'bad', `MISFIRE! ${w.name}: the shot has no effect.`); return 'no effect' }
  // WAP Daemons p.45 (Harvester Cannon): on a misfire the Soul Grinder suffers a Wound with no saves allowed, instead of the chart
  if (w.misfireWound) {
    game.onShot?.({ kind: 'explode', unit: u, row: 'disabled', weapon: w.name })
    say(game, 'bad', `MISFIRE! ${w.name}: ${u.name} suffers a Wound, no saves allowed (WAP Daemons p.45).`)
    applyWounds(game, u, 1, 'harvester cannon misfire, no saves')
    return 'misfire wound'
  }
  // WAP Empire p.47: a steam cannon misfire = it does not fire and the Steam Tank loses D3 Wounds, Ignores Armour Saves
  if (w.steamCannon) {
    const n = d3(game.rng)
    game.onShot?.({ kind: 'explode', unit: u, row: 'malfunction', weapon: w.name })
    say(game, 'bad', `MISFIRE! Steam cannon: ${u.name} does not fire and loses D3 = ${n} Wounds (no armour save) (WAP Empire p.47).`)
    applyWounds(game, u, n, 'steam cannon misfire')
    return 'steam misfire'
  }
  if (table === 'doomdiver') return doomDiverMisfire(game, u, w, ctx)
  { const mc = { ...ctx, weapon: w, row: null }; if (armyHooks.machineMisfire(game, u, mc)) { game.onShot?.({ kind: 'explode', unit: u, row: mc.destroyed || mc.row === 'destroyed' || u.models?.every?.(m => m.wounds <= 0) ? 'destroyed' : 'malfunction', weapon: w.name }); return mc.row || 'army misfire' } } // the army's own chart
  const die = d6(game.rng)
  // (a book may say "subtract 1 from the result"; the chart has no row below 1)
  const roll = Math.max(1, die + (w.misfireMod || 0) + armyHooks.misfireMod(game, u, { weapon: w })) // registry 'misfireMod' hook (Hellbound -1)
  const row = misfireRow(table, roll)
  const name = table === 'stone' ? 'Stone Thrower Misfire chart' : 'Black Powder Misfire chart'
  const how = `rolled ${die}${roll !== die ? ` (modified to ${roll})` : ''}`
  // (the table draws the misfire: view/shotFx.js explode; it decides nothing)
  game.onShot?.({ kind: 'explode', unit: u, row, weapon: w.name })
  if (row === 'destroyed') {
    say(game, 'bad', `MISFIRE! ${name}: ${how} — Destroyed! ${u.name} is destroyed.`)
    destroy(game, u, 'misfire')
  } else if (row === 'malfunction') {
    say(game, 'bad', `MISFIRE! ${name}: ${how} — Malfunction. ${u.name} cannot fire this turn or in its player's next turn.`)
    u.status.cannotShootUntilRound = game.round + 1
    u.status.cannotShootSide = game.active
  } else if (row === 'disabled') {
    say(game, 'bad', `MISFIRE! ${name}: ${how} — Disabled. A crew member is caught in the mechanism: ${u.name} suffers a wound (no armour save) and cannot fire this turn or in its player's next turn.`)
    u.status.cannotShootUntilRound = game.round + 1
    u.status.cannotShootSide = game.active
    applyWounds(game, u, 1, 'disabled by a misfire')
  } else {
    say(game, 'bad', `MISFIRE! ${name}: ${how} — May Not Shoot. ${u.name} is unharmed and shoots as normal next turn.`)
  }
  return row
}

// WAP Orcs & Goblins p.53 Doom Diver Misfire table (D6): 1-2 Destroyed; 3-4 Disabled (no fire this turn or its player's next);
// 5 Skidmarks (hits the first thing on the path to the target point: D6 Strength 5 hits, friend or foe; fires next turn);
// 6 Wild Shot (the impact point scatters 2D6", no D6" nudge; fires next turn). Returns the row; 'wild shot' also fires.
function doomDiverMisfire (game, u, w, ctx) {
  const die = d6(game.rng)
  const row = die <= 2 ? 'destroyed' : die <= 4 ? 'disabled' : die === 5 ? 'skidmarks' : 'wild shot'
  const name = 'Doom Diver Misfire table'
  game.onShot?.({ kind: 'explode', unit: u, row: row === 'destroyed' ? 'destroyed' : row === 'disabled' ? 'disabled' : 'malfunction', weapon: w.name })
  if (row === 'destroyed') { say(game, 'bad', `MISFIRE! ${name}: rolled ${die} — Destroyed! ${u.name} is destroyed.`); destroy(game, u, 'misfire') }
  else if (row === 'disabled') {
    say(game, 'bad', `MISFIRE! ${name}: rolled ${die} — Disabled: ${u.name} cannot shoot this turn or in its player's next turn.`)
    u.status.cannotShootUntilRound = game.round + 1; u.status.cannotShootSide = game.active
  } else if (row === 'skidmarks') {
    say(game, 'bad', `MISFIRE! ${name}: rolled ${die} — Skidmarks: the diver hits the first thing on the path to the target point.`)
    const aim = ctx.aim
    const hit = aim && onTable(game).filter(o => o !== u).map(o => ({ o, d: dist(u.pos, centre(o)) })).sort((a, b) => a.d - b.d)
      .find(x => modelSlots(x.o).some(s => squareHitBySegment(s.at, x.o, u.pos, aim)))
    if (!hit) say(game, 'roll', 'Skidmarks: nothing lies on the path.')
    else { const n = d6(game.rng); say(game, 'roll', `Skidmarks: ${hit.o.name} takes D6 = ${n} Strength ${w.S} hits.`); autoHits(game, u, hit.o, n, w.S, w, null, 'Skidmarks: '); afterShooting(game, hit.o, u) }
  } else {
    say(game, 'bad', `MISFIRE! ${name}: rolled ${die} — Wild Shot! The impact point scatters 2D6" and cannot be nudged.`)
    if (ctx.aim) {
      const two = [d6(game.rng), d6(game.rng)]; const sc = scatterDie(game.rng)
      const angle = sc.hit ? Math.floor(game.rng() * 360) : sc.angle
      const rad = (angle - 90) * Math.PI / 180
      const at = add(ctx.aim, mul({ x: Math.cos(rad), y: Math.sin(rad) }, two[0] + two[1]))
      say(game, 'roll', `Wild Shot: 2D6 [${two.join(' ')}] = ${two[0] + two[1]}" towards ${angle}°.`)
      blast(game, u, at, w)
    }
  }
  return row
}

// "D3", "D6", "D6+1", "2"
function rollMultiple (game, spec) {
  if (!spec) return { n: 1 }
  const m = String(spec).match(/^(\d*)D(\d)(?:\+(\d+))?$/i)
  if (m) {
    const r = d6(game.rng)
    const die = Number(m[2]) === 3 ? Math.ceil(r / 2) : r
    return { n: die + Number(m[3] || 0), die: r }
  }
  return { n: Number(spec) || 1 }
}

// ---- targeting ----
export function machineTargets (game, u) {
  const w = machineWeapon(u)
  if (!w) return []
  return onTable(game).filter(t => t.side !== u.side && !t.status.engaged).map(t => {
    // it pivots to face the target before it fires (p.68): judge sight as if facing it
    const was = u.facing
    u.facing = angleOf(sub(centre(t), centre(u)))
    const s = sightTo(game, u, t)
    u.facing = was
    const d = rangeTo(u, t)
    // WAP Rulebook p.72 (Firing Indirectly): a stone thrower needs no line of sight for an indirect shot
    return { unit: t, distance: d, sees: s.sees || w.kind === 'stone', inRange: w.kind === 'flame' ? s.sees : (d <= w.range && d >= w.min) }
  }).filter(x => x.sees && x.inRange)
}

// Distance from the muzzle (the front edge's middle, `pos`) to the nearest part of the target (p.67: measured from the muzzle).
export function rangeTo (u, t) {
  const from = u.pos
  const cs = corners(t)
  let best = Infinity
  for (let i = 0; i < 4; i++) {
    const a = cs[i]; const b = cs[(i + 1) % 4]
    for (let k = 0; k <= 20; k++) best = Math.min(best, dist(from, add(a, mul(sub(b, a), k / 20))))
  }
  return pointInPoly(from, cs) ? 0 : best
}

export function slotSquare (at, u) {
  const hw = u.base.w / 2; const hd = u.base.d / 2
  const f = dirOf(u.facing); const r = { x: -f.y, y: f.x }
  return [add(add(at, mul(r, -hw)), mul(f, hd)), add(add(at, mul(r, hw)), mul(f, hd)), add(add(at, mul(r, hw)), mul(f, -hd)), add(add(at, mul(r, -hw)), mul(f, -hd))]
}
export function squareHitBySegment (at, u, a, b) {
  const sq = slotSquare(at, u)
  if (pointInPoly(a, sq) || pointInPoly(b, sq)) return true
  for (let i = 0; i < 4; i++) if (segDist(a, b, sq[i], sq[(i + 1) % 4]) < 1e-9) return true
  return false
}

// The model nominated as the target (p.70, p.71: "nominate a model"): the click if it is over one of the target's models,
// else the model nearest `prefer`.
export function nominate (t, prefer, click) {
  const slots = modelSlots(t)
  if (!slots.length) return centre(t)
  const under = click && slots.find(s => pointInPoly(click, slotSquare(s.at, t)))
  if (under) return under.at
  return slots.slice().sort((a, b) => dist(a.at, prefer) - dist(b.at, prefer))[0].at
}

// ---- hitting ----
// Wound and save `n` automatic hits. `mw`: the Multiple Wounds dice for these hits (null = single wounds).
// Returns { unsaved, killed } where killed is how many models the unit lost.
export function autoHits (game, u, t, n, S, w, mw, label) {
  if (isDead(t) || t.status.removed || n <= 0) return { unsaved: 0, killed: 0 }
  const before = modelCount(t)
  const T = targetToughness(t)
  const need = toWoundNeed(S, T)
  const dice = rollDice(game.rng, n)
  const wounds = dice.filter(d => d !== 1 && d >= need)
  say(game, 'roll', `${label}To Wound: ${n} dice [${dice.join(' ')}] S${S} against T${T} need ${need}+ — ${wounds.length} wound${wounds.length === 1 ? '' : 's'}.`)
  if (!wounds.length) return { unsaved: 0, killed: 0 }
  // WAP Rulebook p.58: the missile column is for normal shots; a template uses the combat column
  const sv = saveFor(t, { phase: 'shooting', strength: S, template: w.kind === 'stone' || w.kind === 'flame', missile: w.kind !== 'stone' && w.kind !== 'flame', flaming: w.flaming })
  const needSave = w.ignoresArmour ? 7 : armourNeed(sv, S, w.ap)
  const ok = d => d !== 1 && needSave <= 6 && d >= needSave
  const srr = itemSaveRerolls(game, t, 'armour', rollDice(game.rng, wounds.length), (d) => ok(d))
  const unsaved0 = srr.dice.filter(d => !ok(d)).length
  say(game, 'roll', `${t.name} Armour Save (${sv.armourText || 'none'}, ${needSave > 6 ? 'no save' : needSave + '+'}${w.ap ? `, AP ${w.ap}` : ''}): [${srr.dice.join(' ')}]${srr.note} — ${wounds.length - unsaved0} saved, ${unsaved0} unsaved.`)
  let unsaved = unsaved0
  if (unsaved && sv.ward) {
    const wr = itemSaveRerolls(game, t, 'ward', rollDice(game.rng, unsaved), d => d >= sv.ward)
    const k = wr.dice.filter(d => d >= sv.ward).length
    say(game, 'roll', `${t.name} Ward save ${sv.ward}+: [${wr.dice.join(' ')}]${wr.note} — ${k} saved.`)
    unsaved -= k
  }
  if (unsaved) {
    if (mw) {
      const each = []
      for (let i = 0; i < unsaved; i++) { const r = rollMultiple(game, mw); each.push(r.n); say(game, 'roll', `Multiple Wounds (${mw}): ${r.die != null ? `rolled ${r.die} = ` : ''}${r.n} wound${r.n === 1 ? '' : 's'}.`) }
      applyMultipleWounds(game, t, each, `${w.name}, Multiple Wounds (${mw})`)
    } else applyWounds(game, t, unsaved, w.name)
  }
  return { unsaved, killed: before - modelCount(t) }
}

// To Hit for a war machine shot at `t`: the crew's highest BS, with the shooting modifiers that apply (cover, Skirmishers,
// a lone small target); never the moving or Multiple Shots penalties, nor a long-range one (WAP Rulebook p.26, p.68).
export function toHit (game, u, t, shots, s, own = null) {
  const bs = own ?? crewBS(u) // (own: a character's weapon shot as a war machine, rules/gearShooting.js)
  const vis = s.visibleFraction ?? 1
  const cover = sootCover(game, t) ? 2 : vis >= 1 ? (t.status.entrenched ? 1 : 0) : vis >= 0.5 ? 1 : 2
  const skirm = skirmishersPenalty(t) ? 1 : 0
  const lone = modelCount(t) === 1 && unitStrength(t) <= 2 ? 1 : 0
  const need = Math.max(2, 7 - bs) + cover + skirm + lone
  const r = rollToHit(game, shots, need)
  const mods = [cover ? `${cover === 1 ? 'partial' : 'full'} cover -${cover}` : '', skirm ? 'Skirmishers -1' : '', lone ? 'lone model -1' : ''].filter(Boolean).join(', ')
  say(game, 'roll', `${own == null ? 'Crew BS' : 'BS'}${bs}${mods ? ', ' + mods : ''}: ${r.text}.`)
  return r
}

// ---- firing ----
// opts: { point } a click over the target model (cannon marker); { grapeshot } fire grapeshot (cannon, 12");
// { indirect } a stone thrower fires indirectly (p.72).
export async function machineShoot (game, u, t, ask, opts = {}) {
  const w = machineWeapon(u)
  if (!w) {
    const why = isWarMachine(u) ? warMachineType(u).reason : 'it is not a war machine'
    say(game, 'bad', `${u.name} cannot shoot: ${why}.`)
    return
  }
  if (w.steamCannon) {
    if (!w.range) { say(game, 'bad', `${u.name}: no Steam Points in the steam cannon this turn (WAP Empire p.47).`); return }
    if (u.status.engaged) { say(game, 'bad', `${u.name} is in base contact with an enemy: the steam cannon cannot fire (WAP Empire p.47).`); return }
    opts = { ...opts, grapeshot: false }
  }
  if (divingForCover(game, u)) { say(game, 'bad', `${u.name}'s crew are sheltering under the machine (Panic): it cannot shoot this turn.`); return }
  if (u.status.cannotShootUntilRound != null && (game.round < u.status.cannotShootUntilRound || (game.round === u.status.cannotShootUntilRound && game.active === u.status.cannotShootSide))) {
    say(game, 'bad', `${u.name} is still being cleared after its misfire.`); return
  }
  // WAP Rulebook p.68: Move or Fire (a pivot in the Movement phase counted as moving)
  // (a machine weapon on a chariot or monster, w.mobile: not a war machine, so not Move or Fire, as the Steam Tank above)
  if (!w.steamCannon && !w.mobile && (u.status.moved || u.status.countsAsMoved)) { say(game, 'bad', `${u.name} moved this turn: Move or Fire.`); return }
  if (t.status.engaged) { say(game, 'bad', `${t.name} is engaged in combat: the crew will not fire at it (p.70).`); return }
  // (WAP Daemons p.45, Harvester Cannon: it fires grapeshot only, w.grapeOnly)
  if (w.grapeOnly) opts = { ...opts, grapeshot: true }
  const grape = w.kind === 'cannon' && (opts.grapeshot || (opts.grapeshot === undefined && ask && rangeTo(u, t) <= GRAPESHOT.range && await ask(`${u.name}: fire grapeshot at ${t.name}?`, [['Grapeshot', true], ['Roundshot', false]], { side: u.side })))
  const d = rangeTo(u, t)
  const maxR = grape ? GRAPESHOT.range : w.range
  const minR = grape ? 0 : w.min
  if (d > maxR || d < minR) { say(game, 'bad', `${t.name} is ${d.toFixed(1)}" away: ${grape ? 'grapeshot' : w.name} fires ${minR ? minR + '-' : ''}${maxR || '-'}".`); return }
  // pivot to face the target in the Shooting phase so it faces it directly (p.68), about its centre
  const c = centre(u)
  const was = { pos: u.pos, facing: u.facing }
  u.facing = angleOf(sub(centre(t), c))
  u.pos = add(c, mul(dirOf(u.facing), u.base.d / 2))
  if (onImpassable(game, u) || solid(game).some(o => o !== u && polysOverlap(corners(u), corners(o), 0.02))) Object.assign(u, was)
  const sight = sightTo(game, u, t)
  const indirect = w.kind === 'stone' && (opts.indirect || w.alwaysIndirect || !sight.sees)
  if (!sight.sees && !indirect) { say(game, 'bad', `${u.name} cannot see ${t.name}.`); return }
  u.status.shot = true
  say(game, 'h', `${u.name} fires its ${grape ? 'cannon with grapeshot' : w.name} at ${t.name} (${d.toFixed(1)}" away).`)
  if (grape) return grapeshot(game, u, t, w, sight)
  if (w.fire && armyHooks.machineFire(game, u, { weapon: w, target: t, sight, click: opts.point })) return
  if (w.kind === 'organ') return organGun(game, u, t, w, sight)
  if (w.kind === 'bolt') return boltThrower(game, u, t, w, sight)
  if (w.kind === 'cannon') return cannonFire(game, u, t, w, opts.point)
  if (w.kind === 'stone') {
    // (an upgrade's other ammunition, chosen as it fires: Fire Pots, WAP Albion p.19)
    const other = u.upgradeAmmo && ask ? await ask(`${u.name}: shoot ${u.upgradeAmmo.name} instead of stones?`, [['Stones', false], [u.upgradeAmmo.name, true]], { side: u.side }) : false
    if (other) say(game, '', `${u.name} loads ${u.upgradeAmmo.name}.`)
    return stoneThrower(game, u, t, other ? { ...w, ...u.upgradeAmmo, key: w.key } : w, indirect, opts.nudge)
  }
  return fireThrower(game, u, t, w)
}

// ---- Bolt Thrower (WAP Rulebook p.68-69) ----
// Roll To Hit with the crew's BS; a hit strikes the first rank (front arc), last rank (rear arc) or, from the flank,
// the first file; the bolt hits at full Strength, and if that model is slain the next rank at -1 Strength, and so on,
// until it runs out of ranks or fails to slay (all hits are Multiple Wounds).
export function boltThrower (game, u, t, w, sight) {
  let r = toHit(game, u, t, 1, sight, w.bs ?? null)
  if (!r.hits && wardenUse(game, u, 'wardenHit', 'the miss is re-rolled')) r = toHit(game, u, t, 1, sight, w.bs ?? null)
  // WAP O&G p.44 Slipshod: the unmodified To Hit dice is a 1 -> misfire (Stone Thrower Misfire table), no bolt flies
  if (w.slipshod && r.dice.includes(1)) { say(game, 'roll', 'Slipshod: the To Hit dice is a natural 1 — the Spear Chukka misfires.'); machineMisfire(game, u, w); return }
  // (a miss is drawn as a missed volley; a hit is drawn after it is resolved, rank by rank: the 'pierce' event below)
  if (!r.hits) { game.onShot?.({ kind: 'pierce', missed: true, shooter: u, target: t, weapon: w.name, key: w.key, path: [], stopped: false }); say(game, 'roll', 'The bolt misses: it hits nothing, landing harmlessly some distance away.'); return }
  const arc = arcOf(t, u.pos)
  const slots = modelSlots(t)
  const flank = arc === 'left' || arc === 'right'
  const lineOf = s => flank ? s.file : s.rank
  let lines = [...new Set(slots.map(lineOf))].sort((a, b) => a - b)
  if (arc === 'rear') lines = lines.reverse()
  say(game, 'roll', `Resolving the bolt: ${slots.length} model${slots.length === 1 ? '' : 's'}, hit from the ${arc}: ${lines.length} ${flank ? 'file' : 'rank'}${lines.length === 1 ? '' : 's'} to pierce, Strength ${w.S} falling 1 for each model slain.`)
  const chars = (game.units || []).filter(c => c.status.joinedTo === t.id && c.placed && !c.status.removed && !isDead(c))
  // where the bolt passes: the middle model of each rank (or file) it reaches, for the table to draw it going through them
  // one after the other and stopping where the rules stop it (Thomas, 2026-12-06: view/shotFx.js pierce)
  const midOf = line => { const ms = slots.filter(s => lineOf(s) === line).sort((a, b) => (flank ? a.rank - b.rank : a.file - b.file)); return ms[Math.floor(ms.length / 2)]?.at }
  const path = []
  const slain = [] // for the table: { rank, unitId, owner, model, from } — each rank and file model the bolt slew, with the place it stood (casualties come from the back: view/shotFx.js carries them on the bolt)
  const placeOf = new Map(slots.map(q => [q.model, q.at]))
  let stopped = false
  for (let i = 0; i < lines.length; i++) {
    const S = w.S - i
    if (S <= 0) break
    { const p = midOf(lines[i]); if (p) path.push({ x: p.x, y: p.y }) }
    // p.69 Bolt Throwers and Characters: fewer than five rank and file models (or a rank all characters): the model hit is random
    let victim = t
    if (modelCount(t) < 5 && chars.length) {
      const inLine = slots.filter(s => lineOf(s) === lines[i]).length
      const pool = [...Array(inLine).fill(t), ...chars]
      const roll = Math.floor(game.rng() * pool.length)
      victim = pool[roll]
      say(game, 'roll', `Fewer than five rank and file: the hit is randomised among ${pool.length} models — it strikes ${victim === t ? 'a rank and file model' : victim.name} (pick ${roll + 1}).`)
    }
    const aliveBefore = victim === t ? alive(t) : []
    const res = autoHits(game, u, victim, 1, S, w, w.mw, `Bolt ${i + 1} (S${S}): `)
    if (victim === t) { const now = new Set(alive(t)); for (const m of aliveBefore) if (!now.has(m) && placeOf.get(m)) slain.push({ rank: i, unitId: t.id, owner: t, model: m, from: { x: placeOf.get(m).x, y: placeOf.get(m).y } }) }
    if (!res.killed && !isDead(victim)) { say(game, 'roll', 'The model is not slain: the bolt stops.'); stopped = true; break }
    if (isDead(t) || t.status.removed) break
  }
  game.onShot?.({ kind: 'pierce', shooter: u, target: t, weapon: w.name, key: w.key, path, stopped, slain })
  afterShooting(game, t, u)
}

// ---- Organ gun: Helblaster Volley Gun (WAP Empire p.42) ----
// Rapid Fire: up to three times in the Shooting phase, one artillery dice at a time. Each firing is an artillery dice + D6 shots.
// A Misfire rolls the Black Powder chart at once, before the next dice: May Not Shoot costs only that dice; Malfunction costs that
// dice and the next one (if it was the third, the first dice next turn is wasted); Destroyed still resolves the shots already
// rolled, then the machine is removed. After all the dice, the shots are rolled To Hit with the crew's BS and wounded at S5.
function organGun (game, u, t, w, sight) {
  if (w.steamShots != null) {
    const a = artilleryDie(game.rng)
    if (a === 'misfire') { machineMisfire(game, u, w); return }
    const extra = rollDice(game.rng, w.steamShots)
    const shots = a + extra.reduce((x, y) => x + y, 0)
    say(game, 'roll', `Organ gun: artillery dice ${a} + [${extra.join(' ')}] = ${shots} shots.`)
    const r = toHit(game, u, t, shots, sight)
    if (r.hits) autoHits(game, u, t, r.hits, w.S, w, null, 'Organ gun: ')
    afterShooting(game, t, u)
    return
  }
  let shots = 0; let dice = 0; let destroyed = false
  const afters = [] // things an army's own misfire chart wants done after the shots so far are resolved
  let wasted = u.status.organSkip ? 1 : 0 // a Malfunction on the third dice last turn wastes the first dice now
  u.status.organSkip = null
  for (let i = 0; i < w.rapidFire && !destroyed; i++) {
    if (wasted > 0) { wasted--; say(game, 'roll', `Helblaster Rapid Fire ${i + 1}: this artillery dice is lost to the earlier Malfunction.`); continue }
    const a = artilleryDie(game.rng)
    dice++
    if (a === 'misfire') {
      // an army's own organ gun chart (Skaven Ratling Gun / Warpblaster): it resolves the shots so far itself and says what is next
      const mc = { organ: true, weapon: w, row: null, shots, target: t, sight, stop: false, destroyed: false, after: afters }
      if (armyHooks.machineMisfire(game, u, mc)) { if (mc.destroyed) destroyed = true; if (mc.stop) break; continue }
      const die = d6(game.rng); const row = misfireRow('powder', die)
      say(game, 'bad', `Helblaster Rapid Fire ${i + 1}: MISFIRE! Black Powder chart rolled ${die}: ${row}.`)
      if (row === 'destroyed') destroyed = true
      else if (row === 'malfunction') { if (i + 1 < w.rapidFire) wasted = 1; else u.status.organSkip = true }
      continue
    }
    const extra = d6(game.rng)
    say(game, 'roll', `Helblaster Rapid Fire ${i + 1}: artillery dice ${a} + D6 ${extra} = ${a + extra} shots.`)
    shots += a + extra
  }
  if (shots > 0) {
    const r = toHit(game, u, t, shots, sight)
    game.onShot?.({ kind: 'volley', shooter: u, target: t, weapon: w.name, key: w.key, shots, hits: r.hits })
    if (r.hits) autoHits(game, u, t, r.hits, w.S, w, null, 'Helblaster: ')
    afterShooting(game, t, u)
  } else say(game, 'roll', 'Helblaster: every artillery dice [misfire] gave no shots (target 0 shots).')
  for (const f of afters) f()
  if (destroyed) { say(game, 'bad', `${u.name} is destroyed (Destroyed! on the Black Powder chart).`); destroy(game, u, 'misfire') }
}

// ---- Grapeshot (WAP Rulebook p.71) ----
// Roll an artillery dice and a D6 for the number of shots; a Misfire is a D6 on the Black Powder chart; otherwise roll To
// Hit with that many shots and resolve the hits at S5, AP 1.
function grapeshot (game, u, t, w, sight) {
  const a = artilleryDie(game.rng)
  const extra = d6(game.rng)
  if (a === 'misfire') { say(game, 'roll', `Grapeshot: artillery dice MISFIRE (D6 for the shots would have been ${extra}).`); machineMisfire(game, u, w); return }
  const shots = a + extra
  say(game, 'roll', `Grapeshot: artillery dice ${a} + D6 ${extra} = ${shots} shots, Strength ${w.grapeS}, AP ${GRAPESHOT.ap}.`)
  const r = toHit(game, u, t, shots, sight)
  game.onShot?.({ kind: 'volley', shooter: u, target: t, weapon: 'Grapeshot', key: 'grapeshot', shots, hits: r.hits })
  if (r.hits) autoHits(game, u, t, r.hits, w.grapeS, { ...w, ap: GRAPESHOT.ap, flaming: false }, null, 'Grapeshot: ')
  afterShooting(game, t, u)
}

// ---- Cannon (WAP Rulebook p.69-71) ----
// Pivot; nominate a model in line of sight, outside the minimum range, within range; place the marker. Roll scatter and
// artillery dice: a Misfire is a D6 on the Black Powder chart and no shot; a Hit! lands on the marker; an arrow moves the
// marker HALF the artillery dice in inches. The shot line runs from the barrel to the marker. A second artillery dice is the
// bounce (a Misfire: it comes to rest, only the model under that spot is hit); every model whose base lies between the
// first strike and the final rest is hit automatically, at most one model per rank (per file from the flank). A monstrous
// model hit and not slain stops the ball. D6 wounds on a direct hit, D3 on the bounce (Great Cannons D6 on both).
async function cannonFire (game, u, t, w, click) {
  const from = u.pos
  const aim = nominate(t, from, click)
  const a = artilleryDie(game.rng)
  const sc = scatterDie(game.rng)
  if (a === 'misfire') {
    say(game, 'roll', `Cannon: artillery dice MISFIRE (scatter dice ${sc.hit ? 'Hit!' : 'arrow ' + sc.angle + '°'}) — the cannon does not shoot.`)
    machineMisfire(game, u, w)
    return
  }
  let land = aim
  if (sc.hit) say(game, 'roll', `Cannon: scatter dice Hit! — the shot lands on the marker over ${t.name} (the artillery dice's ${a} is ignored).`)
  else {
    const rad = (sc.angle - 90) * Math.PI / 180
    land = add(aim, mul({ x: Math.cos(rad), y: Math.sin(rad) }, a / 2))
    say(game, 'roll', `Cannon: scatter dice arrow (${sc.angle}°), artillery dice ${a}: the marker moves half of that, ${a / 2}".`)
  }
  const line = sub(land, from)
  const dir = mul(line, 1 / (len(line) || 1))
  const b = artilleryDie(game.rng)
  const bounce = b === 'misfire' ? 0 : b
  let end = add(land, mul(dir, bounce))
  // the ball stops at impassable terrain in its way (p.70 Bounce)
  const blocked = terrainOf(game).find(f => TERRAIN_KINDS[f.kind]?.impassable && f.poly && segmentHitsPoly(land, end, f.poly))
  if (blocked) { end = stopBefore(land, end, blocked.poly); say(game, 'roll', `The ball bounces ${bounce}" and meets ${TERRAIN_KINDS[blocked.kind].name} (impassable): it stops there.`) }
  say(game, 'roll', `Cannon bounce: artillery dice ${b === 'misfire' ? 'MISFIRE — it thuds into the ground and comes to rest; only the model under that spot is hit' : b + '" — it bounces ' + b + '" straight on'}.`)
  game.lastShot = { kind: 'cannon', from, aim, strike: land, end }
  game.onShot?.({ kind: 'cannon', shooter: u, from, strike: land, end, weapon: w.name })
  const reached = onTable(game).filter(o => o !== u).sort((x, y) => dist(from, centre(x)) - dist(from, centre(y)))
  let any = false
  for (const o of reached) {
    const slots = modelSlots(o)
    const hitSlots = slots.filter(s => squareHitBySegment(s.at, o, land, end))
    if (!hitSlots.length) continue
    any = true
    const arc = arcOf(o, from)
    const byLine = arc === 'front' || arc === 'rear' ? 'rank' : 'file'
    const directSlot = slots.find(s => pointInPoly(land, slotSquare(s.at, o)))
    // at most one model per rank (per file from the flank); the one under the first strike is the direct hit
    const chosen = new Map()
    for (const s of (directSlot ? [directSlot, ...hitSlots] : hitSlots)) if (!chosen.has(s[byLine])) chosen.set(s[byLine], s)
    const picked = [...chosen.values()]
    const direct = picked.includes(directSlot) ? 1 : 0
    say(game, 'roll', `${o.name}: ${picked.length} model${picked.length === 1 ? '' : 's'} in the ball's path (at most one per ${byLine})${direct ? ', one a direct hit' : ''}.`)
    if (direct) autoHits(game, u, o, 1, w.S, w, w.mw, 'Direct hit: ')
    if (picked.length - direct) autoHits(game, u, o, picked.length - direct, w.S, w, w.bounceMw, 'Bounce: ')
    afterShooting(game, o, u)
    // a monstrous model hit but not slain robs the ball of all momentum
    if (/monst/i.test((o.troopType || []).join(' ')) && !isDead(o) && !o.status.removed) { say(game, 'roll', `${o.name} is too big: the ball, still at 0 momentum, stops (1 monstrous model hit, not slain).`); break }
  }
  if (!any) say(game, 'roll', 'The cannonball hits nothing.')
}

function segmentHitsPoly (a, b, poly) {
  if (pointInPoly(a, poly) || pointInPoly(b, poly)) return true
  for (let i = 0; i < poly.length; i++) if (segDist(a, b, poly[i], poly[(i + 1) % poly.length]) < 1e-9) return true
  return false
}
function stopBefore (a, b, poly) {
  const l = dist(a, b)
  for (let k = 0; k <= 40; k++) { const p = add(a, mul(sub(b, a), k / 40)); if (pointInPoly(p, poly)) return add(a, mul(sub(b, a), Math.max(0, k - 1) / 40)) }
  void l
  return b
}

// ---- Stone Thrower (WAP Rulebook p.71-73) ----
// Pivot; nominate a model in line of sight (or fire indirectly); place the 3" template over it. Roll scatter and artillery
// dice: a Misfire is a D6 on the Stone Thrower chart and no shot; a Hit! lands on target; an arrow moves the template the
// artillery dice's inches. Indirect: a Hit! scatters in the direction of its small arrow by the artillery dice minus the
// crew's BS (minimum 0). The model under the centre hole takes an automatic hit at the high Strength with Multiple Wounds;
// every other model wholly or partly under the template takes an automatic hit at the low Strength.
export async function stoneThrower (game, u, t, w, indirect, nudge = null) {
  const prefer = centre(t)
  const aim = nominate(t, prefer, null)
  let a = artilleryDie(game.rng)
  if (a === 'misfire' && wardenUse(game, u, 'wardenDie', 'the artillery dice is re-rolled')) a = artilleryDie(game.rng)
  if (a === 'misfire') {
    say(game, 'roll', `Stone thrower: artillery dice MISFIRE — it does not shoot.`)
    machineMisfire(game, u, w, { aim })
    return
  }
  // WAP Empire p.43: a salvo weapon rolls the artillery dice once, then only the scatter dice for each further template
  for (let i = 0; i < (w.salvo || 1); i++) {
    if (w.salvo) say(game, 'roll', `${w.name}: template ${i + 1} of ${w.salvo} (artillery dice ${a} from the first roll).`)
    stoneTemplate(game, u, w, indirect, nudge, aim, a)
  }
}

function stoneTemplate (game, u, w, indirect, nudge, aim, a) {
  const sc = scatterDie(game.rng)
  let at = aim
  if (sc.hit && !indirect) say(game, 'roll', `Stone thrower: scatter dice Hit! — the ${w.template}" template lands on the target (the artillery dice's ${a} is ignored).`)
  else if (sc.hit) {
    // the Hit! symbol's small arrow gives the direction: rolled as an angle from the same random source
    const angle = Math.floor(game.rng() * 360)
    const bs = w.bs ?? crewBS(u)
    const by = Math.max(0, a - bs)
    const rad = (angle - 90) * Math.PI / 180
    at = add(aim, mul({ x: Math.cos(rad), y: Math.sin(rad) }, by))
    say(game, 'roll', `Indirect fire, scatter dice Hit!: its arrow points ${angle}°; artillery dice ${a} - crew BS ${bs} = ${by}" scatter.`)
  } else {
    const rad = (sc.angle - 90) * Math.PI / 180
    at = add(aim, mul({ x: Math.cos(rad), y: Math.sin(rad) }, a))
    say(game, 'roll', `Stone thrower${indirect ? ' (indirect)' : ''}: scatter dice arrow (${sc.angle}°), artillery dice ${a}: the template moves ${a}".`)
  }
  // WAP O&G p.53 (Doom Diver): after the scatter dice, roll a D6 and move the template up to that many inches in any
  // direction. Taken here toward the nominated model (the best choice) unless opts.nudge gives a point to move toward.
  if (w.doomDiver) {
    const n = d6(game.rng)
    const goal = nudge || aim
    const gap = dist(at, goal)
    const by = Math.min(n, gap)
    if (gap > 0) at = add(at, mul(sub(goal, at), by / gap))
    say(game, 'roll', `Doom Diver: D6 = ${n}: the template moves ${by.toFixed(1)}" towards the target.`)
  }
  blast(game, u, at, w)
}

// Everything under a round template of the weapon's size at `at` (p.72 Damage).
export function blast (game, u, at, w) {
  const r = w.template / 2
  game.lastShot = { kind: 'template', at, r }
  game.onShot?.({ kind: 'lob', shooter: u, at, r, weapon: w.name, key: w.key })
  const touched = []
  for (const o of onTable(game)) {
    const holes = []; let low = 0
    for (const sl of modelSlots(o)) {
      const sq = slotSquare(sl.at, o)
      const touch = pointInPoly(at, sq) || sq.every(p => dist(p, at) <= r) || sq.some(p => dist(p, at) <= r) || sq.some((p, i) => segDist(sq[i], sq[(i + 1) % 4], at, at) <= r)
      if (!touch) continue
      if (pointInPoly(at, sq)) holes.push(sl); else low++
    }
    if (holes.length || low) touched.push({ o, holes, low })
  }
  // only one model can take the high-Strength hit: where the hole lies over several models, choose one at random (p.72)
  const withHole = touched.filter(x => x.holes.length)
  let holeUnit = null
  if (withHole.length) {
    const pool = withHole.flatMap(x => x.holes.map(h => ({ x, h })))
    const pick = pool.length > 1 ? Math.floor(game.rng() * pool.length) : 0
    if (pool.length > 1) say(game, 'roll', `The centre hole lies over ${pool.length} models: one is picked at random (pick ${pick + 1}).`)
    holeUnit = pool[pick].x
    // the others it overlapped take the low-Strength hit instead
    for (const x of withHole) x.low += x.holes.length - (x === holeUnit ? 1 : 0)
  }
  game.lastBlast = touched.map(x => x.o)
  if (!touched.length) { say(game, 'roll', 'The stone hits nothing: 0 models under the template.'); return }
  const wBefore = new Map(touched.map(x => [x.o, unitWounds(x.o)]))
  for (const x of touched) {
    say(game, 'roll', `${x.o.name}: ${x === holeUnit ? '1 model under the centre hole (S' + w.holeS + ', Multiple Wounds ' + w.mw + '), ' : ''}${x.low} further model${x.low === 1 ? '' : 's'} wholly or partly under the template (S${w.S}, automatic hits).`)
    if (x === holeUnit) autoHits(game, u, x.o, 1, w.holeS, w, w.mw, 'Centre hole: ')
    if (x.low) autoHits(game, u, x.o, x.low, w.S, w, null, 'Under the template: ')
    // WAP Skaven p.42 (Plagueclaw Catapult): any unit that takes one or more wounds must immediately take a Panic test
    if (w.panicOnWound && unitWounds(x.o) < wBefore.get(x.o) && !x.o.status.removed && !isDead(x.o) && !x.o.status.panicTested) { x.o.status.panicTested = true; panicTest(game, x.o, u, `wounded by ${w.name}`) }
    afterShooting(game, x.o, u)
  }
}

// ---- Fire Thrower (WAP Rulebook p.73) ----
// The teardrop template is placed narrow end at the barrel (or within the weapon's range, if it has one), large end towards
// the target; the artillery dice moves it straight forward that many inches. A Misfire: Black Powder chart, no shot. The
// template may not be placed over friends or engaged enemies. Every model under it is hit automatically; a unit suffering
// any casualties takes a Panic test.
function fireThrower (game, u, t, w) {
  const from = u.pos
  const to = centre(t)
  const dir = mul(sub(to, from), 1 / (dist(to, from) || 1))
  const shift = w.range ? Math.min(w.range, Math.max(0, dist(from, to) - 4)) : 0
  const start0 = add(from, mul(dir, shift))
  const placed = flameTemplate(start0, add(start0, dir))
  const bad = onTable(game).find(o => o !== u && (o.side === u.side || o.status.engaged) && modelSlots(o).some(s => polysOverlap(slotSquare(s.at, o), placed)))
  if (bad) { say(game, 'bad', `The template would lie over ${bad.name}: the crew refuse to fire (p.73).`); u.status.shot = false; return }
  const a = artilleryDie(game.rng)
  if (a === 'misfire') { say(game, 'roll', 'Fire thrower: artillery dice MISFIRE — it does not fire.'); machineMisfire(game, u, w); return }
  const start = add(start0, mul(dir, a))
  const poly = flameTemplate(start, add(start, dir))
  game.lastShot = { kind: 'flame', poly }
  game.onShot?.({ kind: 'breath', shooter: u, from: start, to: add(start, dir), weapon: w.name, key: w.key })
  say(game, 'roll', `Fire thrower: template placed ${shift.toFixed(1)}" from the barrel towards ${t.name}, artillery dice ${a}": it lands ${(shift + a).toFixed(1)}" out.`)
  for (const o of onTable(game)) {
    if (o === u) continue
    const n = modelSlots(o).filter(s => polysOverlap(slotSquare(s.at, o), poly)).length
    if (!n) continue
    say(game, 'roll', `${o.name}: ${n} model${n === 1 ? '' : 's'} under the template, hit automatically (S${w.S}, Flaming Attacks).`)
    const before = unitWounds(o)
    autoHits(game, u, o, n, w.S, w, w.mw, 'Fire: ')
    // p.73: a unit suffering any casualties must take a Panic test
    if (unitWounds(o) < before && !o.status.removed && !isDead(o) && !o.status.panicTested) { o.status.panicTested = true; panicTest(game, o, u, 'wounded by a fire thrower') }
  }
}
const unitWounds = o => o.models.reduce((a, m) => a + Math.max(0, m.wounds), 0)


// WAP Rulebook p.68 (War Machines in Close Combat): the units attacking a machine choose models worth up to Unit
// Strength 6 in all (the assault party); the rest cannot reach. At least one model may always fight. Attackers share the
// 6 in the order they are engaged. Returns how many models of `a` fight.
export function assaultParty (game, a, b) {
  const attackers = game.units.filter(x => x.side !== b.side && !x.status.removed && x.engagedWith?.[b.id])
  let left = 6
  for (const x of attackers) {
    const models = Math.max(1, alive(x).length)
    const each = Math.max(1, unitStrength(x) / models)
    const n = Math.min(models, Math.max(1, Math.floor(left / each + 1e-9)))
    if (x === a) return n
    left -= n * each
  }
  return 1
}
