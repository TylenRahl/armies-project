// Skaven lore spells the generic parser (loreParse.js) read wrongly or left manual. Keyed by spell id; replaces the parsed effect.
// Pages are WAP Skaven (sources/text/skaven.txt): Ruin p.4, Plague p.5, Stealth p.6. Kinds: spellEffects.js / spellEffectsExtra.js / spellEffectsMore.js.
// Still manual: Warp Shield, Pit of the Underworld, Madness, Warpstorm, Cracks Call, Pestilent Breath (breath), Purulent World Sores,
// Air of Pestilence, Plague, Stickypaws, Brittle Bone, Pelt of the Assassin, Shadow Strike.
const NMP = 'next-magic-phase'
const vortex = (template, onTouch) => ({ kind: 'vortex', template, firstMove: { artillery: 3 }, later: 'artillery-random', onTouch })
export const SK_SPELL_EFFECTS = {
  // Death Frenzy: Frenzy for the rest of the game; the D3 Wounds when the target already has Frenzy are not applied (logged for the players).
  'skaven-ruin-death-frenzy': { kind: 'grant-rule', rule: 'Frenzy', duration: 'game', partial: true, unparsed: 'If the unit already has Frenzy it also suffers D3 Wounds with Ignores Armour Saves.' },
  'skaven-ruin-warp-power': { kind: 'multi', partial: true, unparsed: 'The D3 Wounds (Ignores Armour Saves) when the spell ends are not applied.', effects: [{ kind: 'augment', stat: 'reroll', what: 'toHit', which: 'failed', delta: 0, duration: NMP }, { kind: 'augment', stat: 'reroll', what: 'toWound', which: 'failed', delta: 0, duration: NMP }] }, // p.4
  'skaven-ruin-splinter': { kind: 'ld-wounds', target: 'all-enemy-within-6' }, // p.4
  'skaven-ruin-warp-shield': { kind: 'manual', text: 'Warp Shield (augment, 18"): until the start of the caster\'s next Magic phase the target unit ignores a number of Hits from missile attacks equal to the casting result (max 10); if it suffers more Hits than that, the spell ends and the unit suffers D6 Strength 3 Hits.' },
  'skaven-ruin-scorch': { kind: 'hits', count: 1, S: 4, target: 'template-large', flaming: true, partial: true, unparsed: 'A unit with casualties takes a Panic test.' }, // p.4
  'skaven-plague-bless-with-filth': { kind: 'grant-rule', rule: 'Poisoned Attacks', duration: NMP },
  'skaven-plague-vermintide': vortex('large', { kind: 'hits', S: 1 }), // p.5
  'skaven-plague-weeping-wounds': { kind: 'multi', effects: [{ kind: 'hits', count: 'D6', S: 2, target: 'unit', ignoresArmour: true }, { kind: 'end-magic-hits', count: 'D6', S: 2, ignoresArmour: true }] }, // p.5
  'skaven-plague-putrefy': { kind: 'hex', stat: 'S', delta: -1, duration: 'game' }, // p.5: cumulative
  'skaven-plague-wither': { kind: 'hex', stat: 'T', delta: -1, duration: 'game' }, // p.5: cumulative
  'skaven-stealth-swiftscamper': { kind: 'multi', effects: [{ kind: 'augment', stat: 'M', multiply: true, delta: 2, duration: NMP }, { kind: 'flag', flag: 'reroll-charge-flee-pursue', duration: NMP }] }, // p.6
  'skaven-stealth-skitterleap': { kind: 'teleport', distance: 24 }, // p.6
  'skaven-stealth-veil-of-shadows': { ...vortex('large', { kind: 'hits', S: 4 }), partial: true, unparsed: 'The touched unit counts as Disrupted for the rest of the turn.' } // p.6
}
// Lore attributes (p.4 Ruin: -1 Ld; p.5 Plague: -1 WS and I; p.6 Stealth: -1 armour save) on the enemy unit a spell of the lore affects.
const foe = effect => ({ kind: 'on-cast-foe-hex', effect })
export const SK_ATTRIBUTES = {
  'skaven-ruin': foe({ kind: 'hex', stat: 'Ld', delta: -1, duration: NMP }),
  'skaven-plague': foe({ kind: 'multi', effects: [{ kind: 'hex', stat: 'WS', delta: -1, duration: NMP }, { kind: 'hex', stat: 'I', delta: -1, duration: NMP }] }),
  'skaven-stealth': foe({ kind: 'hex', stat: 'armourSave', delta: -1, duration: NMP })
}
