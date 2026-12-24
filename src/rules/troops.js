// Troop types: how many models a rank needs to count for the Rank Bonus, and Unit Strength.
//
// WAP Rulebook p.4 (Unit Strength: count the models and multiply by the troop type's value; models of different
// values in one unit simply add up) and p.51-55 (Troop Types):
//   Infantry               5 wide, US 1 per model           p.51
//   Monstrous Infantry     3 wide, US 3 per model           p.52
//   Cavalry                5 wide, US 2 per model           p.52
//   War Beasts             5 wide, US 1 per model           p.53
//   Monstrous Cavalry      3 wide, US 4 per model           p.53 (the text there is column-interleaved; 4 and 3 read)
//   Swarms                 no ranks, US 3 per model         p.53
//   Monstrous Beasts       3 wide, US 3 per model           p.53
//   Monsters               no ranks, US = starting Wounds + riders          p.54
//   Chariots               3 wide, US = starting Wounds (+ extra crew/mounts bought)   p.54
//   War Machines           no ranks, US = current crew      p.55
//   Shrines                no ranks stated, US = starting Wounds          p.55
// The most Rank Bonus is +3 for every troop type (p.33 Extra Ranks), so there is no per-type maximum here.

import { alive, hasRule, ruleValue } from './units.js'
import { armyHooks } from './armies/index.js'
import { EFFECTS as ITEM_EFFECTS } from './items.js'

const W = 'wounds' // Unit Strength per model = its starting Wounds
const CREW = 'crew' // Unit Strength = current crew
export const MAX_RANK_BONUS = 3 // WAP Rulebook p.33 (Extra Ranks: to a maximum of +3)
export const TROOP_TYPES = {
  Infantry: { rankWidth: 5, us: 1 },
  'Monstrous Infantry': { rankWidth: 3, us: 3 },
  Cavalry: { rankWidth: 5, us: 2 },
  'War Beasts': { rankWidth: 5, us: 1 },
  'Monstrous Cavalry': { rankWidth: 3, us: 4 },
  Swarms: { rankWidth: null, us: 3 },
  'Monstrous Beasts': { rankWidth: 3, us: 3 },
  Monsters: { rankWidth: null, us: W },
  Chariots: { rankWidth: 3, us: W },
  'War Machines': { rankWidth: null, us: CREW },
  Shrines: { rankWidth: null, us: W }
}
// the names the army books print (data/wap/adapter.js) mapped to the table above
const ALIASES = {
  'War Beast': 'War Beasts', Swarm: 'Swarms', 'Monstrous Beast': 'Monstrous Beasts', Monster: 'Monsters',
  'Monstrous Creature': 'Monsters', 'Monstrous Creatures': 'Monsters', Chariot: 'Chariots', 'War Machine': 'War Machines',
  Shrine: 'Shrines', 'Large Infantry': 'Monstrous Infantry'
}

export function troopType (u) {
  for (const t of u.troopType || []) {
    const k = ALIASES[t] || t
    if (TROOP_TYPES[k]) {
      // registry 'rankWidth' hook: an army rule that changes the models-wide a rank needs (Bretonnian Lance Formation, WAP Bretonnia p.3)
      const base = TROOP_TYPES[k].rankWidth
      const rankWidth = base ? Math.max(1, base + armyHooks.rankWidth(null, u, { base })) : base
      return { name: k, ...TROOP_TYPES[k], rankWidth }
    }
  }
  return { name: 'Infantry', ...TROOP_TYPES.Infantry }
}

// WAP Rulebook p.4: a character that joins a unit adds its own Unit Strength to the unit's.
export function unitStrength (u) {
  const n = ownStrength(u) + (u.joined || []).filter(c => !c.status.removed && c.models.some(m => m.wounds > 0)).reduce((a, c) => a + ownStrength(c), 0)
  // (flag doubleUS: she and any unit she joins count double their Unit Strength — the Amulet of the Emperor's Favour, WAP Grand Cathay)
  const dbl = [u, ...(u.joined || [])].filter(c => !c.status?.removed && c.models?.some(m => m.wounds > 0)).some(c => (c.items || []).some(id => ITEM_EFFECTS[id]?.flags?.doubleUS))
  const more = u.usBonus && n ? u.usBonus : 0 // (a crew Ogre, a howdah, an attendant: rules/upgrades.js)
  return dbl || u.status?.twilight ? (n + more) * 2 : n + more // (the Twilight Host counts double)
}
// The Unit Strength of one model of `u` (its Unit Strength divided by its models), for the Light Troops test.
export const modelStrength = u => (alive(u).length ? ownStrength(u) / alive(u).length : 0)
function ownStrength (u) {
  const tt = troopType(u)
  if (u.usOverride != null && alive(u).length) return u.usOverride // WAP Ogre Kingdoms p.19 (Great Mawpot: Unit Strength 2)
  const crewCount = () => (u.crew || []).reduce((a, c) => a + (c.count || 1), 0)
  if (tt.us === CREW) { // WAP p.55: current number of crew
    if (!alive(u).length) return 0
    return Math.max(1, alive(u).reduce((a, m) => a + m.wounds, 0)) // the machine's Wounds are its crew
  }
  if (tt.us === W) {
    const wounds = alive(u).reduce((a, m) => a + (m.startW || m.profile.W || 1), 0)
    // WAP p.54: ridden monsters add the number of riders; chariots add extra crew/mounts bought (not tracked: none added)
    return wounds + (tt.name === 'Monsters' ? (u.crew || []).reduce((a, c) => a + (c.count || 1), 0) : 0)
  }
  return alive(u).length * tt.us + (u.usAdd || 0) // usAdd: bearers' Unit Strength (units.js mountUp)
}

export function maxRankBonus (u) {
  return MAX_RANK_BONUS
}

// Line of Sight value by troop type: WAP Rulebook p.51 Infantry 1, p.52 Monstrous Infantry 2 and Cavalry 2, p.53 War
// Beasts 1, Monstrous Cavalry 3, Swarms 0, Monstrous Beasts 2, p.54 Monsters 5, Chariots 2, p.55 War Machines 1, Shrines 2.
export const LOS_VALUE = { Infantry: 1, 'Monstrous Infantry': 2, Cavalry: 2, 'War Beasts': 1, 'Monstrous Cavalry': 3, Swarms: 0, 'Monstrous Beasts': 2, Monsters: 5, Chariots: 2, 'War Machines': 1, Shrines: 2 }
// Large Target (X) replaces it with X (WAP Rulebook p.27)
export function losValue (u) {
  if (u.losOverride != null) return u.losOverride // Great Mawpot p.19
  const large = ruleValue(u, 'Large Target')
  return large != null && Number(large) > 0 ? Number(large) : LOS_VALUE[troopType(u).name]
}
