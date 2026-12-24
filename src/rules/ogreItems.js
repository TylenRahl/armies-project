// The Ogre Kingdoms' magic items and Big Names (magic-item__*.md), in the terms of items.js EFFECTS. No imports.
export const OGRE_EFFECTS = {
  // magic-item__thundermace.md (its Thunderstrike blast attack, instead of attacking, is not in the game yet)
  thundermace: { weapon: true },
  tenderiser: { weapon: true }, // magic-item__tenderiser.md
  skullplucker: { weapon: true }, // magic-item__skullplucker.md
  // magic-item__bloodcleaver.md: Emissaries of the Great Maw; causing an unsaved wound in combat, a Wound recovered
  bloodcleaver: { weapon: true, only: { names: /^(Slaughtermaster|Butcher)$/ }, flags: { healOnWound: true } },
  'mastodon-armour': { armour: { base: 4 }, ward: { value: 6 } }, // magic-item__mastodon-armour.md
  // magic-item__cathayan-jet-pendant.md: 6+ Ward against Magic Missiles, Vortices and Assailments (spells.js)
  'cathayan-jet-pendant': { flags: { jetPendant: true } },
  // magic-item__rune-maw.md: a spell aimed at its unit, a D6 — 3+ another target (magic.js: the spell is not cast at it)
  'rune-maw': { flags: { runeMaw: true } },
  // magic-item__cannibal-totem.md: Regeneration (5+), but a single D6 to pursue (combat.js)
  'cannibal-totem': { bannerRules: ['Regeneration (5+)'], flags: { cannibal: true } },
  // magic-item__bull-standard.md: failed rolls To Wound for its Impact Hits re-rolled (combat.js)
  'bull-standard': { flags: { bullStandard: true } },
  // magic-item__jade-lion.md: the bearer and its unit re-roll failed Fear, Panic, Rally and Terror tests (leadership.js)
  'jade-lion': { flags: { jadeLion: true } },
  'daemon-slayer-scars': { rules: ['Terror'] },
  // magic-item__fistful-of-laurels.md: single use, the bearer and its unit re-roll a Break test (combat.js)
  'fistful-of-laurels': { flags: { fistful: true } },
  // magic-item__halfling-cookbook.md: Command range, Dispel range and a spell's range +3" (here every spell's)
  'halfling-cookbook': { flags: { cookbook: true, dispelRange: 3, spellRange: 3 } },
  // magic-item__hellheart.md: single use, Command: it loses a Wound; enemy natural doubles miscast until the next Start
  hellheart: { flags: { hellheart: true } },
  // ---- Big Names (magic-items__big-names.md) ----
  // magic-item__giantbreaker.md: +1 Strength; never refuses a challenge; it and its unit cannot Flee (combat.js, charge.js)
  giantbreaker: { stats: { S: 1 }, flags: { giantbreaker: true } },
  // magic-item__kineater.md: the General; friends in its Command range re-roll failed Panic and Rally tests
  kineater: { flags: { kineater: true }, only: { general: true } },
  longstrider: { stats: { M: 1 }, only: { troop: /Infantry/ } }, // magic-item__longstrider.md
  // magic-item__deathcheater.md: once a game, a single roll To Wound against it re-rolled (combat.js)
  deathcheater: { flags: { deathcheater: true } }
}
// (the Grand Army's items the builder files under the Arcane Journal lists too)
Object.assign(OGRE_EFFECTS, {
  'gut-maw': { armour: { base: 5 } }, // magic-item__gut-maw.md (a Wound back per unsaved wound in a challenge: not in yet)
  // magic-item__spangleshard.md: a 4+ Ward; a natural 1 destroys it (damage.js)
  spangleshard: { ward: { value: 4 }, flags: { spangleshard: true } },
  // magic-item__dragonhide-banner.md: natural 1s To Hit re-rolled, and Flaming Attacks
  'dragonhide-banner': { bannerRules: ['Flaming Attacks'], flags: { dragonhide: true } },
  mawseeker: { stats: { T: 1 }, rules: ['Stupidity'], only: { troop: /Infantry/ } },
  mountaineater: { flags: { daemonFlesh: true }, only: { troop: /Infantry/ } }, // never wounded on a 2
  beastkiller: { flags: { beastkiller: true } } // (its once-a-turn re-roll against Large Targets is not in the game yet)
})
