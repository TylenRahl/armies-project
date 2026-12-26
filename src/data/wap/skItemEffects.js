import { ranged } from './effectHelpers.js'
// Ratmen magic items the parser left manual, given structured effects (WAP Ratmen pp.8-11; page is the item's own `page`).
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const manual = text => ({ kind: 'manual', text })
const combo = (...parts) => ({ kind: 'combo', parts })
const weapon = (o = {}) => ({ kind: 'weapon', ...o })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const flag = (f, value) => ({ kind: 'flag', flag: f, ...(value != null ? { value } : {}) })
// two hand weapons (WAP Rulebook p.61, Additional Hand Weapon): +1 Attack, Parry (6+), Requires Two Hands
// (a part still to make work is kept as manual() text: the checklist lists the item until it is)
const TWO = ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands'] // (as the engine counts a weapon's extra Attack: combat.js extraAttacks)
export const SK_ITEM_EFFECTS = {
  'twisted-crown-of-the-horned-rat': rule('Regeneration (4+)'), // p.8
  'portents-of-verminous-doom': rule('Fear'), // p.10
  'tenebrous-cloak': ward(3, { vs: 'missile' }), // p.8 (the spells part: Ward vs spells is logged only)
  'hexstone-amulet': combo(ward(4), manual('At the end of each of your turns roll a D6: on a 1 the character suffers a Wound, no saves.')), // p.8
  'banner-of-burning-hatred': rule('Hatred', 'unit'), // p.11
  'flaypelt-cloak': manual('Re-roll 1s to hit and to wound in close combat (not yet mechanical).'), // p.10
  'amulet-of-darkness': combo(rule('Magic Resistance (1)', 'with-unit'), manual('Reveal only the Amulet when forced to reveal items or Hidden models.')), // p.8

  // ---- the Special Characters' own items (WAP Ratmen; the page is the character's) ----
  'fixed:ratmen:master-night-assassin:the-cloak-of-shadows': flag('shadowCloak'),
  'fixed:ratmen:plague-prophet:rod-of-corruption': combo(weapon(), flag('toughnessOrSlain')), // WAP Ratmen p.55
  'fixed:ratmen:rat-daemon:doom-glaive': weapon({ rules: ['Multiple Wounds (D3)'] }), // p.14
  'fixed:ratmen:rat-daemon-king:doom-glaive': weapon({ rules: ['Multiple Wounds (D3)'] }), // p.50
  // p.52: Master Night Assassin's MAGIC ITEMS line names two army items (p.9): the Weeping Blades (two hand weapons, Armour Piercing (1),
  // Multiple Wounds (D3)) and the Hexstone Stars (throwing weapons, their profile not yet in his kit)
  'fixed:ratmen:master-night-assassin:weeping-blades-hexstone-stars': combo(weapon({ rules: [...TWO, 'Armour Piercing (1)', 'Multiple Wounds (D3)'] }), ranged(6, 'S', ['Armour Piercing (1)', 'Multiple Shots (2)', 'Multiple Wounds (D3)', 'Quick Shot'])), // WAP Ratmen p.9
  // p.46 (Amulet of the Horned One): at the start of each of his turns, with a Wound left, a Wound back on a 5+ (heal.js)
  'fixed:ratmen:horned-prophet:amulet-of-the-horned-one': { kind: 'heal', amount: 1, each: 'own-turn', roll: 5 },
  // p.46: an additional spell (the Staff of the Horned One)
  'fixed:ratmen:horned-prophet:staff-of-the-horned-one': { kind: 'extra-spell', n: 1 },
  // p.48: two hand weapons, Ignores Armour Saves; against Dwarfs always wounds on 2+
  'fixed:ratmen:head-hunter:dwarf-gouger': combo(weapon({ rules: [...TWO, 'Ignores Armour Saves'] }), { kind: 'conditional', when: { vsTags: ['dwarfs'] }, parts: [{ kind: 'wound-on', need: 2 }], text: 'against Dwarfs, it always wounds on a 2+' }),
  'fixed:ratmen:head-hunter:the-foul-pendant': ward(5), // p.48
  'fixed:ratmen:beast-moulder:warp-lash': weapon({ rules: ['Armour Piercing (1)', 'Multiple Wounds (2)'] }), // p.53
  'fixed:ratmen:plague-lord:blade-of-plague-lord': weapon({ rules: ['Poisoned Attacks'] }), // p.54
  'fixed:ratmen:unclean-moulder:creature-killer': weapon({ rules: ['Heroic Killing Blow'] }), // p.53
  // p.57: the Warp Lightning spell of the Lore of Ruin as a bound spell (casting value 5, WAP Rulebook p.24: the power
  // level is the casting value); a 1 on the D6 rolled each use exhausts it (ratmen.js afterBound), and a Magical Ward (6+)
  'fixed:ratmen:master-caster:eye-of-skraw': combo({ kind: 'bound-spell', spell: 'ratmen-ruin-warp-lightning', power: 5, breaksOn1: true }, ward(6)),
  // p.56: medium armour and a Magical Ward (5+) (its +1 Strength is already in Chief Warlock's profile); the once-a-game hexfire
  // projector: ratmen.js
  'fixed:ratmen:chief-warlock:iron-frame': combo(armour('medium'), ward(5), { kind: 'flag', flag: 'oneUseBreath', value: { S: 5, rules: ['Flaming Attacks', 'Magical Attacks', 'Multiple Wounds (D3)'] } } /* the hexfire projector: damage.js itemBreath */),
  // p.56: a polearm (S+1, two hands) with Lightning Attacks; its bound spell: ratmen.js
  'fixed:ratmen:chief-warlock:storm-daemon': combo(weapon({ S: 'S+1', rules: ['Requires Two Hands', 'Lightning Attacks'] }), { kind: 'bound-spell', spell: 'item-storm-daemon', power: 12 }),
  // p.49: the 6+ armour save and the Magical Ward (4+); the once-a-game re-roll: ratmen.js
  'fixed:ratmen:craven-chief:lucky-skullhelm': combo(armour('light'), ward(4), flag('rerollOne', 'game')),
  // p.48: heavy armour; the Strength 5 hit for each armour save made in close combat: ratmen.js
  'fixed:ratmen:head-hunter:hexstone-armour': combo(armour('heavy'), { kind: 'flag', flag: 'hitBackOnSave', value: 5 } /* combat.js */),
  // p.48: +2 Strength and Always Strikes First; no Inspiring Presence from Foul Blade Chief while he fights: ratmen.js
  'fixed:ratmen:foul-blade-chief:doomfang': combo(weapon({ S: 'S+2', rules: ['Always Strikes First'] }), { kind: 'flag', flag: 'noIPEngaged', value: true } /* leadership.js */),
  // p.50: Plaguereapers, two hand weapons that Always Strike First (Skreech fights with the Doom Glaive, his first weapon)
  'fixed:ratmen:rat-daemon-king:plaguereaper': combo(weapon({ rules: [...TWO, 'Always Strikes First'] }), flag('secondWeapon')),
  // p.49: two hand weapons that always wound on at least a 3+; the Toughness test for an extra Wound: ratmen.js
  'fixed:ratmen:spiked-tail-chief:blade-of-corruption': combo(weapon({ rules: TWO }), { kind: 'wound-on', need: 3 }, { kind: 'flag', flag: 'woundTest', value: { stat: 'T', per: 'wound', extra: 1 } } /* combat.js */),
  // p.53: a whip giving +1 Attack; the -2 Leadership for a unit it wounds: ratmen.js
  'fixed:ratmen:unclean-moulder:whip-of-domination': combo(weapon(), { kind: 'attacks', delta: 1 }, { kind: 'flag', flag: 'ldMinusOnWound', value: 2 } /* combat.js */),
  // p.55: a great weapon; the Toughness tests at the start of each round: ratmen.js
  'fixed:ratmen:blood-plague:censer-mace': combo(weapon({ S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'] }), { kind: 'flag', flag: 'contactToughness', value: true } /* combat.js itemsAtRoundStart */), // p.55
  // p.52 (Master Night Assassin, Bands of Power): Bound Spell (Level 1, cast on 6+), an augment on Master Night Assassin himself doubling his
  // Strength until the start of his next Magic phase (data/wap/itemSpells.js)
  'fixed:ratmen:master-night-assassin:bands-of-power': { kind: 'bound-spell', spell: 'item-bands-of-power', power: 6 },
  'fixed:ratmen:plague-lord:bubonic-sceptre': { kind: 'bound-spell', spell: 'item-bubonic-sceptre', power: 8 }, // p.54
  'fixed:ratmen:plague-prophet:the-liber-bubonicus': { kind: 'bound-spell', spell: 'item-liber-bubonicus', power: 9 }, // p.55
}
