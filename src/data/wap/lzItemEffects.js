// Lizardmen: the Special Characters' own items (WAP Lizardmen, sources/text/lizardmen.txt; the page is the character's).
import { rule, weapon, ranged, ward, armour, combo, manual, reroll, mr, hitBonus, hitPenalty, bound, charging, when, GREAT, use, flag } from './effectHelpers.js'

export const LZ_ITEM_EFFECTS = {
  'fixed:lizardmen:sun-mage-lord:cobra-mace-of-sun-mage-lord': combo(weapon({ rules: ['Always Strikes First', 'Poisoned Attacks'] }), { kind: 'flag', flag: 'destroyAllOnHit', value: 6 } /* combat.js (revealing items: every item is shown to both players here) */), // p.34
  'fixed:lizardmen:sun-mage-lord:the-itxi-grubs': use({ when: 'magic', power: 'D3' }), // p.34
  'fixed:lizardmen:sun-mage-lord:sunburst-standard-of-sun-city': { kind: 'activate', when: 'enemy-shoot', oncePerGame: true, radius: 12, flags: { shootHitPenalty: 1 }, flagsText: 'enemy shooting at Sun Mage-Lord or friendly units within 12" -1 To Hit until the end of the turn' } /* commandItems.js; the Battle Standard: units.js */, // p.34
  'fixed:lizardmen:ancient-mage-lord:ceremonial-mace-of-malachite': { kind: 'flag', flag: 'mundaneWeapons' }, // p.35
  'fixed:lizardmen:ancient-mage-lord:golden-death-mask': combo(hitPenalty(-1, 'shooting'), hitPenalty(-1, 'combat')), // p.35 (Ancient Mage-Lord and the unit he joins: the bearer here)
  'fixed:lizardmen:ancient-mage-lord:amulet-of-first-city': combo(mr(3), { kind: 'flag', flag: 'dispelPoolDice', value: 1 } /* magic.js startMagicPhase */), // p.35
  'fixed:lizardmen:ancient-mage-lord:glyph-of-potec': { kind: 'flag', flag: 'potecGlyph', value: true } /* phaseItems.js */, // p.35
  'fixed:lizardmen:ancient-mage-lord:standard-of-the-sacred-serpent': { kind: 'flag', flag: 'shootStartContactHits', value: 3 } /* phaseItems.js; the Battle Standard: units.js reads "army's Battle Standard" */, // p.35
  'fixed:lizardmen:carnivore-rider:revered-spear-of-sky-city': combo(weapon(), weapon({ base: 'cavalry spear' }), { kind: 'flag', flag: 'laurels' } /* combat.js: his wounds count double */), // p.36
  'fixed:lizardmen:carnivore-rider:hand-of-the-gods': bound('light-shems-burning-gaze', 5), // p.36 (power level = casting value, WAP Rulebook p.24)
  'fixed:lizardmen:eternity-warden:the-star-stone-mace': combo(weapon(GREAT), flag('mundaneWeapons'), flag('mundaneAll')), // p.37
  'fixed:lizardmen:eternity-warden:the-helm-of-the-prime-guardian': combo(armour('light'), flag('noScoutsNear', 20)), // p.37 (a 6+ armour save)
  'fixed:lizardmen:eternity-warden:the-key-to-the-eternity-chamber': combo(flag('challengeWard', 5), flag('challengeFoeLast')), // p.37
  'fixed:lizardmen:albino-champion:the-mace-of-ulumak': combo(weapon(), reroll('toHit'), { kind: 'flag', flag: 'predatory5' } /* combat.js */), // p.38
  'fixed:lizardmen:albino-champion:the-shield-of-aeons': combo(armour('shield'), flag('chargerDanger')), // p.38 (its extra 6+ save: the shield's +1)
  'fixed:lizardmen:serpent-prophet:blade-of-the-serpents-tongue': combo(weapon({ rules: ['Poisoned Attacks'] }), charging([weapon({ rules: ['Mighty Blow (1)'] })], 'Mighty Blow (1) in a turn he charges')), // p.39
  'fixed:lizardmen:serpent-prophet:plaque-of-snakelord': combo(rule('Regeneration (6+)'), { kind: 'flag', flag: 'joinUnitRules', value: { rules: ['Regeneration (6+)'], only: 'jungle swarm' } } /* units.js rulesOf */), // p.39
  'fixed:lizardmen:sky-chief:the-blade-of-ancient-skies': combo(weapon({ rules: ['Ignores Armour Saves'] }), when({ vsTags: ['fly'] }, [hitBonus(1)], '+1 To Hit against a model that can Fly')), // p.40
  'fixed:lizardmen:sky-chief:mask-of-heavens': combo(hitPenalty(-1, 'shooting'), { kind: 'flag', flag: 'unitUsesMyWS', value: { only: 'glider' } } /* combat.js */), // p.40
  'fixed:lizardmen:star-seer:the-eye-of-the-old-ones': { kind: 'flag', flag: 'vanguardGift', value: true } /* actions.js preVanguardItems */, // p.41
  'fixed:lizardmen:star-seer:the-stellar-staff': combo(flag('knowsSpells', ['heavens-comet-of-casandora']), flag('rerollComet')), // p.41
  'fixed:lizardmen:lone-stalker:the-golden-blowpipe-of-ptoohee': ranged(9, 2, ['March & Shoot', 'Multiple Shots (3)', 'Multiple Wounds (D3)', 'Poisoned Attacks', 'Quick Shot']), // p.42 (printed 9/18": the first figure)
  'fixed:lizardmen:great-wanderer:the-sacred-blade-of-featherlord': combo(weapon(GREAT), hitBonus(1), hitPenalty(-1, 'combat')) // p.42
}
