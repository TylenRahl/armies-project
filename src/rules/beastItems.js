// The Beastmen Brayherds' magic items and Chaos Mutations (magic-item__*.md), in the terms of items.js EFFECTS (merged
// into it there). No imports: items.js loads it first.
export const BEAST_EFFECTS = {
  // ---- weapons ----
  // magic-item__the-black-maul.md: each natural 6 for its Extra Attacks (+D6), -1 Weapon Skill for the rest of the game
  'the-black-maul': { weapon: true, flags: { blackMaul: true } },
  // magic-item__primeval-club.md: its Strength is the wielder's current Leadership (combat.js)
  'primeval-club': { weapon: true, flags: { sIsLd: true } },
  // magic-item__axe-of-men.md (its Terror after killing a character in a challenge is not in the game yet)
  'axe-of-men': { weapon: true },
  // magic-item__mangelder.md: Terror; a unit it wounds -1 Leadership until the end of the turn (chaos.js chaosOnWound)
  mangelder: { weapon: true, rules: ['Terror'] },
  // magic-item__the-axes-of-rage.md: natural 1s To Wound re-rolled in combat
  'the-axes-of-rage': { weapon: true, flags: { rage: true } },
  'hunters-spear': { ranged: true }, // magic-item__hunters-spear.md (shot as an ordinary missile weapon here)
  // magic-item__the-brass-cleaver.md: a natural 6 To Wound allows no armour, Ward or Regeneration save (combat.js)
  'the-brass-cleaver': { weapon: true, flags: { brassCleaver: true } },
  'scimitar-of-skultar': { weapon: true },
  // ---- armour ----
  // magic-item__pelt-of-the-dark-young.md: +1 armour value with other armour; MR (-2) for it and its unit (magic.js
  // resistanceOf takes a joined character's)
  'pelt-of-the-dark-young': { armour: { bonus: 1 }, rules: ['Magic Resistance (-2)'] },
  'full-plate-chaos-armour': { armour: { base: 4 }, ward: { value: 5 }, flags: { wizardArmour: true } },
  'heavy-chaos-armour': { armour: { base: 5 }, ward: { value: 5 }, flags: { wizardArmour: true } },
  'the-blackened-plate': { armour: { base: 4 }, ward: { value: 7, flaming: 3 } },
  // magic-item__the-fur-of-sharggu.md: +2 armour value against non-magical shooting (damage.js)
  'the-fur-of-sharggu': { flags: { sharggu: true } },
  // ---- talismans ----
  // magic-item__chalice-of-dark-rain.md: single use, Command sub-phase: enemy missile ranges halved, war machines
  // silent, until the next Start of Turn (commandItems.js, shooting.js, warMachines.js)
  'chalice-of-dark-rain': { flags: { darkRain: true } },
  // magic-item__rune-of-the-true-beast.md: enemy monsters within 6" -1 Weapon Skill (combat.js)
  'rune-of-the-true-beast': { flags: { trueBeast: true } },
  // magic-item__cornucopia-of-corpulence.md: when its combat is chosen, enemies in base contact test Toughness or lose a Wound
  'cornucopia-of-corpulence': { flags: { cornucopia: true } },
  'dark-heart': { flags: { darkHeartFood: true } }, // magic-item__dark-heart.md: single use, Command: one Wound back
  // ---- standards ----
  // magic-item__totem-of-rust.md: every model within 6" of its carrier -1 to its Armour Save rolls (damage.js)
  'totem-of-rust': { flags: { rust: true } },
  // magic-item__the-gore-banner.md: a unit charging it first tests Leadership; failed, no charge (charge.js)
  'the-gore-banner': { flags: { gore: true } },
  // magic-item__banner-of-the-warped-moon.md: single use, Command, own Leadership: enemies may not Fly (commandItems.js)
  'banner-of-the-warped-moon': { flags: { warpedMoon: true } },
  // magic-item__manbane-standard.md: enemy units within 6" -1 Leadership (leadership.js)
  'manbane-standard': { flags: { manbane: true } },
  // magic-item__the-beast-banner.md: maximum charge range +3", +D3 to the Charge roll (as the War Cry! Banner)
  'the-beast-banner': { flags: { waaaghBanner: true } },
  'vitriolic-totem': { bannerRules: ['Poisoned Attacks'] },
  'banner-of-outrage': { flags: { outrage: true } }, // magic-item__banner-of-outrage.md: re-roll the Primal Fury test
  // magic-item__the-soiled-tapestry.md: Hatred (all enemies); and every enemy hates its unit (combat.js)
  'the-soiled-tapestry': { bannerRules: ['Hatred (all enemies)'], flags: { soiled: true } },
  // ---- enchanted items ----
  // magic-item__stone-of-spite.md: single use, Command: every Wizard -2 to cast until the next Start of Turn
  'stone-of-spite': { flags: { stoneOfSpite: true } },
  // magic-item__horn-of-the-great-hunt.md: once a turn, +1 or -1 to an Ambushers arrival roll (ambush.js)
  'horn-of-the-great-hunt': { flags: { greatHunt: true } },
  // magic-item__horn-of-the-first-beast.md: units within 18" test Primal Fury on the bearer's Leadership (beastmen.js)
  'horn-of-the-first-beast': { flags: { firstBeast: true } },
  // magic-item__scourge-of-the-burdened.md: Call of the Wild as a Bound spell, Power Level 2
  'scourge-of-the-burdened': { bound: { spell: 'call-of-the-wild', power: 2 } },
  'skin-of-man': { rules: ['Scouts', 'Vanguard'], only: { troop: /Infantry/ } },
  // magic-item__cacophonous-dirge.md: enemy musicians' rules, while their unit is within 18" of the bearer (musicians.js)
  'cacophonous-dirge': { flags: { dirge: true } },
  // ---- arcane items ----
  // magic-item__the-plague-chalice.md: a natural double (not 1s) is a perfect invocation; then a S4 hit, no armour (magic.js)
  'the-plague-chalice': { flags: { plagueChalice: true } },
  // magic-item__blood-of-the-shadowgave.md: single use, instead of a dispel: dispelled, no roll (magic.js)
  'blood-of-the-shadowgave': { flags: { spellbreaking: true } },
  // magic-item__daemon-heart.md: its Level counts as one more than the caster's (a Bound spell's Power Level) (magic.js)
  'daemon-heart': { flags: { daemonHeart: true } },
  'hagtree-fetish': { flags: { hagtree: true } }, // magic-item__hagtree-fetish.md (spells.js spellHits)
  // ---- named characters' own items ----
  // magic-item__mansmasher.md: its Strength modifier only in a turn its wielder charged
  mansmasher: { weapon: true, flags: { chargeOnlyS: true } },
  // magic-item__the-skull-of-the-unicorn-lord.md: 6+ Ward against non-magical attacks, 5+ against magical ones
  'the-skull-of-the-unicorn-lord': { wards: [{ value: 6, nonMagical: true }, { value: 5, magicalOnly: true }] },
  // ---- Chaos Mutations (magic-items__chaos-mutations.md): the character, not its mount ----
  // magic-item__slug-skin.md: attacks directed at it or its unit -1 To Hit in combat (combat.js)
  'slug-skin': { flags: { slugSkin: true } },
  // magic-item__crown-of-horns-beastmen.md: characters; it and its unit Stubborn (beastmen.js)
  'crown-of-horns-beastmen': { rules: ['Stubborn'], flags: { crownOfHorns: true } },
  'muscular-monstrosity': { stats: { S: 1 } },
  'pelt-of-midnight': { flags: { splendour: true } }, // as Diabolic Splendour: -1 to shoot at it or its unit
  'gouge-tusks': { flags: { gouge: true } }, // its weapons' AP improved by 1 in combat (combat.js)
  // magic-item__rune-of-the-beast-ascendant.md: Great Beast, Gor and Lesser Beast Herds within Command range +1 Leadership
  'rune-of-the-beast-ascendant': { flags: { ascendant: true } },
  'many-limbed-fiend': { stats: { A: 1 } },
  'gnarled-hide': { rules: ['Armoured Hide (1)'], only: { troop: /Infantry/ } },
  'uncanny-senses': { stats: { I: 1 } }
}
