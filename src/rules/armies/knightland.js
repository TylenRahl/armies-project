// Knightly army rules (WAP Knightland, sources/text/knightland.txt). Reaches the engine only through the registry (index.js).
// Mechanical: the four Vows (Knight's, Crusader's, Questing, Grail), Blessing of the Lady (6+ Magical Ward, 5+ vs missiles,
//   Grail 5+ always, lost on fleeing / refusing a challenge), Lance Formation rank width (3 wide counts as Monstrous Cavalry),
//   Healing Hands, Impetuous (Swiftstride on a charge), The Lady's Champion, Supreme Blessing, Companions of Greenvale,
//   Jules the Jester (-1 to hit), joining limits of the Vows and Peasant's Duty, Grail Vow's +1 WS/A/Ld on ordinary characters.
// Wired: joinProblem (joinCheck hook), lanceRankAdjust (rankWidth hook, troops.js troopType), the Crusader's extra charge D6
//   discarding the lowest (chargeRange hook, ctx carries the dice).
// The old src/rules/knightland.js vowOf returns null for WAP Knightland units, so its Questing re-roll (leadership.js
//   questingReroll) is dead for them; the Questing Vow's Panic re-roll is the rerollPanic hook below and its Fear/Terror
//   re-roll the rerollPsychology hook (leadership.js). The Levies' Peasant's Duty Panic re-roll is still the old file's.
// Still manual (logged text only): Lance charge bonuses (extra rank, 2 supporting attacks, doubled Steadfast ranks, 5 ranks deep),
//   Peasant's Duty (Inspiring Presence 6 / no standard VP), no heavy lance for Questing,
//   Virtue of the Lionheart, Valorous Ballads, Favour of the Lady / the Lore of the Lady spells, Mercy's prayers.
import { registerArmy } from './index.js'
import { distanceBetween, filesOf } from '../units.js'

const norm = s => String(s).replace(/[’‘]/g, "'")
const names = u => [...(u?.special || [])].map(norm)
const has = (u, n) => names(u).some(r => r === n || r.startsWith(n + ' ('))
const alive = u => !u?.status?.removed && (u?.models || []).some(m => m.wounds > 0)
const joinedAlive = u => (u?.joined || []).filter(alive)

