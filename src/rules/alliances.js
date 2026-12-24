// Allied armies. WAP Rulebook p.84-85. Pure rules: no drawing, every roll through the seeded dice and logged.
//
// The army builder still builds ONE army per list; allied contingents in the builder UI are not done yet (deferred). These are the
// rules and checks the engine applies once a side holds units from more than one army book (a list may carry `allies: [armyId...]`).
//
// Alignment lists are copied from the pages: Forces of Order p.84, Forces of Destruction p.85 (read from the page, not inferred),
// Non-Aligned Forces p.85. Army ids are the book slugs (data/wap/adapter.js); books the WAP data does not have yet are listed
// by their page names so the rules still know them.

import { d6 } from './dice.js'
import { say } from './game.js'

// WAP Rulebook p.84 (The Forces of Order)
const ORDER = ['albion', 'amazons', 'bretonnia', 'grand-cathay', 'dwarfs', 'empire', 'estalia', 'halflings', 'high-elves', 'kingdoms-of-ind', 'kislev', 'lizardmen', 'nippon', 'wood-elves']
// WAP Rulebook p.85 (The Forces of Destruction): Beastmen, Chaos Dwarfs, Daemons of Chaos, Dark Elves, Orcs & Goblins, Skaven,
// Vampire Counts, Warriors of Chaos, Zombie Pirates of the Vampire Coast
const DESTRUCTION = ['beastmen', 'chaos-dwarfs', 'daemons-of-chaos', 'dark-elves', 'orcs-goblins', 'skaven', 'vampire-counts', 'warriors-of-chaos', 'zombie-pirates']
// WAP Rulebook p.85 (Non-Aligned Forces): Araby, Dogs of War, Hobgoblins, Norse, Ogre Kingdoms, Pirates of Sartosa, Tomb Kings
const NON_ALIGNED = ['araby', 'dogs-of-war', 'hobgoblins', 'norsca', 'ogre-kingdoms', 'pirates-of-sartosa', 'tomb-kings']
// WAP Rulebook p.85 (Fragile Alliances): Skaven, Dark Elves or Hobgoblins
export const FRAGILE = ['skaven', 'dark-elves', 'hobgoblins']

export function alignmentOf (armyId) {
  if (ORDER.includes(armyId)) return 'order'
  if (DESTRUCTION.includes(armyId)) return 'destruction'
  if (NON_ALIGNED.includes(armyId)) return 'non-aligned'
  return null
}

// The four relations, best to worst (WAP Rulebook p.85): Bound by Blood, Trusted, Suspicious, Desperate.
export const STEPS = ['bound', 'trusted', 'suspicious', 'desperate']

// What each relation allows. Trusted = Bound by Blood except no allied characters joining, no allied General's Inspiring Presence,
// no allied Battle Standard's Hold Your Ground! (p.85). Suspicious = Trusted, and not 'friendly' for targeting spells and special
// rules. Desperate = Suspicious, and: Dangerous Terrain tests when fleeing through allies, counted as ENEMY for targeting spells
// and special rules, treated as Expendable by their allies.
export const EFFECTS = {
  bound: { friendly: true, enemyForTargeting: false, join: true, inspiringPresence: true, holdYourGround: true, dangerousWhenFledThrough: false, expendable: false },
  trusted: { friendly: true, enemyForTargeting: false, join: false, inspiringPresence: false, holdYourGround: false, dangerousWhenFledThrough: false, expendable: false },
  suspicious: { friendly: false, enemyForTargeting: false, join: false, inspiringPresence: false, holdYourGround: false, dangerousWhenFledThrough: false, expendable: false },
  desperate: { friendly: false, enemyForTargeting: true, join: false, inspiringPresence: false, holdYourGround: false, dangerousWhenFledThrough: true, expendable: true }
}

