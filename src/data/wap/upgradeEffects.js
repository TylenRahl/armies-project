// UPGRADES WRITTEN BY HAND (2026-12-06): what an army book upgrade does when its text is past rules/upgrades.js
// readUpgrade (a sentence about enemies, a condition, a part of the unit). Checked by hand against the book, page in the
// key's comment. rules/upgrades.js applyUpgrades uses an entry here in place of reading the text, so every sentence must
// be covered by the entry (or by the army list, "must be armed with ..."). The character checklist
// (tools/character-coverage.mjs) counts an upgrade here as done.
//   stats { S: +1 }      added to every model's profile (the mount's, for a mount upgrade)
//   set { M: 5, T: 8 }   set to that value
//   rules [] / noRules [] special rules gained / lost
//   flags {}             read by the engine as an item flag of the unit (rules/items.js itemFlag): enemyWoundPenalty,
//                        hitBackOn1, laurels, rerollPanic, rerollCharge, attacksPerContact, enemyStrengthMinus,
//                        contactEnemyWSMinus, contactEnemyTMinus, hitBackOnWound, rerollRegen1, extraRandomD6, extraAttack
//   attackFlags {}       flags of its close combat attacks (combat.js weaponFlags): rerollHit1, rerollWound1,
//                        rerollWoundOnCharge, rerollWoundMinT
//   shootFlags {}        flags of its missile weapons (damage.js rangedWeaponsOf): rerollHit1
//   rangedRules { match, rules }  rules added to its missile weapons whose name matches
//   ranged []            missile weapons gained (as readUpgrade's), with flags
//   hitPenalty { combat, missile }  -1 To Hit for attacks at it
//   auras []             as an item aura (rules/units.js itemAuras): { radius, who, ld, notRule }
export const UPGRADE_EFFECTS = {
  // ---- upgrades that put more into the unit or give it something new to do (rules/gearUnits.js) ----
  // WAP O&G p.30, p.33
  'upgrade:orcs-goblins:orc-boyz:Big Stabbas': { flags: { bigStabbas: true } },
  'upgrade:orcs-goblins:goblin-gitz:Nasty Skulkers': { flags: { skulkers: true } },
  'upgrade:orcs-goblins:goblin-gitz:Netters': { flags: { netters: true } },
  'upgrade:orcs-goblins:goblin-gitz:Jester': { stats: { Ld: 1 }, flags: { jester: true, rerollAnimosity: true } },
  // WAP O&G p.35
  'upgrade:orcs-goblins:fanatics:Thwackwheezer Puffshrooms': { flags: { puff: true } },
  // WAP Norsca p.17: the Slaver fights, and the unit takes Leadership tests on his 7
  'upgrade:norsca:thralls:Slaver': { atLeast: { Ld: 7 }, flags: { slaver: true } },
  // WAP Norsca p.25
  'upgrade:norsca:cursed-ettin:Rune Caller': { noRules: ['Hammer Hand'], flags: { makesWizard: { level: 1, lore: ['beasts', 'shadow', 'death'] }, shiftOnMiscast: true } },
  // WAP Beastmen p.27: in place of the Tuskgors
  'upgrade:beastmen:tuskgor-chariot:Razorgor': { rules: ['Fear', 'Frenzy', 'Tusker Charge'], beasts: { name: 'Razorgor', count: 1, profile: { WS: 3, S: 4, I: 2, A: 3 } } },
  // WAP Bretonnia p.26: six Pilgrims become the Reliquae (WAP Rulebook p.90, a shrine in the unit: it falls last)
  'upgrade:bretonnia:battle-pilgrims:Grail Reliquae': { shrine: { role: 'reliquae', replaces: 6, profile: { W: 6, A: 4 } }, flags: { alwaysBlessed: true } },
  // WAP Dwarfs p.22 (Blasting Charges already come every turn here: the house rule)
  'upgrade:dwarfs:miners:Miner\'s Cart': { shrine: { role: 'cart', replaces: 0, profile: { W: 3, T: 4, S: 4, WS: 3, A: 1 } }, flags: { minersCart: true } },
  // WAP Chaos Dwarfs p.27, p.37
  'upgrade:chaos-dwarfs:iron-daemon:Skullcracker': { rules: ['Impact Hits (2D6)'], flags: { skullcracker: true } },
  'upgrade:chaos-dwarfs:siege-giant:Runes of Hate': { flags: { berserkRage: true, rerollGiant: true } },
  'upgrade:chaos-dwarfs:siege-giant:Scaling Spikes': { flags: { scalingSpikes: true } },
  // WAP Empire p.47
  'upgrade:empire:steam-tank:Old Reliable': { flags: { steamOrgan: true } },
  'upgrade:empire:steam-tank:Implacable': { noSteamGun: true, flags: { steamMortar: true }, ranged: [{ key: 'upgrade:swivel guns', name: 'Two swivel guns', range: '18', S: '6', AP: '-', rules: ['Multiple Shots (2)'] }] },
  // (its six crew carry Mixed Weaponry, one of each, as a War Wagon's, p.44: the three guns all shoot; the ball & chain,
  // hook halberd and man catcher have no profile in the book, so all six fight with Strength 3. The blunderbuss is the
  // profile the War Wagon uses.)
  'upgrade:empire:steam-tank:Von Zeppel': { noSteamGun: true, flags: { platformCrew: 6 }, ranged: [
    { key: 'hochland long rifle', name: 'Hochland Long Rifle', range: '36', S: '5', AP: '-', rules: ['Sniper'], flags: { alsoShoots: true } },
    { key: 'repeater handgun', name: 'Repeater Handgun', range: '24', S: '5', AP: '-', rules: ['Multiple Shots (3)'], flags: { alsoShoots: true } },
    { key: 'blunderbuss', name: 'Blunderbuss', range: '12', S: '3', AP: '-1', rules: ['Multiple Shots (D3)', 'Volley Fire'], flags: { alsoShoots: true } }
  ] },
  // WAP Grand Cathay p.30
  'upgrade:grand-cathay:sky-lantern:Sky Bombs': { flags: { skyBombs: true } },
  // WAP Hobgoblins p.23
  'upgrade:hobgoblins:dread-maw:Slime Spray': { breath: { S: 1, rules: [], slime: true } },
  // WAP Kingdoms of Ind p.25
  'upgrade:kingdoms-of-ind:war-elephant:Mahout Expert': { flags: { mahout: true } },
  // WAP Kislev p.36 and WAP Wood Elves p.36: a second unit takes the field with the character (rules/gearCompanions.js)
  'upgrade:kislev:mother-ostankya:Chicken-Legged Hut': { companion: 'hut' },
  'upgrade:wood-elves:orion:Orion\'s Equerries': { companion: 'hounds' },
  // WAP Nippon (the Shinobi's poisons: rules/gearMore.js onPoisonWound)
  'upgrade:nippon:shinobi:Fauntei Shi': { attackFlags: { deathTouch: true } },
  'upgrade:nippon:shinobi:Night Milk': { attackFlags: { autoWoundOnHit: 6 } },
  'upgrade:nippon:shinobi:Snake Venom': { attackFlags: { snakeVenom: true } },
  'upgrade:nippon:shinobi:Spider Venom': { attackFlags: { spiderVenom: true } },
  // WAP O&G p.44: one more crew; while it lives (here: all game), Size Matters and no Fear Elves
  'upgrade:orcs-goblins:spear-chukka:Orc Bully': { rules: ['Size Matters'], noRules: ['Fear Elves'], extraCrew: 1 },
  'upgrade:orcs-goblins:rock-lobba:Orc Bully': { rules: ['Size Matters'], noRules: ['Fear Elves'], extraCrew: 1 },
  'upgrade:orcs-goblins:doom-diver-catapult:Orc Bully': { rules: ['Size Matters'], noRules: ['Fear Elves'], extraCrew: 1 },
  // WAP Chaos Dwarfs, Grand Cathay: the Ogre makes the machine Unit Strength 3
  'upgrade:chaos-dwarfs:dreadquake-mortar:Ogre Slave': { rules: ['Fear', 'Natural Armour (6+)', 'Line of Sight (2)'], usBonus: 2 },
  'upgrade:grand-cathay:fire-rain-rocket:Ogre Loader': { rules: ['Fear', 'Natural Armour (6+)', 'Line of Sight (2)'], usBonus: 2 },
  'upgrade:grand-cathay:grand-cannon:Ogre Loader': { rules: ['Fear', 'Natural Armour (6+)', 'Line of Sight (2)'], usBonus: 2 },
  // WAP High Elves p.33
  'upgrade:high-elves:flamespyre-phoenix:Cleansing Flames': { flags: { bonusVs: { tags: ['Daemon', 'Undead'], S: 1 } } },
  // WAP High Elves p.33
  'upgrade:high-elves:flamespyre-phoenix:Omen of Sacrifice': { auras: [{ radius: 6, who: 'friend', rules: ['Hatred'], only: 'Elf' }], flags: { omenSacrifice: true } },
  // WAP Lizardmen p.33
  'upgrade:lizardmen:dread-saurian:The Blazing Configuration of Chotec': { rules: ['Flaming Attacks', 'Impact Hits (2D6)'], flags: { impactS: 4 } },
  // WAP Daemons p.45 (rules/gearMore.js gearRoundStart)
  'upgrade:daemons-of-chaos:soul-grinder:Daemonbone Claw': { flags: { clawStrike: true } },
  // WAP Chaos Dwarfs p.35
  'upgrade:chaos-dwarfs:kolossus:Overdrive Switch': { flags: { overdrive: true } },
  // WAP Skaven: the four Verminlords
  'upgrade:skaven:verminlord:Warpseer': { lore: 'skaven-ruin', rules: ['Magical Ward (6+)'], flags: { castRerollSpell: 'Warp Lightning' }, ranged: [{ key: 'upgrade:scry-orb', name: 'Scry-orb', range: '12', S: '1', AP: '-', rules: [], flags: { shot: { kind: 'orb' } } }] },
  'upgrade:skaven:verminlord:Deceiver': { lore: 'skaven-stealth', hitPenalty: { missile: true, combat: false }, flags: { castRerollSpell: 'Skitterleap' }, melee: [{ key: 'upgrade:warpstiletto', name: 'Warpstiletto', S: 'S', AP: '-1', rules: ['Armour Piercing (1)', 'Poisoned Attacks', 'Magical Attacks'] }], ranged: [{ key: 'upgrade:doomstar', name: 'Doomstar', range: '8', S: '6', AP: '-', rules: ['Poisoned Attacks', 'Quick Shot'], flags: { shot: { kind: 'arcing' } } }] },
  'upgrade:skaven:verminlord:Corruptor': { lore: 'skaven-plague', flags: { castRerollSpell: '^Plague' }, melee: [{ key: 'upgrade:plaguereapers', name: 'Plaguereapers', S: 'S', AP: '-', rules: ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands', 'Always Strikes First', 'Magical Attacks'] }] },
  'upgrade:skaven:verminlord:Warbringer': { lore: 'skaven-ruin', flags: { castRerollSpell: 'Death Frenzy' }, melee: [{ key: 'upgrade:doom glaive and punch-dagger', name: 'Doom Glaive and Punch-dagger', S: 'S', AP: '-', rules: ['Extra Attacks (+1)', 'Parry (6+)', 'Requires Two Hands', 'Killing Blow', 'Multiple Wounds (D3)', 'Magical Attacks'] }] },
  // WAP Skaven (Boneripper Mk II)
  'upgrade:skaven:boneripper:Warpfire Braziers': { melee: [{ key: 'upgrade:warpfire braziers', name: 'Warpfire Braziers', S: 'S+1', AP: '-', rules: ['Flaming Attacks', 'Magical Attacks', 'Multiple Wounds (D3)'] }], attackFlags: { rerollWound: true }, flags: { contactToughness: true } },
  // WAP Bretonnia: one re-roll a game
  'upgrade:bretonnia:ballista:Wall Warden': { flags: { wardenHit: true } },
  'upgrade:bretonnia:field-trebuchet:Wall Warden': { flags: { wardenDie: true } },
  'upgrade:bretonnia:bombard:Wall Warden': { flags: { wardenDie: true } },
  // WAP Lizardmen p.33: six Skinks, two blowpipe shots each
  'upgrade:lizardmen:dread-saurian:Howdah': { usBonus: 6, ranged: [{ key: 'upgrade:howdah blowpipes', name: 'Howdah blowpipes', range: '12', S: '3', AP: '-', rules: ['Multiple Shots (12)', 'Poisoned Attacks', 'Quick Shot'] }] },
  // WAP Lizardmen
  'upgrade:lizardmen:slann-mage-priest:Skink Attendant': { usBonus: 1, flags: { extraAttack: { name: 'Skink Attendant', S: 3, rules: [] } } },
  // WAP O&G p.55
  'upgrade:orcs-goblins:arachnarok-spider:Catchweb Spidershrine': { flags: { knowsLore: true, channelPlus: 1 } },
  // WAP O&G p.57
  'upgrade:orcs-goblins:pump-wagon:Flappas': { flags: { dangerAtEndOnly: true } },
  // WAP Grand Cathay p.41 (no power level printed: the casting value, WAP Rulebook p.24)
  'upgrade:grand-cathay:terracotta-sentinel:Jade Sentinel': { flags: { moreBounds: [{ spell: 'life-earth-blood', power: 5 }] } },
  // WAP Amazons
  'upgrade:amazons:stegadon:Gyroscope of Eternal Radiance': { flags: { moreBounds: [{ spell: 'item-gyroscope', power: 9 }] } },
  // WAP Albion
  'upgrade:albion:fenbeasts:Leechloam': { flags: { leechloam: true } },
  'upgrade:albion:fenhulk:Leechloam': { flags: { leechloam: true } },
  // WAP Bretonnia p.20 (the stakes stand before the unit as long as it does not move from them: here, while it has not moved)
  'upgrade:bretonnia:longbowmen:Defensive Stakes': { flags: { stakes: true } },
  // WAP Wood Elves
  'upgrade:wood-elves:waywatchers:Traps': { flags: { traps: true } },
  // ---- upgrades that give a missile or Breath Weapon (2026-12-10) ----
  // WAP High Elves p.28
  'upgrade:high-elves:lothern-skycutter:Eagle Eye Bolt Thrower': { ranged: [{ key: 'upgrade:eagle eye bolt thrower', name: 'Eagle Eye Bolt Thrower', range: '36', S: '5', AP: '-1', rules: ['Armour Piercing (1)', 'Cumbersome', 'Multiple Wounds (D3)'], flags: { shot: { kind: 'bolt' } } }] },
  // WAP Albion p.20: a stone thrower of the Giant's own; a misfire wounds the Giant
  'upgrade:albion:giant:Throw Rocks': { ranged: [{ key: 'upgrade:throw rocks', name: 'Thrown rocks', range: '18', S: '4', AP: '-', rules: ['Multiple Wounds (D3)', 'Slow to Fire'], flags: { shot: { kind: 'stone', min: 6, holeS: 8, misfire: 'wound' } } }] },
  // WAP O&G p.55
  'upgrade:orcs-goblins:arachnarok-spider:Flinger': { ranged: [{ key: 'upgrade:flinger', name: 'Flinger', range: '48', S: '1', AP: '-', rules: ['Multiple Wounds (D3)'], flags: { shot: { kind: 'stone', min: 12, holeS: 3, misfire: 'nothing', weaken: true } } }] },
  // WAP Albion p.19: "may choose" these shots instead of the stone (rules/warMachines.js asks before it fires)
  'upgrade:albion:stone-thrower:Fire Pots': { ammo: { name: 'Fire Pots', min: 12, minRange: 12, range: 48, S: 3, holeS: 6, template: 5, mw: 'D3', flaming: true } },
  // WAP Albion p.15: the hawk flies as well as the Hunters' bows; the target tests Weapon Skill instead of a roll To Hit
  'upgrade:albion:hunters:War Hawks': { ranged: [{ key: 'upgrade:war hawks', name: 'War Hawks', range: '24', S: '3', AP: '-', rules: [], flags: { alsoShoots: true, shot: { kind: 'wsTest' } } }] },
  // WAP Dark Elves p.22: Strength (and shots) equal to the Hydra's Wounds left
  'upgrade:dark-elves:war-hydra:Fiery Breath': { breath: { S: 1, rules: ['Flaming Attacks'], notes: 'Strength equal to its remaining Wounds' } },
  'upgrade:dark-elves:war-hydra:Spit Fire': { ranged: [{ key: 'upgrade:spit fire', name: 'Spit Fire', range: '8', S: '1', AP: '-', rules: ['Flaming Attacks', 'Multiple Shots (1)', 'Quick Shot', 'Rapid Fire'], flags: { byWounds: true } }] },
  // WAP Albion p.17, p.22
  'upgrade:albion:fenbeasts:Fly-Infested Rotweed': { flags: { contactEnemyWSMinus: true } },
  'upgrade:albion:fenhulk:Fly-Infested Rotweed': { flags: { contactEnemyWSMinus: true } },
  'upgrade:albion:fenbeasts:Lifebloom Silt': { flags: { rerollRegen1: true } },
  'upgrade:albion:fenhulk:Lifebloom Silt': { flags: { rerollRegen1: true } },
  // WAP Araby p.24; WAP Kingdoms of Ind p.14
  'upgrade:araby:war-elephant:Mahout Expert': { flags: { rerollPanic: true } },
  'upgrade:kingdoms-of-ind:royal-elephant:Mahout Expert': { flags: { rerollPanic: true } },
  // WAP Beastmen p.29, p.35; WAP O&G p.57: one more D6 of Random Movement
  'upgrade:beastmen:spawn-of-chaos:Spawn of Slaanesh': { flags: { extraRandomD6: true } },
  'upgrade:beastmen:giant-spawn-of-chaos:Spawn of Slaanesh': { flags: { extraRandomD6: true } },
  'upgrade:orcs-goblins:pump-wagon:Out-rigga': { flags: { extraRandomD6: true } },
  // WAP Beastmen p.31; WAP Dark Elves p.20: one more Attack, Poisoned
  'upgrade:beastmen:manticore:Venom Tail': { flags: { extraAttack: { name: 'Venom Tail', rules: ['Poisoned Attacks'] } } },
  'upgrade:dark-elves:manticore:Venom Tail': { flags: { extraAttack: { name: 'Venom Tail', rules: ['Poisoned Attacks'] } } },
  // WAP Bretonnia p.20
  'upgrade:bretonnia:longbowmen:Braziers': { rangedRules: { match: 'longbow', rules: ['Flaming Attacks'] } },
  // WAP Chaos Dwarfs p.36
  'upgrade:chaos-dwarfs:kdaai-destroyer:Gore Blades': { flags: { hitBackOn1: 3 } },
  // WAP Daemons p.47: 6/9" (WAP has one range: the first, p.26), S4, Quick Shot, each hit D6 hits
  'upgrade:daemons-of-chaos:plague-drones:Death Heads': { ranged: [{ key: 'upgrade:death heads', name: 'Death Heads', range: '6', S: '4', AP: '-', rules: ['Quick Shot'], flags: { hitMultiplyD: 6 } }] },
  // WAP Dwarfs p.14
  'upgrade:dwarfs:slayers-of-legend:Beast Slayer': { flags: { laurels: true } },
  'upgrade:dwarfs:slayers-of-legend:Skaven Slayer': { flags: { attacksPerContact: true } },
  'upgrade:dwarfs:slayers-of-legend:Vampire Slayer': { attackFlags: { rerollWoundMinT: 5 } },
  // WAP Empire p.35 (that the Augur counts as part of the Command Group is not modelled: the order models are removed in)
  'upgrade:empire:sisters-of-sigmar:Augur': { attackFlags: { rerollHit1: true, rerollWound1: true } },
  // WAP Estalia p.21 (heavy lance, shield and barding: the army list's options)
  'upgrade:estalia:knights:Knights of the Righteous Spear': { attackFlags: { rerollWoundOnCharge: true } },
  // WAP Grand Cathay p.41
  'upgrade:grand-cathay:terracotta-sentinel:Warpstone Sentinel': { rules: ['Magical Attacks'], flags: { contactEnemyTMinus: true } },
  // WAP High Elves p.33 (no effect on Immunity (Ice Attacks): enemyStrengthMinus 'ice')
  'upgrade:high-elves:flamespyre-phoenix:Frostheart Phoenix': { noRules: ['Flaming Attacks', 'Immunity (Flaming Attacks)', 'Phoenix Reborn', 'Wake of Fire'], rules: ['Ice Attacks', 'Natural Armour (5+)'], flags: { enemyStrengthMinus: 'ice' } },
  // WAP Hobgoblins p.23
  'upgrade:hobgoblins:dread-maw:Poisonous Blood': { flags: { hitBackOnWound: 4 } },
  // WAP Lizardmen p.31, p.33
  'upgrade:lizardmen:stegadon:Ancient': { stats: { S: 1, I: -1, A: -1 }, rules: ['Natural Armour (6+)'] },
  'upgrade:lizardmen:dread-saurian:Quetzl\'s Flawless Heartstone': { rules: ['Stubborn'], set: { M: 5, T: 8 } },
  // WAP Norsca p.25
  'upgrade:norsca:cursed-ettin:Gibberer': { auras: [{ radius: 8, who: 'enemy', ld: -1, notRule: 'Immunity (Psychology)' }] },
  // WAP Ogre Kingdoms p.34
  'upgrade:ogre-kingdoms:stonehorn:Belligerent Charger': { flags: { rerollCharge: true } },
  'upgrade:ogre-kingdoms:stonehorn:Rockmane Elder': { flags: { enemyWoundPenalty: true } },
  // WAP O&G p.19 (the troop type: "Black Orc" kept as a rule for the army rules; weapon options: the army list)
  'upgrade:orcs-goblins:orc-bosses:Black Orc': { stats: { WS: 1 }, rules: ['Armed to da Teef', 'Immunity (Psychology)', 'Quell Animosity', 'Black Orc'] },
  // WAP O&G p.49
  'upgrade:orcs-goblins:trolls:River Trolls': { rules: ['Marsh Strider', 'River Strider'], hitPenalty: { combat: true, missile: false } },
  // WAP Empire p.20; WAP Estalia p.11 (a Pegasus mount's upgrade: on its rider's unit)
  'upgrade:empire:pegasus:Swift as the Wind': { flags: { chargeReroll1: true } },
  'upgrade:estalia:pegasus:Swift as the Wind': { flags: { chargeReroll1: true } },
  // WAP Grand Cathay p.41
  'upgrade:grand-cathay:terracotta-sentinel:Obsidian Sentinel': { rules: ['Magic Resistance (2)'], flags: { enemyCastMinus12: true } },
  // WAP Ogre Kingdoms p.35
  'upgrade:ogre-kingdoms:thundertusk:Fleshgreed': { attackFlags: { healOn6Wound: true } },
  // WAP Norsca p.25
  'upgrade:norsca:cursed-ettin:Scaled Horror': { rules: ['Natural Armour (4+)'], flags: { hitBackOnWoundD6: { S: 2, poisoned: true } } },
  // WAP Chaos Dwarfs p.35: a Breath Weapon only in close combat (rules/specialShots.js canBreathe refuses it in shooting)
  'upgrade:chaos-dwarfs:kolossus:Breath of Contempt': { breath: { S: 2, rules: ['Armour Piercing (2)'], combatOnly: true } },
  // WAP O&G p.57 (the Pump Wagon's Impact Hits: combat.js)
  'upgrade:orcs-goblins:pump-wagon:Spiky Roller': { flags: { impactSPlus: 1 } },
  'upgrade:orcs-goblins:pump-wagon:Giant Explodin\' Spores': { flags: { impactIAS: true } },
  // WAP Bretonnia p.19 (that the Grail Monk counts as part of the Command Group is not modelled: the order models are removed in)
  'upgrade:bretonnia:men-at-arms:Grail Monk': { flags: { steadfastRank: true } },
  // WAP Estalia p.21 (heavy lance, shield and barding: the army list's options; every model of the unit takes it)
  'upgrade:estalia:knights:Knights of the Blazing Sun': { flags: { chargeTargetMinusWSBS: true } },
  // WAP Tomb Kings p.22
  'upgrade:tomb-kings:ushabti:Aspect of Sobk': { attackFlags: { rerollHit1: true }, shootFlags: { rerollHit1: true } }
}
