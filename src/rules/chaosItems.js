// The Warriors of Chaos' magic items, Gifts of Chaos and Chaotic Traits (magic-item__*.md), in the terms of items.js
// EFFECTS (merged into it there). Kept apart from chaos.js so items.js can load it with no other module.

// ---- the Warriors of Chaos' magic items, Gifts of Chaos and Chaotic Traits, in the terms of items.js EFFECTS ----
const INF_CAV = /Infantry|Cavalry/
export const CHAOS_EFFECTS = {
  // magic-item__daemonsword.md: each natural 1 To Hit hits the wielder's own unit (or the wielder) (combat.js)
  daemonsword: { weapon: true, flags: { daemonsword: true } },
  // magic-item__storms-wrath.md (Frydaal's): its Strength modifier only against models she charged this turn
  'storms-wrath': { weapon: true, flags: { chargeOnlyS: true } },
  // magic-item__obsidian-dread-glaive.md: a Heralds of Darkness Army of Infamy only (not offered)
  'obsidian-dread-glaive': { weapon: true, only: { never: 'only in a Heralds of Darkness Army of Infamy' } },
  'chaos-runesword': { weapon: true, stats: { WS: 1, I: 1 } }, // magic-item__chaos-runesword.md
  // magic-item__filth-mace.md: a model wounded by it tests Toughness or -1 Toughness until the end of the turn
  'filth-mace': { weapon: true, flags: { filthMace: true } },
  // magic-item__dagger-of-the-dark-pantheon.md: each Wound it costs the enemy, +1 to the wielder's next Casting/Dispel roll
  'dagger-of-the-dark-pantheon': { weapon: true, flags: { pantheon: true } },
  // magic-item__taskmasters-scourge.md: infantry; Command sub-phase Leadership test, +D3 Movement (commandItems.js)
  'taskmasters-scourge': { weapon: true, only: { troop: /Infantry/ } },
  // magic-item__spellthieving-sword.md: an enemy Wizard it wounds forgets a random spell
  'spellthieving-sword': { weapon: true, flags: { spellthief: true } },
  // magic-item__armour-of-the-damned.md: full plate; enemies re-roll successful To Hit rolls against the wearer in combat
  'armour-of-the-damned': { armour: { base: 4 }, flags: { damned: true } },
  'daemonic-platemail': { armour: { base: 4 }, stats: { T: 1, I: 1 }, only: { troop: INF_CAV } }, // magic-item__daemonic-platemail.md
  'crimson-armour-of-dargan': { armour: { base: 5 }, flags: { mwImmune: true }, only: { troop: INF_CAV } }, // magic-item__crimson-armour-of-dargan.md
  'talisman-of-the-carrion-crow': { rules: ['Regeneration (5+)', 'Poisoned Attacks'] },
  'crown-of-everlasting-conquest': { rules: ['Regeneration (5+)'] },
  // magic-item__talisman-of-the-soaring-eagle.md: MR (-2) and a 5+ Ward against Magical Attacks
  'talisman-of-the-soaring-eagle': { rules: ['Magic Resistance (-2)'], ward: { value: 5, magicalOnly: true } },
  'brazen-collar': { rules: ['Magic Resistance (-2)'] },
  // magic-item__banner-of-the-gods.md: no negative modifiers to its Leadership (as the Banner of the Lady's Grace)
  'banner-of-the-gods': { flags: { ladysGrace: true } },
  // magic-item__doom-totem.md: enemy units that can see its bearer -1 Leadership (leadership.js)
  'doom-totem': { flags: { doomTotem: true } },
  'banner-of-the-dark-powers': { bannerRules: ['Magic Resistance (-3)'] },
  // magic-item__blasted-standard.md: natural 1s re-rolled on Armour Saves in the Shooting phase (damage.js)
  'blasted-standard': { flags: { blasted: true } },
  // magic-item__banner-of-rage.md: Frenzy, never lost (units.js)
  'banner-of-rage': { bannerRules: ['Frenzy'], flags: { rage: true } },
  'icon-of-darkness': { flags: { shotAtPenalty: true } }, // magic-item__icon-of-darkness.md
  // magic-item__bloodskull-pendant.md: infantry; instead of its attacks, a S8 AP -1 hit on every enemy model in base contact
  'bloodskull-pendant': { only: { troop: /Infantry/ }, flags: { bloodskull: true } },
  // magic-item__rod-of-the-damned.md: The Summoning as a Bound spell, Power Level 2
  'rod-of-the-damned': { bound: { spell: 'the-summoning', power: 2 } },
  // magic-item__pendant-of-damnation.md: +1 Attacks for each Wound lost
  'pendant-of-damnation': { only: { troop: INF_CAV }, flags: { damnation: true } },
  'helm-of-many-eyes': { rules: ['Strike First', 'Stupidity'] }, // magic-item__helm-of-many-eyes.md
  'favour-of-the-gods': { flags: { favour: true } }, // magic-item__favour-of-the-gods.md: re-roll the Gaze of the Gods (single use)
  // magic-item__skull-of-katam.md: the bearer and every Wizard within 3" +1 to cast (magic.js)
  'skull-of-katam': { flags: { katam: true } },
  // magic-item__sceptre-of-power.md: +1 to Casting and Dispel rolls; a natural double: a S10 AP -3 hit on the bearer
  'sceptre-of-power': { flags: { dispelBonus: 1, sceptre: true } },
  // magic-item__infernal-puppet.md: an enemy Wizard within 15" casting rolls an extra D6, the highest discarded
  'infernal-puppet': { flags: { puppet: true } },
  // magic-item__grimoire-of-ogvold.md: knows all seven spells of its lore; casts no more a turn than its Level
  'grimoire-of-ogvold': { flags: { grimoire: true } },
  // magic-item__tome-of-the-dark-gods.md: Mark of Chaos Undivided; any Lore of Chaos spell for a discarded one (magic.js)
  'tome-of-the-dark-gods': { only: { rule: 'Mark of Chaos Undivided' }, flags: { darkGods: true } },
  'spell-familiar': { flags: { extraSpell: 1 } }, // magic-item__spell-familiar.md
  // ---- Gifts of Chaos (magic-items__gifts-of-chaos.md): the character, not its mount ----
  'dark-majesty': { flags: { darkMajesty: true } },
  'daemon-flesh': { flags: { daemonFlesh: true } }, // cannot be wounded on a roll of 2
  'extra-arm': { stats: { A: 1 } },
  'diabolic-splendour': { only: { troop: INF_CAV }, flags: { splendour: true } },
  'enchanting-aura': { only: { troop: INF_CAV }, flags: { enchanting: true } },
  'aura-of-pain': { flags: { auraOfPain: true } },
  'master-of-mortals': { flags: { masterOfMortals: true } },
  'acid-ichor': { flags: { acidIchor: true } },
  'poisonous-slime': { rules: ['Poisoned Attacks'] },
  // ---- Chaotic Traits (magic-items__chaotic-traits.md) ----
  'unnatural-fortitude': { flags: { fortitude: true } }, // +1 T unless in heavy or full plate armour (units.js)
  'dark-hearts': { only: { troop: INF_CAV }, flags: { darkHearts: true } },
  'longstriders': { flags: { longstriders: true } }, // Vanguard unless in heavy or full plate armour
  'enhanced-reflexes': { flags: { reflexes: true } }, // +2 Initiative fighting with a hand weapon
  'battle-hunger': { only: { troop: /Infantry/ }, flags: { battleHunger: true } },
  'brazen-will': { only: { troop: INF_CAV }, rules: ['Magic Resistance (-1)'] },
  // (Prophetic Foresight keeps enemy Scouts 18" and Ambushers 12" away: the deployment check is not in the game yet)
  'prophetic-foresight': { flags: { foresight: true } }
}

