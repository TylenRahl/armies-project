// The effects of a WAP close combat weapon, worked out for one fight. Pure: no dice, no game state beyond what is passed.
//
// LANCE MAPPING (a game-maker decision, not the rulebook's): the army books print "light lance" and "heavy lance", but
// WAP Rulebook p.57 only defines Spears (riders: "Cavalry spear" in data/wap/weapons.js) and the Lance. So "light lance"
// is played as the rulebook's mounted SPEAR (+1 Initiative, Strength Bonus (1), on the charge) and "heavy lance" as the
// rulebook's LANCE (+2 Initiative, Strength Bonus (2), on the charge). See ALIASES in data/wap/weapons.js.

// WAP Rulebook p.56-57 spear footnote: Strength Bonus only against WB, Ca, MI, MB, MC, Ch and Mo.
const SPEAR_TARGETS = /War Beast|Cavalry|Monstrous Infantry|Large Infantry|Monstrous Beast|Monstrous Creature|Monster|Chariot/i
export const hitBySpearBonus = target => SPEAR_TARGETS.test([...(target?.troopType || []), target?.category || ''].join(' '))

const num = (rules, re) => { const r = (rules || []).find(x => re.test(x)); return r ? Number(r.match(/-?\d+/)[0]) * (/^-/.test(r.trim()) ? 1 : 1) : 0 }

// ctx: { charged, chargedTarget (the enemy is the unit this one charged), firstRound, target (enemy unit), front
//        (the enemy is in this unit's front arc), enemyChargedMe, moved, mounted }
// Returns { strength, initiative, strikesLast, extraRanks, attacks, twoHands, notes[] }.
export function weaponEffects (w, ctx = {}) {
  const out = { strength: 0, initiative: 0, strikesLast: false, extraRanks: 0, attacks: 0, twoHands: false, notes: [] }
  if (!w) return out
  const rules = w.rules || []
  out.twoHands = rules.includes('Requires Two Hands') // WAP Rulebook p.46 (Requires Two Hands)
  if ((w.attacks || 0) > 0) { out.attacks = w.attacks; out.notes.push(`+${w.attacks} Attack (${w.name}, ${w.base ? w.page : 'p.57'})`) } // additional hand weapon / brace of pistols
  if (rules.includes('Always Strikes Last')) out.strikesLast = true // WAP Rulebook p.47
  // (an army book weapon described as a rulebook one, "Spear." / "Flail.", keeps that weapon's rules: data/wap/weapons.js described)
  let key = w.base || w.key
  // WAP Rulebook p.57: riders armed with spears use the mounted version
  if (key === 'spear' && ctx.mounted) key = 'cavalry spear'
  const sb = Number((rules.find(r => /^Strength Bonus \(\d+\)/.test(r)) || '').match(/\((\d+)\)/)?.[1] || 0)
  const init = w.initiative || 0
  const addS = (n, why) => { if (n) { out.strength += n; out.notes.push(`+${n} Strength (${why})`) } }
  const addI = (n, why) => { if (n) { out.initiative += n; out.notes.push(`${n > 0 ? '+' : ''}${n} Initiative (${why})`) } }
  switch (key) {
    case 'great weapon': // p.56: -2 Initiative; Strength Bonus (1) in the first round (so +2 first round, +1 after)
      addI(init, 'great weapon, p.56'); if (ctx.firstRound) addS(sb, 'great weapon first round, p.46/p.56'); break
    case 'flail': // p.56: Strength Bonus (2), first round of a new combat (p.46)
      if (ctx.firstRound) addS(sb, 'flail first round, p.46/p.56'); break
    case 'spear': // p.56-57: only in turns the model is charged to its front; Strength Bonus only vs WB Ca MI MB MC Ch Mo
      if (ctx.enemyChargedMe && ctx.front) { addI(init, 'spear, charged to the front, p.56'); if (ctx.firstRound && hitBySpearBonus(ctx.target)) addS(sb, 'spear vs a big charger, p.56') }
      out.extraRanks = w.extraRanks || 0; break // Fight in Extra Ranks (1), p.47
    case 'pike': // p.57: Initiative and Strength Bonus only in turns the model has not moved (not as a charge reaction)
      if (!ctx.moved && !ctx.charged) { addI(init, 'pike, has not moved, p.57'); if (ctx.firstRound) addS(sb, 'pike, has not moved, p.57') }
      out.extraRanks = w.extraRanks || 0; break // Fight in Extra Ranks (3), p.57
    case 'cavalry spear': case 'lance': // p.57: only in turns the model charges, only against the unit it charged
      if (ctx.charged && ctx.chargedTarget) { addI(init || (key === 'lance' ? 2 : 1), `${w.name}, charging, p.57`); addS(sb || (key === 'lance' ? 2 : 1), `${w.name}, charging, p.57`) }
      break
    default: // an army book weapon: its printed rules as written (Strength Bonus in the first round, p.46)
      addI(num(rules, /Initiative/), w.name)
      if (ctx.firstRound) addS(sb, `${w.name}, p.46`)
      out.extraRanks = w.extraRanks || 0 // Fight in Extra Ranks (X), p.47 (the Skaven whip's (2))
  }
  return out
}

// Strength Bonus (X) and Always Strikes Last printed as a UNIT special rule (WAP Rulebook p.46, p.47): first round only.
export function unitStrengthBonus (u, firstRound, ruleValue) {
  if (!firstRound) return 0
  return Number(ruleValue(u, 'Strength Bonus')) || 0
}
