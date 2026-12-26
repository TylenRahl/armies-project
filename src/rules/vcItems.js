// The Vampire Counts' magic items and Vampiric Powers (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const VC_EFFECTS = {
  // magic-item__spell-familiar.md: one more spell than its Level gives (magic.js generateSpells)
  'spell-familiar': { flags: {}, only: { wizard: true } },
  // magic-item__standard-of-hellish-vigour.md
  'standard-of-hellish-vigour': { bannerRules: ['Reserve Move'] },
  'sword-of-kings': { weapon: true }, // magic-item__sword-of-kings.md (its Killing Blow on a 5 is not in yet: on a 6)
  'blood-drinker': { weapon: true }, // magic-item__blood-drinker.md (its Wound back is not in yet)
  // magic-item__dreadlance.md: cavalry or monsters; only in a turn its wielder charged
  'dreadlance': { weapon: true, only: { mountedOr: /Cavalry|Monster|Chariot/ }, flags: { chargeOnlyWeapon: true, rerollHit: true } },
  'frostblade': { weapon: true }, // magic-item__frostblade.md (its Toughness test is not in yet)
  // magic-item__the-flayed-hauberk.md: heavy armour a Wizard may wear; a 6+ Ward
  'the-flayed-hauberk': { armour: { base: 5 }, ward: { value: 6 }, flags: { wizardArmour: true } },
  // magic-item__the-accursed-armour.md: infantry or cavalry; full plate, +1 T, -1 WS and I
  'the-accursed-armour': { armour: { base: 4 }, stats: { T: 1, WS: -1, I: -1 }, only: { troop: /Infantry|Cavalry/ } },
  // magic-item__cloak-of-mist-and-shadows.md: Necromancers on foot; Ethereal
  'cloak-of-mist-and-shadows': { rules: ['Ethereal'], only: { names: /Necromancer|Necromantic Acolyte/ } },
  'skull-staff': { flags: { dispelRange: 3, dispelBonus: 1 } }, // magic-item__skull-staff.md
  // magic-item__crown-of-the-damned.md: a 4+ Ward and Stupidity
  'crown-of-the-damned': { ward: { value: 4 }, rules: ['Stupidity'] },
  // ---- Vampiric Powers (magic-items__vampiric-powers.md) ----
  'curse-of-the-revenant': { stats: { W: 1 } }, // +1 Wound
  'beguile': { flags: { glamourweave: true } }, // a Leadership test to hit it in combat (combat.js, as the Glamourweave)
  // magic-item__flying-horror.md: infantry; Fly (10), cannot join a unit
  'flying-horror': { rules: ['Fly (10)'], flags: { noJoin: true }, only: { troop: /Infantry/ } },
  'dark-acolyte': { rules: ['Invocation of Nehek'] }, // counts as a Level 1 Wizard for it (vampires.js)
  'supernatural-horror': { rules: ['Terror'] }
}
