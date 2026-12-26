// The High Elf Realms' magic items, Elven Honours and named characters' items (magic-item__*.md), in the terms of items.js
// EFFECTS. No imports.
const INF_CAV = /Infantry|Cavalry/
export const HE_EFFECTS = {
  'the-white-sword': { weapon: true, only: { troop: /Infantry|Chariot/ } },
  'the-blade-of-leaping-gold': { weapon: true },
  'bow-of-the-seafarer': { ranged: true }, // (shot as an ordinary missile weapon)
  // magic-item__star-lance.md: cavalry or monsters; only in a turn its wielder charged
  'star-lance': { weapon: true, only: { mountedOr: /Cavalry|Monster|Chariot/ }, flags: { chargeOnlyWeapon: true } },
  // magic-item__reaver-bow.md (its shots equal to the wielder's Attacks are not in the game yet: one shot)
  'reaver-bow': { ranged: true },
  'foe-bane': { weapon: true, flags: { woundOn: 4 } }, // magic-item__foe-bane.md
  'armour-of-stars': { armour: { base: 5 }, flags: { kbImmune: true }, only: { troop: INF_CAV } },
  'armour-of-dragonpeaks': { armour: { base: 4 }, ward: { value: 5 } },
  // magic-item__the-golden-shield.md: a shield; attacks directed at its bearer re-roll natural 6s To Hit (combat.js)
  'the-golden-shield': { armour: { shield: true }, flags: { goldenShield: true } },
  'dragon-helm': { armour: { bonus: 1 }, ward: { value: 7, flaming: 6 } },
  // magic-item__circlet-of-atrazar.md: +1 Wound; +1 Toughness for infantry or cavalry (units.js)
  'circlet-of-atrazar': { stats: { W: 1 }, flags: { circlet: true } },
  'sacred-incense': { flags: { splendour: true } }, // -1 to shoot at the bearer or its unit
  // magic-item__the-loremasters-cloak.md: the bearer and its unit 4+ Ward against Magic Missiles (spells.js)
  'the-loremasters-cloak': { flags: { loreCloak: true } },
  'opal-amulet': { flags: { opal: true } }, // single use, 2+ Ward against a single wound (damage.js charmedWard)
  // magic-item__banner-of-resilience.md: its unit +1 Toughness (units.js)
  'banner-of-resilience': { flags: { resilience: true } },
  // magic-item__banner-of-arcane-protection.md: MR (-3); friendly units within 6" MR (-1) (units.js rulesOf)
  'banner-of-arcane-protection': { bannerRules: ['Magic Resistance (-3)'], flags: { arcaneProtection: true } },
  'battle-banner': { flags: { combatResultD3: true } }, // +D3 combat result (combat.js)
  // magic-item__the-banner-of-harbour.md (the third rank's supporting attacks are not in the game yet)
  'the-banner-of-harbour': { flags: { harbour: true } },
  'lion-standard': { flags: { courage: true } }, // passes Fear and Terror tests
  // magic-item__banner-of-balance.md (no re-rolls To Hit or To Wound either way in contact: not in the game yet)
  'banner-of-balance': { flags: { balance: true } },
  'banner-of-horseplains': { bannerRules: ['Move Through Cover'] },
  'banner-of-confidence': { flags: { standShootNoPenalty: true } }, // no -1 to Stand & Shoot (shooting.js)
  // magic-item__null-stone.md: Wizards within its Command range -1 to Casting and Dispel rolls (its Command use is not in yet)
  'null-stone': { flags: { nullStone: true } },
  'the-cloak-of-beards': { rules: ['Terror'] }, // (others not using its Leadership: not in yet)
  'ring-of-fury': { bound: { spell: 'hammerhand', power: 1 } },
  'seed-of-rebirth': { rules: ['Regeneration (5+)'] },
  // single use, instead of a dispel: dispelled, no roll (magic.js; the Vortex Shard's ending every Remains in Play spell too)
  'the-vortex-shard': { flags: { spellbreaking: true, vortexShard: true } },
  'sigil-of-sunfather': { flags: { spellbreaking: true } },
  // magic-item__the-tricksters-pendant.md: single use, an extra D6 for a Wizardly dispel, the lowest discarded
  'the-tricksters-pendant': { flags: { trickster: true } },
  'annulian-crystal': { flags: { annulian: true } }, // (forgetting and re-generating a spell: not in the game yet)
  'silvery-wand': { flags: { extraSpell: 1 } },
  'staff-of-solidity': { flags: { solidity: true } }, // single use, no roll on the Miscast table (magic.js)
  // ---- Elven Honours (magic-items__elven-honours.md): the rules each gains (mount and free-weapon options not in yet) ----
  loremaster: { flags: { loremasterHonour: true } }, // (its Level 1 Wizardry is not in the game yet)
  'shadow-stalker': { rules: ['Ambushers', 'Evasive', 'Fire & Flee', 'Move Through Cover', 'Scouts'] },
  'anointed-of-sunfather': { rules: ['Blessings of Sunfather', 'Fear', 'Witness to Destiny'] },
  'blood-of-dragonpeaks': { stats: { WS: 1 }, rules: ['Dragon Armour', 'Impetuous'] },
  'highwood-hunter': { rules: ['Lion Cloak', 'Move Through Cover', 'Stubborn'] },
  'warden-of-magehold': { rules: ['Deflect Shots', 'Silversteel Armour', 'Killing Blow'] },
  // magic-item__pure-of-heart.md: it and its unit pass Panic tests (its Leadership lent to all in range: not in yet)
  'pure-of-heart': { flags: { pureOfHeart: true } },
  'sea-guard': { rules: ['Naval Discipline', 'Rallying Cry'] },
  // ---- named characters' own items ----
  chayal: { weapon: true, flags: { grudge: 99 } }, // natural 1s To Hit re-rolled in combat
  'the-pelt-of-charandis': { rules: ['Regeneration (5+)'], flags: { sharggu: true } }, // (+1 armour in combat: not in yet)
  'tidelords-ire': { weapon: true, flags: { glitterScales: true } } // enemies re-roll a single successful hit (once a turn)
}
