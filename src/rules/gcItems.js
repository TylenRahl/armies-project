// Grand Cathay's magic items (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const GC_EFFECTS = {
  'the-monkey-kings-wisdom': { weapon: true }, // magic-item__the-monkey-kings-wisdom.md
  // magic-item__jade-blade-of-the-great-fleet.md: its wielder Regeneration (5+)
  'jade-blade-of-the-great-fleet': { weapon: true, rules: ['Regeneration (5+)'] },
  'the-sword-of-reason': { weapon: true }, // (its Killing Blow on a 5 is not in yet)
  'the-brazen-blade': { weapon: true }, // (no Ward or Regeneration on a natural 6 is not in yet)
  'the-wrath-of-xen-yang': { weapon: true, flags: { noRegenAgainst: true } }, // (no Regeneration against it: not in yet)
  'the-sword-of-nan-gau': { weapon: true },
  // magic-item__spirit-longma-spear.md: cavalry, monsters or chariots; its bonuses only in a turn its wielder charged
  'spirit-longma-spear': { weapon: true, only: { mountedOr: /Cavalry|Monster|Chariot/ }, flags: { chargeOnlyS: true, chargeOnlyAP: true } },
  'sun-and-moon-blades': { weapon: true }, // (its parry of a Killing Blow is not in yet)
  // magic-item__the-armour-of-the-warbird.md: regular or heavy infantry; heavy armour, Counter Charge, Fly (9), Swiftstride;
  // cannot join a unit
  'the-armour-of-the-warbird': { armour: { base: 5 }, rules: ['Counter Charge', 'Fly (9)', 'Swiftstride'], flags: { noJoin: true }, only: { troop: /Regular Infantry|Heavy Infantry/ } },
  // magic-item__jade-armour-of-beichai.md: full plate, a 5+ Ward, Magic Resistance (-2)
  'jade-armour-of-beichai': { armour: { base: 4 }, ward: { value: 5 }, rules: ['Magic Resistance (-2)'] },
  'shield-of-nan-gau': { armour: { shield: true } }, // (its +2 when charged is not in yet)
  'crystal-of-kunlan': { ward: { value: 5 } }, // (its hits back on a natural 6 are not in yet)
  'sigil-of-smoke-and-powder': { flags: { splendour: true } }, // -1 to shoot at the bearer or its unit (shooting.js)
  // magic-item__vermilion-quills.md: single use, failed rolls To Hit and To Wound re-rolled in a combat (combat.js coin)
  'vermilion-quills': { flags: { coin: 'both' } },
  // magic-item__banner-of-the-dragons-wrath.md: Flaming Attacks and Impact Hits (1)
  'banner-of-the-dragons-wrath': { bannerRules: ['Flaming Attacks', 'Impact Hits (1)'] },
  'the-jade-banner': { flags: { combatResult2: true } }, // +2 combat result (combat.js)
  'the-shroud-of-shiyama': { flags: {} }, // Fear, or Terror (units.js rulesOf)
  // magic-item__alchemists-mask.md: Plague of Rust as a Bound spell, Power Level 1
  'alchemists-mask': { bound: { spell: 'plague-of-rust', power: 1 } },
  // magic-item__ring-of-jet.md: Unquiet Spirits as a Bound spell, Power Level 1
  'ring-of-jet': { bound: { spell: 'unquiet-spirits', power: 1 } },
  'spirit-lantern': { rules: ['Terror'] }, // (its re-roll of 1s To Wound against Daemonic or Undead is not in yet)
  'guardian-feng-shi-bo': { flags: { quetzlLike: true } }, // attacks at its owner in combat -1 To Hit (combat.js)
  // magic-item__clockwork-compass.md: single use, instead of a dispel — dispelled, and every Remains in Play spell
  'clockwork-compass': { flags: { spellbreaking: true, vortexShard: true } },
  'learned-feng-shi-bo': { flags: {} }, // one more spell (magic.js generateSpells)
  'scrolls-of-wei-jin': { flags: {} }, // one more spell (magic.js generateSpells)
  'talons-of-the-storm': { weapon: true } // Miao Ying's own
}
