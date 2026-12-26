// THE ARMY SPELLS WITH THEIR OWN MECHANICS (WAP army books; the text of each is the spell's own, data/wap lores):
// rules/armySpells.js does what each says. `point: true` = the caster clicks a spot on the table for it.
const at = [
  'beastmen-wild-savage-dominion',
  'beastmen-change-pink-fire-of-change', 'chaos-daemons-change-pink-fire-of-change', 'frostland-ice-glacial-barrier',
  'frostland-tempest-invocation-of-the-ice-storm', 'lizardmen-geomancy-cavernous-crevasse', 'ogre-clans-great-maw-voracious-maw',
  'orcs-goblins-big-war-cry-raise-great-idol', 'orcs-goblins-bad-moon-call-da-moon', 'ratmen-ruin-pit-of-the-underworld',
  'ratmen-ruin-cracks-call', 'ratmen-plague-pestilent-breath', 'ratmen-plague-purulent-world-sores'
]
const others = [
  'beastmen-excess-titillating-delusions', 'chaos-daemons-excess-titillating-delusions',
  'beastmen-wild-traitor-kin', 'beastmen-plague-cloying-quagmire', 'chaos-daemons-plague-cloying-quagmire',
  'beastmen-excess-song-of-seduction', 'chaos-daemons-excess-song-of-seduction', 'knightland-lady-beguilement-of-blondel',
  'knightland-lady-doom-of-dol', 'knightland-lady-the-curse-of-the-lady', 'chaos-dwarfs-bullfather-doomroar', 'cathay-yin-missile-mirror',
  'cathay-yin-ancestral-warriors', 'high-elves-high-magic-glamour-of-loremage-prince', 'high-elves-high-magic-coruscation-of-flame',
  'high-elves-high-magic-forgefathers-unmaking', 'frostland-ice-bridge-of-ice', 'frostland-hags-the-forbidden-fens', 'frostland-hags-cursed-pledge',
  'lizardmen-geomancy-entomb', 'ogre-clans-great-maw-feast-of-the-fallen', 'orcs-goblins-bad-moon-cave-beast-lure',
  'orcs-goblins-bad-moon-mesmerise', 'orcs-goblins-spider-god-deadly-webbing', 'orcs-goblins-spider-god-web-of-fear',
  'ratmen-ruin-warp-shield', 'ratmen-ruin-madness', 'ratmen-stealth-stickypaws', 'ratmen-stealth-brittle-bone',
  'ratmen-stealth-pelt-of-the-assassin', 'desert-dead-old-desert-the-eternal-incantation-of-the-eternal-dead'
]
export const SPECIAL_SPELLS = Object.fromEntries([
  ...at.map(id => [id, { kind: 'special', id, target: 'template' }]),
  ...others.map(id => [id, { kind: 'special', id }])
])

