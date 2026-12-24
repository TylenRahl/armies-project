// Orcs & Goblins magic items the parser could not read (items.js parseArmyEffect) or read only in part, given structured
// (page citations on the section headers below are the book pages; the item's own `page` is also in items.js)
// effects here. Every entry cites WAP Orcs & Goblins page numbers via the item's own `page`; `manual` parts keep the printed
// text for the players where the engine has no mechanic yet. Applied at the end of items.js. Only kinds itemEffects.js reads.
import { aura, vs, bound } from './effectHelpers.js'
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const weapon = (o = {}) => ({ kind: 'weapon', ...o })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const flag = (f, value) => ({ kind: 'flag', flag: f, ...(value != null ? { value } : {}) })
const manual = text => ({ kind: 'manual', text })
const combo = (...parts) => ({ kind: 'combo', parts })
const reroll = what => ({ kind: 'reroll', what })
const mr = value => ({ kind: 'magic-resistance', value })
const TWO = ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands'] // two hand weapons (WAP Rulebook p.61; combat.js extraAttacks)
const GREAT = { S: 'S+1', rules: ['-2 Initiative', 'Requires Two Hands', 'Strength Bonus (1)'] }

export const OG_ITEM_EFFECTS = {
  // ---- magic weapons (p.11-12) ----
  'bashas-axe-of-stunty-smashin': combo(weapon({ S: 'S+1', rules: ['Armour Piercing (1)'] }), stat('A', 1), manual('Bonus doubled in base contact with a Dwarf; causes Fear in all Dwarfs.')),
  'bashas-bloodaxe': combo(weapon(), rule('Frenzy'), manual('+D6 Attacks (rolled before attacking) instead of +1; can never lose Frenzy.')),
  'boneheads-whacker': combo(weapon({ rules: ['Always Strikes First'] }), { kind: 'reroll', what: 'toWound' }),
  'shagas-screaming-sword': combo(weapon(), rule('Fear'), manual('+1 Strength and +1 Attack for each enemy character model within 12".')),
  'bashas-big-axe-of-bashin': combo(weapon({ S: 'S+1' }), stat('A', 1)),
  'da-choppiest-choppa': weapon({ S: 'S+1', rules: ['Armour Piercing (3)'] }),
  'martogs-best-basha': combo(weapon({ S: 'S+1' }), stat('WS', 1), stat('I', 1)),
  'the-red-fang': combo(weapon(), stat('A', 1), { kind: 'hit-bonus', delta: 1, phase: 'combat' }),
  'sneaky-skewerer': combo(weapon(), { kind: 'hit-bonus', delta: 1, phase: 'combat' }, rule('Killing Blow')),
  'fumpas-club-of-fumpin': combo(weapon({ S: 'S+1' }), rule('Quell Animosity')),
  'krumpas-club-of-crumpin': weapon({ rules: ['Ignores Armour Saves'] }),
  'ulags-akrit-axe': combo(weapon(), { kind: 'reroll', what: 'toHit' }),
  'bigger-choppier-axe': combo(weapon(), rule('Killing Blow')),
  'backstabbers-blade': combo(weapon({ rules: ['Poisoned Attacks'] }), manual('+1 Strength attacking the enemy flank, +2 attacking the rear.')),
  'metalrippas-klaw': weapon({ rules: ['Armour Piercing (1)'] }),
  'club-wiv-a-nail-in': combo(weapon(), rule('Random Attacks (D6)')),
  // ---- armour (p.13) ----
  'armour-of-gork': combo(armour('medium'), rule('Impact Hits (D6)'), manual('+D3 Toughness, rolled the first time the wearer is hit each turn.')),
  'bulaks-bloody-armour': combo(armour('heavy'), ward(4), manual('A natural 1 on the Ward save doubles the Wounds suffered.')),
  'armour-of-mork': combo(armour('medium'), rule('Magic Resistance (2)', 'with-unit')),
  'armour-of-protectyness': combo(armour('medium'), rule('Regeneration (5+)')),
  'ironskin-shield': combo(armour('shield'), ward(5)),
  'trollhide-trousers': combo(rule('Natural Armour (6+)'), rule('Regeneration (5+)')),
  'nobblas-elmet': combo(armour('light'), ward(6)),
  'the-spiky-shoulder-plates': combo(armour('light'), rule('Impact Hits (1)')),
  // ---- talismans (p.14) ----
  'moonstone-medallion': combo(ward(6), manual('May re-roll failed Magical Ward saves.')),
  'effigy-of-mork': { kind: 'enemy-hit-penalty', delta: -1, phase: 'combat' },
  'warboss-umms-best-big-bosss-at': combo(ward(4), manual('If the Ward save is ever failed, the item has no effect from the start of the next player turn.')),
  'sparkly-wizard-finda': combo(rule('Hatred (Wizards)'), rule('Magic Resistance (3)')),
  'glowy-howzit': combo(ward(5), manual('End of a phase with Wounds: D6 per failed Ward save; a 1 disables it for the rest of the game.')),
  // ---- arcane items (p.14-15) ----
  'shamanic-skullcape': combo({ kind: 'cast-bonus', delta: 1 }, manual('Kill an enemy Wizard in combat or with a spell: choose one of their spells and cast it yourself for the rest of the game.')),
  'amberbone-hoard': combo(stat('S', 1), stat('A', 1)),
  // ---- enchanted items (p.16-17) ----
  'biggeds-ed-kickin-boots': rule('Stomp (D3)'),
  // ---- magic standards (p.18) ----
  'da-angry-ladz-flag': rule('Frenzy', 'unit'),
  'spider-banner': rule('Poisoned Attacks', 'unit'),
  'totem-of-the-spider-god': rule('Multiple Wounds (2)', 'unit'),
  // Animosity items: read by animosityTest in rules/armies/orcs-goblins.js (flags)
  'the-evil-sun-banner': flag('rerollAnimosity'),
  'the-bashin-flag-of-bork': flag('ignoreFirstAnimosity'),
  'the-crown-of-gork': flag('crownOfGork'),
  'sword-of-bork': combo(weapon(), flag('swordOfBork')),

  // ---- the Special Characters' own items (WAP Orcs & Goblins; the page is the character's). A part still to make work
  // is kept as manual() text, so the checklist (tools/character-coverage.mjs) lists the item until it is. ----
  'fixed:orcs-goblins:gorbad-ironclaw:morglor-the-mangler': weapon({ rules: ['Always Strikes First', 'Ignores Armour Saves', 'Multiple Wounds (D3)'] }), // p.64
  'fixed:orcs-goblins:azhag-the-slaughterer:slaggas-slashas': combo(weapon({ rules: TWO }), { kind: 'conditional', when: { firstRound: true }, parts: [reroll('toHit')], text: 're-roll failed To Hit rolls in the first round of combat' }), // p.65
  'fixed:orcs-goblins:azhag-the-slaughterer:azhags-ard-armour': combo(armour('medium'), ward(5)), // p.65
  'fixed:orcs-goblins:azhag-the-slaughterer:daemon-staff': { kind: 'cast-bonus', delta: 1 }, // p.65
  'fixed:orcs-goblins:azhag-the-slaughterer:the-crown-of-sorcery': combo(flag('makesWizard', { level: 2, lore: 'death' }), rule('Stupidity')), // p.65
  'fixed:orcs-goblins:grimgor-ironhide:gitsnik': weapon({ S: 'S+2', rules: ['Always Strikes First'] }), // p.66
  'fixed:orcs-goblins:grimgor-ironhide:blood-forged-armour': combo(armour('heavy', { fixed: 2 }), ward(5)), // p.66: a 2+ armour save
  'fixed:orcs-goblins:grimgor-ironhide:morks-all-seeing-eye': mr(1), // p.66
  'fixed:orcs-goblins:borgut-facebeater:ardlads-axe-o-doom': combo(weapon({ S: 'S+1', rules: TWO }), reroll('armour')), // p.67
  'fixed:orcs-goblins:borgut-facebeater:drogs-dead-ard-armour': armour('heavy', { fixed: 2 }), // p.67: 2+ that cannot be improved
  'fixed:orcs-goblins:badruk-eadsplitta:dwarf-trinket': flag('trinket'), // p.67
  'fixed:orcs-goblins:zoggrok-anvilsmasha:ward-smashing-choppa': combo(weapon(), flag('noWard')), // p.69: no Magical Ward saves against its wounds (combat.js)
  'fixed:orcs-goblins:ogdruz-swampdigga:bog-wood-staff': combo(weapon(GREAT), { kind: 'flag', flag: 'healOnWound' }), // p.69
  'fixed:orcs-goblins:ogdruz-swampdigga:trollhide-shawl': combo(rule('Natural Armour (6+)'), rule('Regeneration (5+)')), // p.69
  'fixed:orcs-goblins:wurrzag-ud-ura-zahubu:bonewood-staff': bound('item-wurrzags-revenge', 9), // p.70
  'fixed:orcs-goblins:wurrzag-ud-ura-zahubu:wizzbang-the-power-squig': { kind: 'flag', flag: 'storeDice', value: 'one' } /* magic.js storeMagicDice */, // p.70
  'fixed:orcs-goblins:wurrzag-ud-ura-zahubu:baleful-mask': { kind: 'bound-spell', spell: 'orcs-goblins-big-waaagh-gaze-of-mork', power: 8 }, // p.70 (power level = casting value, WAP Rulebook p.24)
  'fixed:orcs-goblins:grom-the-paunch:axe-of-grom': combo(weapon({ ...GREAT, rules: [...GREAT.rules, 'Killing Blow'] }), vs(['Elf'], [flag('killingBlow5')], 'Killing Blow twice against Elves: on a 5 or 6')), // p.71
  'fixed:orcs-goblins:grom-the-paunch:lucky-banner': flag('luckyChariot'), // p.71
  'fixed:orcs-goblins:kiknik-toofsnatcha:da-skull-smasha': combo(weapon(), { kind: 'activate', last: 'turn', when: 'combat', reusable: true, options: [{ label: '+1 Strength', stats: { S: 1 } }, { label: 'Armour Piercing (1) and Multiple Wounds (2)', rules: ['Armour Piercing (1)', 'Multiple Wounds (2)'] }] } /* chosen at the start of each round: commandItems.js */), // p.72
  'fixed:orcs-goblins:kiknik-toofsnatcha:da-boss-trophy-rack': { kind: 'combo', parts: [{ kind: 'flag', flag: 'chargeUnitRules', value: ['Fear'] } /* units.js rulesOf */, { kind: 'flag', flag: 'chargeCombatResult', value: 1 } /* combat.js combatResultScores */] }, // p.72
  'fixed:orcs-goblins:gitilla-da-hunter:bone-bow': { kind: 'ranged-weapon', range: 16, S: 4, rules: ['Multiple Shots (3)', 'Quick Shot'] }, // p.73 (printed 16/24": the first figure)
  'fixed:orcs-goblins:skarsnik:skarsniks-prodder': combo(weapon({ S: 'S+1', rules: ['Requires Two Hands'] }), { kind: 'bound-spell', spell: 'item-skarsniks-prodder', power: 5 }), // p.74
  'fixed:orcs-goblins:skitgit:thagi-az': combo(weapon({ S: 'S+1' }), { kind: 'attacks', delta: 1 }, { kind: 'flag', flag: 'breakWeaponOnHit', value: 4 }), // p.75
  'fixed:orcs-goblins:skitgit:belt-buckle-of-durzik-al-drazh': flag('rerollOne', 'game'), // p.75
  'fixed:orcs-goblins:skitgit:gotkids-beard': ward(6), // p.75
  'fixed:orcs-goblins:skitgit:hood-of-night': aura(12, 'friend', { ld: 1, only: 'night goblin' }), // p.75
  'fixed:orcs-goblins:skragrott:da-moon-onna-stikk': combo(weapon(), flag('festers')), // p.76
  'fixed:orcs-goblins:skragrott:babbling-wand': { kind: 'flag', flag: 'rerollChannel' }, // p.76
  'fixed:orcs-goblins:skragrott:moon-kings-crown': combo({ kind: 'cast-bonus', delta: 1 }, ward(4)), // p.76
  'fixed:orcs-goblins:snagla-grobspit:fangspike': weapon({ rules: ['Poisoned Attacks', 'Multiple Wounds (D3)'] }), // p.77
  'fixed:orcs-goblins:snagla-grobspit:sting-of-snagla': { kind: 'ranged-weapon', range: 6, S: 3, rules: ['Multiple Wounds (D3)', 'Poisoned Attacks', 'Quick Shot'] }, // p.77
  'fixed:orcs-goblins:trugg-the-troll-king:malfunctioning-leystone': combo({ kind: 'flag', flag: 'itemTable', value: 'leystone' } /* rules/itemTables.js */, { kind: 'activate', when: 'turn', table: 'leystone', reusable: true, last: 'turn' } /* "may be used at the start of any of your turns" */) // p.78
}
