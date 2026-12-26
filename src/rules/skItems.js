// The Ratmen's magic items (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const SK_EFFECTS = {
  'weeping-blade': { weapon: true }, // magic-item__weeping-blade.md
  'blade-of-plague-lord': { weapon: true }, // magic-item__blade-of-plague-lord.md (its Toughness test is not in yet)
  // magic-item__hexstone-armour.md: heavy armour a Wizard may wear without penalty
  'hexstone-armour': { armour: { base: 5 }, flags: { wizardArmour: true } },
  'cautious-shield': { armour: { shield: true } }, // magic-item__cautious-shield.md (its two-handed use is not in yet)
  'shadow-magnet': { flags: { splendour: true } }, // -1 to shoot at the bearer or its unit (shooting.js)
  // magic-item__hexstone-amulet.md: a 4+ Ward against non-magical attacks
  'hexstone-amulet': { ward: { value: 4, nonMagical: true } },
  'grand-banner-of-superiority': { flags: { combatResultD3: true } }, // +D3 combat result (combat.js)
  // magic-item__dwarf-hide-banner.md: Hatred (Dwarfs) and Stubborn
  'dwarf-hide-banner': { bannerRules: ['Hatred (Dwarfs)', 'Stubborn'] },
  'banner-of-verminous-scurrying': { bannerRules: ['Swiftstride'] }, // magic-item__banner-of-verminous-scurrying.md
  // magic-item__warp-condenser.md: +3" Dispel range (its +1 to Magic Missiles and Miscast re-roll are not in yet)
  'warp-condenser': { flags: { dispelRange: 3 } }
}