// ---- spells the text parser only half read ----
// REPLACE: the whole spell is done by rules/armySpells.js (point: the caster clicks a spot)
const breaths = ['beastmen-wild-bray-scream', 'beastmen-plague-stream-of-corruption', 'chaos-daemons-plague-stream-of-corruption', 'cathay-yang-dragons-breath', 'frostland-ice-midwinters-kiss', 'frostland-hags-witchbrew', 'orcs-goblins-big-war-cry-green-puke', 'orcs-goblins-troll-magic-torrent-of-filth']
const lines = ['beastmen-excess-lash-of-excess', 'chaos-daemons-excess-lash-of-excess', 'chaos-dwarfs-bullfather-hell-hammer', 'hobgoblins-hiiyaaarrghh-gaze-of-brawn-khan', 'frostland-ice-frostbeam', 'frostland-tempest-biting-wind', 'orcs-goblins-big-war-cry-gaze-of-cunning', 'orcs-goblins-little-war-cry-gaze-of-brawn', 'lizardmen-geomancy-earth-line']
const templates = ['chaos-dwarfs-bullfather-lava-storm', 'frostland-hags-cursed-cauldron', 'orcs-goblins-big-war-cry-foot-of-brawn', 'frostland-ice-heart-of-winter', 'ratmen-ruin-scorch']
const whole = ['frostland-ice-death-frost', 'orcs-goblins-big-war-cry-eadbutt', 'ratmen-stealth-shadow-strike', 'ratmen-ruin-hexstorm', 'ratmen-plague-air-of-pestilence', 'ratmen-plague-plague', 'dark-elves-dark-magic-anchan-rogar-the-soul-stealer', 'wood-elves-elder-forest-cage-of-thorns', 'lizardmen-geomancy-ruination-of-cities', 'ogre-clans-great-maw-braingobbler', 'orcs-goblins-bad-moon-face-of-da-bad-moon', 'dogs-of-war-battle-magic-arrow-storm', 'beastmen-change-treason-of-change', 'chaos-daemons-change-treason-of-change', 'dark-elves-dark-magic-shroud-of-despair', 'hobgoblins-hiiyaaarrghh-brawn-khanll-fix-it']
for (const id of [...breaths, ...lines, ...templates]) SPECIAL_SPELLS[id] = { kind: 'special', id, target: 'template' }
for (const id of whole) SPECIAL_SPELLS[id] = { kind: 'special', id }

// ADD: what the parser read stays, and rules/armySpells.js adds what it missed (its entry is '+' and the id)
export const SPELL_ADDITIONS = [
  'dogs-of-war-battle-magic-sword-of-rezhebel', 'desert-dead-old-desert-sunlords-incantation-of-righteous-smiting', 'wood-elves-elder-forest-the-hidden-path',
  'wood-elves-elder-forest-the-twilight-host', 'high-elves-high-magic-flames-of-the-phoenix',
  'hobgoblins-hiiyaaarrghh-sneaky-stabbin', 'orcs-goblins-little-war-cry-sneaky-stabbin', 'hobgoblins-hiiyaaarrghh-nikkit-nikkit',
  'orcs-goblins-little-war-cry-nikkit-nikkit', 'beastmen-change-glean-magic', 'chaos-daemons-change-glean-magic',
  'frostland-hags-curse-of-the-ancient-witch', 'frostland-hags-vengeance-of-spirits', 'frostland-hags-hags-curse', 'frostland-tempest-curse-of-the-midnight-wind',
  'frostland-ice-ice-sheet', 'frostland-ice-crystal-sanctuary', 'lizardmen-geomancy-earthen-ramparts', 'orcs-goblins-bad-moon-spore-maws',
  'orcs-goblins-bad-moon-night-shroud', 'orcs-goblins-spider-god-chitinous-armour', 'orcs-goblins-troll-magic-rapid-regeneration',
  'frostland-ice-form-of-the-frostfiend', 'frostland-hags-form-of-the-ancient-widow', 'frostland-tempest-iceshard-blizzard',
  'ratmen-stealth-veil-of-shadows', 'orcs-goblins-savage-war-cry-the-evil-sun',
  'ratmen-ruin-death-frenzy', 'ratmen-ruin-warp-power', 'desert-dead-old-desert-soulweighers-incantation-of-vengeance'
]
// DONE: the parser already does the whole of it (the "unread" words only name its target or say it stays in play)
export const SPELL_COMPLETE = [
  // (a vortex's Wounds are put straight on the models, so Regeneration never has a say)
  'dark-elves-dark-magic-sorcerous-black-horror',
  // (the terrain spells: rules/spellEffectsArmies.js carries the units and the Earth Tremors)
  'lizardmen-geomancy-tectonic-shift', 'lizardmen-geomancy-uproot-the-mountains',
  'orcs-goblins-big-war-cry-bash-em-ladz', 'orcs-goblins-big-war-cry-fists-of-brawn', 'orcs-goblins-troll-magic-troll-brainz',
  'orcs-goblins-little-war-cry-cunning-save-uz', 'hobgoblins-hiiyaaarrghh-cunning-khan-save-uz'
]
