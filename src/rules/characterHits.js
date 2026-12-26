// Where hits go when characters are involved. WAP Rulebook p.63-64. Pure: every die goes through game.rng.
import { alive, distanceBetween } from './units.js'
import { troopType, modelStrength } from './troops.js'
import { joinedOf } from './joining.js'
import { onTable, say } from './game.js'
import { dN } from './dice.js'

const COMMAND = new Set(['champion', 'standard', 'musician'])
// rank-and-file models of the unit, command group excluded (the shooting rule); `withCommand` includes them (Look Out, Sir!)
export const rankAndFile = (host, withCommand = false) => alive(host).filter(m => withCommand || !COMMAND.has(m.role)).length
export const sameTroopType = (a, b) => troopType(a).name === troopType(b).name

// WAP Rulebook p.63 (Shooting): hits on a combined unit from missile attacks (not templates). With five or more rank and
// file of the troop type left, every hit goes on the rank and file (a character of HIGHER Unit Strength can be targeted
// separately, see separateTargetHits). With fewer, the controlling player allocates, but one hit on each model before a
// second on any, two on each before a third, and so on. The default choice spares the characters (rank and file first).
// Returns [{ unit, hits }].
export function allocateMissileHits (game, host, n) {
  // p.63: the protection needs five rank and file of the SAME troop type as the character (excluding other characters)
  const chars = joinedOf(host).filter(c => alive(c).length && !(sameTroopType(c, host) && rankAndFile(host) >= 5))
  if (!chars.length) return [{ unit: host, hits: n }]
  const models = alive(host).length
  const per = models + chars.length
  const full = Math.floor(n / per)
  const rem = n % per
  const toChars = chars.length * full + Math.max(0, rem - models)
  const out = [{ unit: host, hits: n - toChars }]
  chars.forEach((c, i) => out.push({ unit: c, hits: full + (i < Math.max(0, rem - models) ? 1 : 0) }))
  say(game, 'roll', `${host.name}: ${n} hits spread evenly over its ${per} exposed models (WAP p.63): ${out.filter(o => o.unit !== host).map(o => `${o.hits} on ${o.unit.name}`).join(', ')}.`)
  return out
}

// WAP Rulebook p.63: may character `c` be shot at separately from unit `host`? He must be in the unit and of a different
// troop type with a higher Unit Strength (per model) than the rest of it.
export const separateTargetOk = (host, c) => joinedOf(host).includes(c) && alive(c).length > 0 && !sameTroopType(c, host) && modelStrength(c) > modelStrength(host)

// WAP Rulebook p.63: a character of a higher-Unit-Strength troop type than the unit may be shot at separately; each hit on
// him is a D6, and on a 4+ it goes to the unit instead. Returns { toChar, toUnit, rolls }.
export function separateTargetHits (game, c, host, n) {
  const rolls = Array.from({ length: n }, () => dN(game.rng, 6))
  const toUnit = rolls.filter(r => r >= 4).length
  say(game, 'roll', `${c.name} shot at separately: "Look Out, Sir!" D6 [${rolls.join(' ')}], 4+ goes to ${host.name}: ${toUnit} transferred.`)
  return { toChar: n - toUnit, toUnit, rolls }
}

// WAP Rulebook p.63 ("Look Out, Sir!"): a template or template-spell hit on a character is taken automatically by a
// comrade, no roll and not a save, unless fewer than five rank and file (command group included) are left, and only for
// a character of the unit's troop type. Hits fall on a model of the combined unit chosen with game.rng.
export function allocateTemplateHits (game, host, n) {
  const chars = joinedOf(host).filter(c => alive(c).length)
  if (!chars.length) return [{ unit: host, hits: n }]
  const models = alive(host).length
  const total = models + chars.length
  const got = new Map(chars.map(c => [c, 0]))
  let toHost = 0
  for (let i = 0; i < n; i++) {
    const k = Math.floor(game.rng() * total)
    const c = k >= models ? chars[k - models] : null
    if (!c) toHost++
    else if (sameTroopType(c, host) && rankAndFile(host, true) >= 5) { toHost++; say(game, '', `"Look Out, Sir!": a comrade takes the template hit meant for ${c.name} (WAP p.63).`) } else got.set(c, got.get(c) + 1)
  }
  return [{ unit: host, hits: toHost }, ...chars.map(c => ({ unit: c, hits: got.get(c) }))]
}

// WAP Rulebook p.64 (Shooting at Lone Characters): a lone character hit by a missile gets a D6 per hit; 4+ the hit goes to a
// friendly unit of five or more rank and file of his troop type within 3". Returns [{ unit, hits }].
export function loneLookOut (game, c, n) {
  const mates = onTable(game).filter(o => o !== c && o.side === c.side && sameTroopType(o, c) && rankAndFile(o, true) >= 5 && distanceBetween(o, c) <= 3)
  if (!mates.length) return [{ unit: c, hits: n }]
  const rolls = Array.from({ length: n }, () => dN(game.rng, 6))
  const saved = rolls.filter(r => r >= 4).length
  say(game, 'roll', `${c.name} is a lone character: "Look Out, Sir!" D6 [${rolls.join(' ')}], 4+ passes the hit to ${mates[0].name}: ${saved} transferred (WAP p.64).`)
  return [{ unit: c, hits: n - saved }, { unit: mates[0], hits: saved }]
}

// The routing used by shooting.js resolveHits. Returns null when the hits simply land on `t`.
export function routeHits (game, t, hits, { template = false } = {}) {
  if (joinedOf(t).some(c => alive(c).length)) return template ? allocateTemplateHits(game, t, hits) : allocateMissileHits(game, t, hits)
  if (!template && (t.troopType || []).includes('Character') && !t.status.joinedTo && !t.status.fanatic) return loneLookOut(game, t, hits)
  return null
}
