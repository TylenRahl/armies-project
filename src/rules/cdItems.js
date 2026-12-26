// The Chaos Dwarfs' magic items (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const CD_EFFECTS = {
  // magic-item__black-hammer-of-bullfather.md (its Killing Blow against the Flammable only is not in yet)
  'black-hammer-of-bullfather': { weapon: true },
  'dark-maul': { weapon: true }, // magic-item__dark-maul.md (its Strength test for one more Wound is not in yet)
  // magic-item__dagger-of-malice.md: Frenzy and Hatred (all enemies), never lost
  'dagger-of-malice': { weapon: true, rules: ['Frenzy', 'Hatred (all enemies)'], flags: { rage: true } },
  'the-graven-sceptre': { weapon: true, flags: { woundOn: 4 } }, // 4+ always wounds
  // magic-item__armour-of-bazherak-the-cruel.md: full plate; Immune to Psychology, Magic Resistance (-2)
  'armour-of-bazherak-the-cruel': { armour: { base: 4 }, rules: ['Immune to Psychology', 'Magic Resistance (-2)'] },
  // magic-item__the-mask-of-the-furnace.md: worn with other armour, +1; a 3+ Ward against Flaming Attacks
  'the-mask-of-the-furnace': { armour: { bonus: 1 }, ward: { value: 7, flaming: 3 } },
  'mantle-of-stone': { stats: { T: 1, I: -1 } }, // magic-item__mantle-of-stone.md
  // magic-item__the-lammasus-beard.md: its unit a 6+ Ward and Magic Resistance (-2) (the 6" aura is not in yet)
  'the-lammasus-beard': { bannerRules: ['Magic Resistance (-2)'], flags: { lammasu: true } },
  'ashen-banner': { flags: { splendour: true } }, // -1 to shoot at its unit (shooting.js)
  'shroud-of-the-ancestor': { bannerRules: ['Hatred (Dwarfs)'] }, // magic-item__shroud-of-the-ancestor.md
  // magic-item__obsidian-vambraces.md: +1 Strength, Magic Resistance (-1) (their shattering on a 1 is not in yet)
  'obsidian-vambraces': { stats: { S: 1 }, rules: ['Magic Resistance (-1)'] },
  // magic-item__vial-of-lammasu-blood.md: single use, instead of a dispel attempt — dispelled, no roll
  'vial-of-lammasu-blood': { flags: { spellbreaking: true } }
}
