// Daemons of Chaos: the Special Characters' own items (WAP Daemons of Chaos, sources/text/daemons-of-chaos.txt; the
// page is the character's). The army's gifts and bought items are in dcItemEffects.js.
import { rule, weapon, ranged, armour, combo, manual, mr, flag, when, TWO, GREAT, bound } from './effectHelpers.js'

export const DC_FIXED_EFFECTS = {
  'fixed:daemons-of-chaos:belakor:the-blade-of-shadows': weapon({ rules: ['Ignores Armour Saves'] }), // p.51
  'fixed:daemons-of-chaos:skarbrand:slaughter-and-carnage': weapon({ rules: [...TWO, 'Ignores Armour Saves'] }), // p.52
  'fixed:daemons-of-chaos:mazarall-the-butcher:harrow-meat': combo(weapon(), manual('At the end of each round of close combat, a D6 for each model it slew: each 6 is +1 Attack for the rest of the game.')), // p.52
  'fixed:daemons-of-chaos:mazarall-the-butcher:the-ancyte-shield': combo(armour('shield'), mr(3), ranged(12, 4, ['Multiple Shots (D6)'])), // p.52
  'fixed:daemons-of-chaos:uzhul-the-skulltaker:the-slayer-sword': combo(weapon({ rules: ['Flaming Attacks', 'Killing Blow'] }), { kind: 'flag', flag: 'challengeRules', value: ['Heroic Killing Blow'] } /* combat.js */), // p.53
  'fixed:daemons-of-chaos:uzhul-the-skulltaker:cloak-of-skulls': combo(rule('Natural Armour (3+)'), mr(1)), // p.53
  'fixed:daemons-of-chaos:karanak:brass-collar-of-bloody-vengeance': { kind: 'flag', flag: 'miscastHit', value: 10 } /* magic.js miscast */, // p.54
  'fixed:daemons-of-chaos:kugath-plaguefather:necrotic-missiles': combo(ranged(36, 5, ['Cumbersome', 'Ignores Armour Saves']), flag('shot', { kind: 'stone', min: 12, misfire: 'nothing' })), // p.56
  'fixed:daemons-of-chaos:rotigus:gnarlrod-of-nurgle': bound('item-gnarlrod-of-nurgle', 9), // p.57
  'fixed:daemons-of-chaos:nkari:witstealer-sword': combo(weapon(), { kind: 'flag', flag: 'woundTest', value: { stat: 'I', per: 'model', extra: 1, ias: true } } /* combat.js */), // p.59
  'fixed:daemons-of-chaos:shalaxi-helbane:soulpiercer': combo(weapon(), weapon({ base: 'spear' }), { kind: 'flag', flag: 'challengeRules', value: ['Heroic Killing Blow'] }), // p.59
  'fixed:daemons-of-chaos:shalaxi-helbane:shining-aegis': combo(armour('shield'), mr(1)), // p.59
  'fixed:daemons-of-chaos:shalaxi-helbane:cloak-of-constriction': manual('Models striking her in close combat pass a Strength test or lose 1 Attack.'), // p.59
  'fixed:daemons-of-chaos:azazel:daemonblade': weapon({ rules: ['Ignores Armour Saves'] }), // p.60
  'fixed:daemons-of-chaos:syllesske:axe-of-dominion': combo(weapon({ ...GREAT, rules: [...GREAT.rules, 'Ignores Armour Saves'] }), flag('autoWound')), // p.61: all its attacks wound automatically (combat.js)
  'fixed:daemons-of-chaos:syllesske:scourging-whip': { kind: 'flag', flag: 'contactAttacksMinus' } /* combat.js */, // p.61
  'fixed:daemons-of-chaos:dexcessa:sceptre-of-slaanesh': flag('rerollInstability'), // p.62
  'fixed:daemons-of-chaos:synessa:staff-of-slaanesh': { kind: 'bound-spell', spell: 'item-staff-of-slaanesh', power: 10 }, // p.62
  'fixed:daemons-of-chaos:kairos-fateweaver:staff-of-tomorrow': flag('rerollOne', 'turn'), // p.64
  'fixed:daemons-of-chaos:the-blue-scribes:scrolls-of-sorcery': bound('item-scrolls-of-sorcery', 3), // p.66
  'fixed:daemons-of-chaos:shalaxi-helbane:cloak-of-constriction': { kind: 'flag', flag: 'strikerStrengthTest', value: true } /* combat.js */, // p.59
  'fixed:daemons-of-chaos:mazarall-the-butcher:harrow-meat': combo(weapon(), { kind: 'flag', flag: 'harrowMeat', value: true } /* combat.js */), // p.52
}