// WAP Knightland p.3 (Chivalrous Vows): the unit's Vow. A Vow bought as an option arrives as a name in u.special
// ("The Crusader's Vow" from a choice list, or the sentence "May replace the Knight's Vow with the Crusader's Vow"), and
// replaces the Knight's Vow the model starts with.
export function vowOf (u) {
  const n = names(u)
  for (const v of ['The Grail Vow', 'The Questing Vow', "The Crusader's Vow"]) if (n.includes(v)) return v
  if (n.some(r => /replace the knights?'?s? vow with (the )?crusader'?s? vow/i.test(r))) return "The Crusader's Vow"
  if (n.some(r => /replace the knights?'?s? vow with .*questing/i.test(r))) return 'The Questing Vow'
  return n.includes("The Knight's Vow") ? "The Knight's Vow" : null
}
const chivalrous = u => !!vowOf(u)

// WAP Knightland p.3 (The Knight's / Crusader's / Questing Vow): Immunity (Panic) caused by friendly models without a Chivalrous Vow.
// (Grail Vow has Immunity (Psychology), which covers every Panic test.) Used by shooting.js panicFromFriend via ignoresPanicFrom.
export function ignoresPanicFrom (f, source) {
  if (!vowOf(f)) return false
  if (vowOf(f) === 'The Grail Vow') return true
  return !chivalrous(source)
}

// WAP Knightland p.3 (Chivalrous Vows): who may join whom. Returns a reason it may not, or null.
//   Knight's Vow: only units with the Knight's Vow. Crusader's: Knight's or Crusader's. Questing: Knight's, Crusader's, Questing.
//   Grail: Knight's, Crusader's, Questing, Grail.  Peasant's Duty characters may not join units with a Chivalrous Vow.
const MAY_JOIN = {
  "The Knight's Vow": ["The Knight's Vow"],
  "The Crusader's Vow": ["The Knight's Vow", "The Crusader's Vow"],
  'The Questing Vow': ["The Knight's Vow", "The Crusader's Vow", 'The Questing Vow'],
  'The Grail Vow': ["The Knight's Vow", "The Crusader's Vow", 'The Questing Vow', 'The Grail Vow']
}
export function joinProblem (c, host) {
  const cv = vowOf(c); const hv = vowOf(host)
  if (has(c, "The Peasant's Duty") && hv) return `${c.name} has the Peasant's Duty: it may not join a unit with a Chivalrous Vow`
  if (cv && !(hv && MAY_JOIN[cv].includes(hv))) return `${c.name} has ${cv}: it may only join units with ${MAY_JOIN[cv].join(', ')}`
  // WAP Knightland p.26 (Healing Hands): a Priestess of Mercy joins only units with the Peasant's Duty
  if (has(c, 'Healing Hands') && !has(host, "The Peasant's Duty")) return `${c.name} (Healing Hands) may only join units with the Peasant's Duty`
  return null
}

// WAP Knightland p.3 (The Blessing of the Lady): Magical Ward (6+), 5+ against missile attacks; Grail Vow always 5+ (and it does
// not lose it). A model that flees or refuses a challenge loses the Blessing (status.blessingLost, set by loseBlessing in the
// old knightland.js, which the charge and combat code still call). p.32 (The Lady's Champion): Lionhearted King's is 4+.
// p.40 (Supreme Blessing of the Lady): a unit joined by Fay Enchantress has the save one better. p.34 (Tristan's Grail Chorale) is manual.
export function blessingWard (game, u, ctx) {
  const grail = vowOf(u) === 'The Grail Vow'
  const blessed = has(u, 'Blessing of the Lady') && !u.status?.blessingLost
  if (!grail && !blessed) return null
  const missile = ctx.phase === 'shooting'
  let v = missile ? 5 : 6
  if (grail) v = 5
  if (has(u, "The Lady's Champion") && blessed) v = 4 // p.32
  const fayEnchantress = (u.joined || []).some(c => alive(c) && has(c, 'Supreme Blessing of the Lady')) // p.40
  if (fayEnchantress && blessed) v = Math.max(2, v - 1)
  return { value: v, source: `the Blessing of the Lady, Magical Ward (${v}+) (WAP Knightland p.3)`, magicalOnly: false }
}

// WAP Knightland p.3 (The Lance Formation): a Cavalry unit exactly three models wide is in Lance Formation and follows the Ranks
// rules for Monstrous Cavalry (3 wide, not 5). Called from troops.js troopType via the rankWidth hook (adjustment to the width).
export const lanceRankAdjust = (u, base = 5) => (has(u, 'Lance Formation') && u.formation !== 'skirmish' && filesOf(u) === 3 ? Math.min(0, 3 - base) : 0)

// WAP Knightland p.3 (The Crusader's Vow): "roll an additional D6 for their charge distance roll and discard the lowest result".
// Charge dice keep the highest (WAP Rulebook p.11), or the best two with Swiftstride (p.83): the gain is the kept total of the
// three dice less what the two already gave. Called from charge.js chargeRoll via the chargeRange hook (ctx.dice, kept, swift, rollDie).
export function crusaderChargeBonus (u, ctx) {
  if (vowOf(u) !== "The Crusader's Vow" || !ctx.rollDie) return 0
  const extra = ctx.rollDie()
  const sorted = [...ctx.dice, extra].sort((a, b) => b - a)
  const kept = ctx.swift ? sorted[0] + sorted[1] : sorted[0]
  return Math.max(0, kept - ctx.kept)
}

registerArmy('knightland', {
  // p.3 Lance Formation: three wide counts ranks as Monstrous Cavalry (troops.js rankWidth hook)
  rankWidth: (g, u, ctx) => lanceRankAdjust(u, ctx.base),
  // p.3 Crusader's Vow: an extra charge D6, lowest discarded (charge.js chargeRange hook)
  chargeRange: (g, u, ctx) => crusaderChargeBonus(u, ctx),
  // p.3 Vows / Peasant's Duty / p.26 Healing Hands: joining limits, via joining.js canJoin (runs for character's and host's army)
  joinCheck: (g, u, ctx) => { const p = joinProblem(ctx.character, ctx.host); return p ? [p] : [] },
  // p.3 Knight's/Crusader's/Questing Vow: no Panic from friends without a Vow
  ignoresPanicFrom: (g, u, ctx) => ignoresPanicFrom(u, ctx.source),
  // p.3 Crusader's Vow: re-roll failed Panic tests; Questing Vow: re-roll failed Psychology tests (Panic here; Fear/Terror manual)
  rerollPanic: (g, u) => ['The Crusader\'s Vow', 'The Questing Vow'].includes(vowOf(u)),
  // p.3 Questing Vow: re-roll failed Psychology tests, so Fear and Terror too (leadership.js, rerollPsychology hook)
  rerollPsychology: (g, u) => vowOf(u) === 'The Questing Vow',
  // p.3 Grail Vow: characters (not special characters) gain +1 WS, A and Ld. Done once, on the fielded model.
  fieldUnit: (g, u) => {
    if (vowOf(u) !== 'The Grail Vow' || u.status?.grailBoosted) return
    if (!['lords-baron', 'lords-paladin'].includes(u.entryId)) return // not special characters, nor the Hermit Knight ("included in profile", p.39)
    for (const m of u.models || []) if (m.profile) { m.profile.WS += 1; m.profile.A += 1; m.profile.Ld = Math.min(10, m.profile.Ld + 1) }
    u.status = u.status || {}; u.status.grailBoosted = true
  },
  rulesOf: (g, u, ctx) => {
    const out = []
    if (vowOf(u) === 'The Grail Vow') out.push('Immunity (Psychology)', 'Magical Attacks') // p.3 Grail Vow
    if (has(u, 'Companions of Greenvale') || has(u, 'The Companions of Greenvale')) out.push('Immunity (Psychology)') // p.34
    // p.26 Healing Hands: a unit with a Priestess (not fleeing) has Regeneration (6+); not the Priestess herself
    if (!has(u, 'Healing Hands') && !u.status?.fleeing && (ctx.joined || []).some(c => alive(c) && has(c, 'Healing Hands'))) out.push('Regeneration (6+)')
    // p.17 Impetuous: Knights Errant have Swiftstride when they charge
    if (has(u, 'Impetuous') && u.status?.declaredCharge) out.push('Swiftstride')
    return out
  },
  wards: (g, u, ctx) => {
    const out = []
    const b = blessingWard(g, u, ctx); if (b) out.push(b)
    // p.34 The Companions of Greenvale: Magical Ward (6+) against Flaming Attacks
    if ((has(u, 'Companions of Greenvale') || has(u, 'The Companions of Greenvale')) && ctx.flaming) out.push({ value: 6, source: 'Companions of Greenvale, Magical Ward (6+) vs Flaming Attacks (WAP Knightland p.34)' })
    return out
  },
  // p.34 Jules the Jester: enemy units within 6" of him suffer -1 to Hit in close combat
  toHitAgainst: (g, u, ctx) => {
    if (!g || !ctx.foe) return 0
    const jules = (g.units || []).some(j => j.side === u.side && alive(j) && j.placed && !j.status?.fleeing && has(j, 'Jules the Jester') && distanceBetween(j, ctx.foe) <= 6)
    return jules ? -1 : 0
  }
})

// The pre-battle prayer of the known world is not in the WAP book: the Blessing is permanent (p.3), so nobody kneels to pray.
export const canPray = () => false
export const pray = () => {}
