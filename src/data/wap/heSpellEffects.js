// High Elves: Lore of High Magic spells and attribute the generic parser (loreParse.js) left 'manual' or read wrongly.
// Keyed by spell id; replaces the parsed effect. Pages are WAP High Elves (sources/text/high-elves.txt), the lore is on p.4.
// Still 'manual' (logged for the players): Hand of Glory (the caster picks WS, BS, I or M: needs a choice prompt), Glamour of
// Loremage Prince (a Leadership test with an extra D6 before moving), Coruscation of Flame (casting range, dispel range and line of sight),
// Forgefather's Unmaking (reveal and destroy an item), Walk Between Worlds' 10" move, Tempest's -1 to hit under the template.
const NMP = 'next-magic-phase'
export const HE_SPELL_EFFECTS = {
  // p.4 Drain Magic: friend (augment) or foe (hex); every Remains in Play spell on the unit is dispelled and every "until the next Magic phase" spell ends.
  'high-elves-high-magic-drain-magic': { kind: 'strip-effects' },
  // p.4 Apotheosis: one model regains a lost Wound and gains Fear until the caster's next Magic phase.
  'high-elves-high-magic-apotheosis': { kind: 'multi', effects: [{ kind: 'heal', wounds: '1' }, { kind: 'grant-rule', rule: 'Fear', duration: NMP }] },
  // p.4 Fortune is Fickle: until the caster's next Magic phase a double on the target's casting dice is a Miscast (read by magic.js castSpell).
  'high-elves-high-magic-fortune-is-fickle': { kind: 'flag', flag: 'fortune-is-fickle', duration: NMP },
  // p.4 Curse of Arrow Attraction: missile attacks against the target may re-roll failed To Hit (shooting.js reads toHitAgainst re-rolls).
  'high-elves-high-magic-curse-of-arrow-attraction': { kind: 'hex', stat: 'reroll', what: 'toHitAgainst', which: 'failed', delta: 0, duration: NMP }
}
// p.4 Shield of Magehold: each successful High Magic cast gives the caster and their unit a cumulative Magical Ward (6+) until the caster's next Magic phase.
export const HE_ATTRIBUTES = {
  'high-elves-high-magic': { kind: 'cumulative-ward', start: 6, floor: 2 }
}
