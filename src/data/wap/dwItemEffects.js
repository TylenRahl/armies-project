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
  'ever-burning-helmet-of-grungni': combo(armour('light'), manual('All close combat attacks against the wearer must re-roll To Hit.')),
  'runic-bracers-of-skavor': combo(armour('light'), rule('Regeneration (5+)')),
  'helmet-of-the-anvil': combo(armour('light'), manual('Armour save cannot be worse than 6+.')),
  'golden-bands-of-grimnir': combo(stat('W', 1), { kind: 'magic-resistance', value: 3 }),
  'focal-lens-of-morgrim': { kind: 'hit-bonus', delta: 1, phase: 'shooting', scope: 'with-unit' },
  'runic-tablet-of-thungni': rule('Armour Piercing (1)', 'with-unit'),
  'banner-of-lost-holds': { kind: 'reroll', what: 'toWound', scope: 'unit' },
  // Runes (pp.6-11) are tiered and stack: they are handled by src/rules/runicItems.js, not here.

  // ---- the Special Characters' own items (WAP Dwarfs; the page is the character's). Runes read from the rune table. ----
  'fixed:dwarfs:thorgrim-grudgebearer:the-axe-of-grimnir': combo(weapon(), runes(['Master Rune of Skalf Blackhammer'], ['Master Rune of Alaric the Mad']), { kind: 'conditional', when: { vsTags: ['monsters'] }, parts: [{ kind: 'weapon', rules: ['Multiple Wounds (D6)'] }], text: 'Multiple Wounds (D6) against Monsters.' } /* itemConditions.js */), // p.40
  'fixed:dwarfs:thorgrim-grudgebearer:the-armour-of-skaldour': combo(armour('heavy'), ward(4), runes(['Rune of Preservation'], ['Rune of Stone'])), // p.40 (the Master Rune of Skaldour: Magical Ward (4+))
  'fixed:dwarfs:thorgrim-grudgebearer:the-dragon-crown-of-karaz': runes(['Master Rune of Kingship']), // p.40
  'fixed:dwarfs:thorgrim-grudgebearer:the-great-book-of-grudges': rule('Hatred', 'with-unit'), // p.40
  'fixed:dwarfs:alrik-ranulfsson:axe-of-retribution': combo(weapon(GREAT), runes(['Grudge Rune']), flag('breakWeaponOnHit', 2)), // p.41
  'fixed:dwarfs:alrik-ranulfsson:hrappi-klad': combo(armour('heavy'), runes(['Rune of Shielding'])), // p.41
  'fixed:dwarfs:alrik-ranulfsson:kurgazs-shield': runes(['Rune of Warding', 2]), // p.41
  'fixed:dwarfs:alrik-ranulfsson:helm-of-eagles': use({ when: 'turn', do: 'reveal', reusable: true }), // p.41
  'fixed:dwarfs:alrik-ranulfsson:karak-hirns-book-of-grudges': rule('Hold Your Ground (12)'), // p.41
  'fixed:dwarfs:kazador-thunderhorn:the-hammer-of-karak-azul': combo(weapon(), runes(['Master Rune of Death'], ['Rune of Cleaving', 2])), // p.42
  'fixed:dwarfs:kazador-thunderhorn:the-armour-of-the-king-of-karak-azul': combo(armour('medium'), runes(['Rune of Fortitude'], ['Rune of Resistance'])), // p.42
  'fixed:dwarfs:kazador-thunderhorn:the-thunderhorn': { kind: 'activate', when: 'enemy-turn', chargeTest: 24 } /* commandItems.js, charge.js declareCharge */, // p.42
  'fixed:dwarfs:belegar-ironhammer:the-hammer-of-angrund': combo(weapon(), runes(['Master Rune of Swiftness']), { kind: 'wound-bonus', delta: 1 }), // p.42
  'fixed:dwarfs:belegar-ironhammer:shield-of-defiance': combo(armour('shield'), runes(['Rune of Warding', 3], ['Rune of Preservation'])), // p.42
  'fixed:dwarfs:thorek-ironbrow:klad-brakak': combo(weapon({ rules: ['Ignores Armour Saves'] }), { kind: 'flag', flag: 'breakArmourOnWound', value: true } /* combat.js */), // p.43
  'fixed:dwarfs:thorek-ironbrow:thoreks-rune-armour': combo(armour('heavy'), runes(['Master Rune of Gromril'])), // p.43
  'fixed:dwarfs:grombrindal:rune-axe-of-grimnir': combo(weapon({ S: 'S+2' }), reroll('toHit'), reroll('toWound'), { kind: 'flag', flag: 'rerollSavedArmour' }), // p.44
  'fixed:dwarfs:grombrindal:armour-of-glimril-scales': combo(armour('heavy', { fixed: 2 }), ward(4)), // p.44: a 2+ armour save
  'fixed:dwarfs:grombrindal:rune-cloak-of-valaya': { kind: 'magic-resistance', value: 3 }, // p.44
  'fixed:dwarfs:grombrindal:rune-helm-of-zhufbar': { kind: 'aura', radius: 12, who: 'friend', autoRally: true, onlyArmy: 'dwarfs' } /* strategy.js rallyOne */, // p.44
  'fixed:dwarfs:ungrim-ironfist:axe-of-dargo': combo(weapon(GREAT), runes(['Master Rune of Smiting'])), // p.45
  'fixed:dwarfs:ungrim-ironfist:the-slayer-crown': runes(['Rune of Fortitude'], ['Rune of Stone']), // p.45
  'fixed:dwarfs:ungrim-ironfist:dragon-cloak-of-fyrskar': runes(['Rune of Warding', 3], ['Rune of the Furnace']), // p.45
  'fixed:dwarfs:garagrim-ironfist:axes-of-kadrin': combo(weapon({ rules: TWO }), runes(['Master Rune of Skalf Blackhammer'], ['Grudge Rune']), flag('chargeContactHits')), // p.45
  'fixed:dwarfs:josef-bugman:ol-trustworthy': combo(weapon(), runes(['Rune of Cleaving', 2], ['Rune of Fury'])), // p.46
  'fixed:dwarfs:josef-bugman:bugmans-tankard': { kind: 'heal', amount: 1, each: 'own-turn' }, // p.46: at the start of a friendly turn, 1 Wound back (Josef here; heal.js)
  'fixed:dwarfs:burlok-damminson:furnace-hammer': combo(weapon(), runes(['Master Rune of Swiftness'], ['Rune of Fire'])), // p.47
  'fixed:dwarfs:burlok-damminson:burloks-armour': combo(armour('medium'), runes(['Rune of Warding'])) // p.47
}
