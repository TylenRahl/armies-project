// The Wood Elf Realms' magic items, Forest Spites and named characters' items (magic-item__*.md), in the terms of
// items.js EFFECTS. No imports.
export const WOOD_EFFECTS = {
  'spear-of-twilight': { weapon: true, flags: { woundOn: 3 } }, // magic-item__spear-of-twilight.md: 3+ always wounds
  // magic-item__forgefathers-wrath.md (shot as an ordinary bow: its once-a-game bolt-thrower shot is not in the game yet)
  'forgefathers-wrath': { ranged: true },
  'blades-of-trickster': { weapon: true, flags: { rerollWound: true } }, // magic-item__blades-of-trickster.md
  'daiths-reaper': { weapon: true, flags: { daith: true } }, // successful armour saves re-rolled (combat.js)
  // magic-item__bow-of-elderwood.md: counts as an Wood Elf longbow (its shots equal to Attacks are not in the game yet)
  'bow-of-elderwood': { ranged: true },
  'blades-of-endless-flame': { weapon: true },
  // magic-item__asyendis-bane.md: counts as an Wood Elf longbow (its single re-roll is not in the game yet)
  'asyendis-bane': { ranged: true },
  // magic-item__helm-of-the-hunt.md: worn with other armour, +1; +1 WS and Attacks in a turn it charged (combat.js)
  'helm-of-the-hunt': { armour: { bonus: 1 }, flags: { helmHunt: true } },
  'mantle-of-rebirth': { armour: { base: 6 }, rules: ['Regeneration (5+)'] }, // light armour, Regeneration (5+)
  // magic-item__railarians-mantle.md: light armour; a 4+ Ward within 6" of a wood (woodelves.js woodWards)
  'railarians-mantle': { armour: { base: 6 }, flags: { railarian: true } },
  // magic-item__cloak-of-tumbling-leaves.md: regular or heavy infantry; light armour, Fly (10), Swiftstride; no joining
  'cloak-of-tumbling-leaves': { armour: { base: 6 }, rules: ['Fly (10)', 'Swiftstride'], flags: { noJoin: true }, only: { troop: /Regular Infantry|Heavy Infantry/ } },
  'glamourweave': { flags: { glamourweave: true } }, // a Leadership test to hit its wearer in combat (combat.js)
  'forest-enchantresss-favour': { rules: ['Magic Resistance (-2)'] }, // magic-item__forest-enchantresss-favour.md
  'hunt-kings-favour': { flags: { coin: 'both' } }, // single use: failed To Hit and To Wound re-rolled in combat (combat.js)
  'banner-of-the-wildwood': { flags: { wildwood: true } }, // Fear, or Terror (units.js rulesOf)
  'banner-of-the-hunter-king': { bannerRules: ['Vanguard'] }, // magic-item__banner-of-the-hunter-king.md
  // magic-item__standard-of-mornings-chill.md: Swirling Mists as a Bound spell, Power Level 2
  'standard-of-mornings-chill': { bound: { spell: 'swirling-mists', power: 2 } },
  'banner-of-springtide': { bannerRules: ['Quick Shot'] }, // magic-item__banner-of-springtide.md
  'banner-of-the-eternal-queen': { flags: { eternalQueen: true } }, // +1 combat result within 6" of a wood (combat.js)
  'banner-of-midsummers-eve': { bannerRules: ['Ignores Cover'] }, // magic-item__banner-of-midsummers-eve.md
  'wraithstone': { flags: { wraithstone: true } }, // enemies within 6" -1 Leadership (leadership.js)
  // magic-item__crown-of-antlers.md: Armour Bane (1) and Impact Hits (D3), the Impact Hits AP -2 (combat.js)
  'crown-of-antlers': { rules: ['Armour Bane (1)', 'Impact Hits (D3)'], flags: { crownAntlers: true } },
  // magic-item__moonstone-of-the-hidden-ways.md: single use, Forest Walker as a Bound spell, Power Level 3
  'moonstone-of-the-hidden-ways': { bound: { spell: 'forest-walker', power: 3, singleUse: true } },
  'oaken-stave': { flags: { oakenStave: true } }, // near a wood, +3" Dispel range and an extra die (magic.js)
  'orb-of-midsummer': { flags: { rerollCast: true } }, // magic-item__orb-of-midsummer.md: once a turn
  'wand-of-wych-elm': { flags: { wychElm: true } }, // near a wood, once a turn a failed Casting roll (magic.js)
  'sigil-of-the-mage-queen': { flags: { sigil: true } }, // single use, +2 to a Casting roll (magic.js)
  'heartwood-pendant': { flags: { heartwood: true } }, // + the Lore of the Wilds (roster.js loresFor)
  // ---- Forest Spites (magic-items__forest-spites.md: not magic items; each once per army) ----
  'a-blight-of-terrors': { rules: ['Terror'] }, // and any unit it has joined (units.js rulesOf)
  'a-befuddlement-of-mischiefs': { flags: { mischiefs: true } }, // -1 WS and I to a unit in contact (combat.js)
  'a-murder-of-spites': { flags: { murder: true } }, // D3 S2 AP -1 hits when its combat is chosen (woodelves.js)
  'a-lamentation-of-despairs': { flags: { lamentation: true } }, // -1 Ld for Fear, Panic, Terror within 6"
  'an-annoyance-of-netlings': { flags: { netlings: true } }, // its challenge opponent -1 To Hit (combat.js)
  'a-resplendence-of-luminescents': { rules: ['Magical Attacks'] }, // and any unit it has joined (units.js rulesOf)
  // ---- named characters' own items ----
  'cloak-of-earthmother': { flags: { cloakOfIsha: true } }, // a 5+ Ward; 5+ a Wound back each Start of Turn (woodelves.js)
  'hawks-talon': { ranged: true }, // magic-item__hawks-talon.md
  'horn-of-the-wild-hunt': { flags: { horn: true } }, // once a game, Frenzy in Hunt King's Command range (woodelves.js)
  // magic-item__the-spear-of-huntsfather.md: two profiles, shot (as an ordinary missile weapon here: its bolt-thrower shot
  // with Through & Through is not in the game yet) and in combat (items.js itemWeapon takes each for its use)
  'the-spear-of-huntsfather': { weapon: true, ranged: true },
  'spear-of-oakvale': { weapon: true } // magic-item__spear-of-oakvale.md
}
