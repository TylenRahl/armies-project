// The Dark Elves' magic items, Gifts of Murder and Forbidden Poisons (magic-item__*.md, special-rules__*.md), in the
// terms of items.js EFFECTS. No imports.
export const DE_EFFECTS = {
  'executioners-axe': { weapon: true, flags: { woundOn: 2 } }, // magic-item__executioners-axe.md: 2+ always wounds
  // magic-item__sword-of-ruin.md: no armour, Ward or Regeneration save (combat.js)
  'sword-of-ruin': { weapon: true, flags: { noArmour: true, ruin: true } },
  'lifetaker': { ranged: true }, // magic-item__lifetaker.md
  // magic-item__whip-of-agony.md: High Beastmasters only (its lasting -1 Toughness is not in the game yet)
  'whip-of-agony': { weapon: true, only: { names: /^High Beastmaster$/ } },
  // magic-item__shield-of-north-tower.md: a shield; attacks at its bearer -1 Strength (to 1) (combat.js)
  'shield-of-north-tower': { armour: { shield: true }, flags: { northTower: true } },
  // magic-item__blood-armour.md: infantry or cavalry; 5+ (its improvement for each unsaved wound it inflicts is not in yet)
  'blood-armour': { armour: { base: 5 }, only: { troop: /Infantry|Cavalry/ } },
  'pendant-of-sorrow': { flags: { sorrow: true } }, // 5+ / 4+ against S5+ (darkelves.js deWards)
  // magic-item__pearl-of-infinite-bleakness.md: the bearer and any unit it has joined Immune to Psychology (units.js)
  'pearl-of-infinite-bleakness': { rules: ['Immune to Psychology'], flags: { pearl: true } },
  // magic-item__banner-of-shadowland.md: Stubborn and +1 combat result
  'banner-of-shadowland': { bannerRules: ['Stubborn'], flags: { combatResult: true } },
  'standard-of-slaughter': { flags: { slaughter: true } }, // +D3 combat result in a turn it charged (combat.js)
  'banner-of-city-temple': { flags: { harGaneth: true } }, // combat weapons' AP improved by 1 (combat.js)
  'hydras-tooth': { ranged: true }, // magic-item__hydras-tooth.md (picking a model in the unit is not in)
  // magic-item__tome-of-shadows.md: one more spell than its Level gives (magic.js generateSpells)
  'tome-of-shadows': { flags: {} },
  // ---- Gifts of Murder (special-rules__gifts-of-murder.md) ----
  'cry-of-war': { flags: { cryOfWar: true } }, // enemies in its Command range -1 Leadership (leadership.js)
  'rune-of-murder': { flags: { runeOfKhaine: true } }, // Extra Attacks (+D3) (special-rules__rune-of-murder.md; darkelves.js ownExtraAttacks)
  'witchbrew': { flags: { rage: true } }, // it, its mount and its unit never lose Frenzy (combat.js, as the Banner of Rage)
  // ---- Forbidden Poisons (special-rules__forbidden-poisons.md) ----
  'dark-venom': { rules: ['Killing Blow'] }, // special-rules__dark-venom.md
  'manbane': { flags: { woundOnFour: true } } // special-rules__manbane.md: 4+ always wounds (combat.js)
}
