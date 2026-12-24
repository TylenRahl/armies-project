// Wood Elves: the Special Characters' own items (WAP Wood Elves, sources/text/wood-elves.txt; the page is the character's).
import { rule, weapon, ranged, ward, combo, manual, mr, heal, attacks, use, flag } from './effectHelpers.js'

export const WE_FIXED_EFFECTS = {
  'fixed:wood-elves:orion:spear-of-kurnous': combo(weapon({ base: 'spear', S: 'S+1', rules: ['Armour Piercing (1)', 'Multiple Wounds (D3)'] }), ranged(12, 'S+1', ['Armour Piercing (1)', 'Multiple Wounds (D3)']), flag('shot', { kind: 'bolt' })), // p.36
  'fixed:wood-elves:orion:hawks-talon': ranged(30, 6, ['Multiple Shots (6)']), // p.36 (printed 30/42": the first figure)
  'fixed:wood-elves:orion:cloak-of-isha': combo(ward(6), mr(2), heal(1, 'own-turn', 6)), // p.36: a Wound back on a 6 at the start of each of his turns (heal.js)
  'fixed:wood-elves:orion:horn-of-the-wild-hunt': use({ when: 'any-turn', rules: ['Devastating Charge', 'Fear'], radius: 18 }), // p.36
  'fixed:wood-elves:ariel:the-dart-of-doom': combo(ranged(12, 3, ['Magical Attacks']), flag('oneShot'), flag('shot', { kind: 'wound', drain: true })), // p.37
  'fixed:wood-elves:ariel:the-heartstone-of-athel-loren': flag('heartstone'), // p.37
  'fixed:wood-elves:ariel:the-wand-of-wych-elm': { kind: 'flag', flag: 'rerollDispel' }, // p.37
  'fixed:wood-elves:ariel:the-berry-wine': use({ when: 'phase', heal: 'D3' }), // p.37
  'fixed:wood-elves:ariel:the-acorn-of-ages': flag('acorn'), // p.37
  'fixed:wood-elves:naestra-arahan:talon-of-dawn': combo(ranged(24, 5, ['Armour Piercing (1)', 'Flaming Attacks', 'Multiple Wounds (D6)']), { kind: 'flag', flag: 'healOnWound' } /* shooting.js */), // p.38 (24/36": the first figure)
  'fixed:wood-elves:naestra-arahan:talon-of-dusk': ranged(24, 2, ['Armour Piercing (1)', 'Multiple Shots (2D6)', 'Poisoned Attacks', 'Rapid Fire']), // p.38
  'fixed:wood-elves:araloth-the-bold:spear-of-talsyn': combo(weapon({ rules: ['Armour Piercing (1)'] }), weapon({ base: 'spear' })), // p.39
  'fixed:wood-elves:scarloc:runesword-of-darkwood': weapon({ rules: ['Always Strikes First', 'Armour Piercing (1)'] }), // p.40
  'fixed:wood-elves:naieth-the-prophetess:the-rod-of-divination': { kind: 'extra-power-dice', delta: 1 }, // p.41
  'fixed:wood-elves:wychwethyl:the-drum-of-orcskin': { kind: 'flag', flag: 'chargeSwiftstride' }, // p.41
  'fixed:wood-elves:skaw:the-lash-of-claws': combo(weapon({ rules: ['Always Strikes First', 'Mighty Blow (1)'] }), { kind: 'flag', flag: 'hitNoWoundLosesAttack', value: true } /* combat.js */), // p.42
  'fixed:wood-elves:skaw:the-cape-of-feathers': combo(ward(6), { kind: 'flag', flag: 'missileArmourPlus', value: 3 } /* Natural Armour (4+) against missiles: damage.js */), // p.42
  'fixed:wood-elves:gruarth:the-binding-bolas': combo(ranged(18, 1, ['Armour Piercing (1)', 'Multiple Shots (2)', 'Sniper']), flag('entangles')), // p.43
  'fixed:wood-elves:durthu-oakheart:sword-of-daith': combo(weapon(), rule('Hatred'), { kind: 'flag', flag: 'rage' } /* never loses Frenzy: combat.js, as the Banner of Rage */), // p.44
  'fixed:wood-elves:belthanos:mantle-of-leaves': { kind: 'flag', flag: 'rerollWardFailed' }, // p.45
  'fixed:wood-elves:belthanos:war-horn-of-kurnous': use({ when: 'any-turn', radius: 12, flags: { rerollCharge: true }, flagsText: 'friendly units within 12" may re-roll failed charge distances' }), // p.45
  'fixed:wood-elves:the-lady-of-vines:kurnotheals-wrath': combo(weapon({ rules: ['Multiple Wounds (D3)'] }), { kind: 'reroll', what: 'toHit' }, { kind: 'weapon', base: 'spear' }, { kind: 'ranged-weapon', range: 12, S: 'S', rules: ['Armour Piercing (1)', 'Quick to Fire', 'Volley Fire', 'Multiple Wounds (D3)'], flags: { rerollHit: true } } /* thrown as a javelin, WAP Rulebook p.58 */), // p.45
  'fixed:wood-elves:the-lady-of-vines:verdian-crown': { kind: 'aura', radius: 6, who: 'friend', softCover: true, only: 'Forest Spirit' } /* terrain.js terrainCover */ // p.45
}
