import { ranged } from './effectHelpers.js'
// Empire magic items the parser left manual, given structured effects (WAP Empire pp.7-13; page is the item's own `page`).
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const combo = (...parts) => ({ kind: 'combo', parts })
const weapon = (o = {}) => ({ kind: 'weapon', ...o })
const manual = text => ({ kind: 'manual', text })
const reroll = what => ({ kind: 'reroll', what })
const mr = value => ({ kind: 'magic-resistance', value })
const flag = (f, value) => ({ kind: 'flag', flag: f, ...(value != null ? { value } : {}) })
const vs = (tags, parts, text) => ({ kind: 'conditional', when: { vsTags: tags }, parts, text })
// a Runefang (WAP Empire p.49-55): all hits wound automatically with Ignores Armour Saves (combat.js autoWound)
const RUNEFANG = combo(weapon({ rules: ['Ignores Armour Saves'] }), flag('autoWound'))
// two hand weapons (WAP Rulebook p.61): as the engine counts a weapon's extra Attack (combat.js extraAttacks)
const TWO = ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands']
const GREAT = { S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'] }
export const EMP_ITEM_EFFECTS = {
  'armour-of-righteous-fury': combo(armour('light'), stat('T', 1), rule('Always Strikes First')), // p.7
  'shroud-of-magnus': combo(ward(5), rule('Immunity (Fear, Terror)', 'with-unit'), rule('Magic Resistance (2)', 'with-unit')), // p.7
  'amulet-of-thrice-blessed-copper': rule('Immunity (Poisoned Attacks)'), // p.7 (the -1 To Wound against it is not yet mechanical)
  'icon-of-sigmar': stat('T', 1), // p.7
  'witch-hunters-ward': rule('Magic Resistance (2)', 'with-unit'), // p.7
  'the-crimson-amulet': ward(6), // p.7
  'grey-wand': { kind: 'cast-bonus', delta: 1 }, // p.8 (printed +D3; +1 is the floor, D3 not yet mechanical)
  'wizards-staff': { kind: 'extra-dice', delta: 1 }, // p.8
  'doomfire-ring': { kind: 'bound-spell', spell: 'burning-head', power: 1 }, // p.9
  'ring-of-taal': { kind: 'bound-spell', spell: 'shield-of-thorns', power: 1 }, // p.9
  'ranalds-coin': combo({ kind: 'reroll', what: 'toHit', ones: true }, { kind: 'reroll', what: 'toWound', ones: true }), // p.9
  'antler-of-the-blue-stag': combo({ kind: 'stat', stat: 'WS', delta: 1 }, { kind: 'stat', stat: 'BS', delta: 1 }), // p.9 (and unit joined: bearer only mechanical)
  'helsturms-staff': rule('Cold-blooded', 'with-unit'), // p.9
  'brazier-of-holy-flame': rule('Hold Your Ground (6)'), // p.9
  'boots-of-bovva': rule('Stomp (D3)'), // p.10
  'icon-of-magnus': rule('Immunity (Terror)', 'with-unit'), // p.10
  'the-imperial-banner': rule('Hold Your Ground (6)'), // p.11
  'banner-of-sigismund': combo(rule('Inspiring Presence (6)', 'unit'), rule('Stubborn', 'unit')), // p.11
  'banner-of-the-knights-panther': rule('Unbreakable', 'unit'), // p.11
  'standard-of-arcane-warding': rule('Magic Resistance (2)', 'unit'), // p.11
  'banner-of-valour': rule('Immunity (Panic)', 'unit'), // p.11
  'the-white-cloak-of-ulric': combo(rule('Ice Attacks'), rule('Immunity (Flaming Attacks)'), ward(5)), // p.12
  'heart-of-middenheim': combo(stat('WS', 1), ward(5)), // p.12
  'cloak-of-anraheir': combo({ kind: 'magic-resistance', value: 1 }, ward(6)), // p.12
  'fauschlag-ring': { kind: 'hit-bonus', delta: 1, phase: 'combat' }, // p.13
  'the-banner-of-ulric': rule('Fear', 'unit'), // p.13 (the Terror on the charge is not yet mechanical)
  'banner-of-middenheim': rule('Immunity (Terror)', 'unit'), // p.13

  // ---- the Special Characters' own items (WAP Empire; the page is the character's). A part still to make work is
  // kept as manual() text: the checklist (tools/character-coverage.mjs) lists the item until it is. ----
  'fixed:empire:war-altar-of-sigmar:the-golden-griffon': { kind: 'bound-spell', spell: 'light-banishment', power: 10 }, // p.23 (power level = casting value, WAP Rulebook p.24)
  'fixed:empire:karl-franz:ghal-maraz': combo(weapon({ rules: ['Ignores Armour Saves', 'Multiple Wounds (D3)'] }), flag('autoWound')), // p.49
  'fixed:empire:valten:ghal-maraz': combo(weapon({ rules: ['Ignores Armour Saves', 'Multiple Wounds (D3)'] }), flag('autoWound')), // p.67
  'fixed:empire:karl-franz:dragon-tooth-the-reikland-runefang': RUNEFANG, // p.49
  'fixed:empire:kurt-helborg:grudge-settler-the-solland-runefang': RUNEFANG, // p.50
  'fixed:empire:boris-todbringer:legbiter-the-middenland-runefang': RUNEFANG, // p.52
  'fixed:empire:aldebrand-ludenhof:goblin-bane-the-hochland-runefang': RUNEFANG, // p.53
  'fixed:empire:valmir-von-raukov:brain-wounder-the-ostland-runefang': RUNEFANG, // p.54
  'fixed:empire:marius-leitdorf:mothers-ruin-the-averland-runefang': combo(weapon({ rules: [...TWO, 'Ignores Armour Saves'] }), flag('autoWound')), // p.55
  'fixed:empire:karl-franz:the-emperors-armour': combo(armour('heavy'), reroll('armour')), // p.49
  'fixed:empire:karl-franz:the-silver-seal': combo(mr(2), ward(4)), // p.49
  'fixed:empire:kurt-helborg:dawn-armour': combo(armour('heavy'), flag('apImmune')), // p.50: no Strength or Armour Piercing modifier to its save (damage.js armourNeed)
  'fixed:empire:kurt-helborg:laurels-of-victory': { kind: 'flag', flag: 'laurels' } /* combat.js: his wounds count double */, // p.50
  'fixed:empire:kurt-helborg:rod-of-command': flag('firstBreakPass'), // p.50: one use, the first Break test passed automatically (combat.js)
  'fixed:empire:ludwig-schwarzhelm:sword-of-justice': combo(weapon(), { kind: 'attacks', delta: 1 }, { kind: 'flag', flag: 'nominateFoe' } /* the nomination: actions.js beginBattle; +1 To Hit, re-roll failed To Wound: combat.js */), // p.51
  'fixed:empire:ludwig-schwarzhelm:the-emperors-standard': rule('Hold Your Ground (18)'), // p.51
  'fixed:empire:boris-todbringer:the-talisman-of-ulric': combo(mr(1), rule('Immunity (Psychology)'), { kind: 'heal', amount: 'all', each: 'turn' }), // p.52 (heal.js)
  // p.54: printed range 24/36"; the game uses the first figure (WAP has no long range, Rulebook p.26)
  'fixed:empire:valmir-von-raukov:the-dragon-bow': { kind: 'ranged-weapon', range: 24, S: 5, rules: ['Multiple Shots (3)', 'Volley Fire'] }, // p.54
  'fixed:empire:markus-wulfhart:the-amber-bow': combo({ kind: 'ranged-weapon', range: 30, S: 4, rules: ['Multiple Shots (2)', 'Volley Fire'], flags: { vsMonster: { woundOn: 4, rules: ['Ignores Armour Saves', 'Multiple Wounds (D3)'] } } /* shooting.js resolveHits */ }), // p.56 (a longbow, WAP Rulebook p.62)
  // p.57: +1 To Hit and +1 To Wound in close combat (Liarsbane); the Stormlance on the charge gives Killing Blow
  'fixed:empire:theodore-bruckner:liarsbane': combo(weapon(), { kind: 'hit-bonus', delta: 1, phase: 'combat' }, { kind: 'wound-bonus', delta: 1 }),
  'fixed:empire:theodore-bruckner:stormlance': combo(weapon({ base: 'lance', rules: ['Killing Blow'] }), { kind: 'flag', flag: 'chargeOnlyWeapon', value: true } /* damage.js meleeWeaponOf: otherwise Liarsbane */), // p.57
  'fixed:empire:theodore-bruckner:baleflame-amulet': combo(ward(5), { kind: 'flag', flag: 'slainRevenge', value: true } /* combat.js */), // p.57
  'fixed:empire:balthasar-gelt:staff-of-volans': { kind: 'cast-bonus', delta: 2 }, // p.58
  'fixed:empire:balthasar-gelt:amulet-of-sea-gold': combo(mr(1), { kind: 'flag', flag: 'mrPerEnemyWizard' } /* units.js rulesOf */), // p.58
  'fixed:empire:balthasar-gelt:cloak-of-molten-metal': ward(3, { vs: 'missile' }), // p.58
  'fixed:empire:thyrus-gormann:the-bright-sword': combo(weapon({ rules: ['Flaming Attacks'] }), { kind: 'wound-bonus', delta: 1 }), // p.59
  'fixed:empire:thyrus-gormann:firebrand-staff': flag('spellRange', 12), // p.59: +12" to the range of his spells (magic.js)
  'fixed:empire:thyrus-gormann:the-fire-stone-of-agni': { kind: 'flag', flag: 'freeCastDice', value: 2 } /* magic.js */, // p.59
  'fixed:empire:thyrus-gormann:the-blazing-ruby': combo(rule('Immunity (Flaming Attacks)'), ward(5)), // p.59
  'fixed:empire:elspeth-von-draken:the-pale-scythe': combo(weapon({ rules: ['Killing Blow'] }), { kind: 'dispel-bonus', delta: 1 }), // p.60
  'fixed:empire:elspeth-von-draken:deaths-timekeeper': combo(flag('rerollOne', 'turn'), flag('healIfUnused')), // p.60
  'fixed:empire:volkmar-the-grim:staff-of-command': combo(weapon({ S: 'S+1' }), { kind: 'flag', flag: 'altarPlus', value: true } /* combat.js */), // p.61
  'fixed:empire:volkmar-the-grim:jade-griffon': { kind: 'heal', amount: 1, each: 'turn' }, // p.61 (heal.js)
  'fixed:empire:luthor-huss:hammer-of-ensorcelled-iron': combo(weapon(GREAT), reroll('toWound')), // p.62
  'fixed:empire:emil-valgeir:blitzbeil-the-hammer-axe-of-skoll': weapon({ S: 'S+1', rules: ['Ice Attacks', 'Ignores Armour Saves'] }), // p.64
  'fixed:empire:emil-valgeir:wolfplate-armour': combo(armour('heavy'), rule('Immunity (Flaming Attacks)'), ward(5), mr(1)), // p.64
  'fixed:empire:hans-von-lowenhacke:judgement': weapon({ S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)', 'Multiple Wounds (2)'] }), // p.65
  'fixed:empire:hans-von-lowenhacke:the-griffon-helm': combo(armour('light'), rule('Immunity (Killing Blow)'), ward(5)), // p.65 (a 6+ armour save)
  'fixed:empire:harald-gemunsen:beast-reaver': combo(weapon({ S: 'S+1', rules: ['Killing Blow'] }), vs(['beastmen'], [reroll('toWound')], 'against Beastmen, re-roll failed To Wound rolls')), // p.66
  'fixed:empire:valten:armour-of-the-heldenhammer': combo(armour('heavy'), mr(2), rule('Natural Armour (6+)') /* +1, combining (WAP Rulebook p.79) */, { kind: 'flag', flag: 'noCastInContact', value: true } /* magic.js castable */), // p.67
  'fixed:empire:bertha-bestraufrung:sigmarite-hammers': combo(weapon({ rules: [...TWO, 'Armour Piercing (1)'] }), vs(['daemons', 'undead', 'vampire'], [{ kind: 'wound-bonus', delta: 1 }], 'against Daemons, Undead or Vampires, +1 To Wound')), // p.68
  'fixed:empire:bertha-bestraufrung:blessed-water': combo(ranged(6, 1, ['Magical Attacks', 'March & Shoot', 'Quick Shot']), flag('shot', { kind: 'wound', only: 'Daemon|Undead|Vampir' })), // p.68
  'fixed:empire:bertha-bestraufrung:holy-relic': { kind: 'flag', flag: 'firstLdPass' } /* leadership.js leadershipTest */, // p.68
  'fixed:empire:jubal-falk:mercurial-shot': { kind: 'combo', parts: [{ kind: 'ranged-weapon', range: 18, S: 6, rules: ['Armour Piercing (1)', 'Multiple Wounds (2)', 'Ponderous', 'Sniper'] }, { kind: 'flag', flag: 'oneShot' }] } /* spent once fired: shooting.js */ // p.69
}
