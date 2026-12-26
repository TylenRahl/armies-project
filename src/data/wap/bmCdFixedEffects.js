// Beastmen and Chaos Dwarfs: the Special Characters' own items (WAP Beastmen, sources/text/beastmen.txt; WAP Chaos
// Dwarfs, sources/text/chaos-dwarfs.txt; the page is the character's).
import { rule, weapon, ward, armour, stat, combo, manual, mr, reroll, castBonus, hitPenalty, TWO, GREAT, aura, flag } from './effectHelpers.js'

export const BM_FIXED_EFFECTS = {
  'fixed:beastmen:cruel-beastlord:the-impaler': combo(weapon({ rules: ['Multiple Wounds (D3)'] }), weapon({ base: 'spear' }), { kind: 'flag', flag: 'autoWoundDuplicates', value: true } /* combat.js */), // p.38
  'fixed:beastmen:cruel-beastlord:skull-of-mugrar': combo(flag('extraImpactDie'), rule('Immunity (Multiple Wounds)')), // p.38
  'fixed:beastmen:cruel-beastlord:cloak-of-the-beastlord': combo(flag('wardByStrength'), rule('Inspiring Presence (6)')), // p.38
  'fixed:beastmen:one-eyed-chieftain:scourge': combo(weapon({ rules: TWO }), { kind: 'flag', flag: 'attacksPerContact', value: 'noChallenge' } /* combat.js */), // p.39
  'fixed:beastmen:one-eyed-chieftain:the-dark-mail': combo(armour('medium'), rule('Natural Armour (4+)') /* +3, combining with the mail (WAP Rulebook p.79) */, { kind: 'flag', flag: 'mundaneWeapons' }), // p.39
  'fixed:beastmen:chaos-shaper:skull-weave': combo(rule('Terror'), hitPenalty(-1, 'combat')), // p.40
  'fixed:beastmen:chaos-shaper:bray-staff-of-chaos-shaper': flag('braySpawn'), // p.40
  'fixed:beastmen:chaos-shaper:stones-of-the-skull-cave': { kind: 'extra-dice', delta: 2 }, // p.40: two Dispel dice
  'fixed:beastmen:dark-omen-shaman:icons-of-vilification': { kind: 'aura', radius: 6, who: 'friend', rerollPrimalFury: true } /* beastmen.js primalFury */, // p.41
  'fixed:beastmen:ruin-prophet:grisly-totem': aura(12, 'enemy', { ld: -1 }), // p.42
  'fixed:beastmen:brass-bull:rune-tortured-axes': weapon({ rules: [...TWO, 'Ignores Armour Saves', 'Flaming Attacks'] }), // p.43
  'fixed:beastmen:centaur-lord:mansmasher': weapon({ rules: ['Multiple Wounds (D3)'] }), // p.44
  'fixed:beastmen:centaur-lord:skull-of-the-unicorn-lord': combo(mr(2), { kind: 'flag', flag: 'hatedBy', value: { armies: ['wood-elves'], rules: ['Forest Spirit'] } } /* combat.js */), // p.44
  'fixed:beastmen:four-horned-raider:the-stolen-crowns': flag('stolenCrowns') // p.44
}
export const CD_FIXED_EFFECTS = {
  'fixed:chaos-dwarfs:iron-high-priest:the-black-hammer-of-bullfather': combo(weapon({ S: 'S+2' }), { kind: 'flag', flag: 'slayFlammable', value: true } /* combat.js */), // p.39
  'fixed:chaos-dwarfs:iron-high-priest:stone-mantle': stat('T', 1), // p.39
  'fixed:chaos-dwarfs:ashen-sorcerer:the-graven-sceptre': combo(weapon(), { kind: 'wound-on', need: 4 }), // p.40
  'fixed:chaos-dwarfs:ashen-sorcerer:hellshard-amulet': combo(ward(5), { kind: 'flag', flag: 'hitBackOnWardFail', value: 2 } /* combat.js */), // p.40
  'fixed:chaos-dwarfs:ashen-sorcerer:daemonspite-crucible': combo(castBonus(1), { kind: 'flag', flag: 'spiteWizardKill', value: true } /* combat.js, magic.js */), // p.40
  'fixed:chaos-dwarfs:black-commander:the-obsidian-axe': weapon({ S: 'S+1', rules: ['Armour Piercing (3)'] }), // p.41
  'fixed:chaos-dwarfs:black-commander:armour-of-the-forge': combo(armour('medium'), reroll('successfulWoundsAgainst'), { kind: 'flag', flag: 'armourPerWoundLost', value: true } /* damage.js saveFor */), // p.41
  'fixed:chaos-dwarfs:black-commander:chaos-runeshield': combo(armour('shield'), ward(6), mr(2)), // p.41
  'fixed:chaos-dwarfs:bull-executioner:darktide-axe': combo(weapon(GREAT), flag('multiWoundOn6', 2)), // p.42
  'fixed:chaos-dwarfs:bull-executioner:the-mask-of-the-executioner': { kind: 'flag', flag: 'magicStartUnitD6', value: 6 } /* phaseItems.js: 3-5 D3, 6 D6 Wounds */, // p.42
  'fixed:chaos-dwarfs:goblin-overseer:blade-of-malice': combo(weapon({ rules: ['Armour Piercing (2)'] }), rule('Hatred')) // p.43
}