// The starting relation of two armies. p.85: the same faction is Bound by Blood; non-aligned armies are always Suspicious (even two
// of the same kind of non-aligned army that are different books); the same alignment is Trusted; Order and Destruction are Desperate.
export function baseRelation (a, b) {
  if (a === b) return 'bound'
  const x = alignmentOf(a); const y = alignmentOf(b)
  if (x === 'non-aligned' || y === 'non-aligned' || x == null || y == null) return 'suspicious'
  return x === y ? 'trusted' : 'desperate'
}
// One step worse (p.85 Fragile Alliances), never past desperate.
export const worse = (rel, steps = 1) => STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(rel) + steps)]

// An alliance is fragile if it includes Skaven, Dark Elves or Hobgoblins (p.85).
export const isFragile = armyIds => armyIds.some(a => FRAGILE.includes(a))

// The armies on each side: the list's own army plus `allies`.
export function armiesOf (list) { return [...new Set([list.army, ...(list.allies || [])])] }
export function initAlliance (lists) {
  const armies = lists.map(armiesOf)
  // a side is only "in an alliance" if it has more than one army, or if the opposing... allies are within a side only
  return { armies, worse: [0, 0], fragile: armies.map(a => a.length > 1 && isFragile(a)) }
}

// The relation between two units of the same side now (armyOf: the unit's army book).
export function relation (game, a, b) {
  if (a.side !== b.side) return null
  const al = game.alliance
  const ra = a.army || a.armyId || game.sides[a.side].army; const rb = b.army || b.armyId || game.sides[b.side].army
  let rel = baseRelation(ra, rb)
  if (rel !== 'bound') rel = worse(rel, al?.worse?.[a.side] || 0) // (p.85: the same faction is no alliance, so it never worsens)
  return rel
}
export const effects = (game, a, b) => EFFECTS[relation(game, a, b)] || EFFECTS.bound

// p.85 (Fragile Alliances): each player in a fragile alliance rolls a D6 at the start of their turn; 1-3: all of that player's
// alliances become one step worse for the rest of the game (unless already desperate). Read literally: the roll is made every turn
// and each failure is another step. Returns the roll, or null when this side has no fragile alliance.
export function fragileRoll (game, side) {
  const al = game.alliance
  if (!al?.fragile?.[side]) return null
  const r = d6(game.rng)
  const bad = r <= 3
  if (bad) al.worse[side]++
  say(game, 'roll', `Fragile alliance (WAP Rulebook p.85): ${game.sides[side].name} rolls D6 = ${r} — ${bad ? `1-3: every alliance becomes one step worse (${al.worse[side]} step${al.worse[side] === 1 ? '' : 's'} worse so far)` : '4-6: the alliance holds'}.`)
  return r
}

// p.85 (Magic): Winds of Magic dice. Trusted or Suspicious only: split as the players wish before casting. Any Desperate ally: split
// as equally as possible among the allied armies that each have a Wizard; spare dice by roll-off. Channelled and item dice stay
// with their own army either way. `wizards`: number of Wizards per army. Returns { free } or { shares } (dice per army, spare dice
// listed in `spare` for the roll-off).
export function splitWindsDice (dice, relations, wizards) {
  if (!relations.includes('desperate')) return { free: true, dice }
  const armies = wizards.map((w, i) => (w > 0 ? i : -1)).filter(i => i >= 0)
  if (!armies.length) return { shares: wizards.map(() => 0), spare: dice }
  const each = Math.floor(dice / armies.length)
  return { shares: wizards.map((w, i) => (armies.includes(i) ? each : 0)), spare: dice - each * armies.length }
}
// p.85: a Wizard may not dispel an enemy spell that targets only desperate allies.
export const mayDispel = targetRelations => !(targetRelations.length > 0 && targetRelations.every(r => r === 'desperate'))

// p.84: each army must have its own General and Battle Standard Bearer. `contingents`: [{ hasGeneral, hasBSB, army }]
export function contingentProblems (contingents) {
  if (contingents.length < 2) return []
  return contingents.flatMap(c => [!c.hasGeneral && `${c.army}: each allied army needs its own General`, !c.hasBSB && `${c.army}: each allied army needs its own Battle Standard Bearer`].filter(Boolean))
}
