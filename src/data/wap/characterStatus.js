// WHERE A CHARACTER'S OWN GEAR IS HANDLED when it is not a structured item effect (tools/character-coverage.mjs reads
// this to know an item, upgrade or equipment word is done). Each value says where, or why it cannot be mechanical:
//   'hook: <file>'           made to work by an army hook (src/rules/armies/*.js) or another rules file
//   'flavour: <why>'         nothing in it changes a roll or a move (a name, a story)
//   'outside: <why>'         it acts outside the battle the game plays (list building, campaigns)
// Keys: a fixed item's id (fixed:<army>:<unit>:<item>), an upgrade 'upgrade:<army>:<unit id>:<upgrade name>', or an
// equipment word 'equip:<army>:<word>'.
export const CHARACTER_STATUS = {
  // (the Liber Mortis' casting bonus and spell work; its drawback needs the book destroyed, and nothing in the game destroys
  // an Arcane Item)
  'fixed:tomb-kings:arkhan-the-black:liber-mortis': 'outside: its bonuses work (tkEsFixedEffects.js); nothing in the game can destroy an Arcane Item, so the loss never happens',
  // ---- Skaven (2026-12-05) ----
  // (Bloodroar: the WAP Rulebook has no Leadership test caused by Terror — Terror is Fear and Immunity (Fear/Terror), p.44,
  // and Fear a combat result bonus, p.41 — so the extra dice has no test to change)
  'fixed:kingdoms-of-ind:mhogli:helmet-of-the-dark-beast': 'outside: its re-roll is of Terror tests, and the WAP Rulebook has none (p.41, p.44); its 6+ armour save works (lastFixedEffects.js)',
  'upgrade:daemons-of-chaos:soul-grinder:Warp Gaze': 'hook: src/rules/armies/daemons-of-chaos.js machineType (p.45)',
  'upgrade:daemons-of-chaos:soul-grinder:Baleful Torrent': 'hook: src/rules/armies/daemons-of-chaos.js machineType (p.45)',
  'upgrade:daemons-of-chaos:soul-grinder:Phlegm Bombardment': 'hook: src/rules/armies/daemons-of-chaos.js machineType (p.45)',
  'upgrade:empire:imperial-griffon:Bloodroar': 'outside: WAP Rulebook p.41, p.44 have no Terror test to roll it on',
  'upgrade:lizardmen:carnosaur:Bloodroar': 'outside: WAP Rulebook p.41, p.44 have no Terror test to roll it on',
  'upgrade:skaven:warlock-engineers:Supercharged Warp-Power Accumulator': 'hook: src/rules/armies/skaven.js castDiceMax (p.19)',
  'upgrade:skaven:warlock-engineers:Upgraded Warp-Energy Condenser': 'hook: src/rules/armies/skaven.js channelRoll (p.19)',
  'upgrade:skaven:warlock-engineers:Warlock Optics': 'hook: src/rules/armies/skaven.js stat BS and rulesOf Sniper (p.19)',
  'upgrade:skaven:warlock-engineers:Warp-Blades': 'hook: src/rules/armies/skaven.js castModifier (p.19)',
  'equip:skaven:warp-blades': 'hook: src/rules/armies/skaven.js fieldUnit + castModifier (Ikit Claw p.56, p.19)',
  'equip:skaven:supercharged warp-power accumulator': 'hook: src/rules/armies/skaven.js fieldUnit + castDiceMax (p.56, p.19)',
  'equip:skaven:upgraded warp-energy condenser (see warlock engineers)': 'hook: src/rules/armies/skaven.js fieldUnit + channelRoll (p.56, p.19)',
  // ---- chariot scythes, every army ----
  'equip:skaven:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:dark-elves:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:chaos-dwarfs:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:daemons-of-chaos:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:tomb-kings:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:orcs-goblins:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:beastmen:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:ogre-kingdoms:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:norsca:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:albion:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:kislev:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:grand-cathay:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:kingdoms-of-ind:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:hobgoblins:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:araby:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:amazons:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:lizardmen:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:empire:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:bretonnia:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:high-elves:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:wood-elves:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:dwarfs:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:dogs-of-war:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:estalia:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:halflings:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  'equip:nippon:scythes': 'hook: src/rules/units.js fieldUnit (Impact Hits (D6+1), WAP Rulebook p.54)',
  // ---- High Elves ----
  'fixed:high-elves:eltharion-the-grim:may-be-mounted-on-stormwing-115-points': 'outside: not an item, a mount option the book layout put in the items list (the Stormwing is a mount choice)',
  // ---- Amazons ----
  'fixed:amazons:melandra-hawkeye:blade-of-the-hawk': 'hook: src/rules/armies/amazons.js toHit and extraAttacks (WAP Amazons p.25)',
  // ---- Nippon ----
  'fixed:nippon:empress-himiko:sacred-jewel-of-eight': 'hook: src/rules/armies/nippon.js toHitAgainst (WAP Nippon p.41)',
  // ---- Dwarfs (2026-12-05) ----
  'equip:dwarfs:fire thrower': 'hook: src/rules/armies/dwarfs.js machineType (WAP Dwarfs p.29: the rulebook fire thrower, p.73)',
  'equip:dwarfs:steam gun': 'hook: src/rules/damage.js equip (the Gyrocopter shoots its steam gun as a Breath Weapon, specialShots.js)',
  'equip:dwarfs:steam gun (see gyrocopters)': 'hook: src/rules/damage.js equip (the Gyrobomber, as the Gyrocopter)',
  'equip:dwarfs:the grudge-raker has the following profile: range:       strength:      special rules: 15/30"           5          armour piercing (1)': 'hook: src/rules/armies/dwarfs.js fieldUnit (Grimm Burloksson, WAP Dwarfs p.48)',
  'equip:dwarfs:dwarf-crafted': 'hook: src/rules/armies/dwarfs.js fieldUnit (part of the Grudge-raker profile, p.48)',
  'equip:dwarfs:multiple shots (2d3)': 'hook: src/rules/armies/dwarfs.js fieldUnit (part of the Grudge-raker profile, p.48)',
  'equip:high-elves:fiery breath (high elves)': 'hook: src/rules/damage.js equip (the Sun Dragon\'s Breath Weapon, kit.breath)',
  'equip:high-elves:lion cloak': 'hook: src/rules/armies/high-elves.js rulesOf + damage.js saveFor (Natural Armour 6+ against missiles, p.3)',
  'equip:empire:ball & chain': 'hook: src/rules/combat.js War Wagon crew, vehicles.js WAP_ASSORTED_COMBAT (Flail, each hit D3 hits, p.44)',
  'equip:empire:hook halberd': 'hook: src/rules/combat.js War Wagon crew, vehicles.js WAP_ASSORTED_COMBAT (Polearm, +1 To Hit against cavalry, p.44)',
  'equip:empire:man catcher': 'hook: src/rules/combat.js War Wagon crew, vehicles.js WAP_ASSORTED_COMBAT (Killing Blow, p.44)',
  'equip:empire:steam cannon': 'hook: src/rules/armies/empire.js Steam Engine + warMachines.js isSteamCannon (p.47)',
  'equip:empire:steam gun': 'hook: src/rules/armies/empire.js Steam Engine + specialShots.js breathe (p.47)',
  'equip:skaven:pavise': 'hook: src/rules/damage.js saveFor (4+ against missiles to the front, p.29)',
  'equip:skaven:gas mask': 'hook: src/rules/armies/skavenRules.js censerTests (+2 Toughness, p.3)',
  'equip:skaven:tail weapon': 'hook: src/rules/armies/skaven.js rulesOf (Extra Attacks (+1), p.3)',
  'equip:daemons-of-chaos:harvester cannon': 'hook: src/rules/armies/daemons-of-chaos.js machineType (grapeshot only, misfire a Wound, p.45)',
  'equip:daemons-of-chaos:skull cannon': 'hook: src/rules/armies/daemons-of-chaos.js machineType (cannon 12-48 S10 D6/D3 Flaming, p.46)',
  'equip:dark-elves:sea dragon cloak': 'hook: src/rules/damage.js saveFor (Natural Armour 5+ against missiles, p.3)',
  'equip:norsca:fur cloak': 'hook: src/rules/damage.js saveFor (Natural Armour 6+ against missiles, p.3)',
  'equip:amazons:amulet of the moon': 'hook: src/rules/armies/amazons.js toHitAgainst + toHitShotAgainst (-1 To Hit, p.3)',
  'equip:dogs-of-war:prism of power': 'hook: src/rules/armies/dogs-of-war.js magicPool (p.53)',
  'equip:dogs-of-war:compass of meteoric silver': 'flavour: the opponent names the unit with most magic items; every unit card already lists its items (p.53)',
  'equip:dogs-of-war:phial of poison': 'hook: src/rules/actions.js beginBattle (D3 enemy characters nominated, 4+ one Wound down, no saves, p.47)',
  'upgrade:dogs-of-war:norsemen:Fur Cloak': 'hook: src/rules/damage.js saveFor (a fur cloak in the options: Natural Armour (6+) against missiles)',
  'upgrade:empire:steam-tank:Sigmar\'s Hammer': 'hook: src/rules/armies/empire.js (no cannon or gun, 4 Steam Points to the Engine, Impact Hits (2D6), re-roll 1s on armour saves, p.47-48)'
}
