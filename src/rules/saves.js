// Armour saves, Armour Piercing, ward saves and regeneration, as the WAP rulebook defines them.
// Pure functions, no game state, so every number can be tested from node.
//
// A save is written two ways in WAP: "5+" and "+2". A "+N" is a plus-value: each point of it
// lowers the score needed by one. 6+ is +1, 5+ is +2 ... 1+ is +6.   WAP Rulebook p.27

// The plus-values of each piece of armour.   WAP Rulebook p.58 (light, medium, heavy, shields)
// and p.59 (buckler, barding). "combat" is the plus-value against close combat attacks,
// templates and direct damage spells; "missile" against shooting and magic missiles.
export const ARMOUR_PLUS = {
  light: { combat: 1, missile: 1 }, // WAP Rulebook p.58: Light armour +1/6+, +1/6+
  medium: { combat: 2, missile: 2 }, // WAP Rulebook p.58: Medium armour +2/5+, +2/5+
  heavy: { combat: 3, missile: 3 }, // WAP Rulebook p.58: Heavy armour +3/4+, +3/4+
  shield: { combat: 1, missile: 1 }, // WAP Rulebook p.58: Shields +1/6+, +1/6+ (infantry get one more vs missiles to their front, see shieldMissileBonus)
  buckler: { combat: 1, missile: 0 }, // WAP Rulebook p.59: Bucklers +1/6+ combat, no missile save
  barding: { combat: 1, missile: 1 } // WAP Rulebook p.59: Barding +1/6+, +1/6+ (the mount's -1 Movement is the movement code's job)
}

// WAP Rulebook p.58: infantry with a shield get an additional +1 against missile attacks to their
// front; no troop type gets any shield save against missile attacks to the rear.
export function shieldMissileBonus ({ infantry, front }) {
  return infantry && front ? 1 : 0
}

// The total plus-value of a list of armour pieces. "All saves from various equipment ... are
// cumulative ... for each point you may add +1"   WAP Rulebook p.27
// kind: 'combat' or 'missile'
export function armourPlusOf (pieces, kind = 'combat') {
  return pieces.reduce((sum, p) => sum + (ARMOUR_PLUS[p]?.[kind] ?? 0), 0)
}

// "5+" <-> "+2".   WAP Rulebook p.27 (the Save Modifier / Save table)
export const plusFromNeed = need => (need >= 1 && need <= 6 ? 7 - need : 0)
export const needFromPlus = plus => 7 - plus

// The save modifier an attack's Strength inflicts: none up to S3, S4 is -1, and one more for each
// further point of Strength (S10 is -7).   WAP Rulebook p.28 (Negative Save Modifiers table)
export function strengthSaveMod (S) {
  return S >= 4 ? S - 3 : 0
}

// How much Armour Piercing (X) a weapon or rule list carries. The extra modifier is "in addition
// to those for Strength" and is cumulative with other sources.   WAP Rulebook p.46 (Armour Piercing)
// Accepts a list of rule strings such as ['Armour Piercing (1)', 'Quick to Fire'].
export function armourPiercingOf (rules = []) {
  let x = 0
  for (const r of rules) {
    const m = String(r).match(/^Armour Piercing\s*\((\d+)\)/i)
    if (m) x += Number(m[1])
  }
  return x
}

// The score needed on one armour save die, or null when the save cannot be passed.
//   plus: the model's total armour plus-value (0 = no armour)
//   S:    the Strength of the attack (its modifier is applied, p.28)
//   ap:   extra Armour Piercing (X) as a positive number
// Returns { need, plus, strengthMod, ap, net, impossible }.
// "a save of any kind can never be better than 1+ ... a roll of 1 is always a failure"
// WAP Rulebook p.27; a modifier too big to leave any save is an automatic failure, p.28.
export function armourSaveNeed ({ plus, S = 0, ap = 0 }) {
  const strengthMod = strengthSaveMod(S)
  const net = plus - strengthMod - ap
  const impossible = net < 1
  const need = impossible ? null : Math.max(1, needFromPlus(Math.min(6, net)))
  return { need, plus, strengthMod, ap, net, impossible }
}

// Does an armour/ward die pass a need? A natural 1 always fails.   WAP Rulebook p.27
export const savePasses = (die, need) => need != null && die !== 1 && die >= need

// Ward saves never take the attacker's Strength into account, and combining several ward
// saves can never be better than 4+, "regardless of source"; one listed 2+ or 3+ ward is fine
// on its own, and the player chooses which wards to use.   WAP Rulebook p.28
// `values`: the ward score of each source (e.g. [6, 6, 5]). Returns { need, combined } where
// need is the best score available (null: no ward), combined says whether stacking was used.
export function wardSaveNeed (values) {
  const v = values.filter(x => x >= 2 && x <= 6)
  if (!v.length) return { need: null, combined: false }
  const bestSingle = Math.min(...v)
  if (v.length === 1) return { need: bestSingle, combined: false }
  const stackedPlus = v.reduce((s, x) => s + plusFromNeed(x), 0)
  const stacked = Math.max(4, needFromPlus(stackedPlus)) // WAP Rulebook p.28: not better than 4+ by combining
  // choose whichever is better: stacking, or the best single ward on its own
  return stacked < bestSingle ? { need: stacked, combined: true } : { need: bestSingle, combined: false }
}

// Regeneration is a Ward save of the value in brackets, cumulative with other sources of
// Regeneration, and may not be used against Flaming Attacks, a successful Killing Blow
// (including Heroic Killing Blow) or wounds caused by the unit being Unstable.   WAP Rulebook p.45
// Returns the regeneration ward scores that may be used against this attack.
export function regenerationWards (values, { flaming = false, killingBlow = false, unstable = false } = {}) {
  if (flaming || killingBlow || unstable) return []
  return values
}
