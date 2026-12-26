import { use, flag } from './effectHelpers.js'
// Dwarf magic items the parser left manual, given structured effects (WAP Dwarfs pp.4-11; page is the item's own `page`).
// Only the wording the engine can act on is structured; anything depending on rune stacking, war machines,
// target types or special tests stays manual.
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const combo = (...parts) => ({ kind: 'combo', parts })
const manual = text => ({ kind: 'manual', text })
const weapon = (o = {}) => ({ kind: 'weapon', ...o })
const runes = (...list) => ({ kind: 'runes', list }) // the runes an item is inscribed with (itemEffects.js partsOf: the rune table)
const reroll = what => ({ kind: 'reroll', what })
const GREAT = { S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'] }
const TWO = ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands']
export const DW_ITEM_EFFECTS = {
  // p.4
  'ever-burning-helmet-of-minefather': combo(armour('light'), manual('All close combat attacks against the wearer must re-roll To Hit.')),
  'runic-bracers-of-the-scout': combo(armour('light'), rule('Regeneration (5+)')),
  'helmet-of-the-anvil': combo(armour('light'), manual('Armour save cannot be worse than 6+.')),
  'golden-bands-of-warfather': combo(stat('W', 1), { kind: 'magic-resistance', value: 3 }),
  'focal-lens-of-the-engineer': { kind: 'hit-bonus', delta: 1, phase: 'shooting', scope: 'with-unit' },
  'runic-tablet-of-runefather': rule('Armour Piercing (1)', 'with-unit'),
  'banner-of-lost-holds': { kind: 'reroll', what: 'toWound', scope: 'unit' },
  // Runes (pp.6-11) are tiered and stack: they are handled by src/rules/runicItems.js, not here.

  // ---- the Special Characters' own items (WAP Dwarfs; the page is the character's). Runes read from the rune table. ----
  'fixed:dwarfs:high-king:the-axe-of-warfather': combo(weapon(), runes(['Master Rune of Black Hammer'], ['Master Rune of the Mad Smith']), { kind: 'conditional', when: { vsTags: ['monsters'] }, parts: [{ kind: 'weapon', rules: ['Multiple Wounds (D6)'] }], text: 'Multiple Wounds (D6) against Monsters.' } /* itemConditions.js */), // p.40
  'fixed:dwarfs:high-king:the-armour-of-skaldour': combo(armour('heavy'), ward(4), runes(['Rune of Preservation'], ['Rune of Stone'])), // p.40 (the Master Rune of Skaldour: Magical Ward (4+))
  'fixed:dwarfs:high-king:the-dragon-crown-of-great-hold': runes(['Master Rune of Kingship']), // p.40
  'fixed:dwarfs:high-king:the-great-book-of-grudges': rule('Hatred', 'with-unit'), // p.40
  'fixed:dwarfs:slayer-prince:axe-of-retribution': combo(weapon(GREAT), runes(['Grudge Rune']), flag('breakWeaponOnHit', 2)), // p.41
  'fixed:dwarfs:slayer-prince:hrappi-klad': combo(armour('heavy'), runes(['Rune of Shielding'])), // p.41
  'fixed:dwarfs:slayer-prince:kurgazs-shield': runes(['Rune of Warding', 2]), // p.41
  'fixed:dwarfs:slayer-prince:helm-of-eagles': use({ when: 'turn', do: 'reveal', reusable: true }), // p.41
  'fixed:dwarfs:slayer-prince:hold-hirns-book-of-grudges': rule('Hold Your Ground (12)'), // p.41
  'fixed:dwarfs:horn-lord:the-hammer-of-hold-iron-hold': combo(weapon(), runes(['Master Rune of Death'], ['Rune of Cleaving', 2])), // p.42
  'fixed:dwarfs:horn-lord:the-armour-of-the-king-of-hold-iron-hold': combo(armour('medium'), runes(['Rune of Fortitude'], ['Rune of Resistance'])), // p.42
  'fixed:dwarfs:horn-lord:the-thunderhorn': { kind: 'activate', when: 'enemy-turn', chargeTest: 24 } /* commandItems.js, charge.js declareCharge */, // p.42
  'fixed:dwarfs:exiled-king:the-hammer-of-lost-clan': combo(weapon(), runes(['Master Rune of Swiftness']), { kind: 'wound-bonus', delta: 1 }), // p.42
  'fixed:dwarfs:exiled-king:shield-of-defiance': combo(armour('shield'), runes(['Rune of Warding', 3], ['Rune of Preservation'])), // p.42
  'fixed:dwarfs:master-runesmith:klad-brakak': combo(weapon({ rules: ['Ignores Armour Saves'] }), { kind: 'flag', flag: 'breakArmourOnWound', value: true } /* combat.js */), // p.43
  'fixed:dwarfs:master-runesmith:master-runesmiths-rune-armour': combo(armour('heavy'), runes(['Master Rune of Starmetal'])), // p.43
  'fixed:dwarfs:white-elder:rune-axe-of-warfather': combo(weapon({ S: 'S+2' }), reroll('toHit'), reroll('toWound'), { kind: 'flag', flag: 'rerollSavedArmour' }), // p.44
  'fixed:dwarfs:white-elder:armour-of-glimril-scales': combo(armour('heavy', { fixed: 2 }), ward(4)), // p.44: a 2+ armour save
  'fixed:dwarfs:white-elder:rune-cloak-of-hearthmother': { kind: 'magic-resistance', value: 3 }, // p.44
  'fixed:dwarfs:white-elder:rune-helm-of-water-hold': { kind: 'aura', radius: 12, who: 'friend', autoRally: true, onlyArmy: 'dwarfs' } /* strategy.js rallyOne */, // p.44
  'fixed:dwarfs:slayer-king:axe-of-dargo': combo(weapon(GREAT), runes(['Master Rune of Smiting'])), // p.45
  'fixed:dwarfs:slayer-king:the-slayer-crown': runes(['Rune of Fortitude'], ['Rune of Stone']), // p.45
  'fixed:dwarfs:slayer-king:dragon-cloak-of-fyrskar': runes(['Rune of Warding', 3], ['Rune of the Furnace']), // p.45
  'fixed:dwarfs:slayer-heir:axes-of-slayer-hold': combo(weapon({ rules: TWO }), runes(['Master Rune of Black Hammer'], ['Grudge Rune']), flag('chargeContactHits')), // p.45
  'fixed:dwarfs:master-brewer:ol-trustworthy': combo(weapon(), runes(['Rune of Cleaving', 2], ['Rune of Fury'])), // p.46
  'fixed:dwarfs:master-brewer:master-brewers-tankard': { kind: 'heal', amount: 1, each: 'own-turn' }, // p.46: at the start of a friendly turn, 1 Wound back (Josef here; heal.js)
  'fixed:dwarfs:guild-engineer:furnace-hammer': combo(weapon(), runes(['Master Rune of Swiftness'], ['Rune of Fire'])), // p.47
  'fixed:dwarfs:guild-engineer:guild-engineers-armour': combo(armour('medium'), runes(['Rune of Warding'])) // p.47
}
