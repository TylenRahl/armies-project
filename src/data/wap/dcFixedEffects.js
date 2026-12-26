// Chaos Daemons: the Special Characters' own items (WAP Chaos Daemons, sources/text/chaos-daemons.txt; the
// page is the character's). The army's gifts and bought items are in dcItemEffects.js.
import { rule, weapon, ranged, armour, combo, manual, mr, flag, when, TWO, GREAT, bound } from './effectHelpers.js'

export const DC_FIXED_EFFECTS = {
  'fixed:chaos-daemons:first-daemon-prince:the-blade-of-shadows': weapon({ rules: ['Ignores Armour Saves'] }), // p.51
  'fixed:chaos-daemons:exiled-wrath-daemon:slaughter-and-carnage': weapon({ rules: [...TWO, 'Ignores Armour Saves'] }), // p.52
  'fixed:chaos-daemons:butcher-daemon:harrow-meat': combo(weapon(), manual('At the end of each round of close combat, a D6 for each model it slew: each 6 is +1 Attack for the rest of the game.')), // p.52
  'fixed:chaos-daemons:butcher-daemon:the-ancyte-shield': combo(armour('shield'), mr(3), ranged(12, 4, ['Multiple Shots (D6)'])), // p.52
  'fixed:chaos-daemons:skulltaker:the-slayer-sword': combo(weapon({ rules: ['Flaming Attacks', 'Killing Blow'] }), { kind: 'flag', flag: 'challengeRules', value: ['Heroic Killing Blow'] } /* combat.js */), // p.53
  'fixed:chaos-daemons:skulltaker:cloak-of-skulls': combo(rule('Natural Armour (3+)'), mr(1)), // p.53
  'fixed:chaos-daemons:three-headed-hound:brass-collar-of-bloody-vengeance': { kind: 'flag', flag: 'miscastHit', value: 10 } /* magic.js miscast */, // p.54
  'fixed:chaos-daemons:plague-father:necrotic-missiles': combo(ranged(36, 5, ['Cumbersome', 'Ignores Armour Saves']), flag('shot', { kind: 'stone', min: 12, misfire: 'nothing' })), // p.56
  'fixed:chaos-daemons:rain-father:gnarlrod-of-plague': bound('item-gnarlrod-of-plague', 9), // p.57
  'fixed:chaos-daemons:arch-tempter:witstealer-sword': combo(weapon(), { kind: 'flag', flag: 'woundTest', value: { stat: 'I', per: 'model', extra: 1, ias: true } } /* combat.js */), // p.59
  'fixed:chaos-daemons:daemon-duellist:soulpiercer': combo(weapon(), weapon({ base: 'spear' }), { kind: 'flag', flag: 'challengeRules', value: ['Heroic Killing Blow'] }), // p.59
  'fixed:chaos-daemons:daemon-duellist:shining-aegis': combo(armour('shield'), mr(1)), // p.59
  'fixed:chaos-daemons:daemon-duellist:cloak-of-constriction': manual('Models striking her in close combat pass a Strength test or lose 1 Attack.'), // p.59
  'fixed:chaos-daemons:winged-prince:daemonblade': weapon({ rules: ['Ignores Armour Saves'] }), // p.60
  'fixed:chaos-daemons:tempter-twins:axe-of-dominion': combo(weapon({ ...GREAT, rules: [...GREAT.rules, 'Ignores Armour Saves'] }), flag('autoWound')), // p.61: all its attacks wound automatically (combat.js)
  'fixed:chaos-daemons:tempter-twins:scourging-whip': { kind: 'flag', flag: 'contactAttacksMinus' } /* combat.js */, // p.61
  'fixed:chaos-daemons:talon-of-excess:sceptre-of-excess': flag('rerollInstability'), // p.62
  'fixed:chaos-daemons:voice-of-excess:staff-of-excess': { kind: 'bound-spell', spell: 'item-staff-of-excess', power: 10 }, // p.62
  'fixed:chaos-daemons:two-headed-oracle:staff-of-tomorrow': flag('rerollOne', 'turn'), // p.64
  'fixed:chaos-daemons:daemon-scribes:scrolls-of-sorcery': bound('item-scrolls-of-sorcery', 3), // p.66
  'fixed:chaos-daemons:daemon-duellist:cloak-of-constriction': { kind: 'flag', flag: 'strikerStrengthTest', value: true } /* combat.js */, // p.59
  'fixed:chaos-daemons:butcher-daemon:harrow-meat': combo(weapon(), { kind: 'flag', flag: 'harrowMeat', value: true } /* combat.js */), // p.52
}
