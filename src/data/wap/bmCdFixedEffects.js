// Beastmen and Chaos Dwarfs: the Special Characters' own items (WAP Beastmen, sources/text/beastmen.txt; WAP Chaos
// Dwarfs, sources/text/chaos-dwarfs.txt; the page is the character's).
import { rule, weapon, ward, armour, stat, combo, manual, mr, reroll, castBonus, hitPenalty, TWO, GREAT, aura, flag } from './effectHelpers.js'

export const BM_FIXED_EFFECTS = {
  'fixed:beastmen:gorthor-the-cruel:the-impaler': combo(weapon({ rules: ['Multiple Wounds (D3)'] }), weapon({ base: 'spear' }), { kind: 'flag', flag: 'autoWoundDuplicates', value: true } /* combat.js */), // p.38
  'fixed:beastmen:gorthor-the-cruel:skull-of-mugrar': combo(flag('extraImpactDie'), rule('Immunity (Multiple Wounds)')), // p.38
  'fixed:beastmen:gorthor-the-cruel:cloak-of-the-beastlord': combo(flag('wardByStrength'), rule('Inspiring Presence (6)')), // p.38
  'fixed:beastmen:khazrak-one-eye:scourge': combo(weapon({ rules: TWO }), { kind: 'flag', flag: 'attacksPerContact', value: 'noChallenge' } /* combat.js */), // p.39
  'fixed:beastmen:khazrak-one-eye:the-dark-mail': combo(armour('medium'), rule('Natural Armour (4+)') /* +3, combining with the mail (WAP Rulebook p.79) */, { kind: 'flag', flag: 'mundaneWeapons' }), // p.39
  'fixed:beastmen:morghur-the-shadowgave:skull-weave': combo(rule('Terror'), hitPenalty(-1, 'combat')), // p.40
  'fixed:beastmen:morghur-the-shadowgave:bray-staff-of-morghur': flag('braySpawn'), // p.40
  'fixed:beastmen:morghur-the-shadowgave:stones-of-the-skull-cave': { kind: 'extra-dice', delta: 2 }, // p.40: two Dispel dice
  'fixed:beastmen:malagor-the-dark-omen:icons-of-vilification': { kind: 'aura', radius: 6, who: 'friend', rerollPrimalFury: true } /* beastmen.js primalFury */, // p.41
  'fixed:beastmen:kralmaw:grisly-totem': aura(12, 'enemy', { ld: -1 }), // p.42
  'fixed:beastmen:taurox-the-brass-bull:rune-tortured-axes': weapon({ rules: [...TWO, 'Ignores Armour Saves', 'Flaming Attacks'] }), // p.43
  'fixed:beastmen:ghorros-warhoof:mansmasher': weapon({ rules: ['Multiple Wounds (D3)'] }), // p.44
  'fixed:beastmen:ghorros-warhoof:skull-of-the-unicorn-lord': combo(mr(2), { kind: 'flag', flag: 'hatedBy', value: { armies: ['wood-elves'], rules: ['Forest Spirit'] } } /* combat.js */), // p.44
  'fixed:beastmen:ungrol-four-horn:the-stolen-crowns': flag('stolenCrowns') // p.44
}
export const CD_FIXED_EFFECTS = {
  'fixed:chaos-dwarfs:astragoth-ironhand:the-black-hammer-of-hashut': combo(weapon({ S: 'S+2' }), { kind: 'flag', flag: 'slayFlammable', value: true } /* combat.js */), // p.39
  'fixed:chaos-dwarfs:astragoth-ironhand:stone-mantle': stat('T', 1), // p.39
  'fixed:chaos-dwarfs:drazhoath-the-ashen:the-graven-sceptre': combo(weapon(), { kind: 'wound-on', need: 4 }), // p.40
  'fixed:chaos-dwarfs:drazhoath-the-ashen:hellshard-amulet': combo(ward(5), { kind: 'flag', flag: 'hitBackOnWardFail', value: 2 } /* combat.js */), // p.40
  'fixed:chaos-dwarfs:drazhoath-the-ashen:daemonspite-crucible': combo(castBonus(1), { kind: 'flag', flag: 'spiteWizardKill', value: true } /* combat.js, magic.js */), // p.40
  'fixed:chaos-dwarfs:zhatan-the-black:the-obsidian-axe': weapon({ S: 'S+1', rules: ['Armour Piercing (3)'] }), // p.41
  'fixed:chaos-dwarfs:zhatan-the-black:armour-of-gazrakh': combo(armour('medium'), reroll('successfulWoundsAgainst'), { kind: 'flag', flag: 'armourPerWoundLost', value: true } /* damage.js saveFor */), // p.41
  'fixed:chaos-dwarfs:zhatan-the-black:chaos-runeshield': combo(armour('shield'), ward(6), mr(2)), // p.41
  'fixed:chaos-dwarfs:shartor-the-executioner:darktide-axe': combo(weapon(GREAT), flag('multiWoundOn6', 2)), // p.42
  'fixed:chaos-dwarfs:shartor-the-executioner:the-mask-of-the-executioner': { kind: 'flag', flag: 'magicStartUnitD6', value: 6 } /* phaseItems.js: 3-5 D3, 6 D6 Wounds */, // p.42
  'fixed:chaos-dwarfs:gorduz-backstabber:blade-of-malice': combo(weapon({ rules: ['Armour Piercing (2)'] }), rule('Hatred')) // p.43
}
