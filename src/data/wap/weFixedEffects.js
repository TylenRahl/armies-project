// Wood Elves: the Special Characters' own items (WAP Wood Elves, sources/text/wood-elves.txt; the page is the character's).
import { rule, weapon, ranged, ward, combo, manual, mr, heal, attacks, use, flag } from './effectHelpers.js'

export const WE_FIXED_EFFECTS = {
  'fixed:wood-elves:hunt-king:spear-of-huntsfather': combo(weapon({ base: 'spear', S: 'S+1', rules: ['Armour Piercing (1)', 'Multiple Wounds (D3)'] }), ranged(12, 'S+1', ['Armour Piercing (1)', 'Multiple Wounds (D3)']), flag('shot', { kind: 'bolt' })), // p.36
  'fixed:wood-elves:hunt-king:hawks-talon': ranged(30, 6, ['Multiple Shots (6)']), // p.36 (printed 30/42": the first figure)
  'fixed:wood-elves:hunt-king:cloak-of-earthmother': combo(ward(6), mr(2), heal(1, 'own-turn', 6)), // p.36: a Wound back on a 6 at the start of each of his turns (heal.js)
  'fixed:wood-elves:hunt-king:horn-of-the-wild-hunt': use({ when: 'any-turn', rules: ['Devastating Charge', 'Fear'], radius: 18 }), // p.36
  'fixed:wood-elves:forest-enchantress:the-dart-of-doom': combo(ranged(12, 3, ['Magical Attacks']), flag('oneShot'), flag('shot', { kind: 'wound', drain: true })), // p.37
  'fixed:wood-elves:forest-enchantress:the-heartstone-of-elder-forest': flag('heartstone'), // p.37
  'fixed:wood-elves:forest-enchantress:the-wand-of-wych-elm': { kind: 'flag', flag: 'rerollDispel' }, // p.37
  'fixed:wood-elves:forest-enchantress:the-berry-wine': use({ when: 'phase', heal: 'D3' }), // p.37
  'fixed:wood-elves:forest-enchantress:the-acorn-of-ages': flag('acorn'), // p.37
  'fixed:wood-elves:elder-twin-younger-twin:talon-of-dawn': combo(ranged(24, 5, ['Armour Piercing (1)', 'Flaming Attacks', 'Multiple Wounds (D6)']), { kind: 'flag', flag: 'healOnWound' } /* shooting.js */), // p.38 (24/36": the first figure)
  'fixed:wood-elves:elder-twin-younger-twin:talon-of-dusk': ranged(24, 2, ['Armour Piercing (1)', 'Multiple Shots (2D6)', 'Poisoned Attacks', 'Rapid Fire']), // p.38
  'fixed:wood-elves:bold-lord:spear-of-oakvale': combo(weapon({ rules: ['Armour Piercing (1)'] }), weapon({ base: 'spear' })), // p.39
  'fixed:wood-elves:chief-archer:runesword-of-darkwood': weapon({ rules: ['Always Strikes First', 'Armour Piercing (1)'] }), // p.40
  'fixed:wood-elves:forest-prophetess:the-rod-of-divination': { kind: 'extra-power-dice', delta: 1 }, // p.41
  'fixed:wood-elves:wild-sorceress:the-drum-of-orcskin': { kind: 'flag', flag: 'chargeSwiftstride' }, // p.41
  'fixed:wood-elves:wild-hunter-champion:the-lash-of-claws': combo(weapon({ rules: ['Always Strikes First', 'Mighty Blow (1)'] }), { kind: 'flag', flag: 'hitNoWoundLosesAttack', value: true } /* combat.js */), // p.42
  'fixed:wood-elves:wild-hunter-champion:the-cape-of-feathers': combo(ward(6), { kind: 'flag', flag: 'missileArmourPlus', value: 3 } /* Natural Armour (4+) against missiles: damage.js */), // p.42
  'fixed:wood-elves:beast-keeper:the-binding-bolas': combo(ranged(18, 1, ['Armour Piercing (1)', 'Multiple Shots (2)', 'Sniper']), flag('entangles')), // p.43
  'fixed:wood-elves:ancient-treelord:sword-of-daith': combo(weapon(), rule('Hatred'), { kind: 'flag', flag: 'rage' } /* never loses Frenzy: combat.js, as the Banner of Rage */), // p.44
  'fixed:wood-elves:forest-champion:mantle-of-leaves': { kind: 'flag', flag: 'rerollWardFailed' }, // p.45
  'fixed:wood-elves:forest-champion:war-horn-of-huntsfather': use({ when: 'any-turn', radius: 12, flags: { rerollCharge: true }, flagsText: 'friendly units within 12" may re-roll failed charge distances' }), // p.45
  'fixed:wood-elves:vine-lady:kurnotheals-wrath': combo(weapon({ rules: ['Multiple Wounds (D3)'] }), { kind: 'reroll', what: 'toHit' }, { kind: 'weapon', base: 'spear' }, { kind: 'ranged-weapon', range: 12, S: 'S', rules: ['Armour Piercing (1)', 'Quick to Fire', 'Volley Fire', 'Multiple Wounds (D3)'], flags: { rerollHit: true } } /* thrown as a javelin, WAP Rulebook p.58 */), // p.45
  'fixed:wood-elves:vine-lady:verdian-crown': { kind: 'aura', radius: 6, who: 'friend', softCover: true, only: 'Forest Spirit' } /* terrain.js terrainCover */ // p.45
}
