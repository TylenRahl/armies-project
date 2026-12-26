// The Lizardmen's magic items and Disciplines of the Old Ones (magic-item__*.md), in the terms of items.js EFFECTS.
// No imports.
export const LZ_EFFECTS = {
  // magic-item__blade-of-revered-waterlord.md: no armour or Ward save (Regeneration as normal) (combat.js)
  'blade-of-revered-waterlord': { weapon: true, flags: { noArmour: true, noWard: true } },
  'scimitar-of-the-sun-resplendent': { weapon: true }, // magic-item__scimitar-of-the-sun-resplendent.md
  // magic-item__staff-of-the-lost-sun.md: two profiles, shot and in combat (items.js itemWeapon)
  'staff-of-the-lost-sun': { weapon: true, ranged: true },
  'piranha-blade': { weapon: true }, // magic-item__piranha-blade.md
  'shield-of-the-mirror-pool': { armour: { shield: true } }, // (its S5 hit back on a Magic Missile is not in yet)
  // magic-item__hide-of-the-cold-ones.md: worn with other armour, +1; Stupidity
  'hide-of-the-cold-ones': { armour: { bonus: 1 }, rules: ['Stupidity'] },
  // magic-item__glyph-necklace.md: a 5+ Ward and Magic Resistance (-2)
  'glyph-necklace': { ward: { value: 5 }, rules: ['Magic Resistance (-2)'] },
  'aura-of-featherlord': { flags: {} }, // attacks at its bearer in combat -1 To Hit (combat.js)
  // magic-item__sun-standard-of-sunserpent.md: no Stand & Shoot against its unit; -1 to shoot at it
  'sun-standard-of-sunserpent': { flags: { noStandShoot: true, splendour: true } },
  // magic-item__ratpelt-banner.md: Frenzy and Hatred (Ratmen)
  'ratpelt-banner': { bannerRules: ['Frenzy', 'Hatred (Ratmen)'] },
  'totem-of-prophecy': { bannerRules: ['Fear'] }, // magic-item__totem-of-prophecy.md
  // magic-item__cloak-of-feathers.md: Gecko Heroes on foot; Fly (10) and Swiftstride
  'cloak-of-feathers': { rules: ['Fly (10)', 'Swiftstride'], only: { troop: /Infantry/, names: /^Gecko/ } },
  // magic-item__cube-of-darkness.md: single use, instead of a dispel attempt: dispelled, and every Remains in Play spell
  'cube-of-darkness': { flags: { spellbreaking: true, vortexShard: true } },
  // ---- Disciplines of the Old Ones (magic-items__disciplines-of-the-old-ones.md) ----
  'transcendent-healing': { rules: ['Regeneration (5+)'] },
  'harrowing-scrutiny': { rules: ['Terror'] },
  // magic-item__becalming-cogitation.md: +3" Dispel range (its once-a-turn re-roll of one die: a re-roll of the Dispel
  // roll here)
  'becalming-cogitation': { flags: { dispelRange: 3, rerollDispel: true } }
}
