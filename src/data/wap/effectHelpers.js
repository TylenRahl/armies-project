// THE BUILDING BLOCKS of the per-army item effect files (data/wap/*ItemEffects.js): each returns one effect part of a
// kind itemEffects.js reads. A part the engine cannot run yet is manual(text): kept for the players, and listed by the
// character checklist (tools/character-coverage.mjs) until it is made to work.
export const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
export const weapon = (o = {}) => ({ kind: 'weapon', ...o })
export const ranged = (range, S, rules = [], o = {}) => ({ kind: 'ranged-weapon', range, S, rules, ...o })
export const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
export const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
export const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
export const attacks = delta => ({ kind: 'attacks', delta })
export const combo = (...parts) => ({ kind: 'combo', parts })
export const manual = text => ({ kind: 'manual', text })
export const reroll = what => ({ kind: 'reroll', what })
export const mr = value => ({ kind: 'magic-resistance', value })
export const flag = (f, value) => ({ kind: 'flag', flag: f, ...(value != null ? { value } : {}) })
export const castBonus = delta => ({ kind: 'cast-bonus', delta })
export const dispelBonus = delta => ({ kind: 'dispel-bonus', delta })
export const hitBonus = (delta, phase = 'combat') => ({ kind: 'hit-bonus', delta, phase })
export const woundBonus = delta => ({ kind: 'wound-bonus', delta })
export const hitPenalty = (delta, phase) => ({ kind: 'enemy-hit-penalty', delta, phase })
export const heal = (amount = 1, each = 'turn', roll = null) => ({ kind: 'heal', amount, each, roll })
export const bound = (spell, power) => ({ kind: 'bound-spell', spell, power })
// AN ITEM ITS PLAYER USES (one use only unless reusable): offered as a "Use ..." button (rules/commandItems.js).
//   when      'turn' (start of its own turn), 'any-turn' (start of either player's turn), 'phase' (start of any phase of its turn: the Start of Turn or the Combat phase),
//             'combat' (start of a Close Combat phase, engaged), 'magic' (start of its own Magic phase)
//   stats     { S: 'D6' | 3, ... } added; set { WS: 6, ... } set to a value; rules [] gained; heal 'D3' | 1 Wounds back;
//   options   [{ label, stats, rules ... }] a choice of powers, one button each (reusable: once a turn);
//   power     'D3' | n Power dice; unit: true the effects reach the unit the bearer has joined (and the host's other
//             characters); radius: n friendly units within n" too; last 'turn' (end of this turn) | 'next' (its next turn) | 'combat' (the rest of the combat)
// AN AURA: units within `radius` inches of the bearer (or of the unit it joined); who 'friend' | 'enemy'; rules [] gained,
// ld +/-n; only: a pattern matched against the unit's name, troop type and rules (rules/units.js, rules/leadership.js)
export const aura = (radius, who, o = {}) => ({ kind: 'aura', radius, who, ...o })
export const use = spec => ({ kind: 'activate', last: 'turn', ...spec })
export const when = (w, parts, text) => ({ kind: 'conditional', when: w, parts, text })
export const vs = (tags, parts, text) => when({ vsTags: tags }, parts, text)
export const charging = (parts, text) => when({ charging: true }, parts, text)
// weapon kinds (WAP Rulebook p.60-62), as the engine reads them (combat.js extraAttacks for the extra Attack)
export const TWO = ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands']
export const GREAT = { S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'] }
export const POLEARM = { S: 'S+1', rules: ['Requires Two Hands'] }
export const FLAIL = { S: 'S', rules: ['Requires Two Hands', 'Strength Bonus (2)'] }
