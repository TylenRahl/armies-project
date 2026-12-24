// THE ARMY SPELLS WITH THEIR OWN MECHANICS (WAP army books; the text of each is the spell's own, data/wap lores):
// rules/armySpells.js does what each says. `point: true` = the caster clicks a spot on the table for it.
const at = [
  'beastmen-wild-savage-dominion',
  'beastmen-tzeentch-pink-fire-of-tzeentch', 'daemons-of-chaos-tzeentch-pink-fire-of-tzeentch', 'kislev-ice-glacial-barrier',
  'kislev-tempest-invocation-of-the-ice-storm', 'lizardmen-geomancy-cavernous-crevasse', 'ogre-kingdoms-great-maw-voracious-maw',
  'orcs-goblins-big-waaagh-raise-great-idol', 'orcs-goblins-bad-moon-call-da-moon', 'skaven-ruin-pit-of-the-underworld',
  'skaven-ruin-cracks-call', 'skaven-plague-pestilent-breath', 'skaven-plague-purulent-world-sores'
]
const others = [
  'beastmen-slaanesh-titillating-delusions', 'daemons-of-chaos-slaanesh-titillating-delusions',
  'beastmen-wild-traitor-kin', 'beastmen-nurgle-cloying-quagmire', 'daemons-of-chaos-nurgle-cloying-quagmire',
  'beastmen-slaanesh-song-of-seduction', 'daemons-of-chaos-slaanesh-song-of-seduction', 'bretonnia-lady-beguilement-of-blondel',
  'bretonnia-lady-doom-of-dol', 'bretonnia-lady-the-curse-of-the-lady', 'chaos-dwarfs-hashut-doomroar', 'grand-cathay-yin-missile-mirror',
  'grand-cathay-yin-ancestral-warriors', 'high-elves-high-magic-glamour-of-teclis', 'high-elves-high-magic-coruscation-of-finreir',
  'high-elves-high-magic-vauls-unmaking', 'kislev-ice-bridge-of-ice', 'kislev-hags-the-forbidden-fens', 'kislev-hags-cursed-pledge',
  'lizardmen-geomancy-entomb', 'ogre-kingdoms-great-maw-feast-of-the-fallen', 'orcs-goblins-bad-moon-squig-lure',
  'orcs-goblins-bad-moon-mesmerise', 'orcs-goblins-spider-god-deadly-webbing', 'orcs-goblins-spider-god-web-of-fear',
  'skaven-ruin-warp-shield', 'skaven-ruin-madness', 'skaven-stealth-stickypaws', 'skaven-stealth-brittle-bone',
  'skaven-stealth-pelt-of-the-assassin', 'tomb-kings-nehekhara-djedras-incantation-of-the-eternal-dead'
]
export const SPECIAL_SPELLS = Object.fromEntries([
  ...at.map(id => [id, { kind: 'special', id, target: 'template' }]),
  ...others.map(id => [id, { kind: 'special', id }])
])

// ---- spells the text parser only half read ----
// REPLACE: the whole spell is done by rules/armySpells.js (point: the caster clicks a spot)
const breaths = ['beastmen-wild-bray-scream', 'beastmen-nurgle-stream-of-corruption', 'daemons-of-chaos-nurgle-stream-of-corruption', 'grand-cathay-yang-dragons-breath', 'kislev-ice-midwinters-kiss', 'kislev-hags-witchbrew', 'orcs-goblins-big-waaagh-green-puke', 'orcs-goblins-troll-magic-torrent-of-filth']
const lines = ['beastmen-slaanesh-lash-of-slaanesh', 'daemons-of-chaos-slaanesh-lash-of-slaanesh', 'chaos-dwarfs-hashut-hell-hammer', 'hobgoblins-hiiyaaarrghh-gaze-of-gork-khan', 'kislev-ice-frostbeam', 'kislev-tempest-biting-wind', 'orcs-goblins-big-waaagh-gaze-of-mork', 'orcs-goblins-little-waaagh-gaze-of-gork', 'lizardmen-geomancy-earth-line']
const templates = ['chaos-dwarfs-hashut-lava-storm', 'kislev-hags-cursed-cauldron', 'orcs-goblins-big-waaagh-foot-of-gork', 'kislev-ice-heart-of-winter', 'skaven-ruin-scorch']
const whole = ['kislev-ice-death-frost', 'orcs-goblins-big-waaagh-eadbutt', 'skaven-stealth-shadow-strike', 'skaven-ruin-warpstorm', 'skaven-plague-air-of-pestilence', 'skaven-plague-plague', 'dark-elves-dark-magic-anchan-rogar-the-soul-stealer', 'wood-elves-athel-loren-cage-of-thorns', 'lizardmen-geomancy-ruination-of-cities', 'ogre-kingdoms-great-maw-braingobbler', 'orcs-goblins-bad-moon-face-of-da-bad-moon', 'dogs-of-war-battle-magic-arrow-storm', 'beastmen-tzeentch-treason-of-tzeentch', 'daemons-of-chaos-tzeentch-treason-of-tzeentch', 'dark-elves-dark-magic-shroud-of-despair', 'hobgoblins-hiiyaaarrghh-gork-khanll-fix-it']
for (const id of [...breaths, ...lines, ...templates]) SPECIAL_SPELLS[id] = { kind: 'special', id, target: 'template' }
for (const id of whole) SPECIAL_SPELLS[id] = { kind: 'special', id }

// ADD: what the parser read stays, and rules/armySpells.js adds what it missed (its entry is '+' and the id)
export const SPELL_ADDITIONS = [
  'dogs-of-war-battle-magic-sword-of-rezhebel', 'tomb-kings-nehekhara-ptras-incantation-of-righteous-smiting', 'wood-elves-athel-loren-the-hidden-path',
  'wood-elves-athel-loren-the-twilight-host', 'high-elves-high-magic-flames-of-the-phoenix',
  'hobgoblins-hiiyaaarrghh-sneaky-stabbin', 'orcs-goblins-little-waaagh-sneaky-stabbin', 'hobgoblins-hiiyaaarrghh-nikkit-nikkit',
  'orcs-goblins-little-waaagh-nikkit-nikkit', 'beastmen-tzeentch-glean-magic', 'daemons-of-chaos-tzeentch-glean-magic',
  'kislev-hags-curse-of-the-ancient-witch', 'kislev-hags-vengeance-of-spirits', 'kislev-hags-hags-curse', 'kislev-tempest-curse-of-the-midnight-wind',
  'kislev-ice-ice-sheet', 'kislev-ice-crystal-sanctuary', 'lizardmen-geomancy-earthen-ramparts', 'orcs-goblins-bad-moon-spore-maws',
  'orcs-goblins-bad-moon-night-shroud', 'orcs-goblins-spider-god-chitinous-armour', 'orcs-goblins-troll-magic-rapid-regeneration',
  'kislev-ice-form-of-the-frostfiend', 'kislev-hags-form-of-the-ancient-widow', 'kislev-tempest-iceshard-blizzard',
  'skaven-stealth-veil-of-shadows', 'orcs-goblins-savage-waaagh-the-evil-sun',
  'skaven-ruin-death-frenzy', 'skaven-ruin-warp-power', 'tomb-kings-nehekhara-usirians-incantation-of-vengeance'
]
// DONE: the parser already does the whole of it (the "unread" words only name its target or say it stays in play)
export const SPELL_COMPLETE = [
  // (a vortex's Wounds are put straight on the models, so Regeneration never has a say)
  'dark-elves-dark-magic-arnzipals-black-horror',
  // (the terrain spells: rules/spellEffectsArmies.js carries the units and the Earth Tremors)
  'lizardmen-geomancy-tectonic-shift', 'lizardmen-geomancy-uproot-the-mountains',
  'orcs-goblins-big-waaagh-bash-em-ladz', 'orcs-goblins-big-waaagh-fists-of-gork', 'orcs-goblins-troll-magic-troll-brainz',
  'orcs-goblins-little-waaagh-mork-save-uz', 'hobgoblins-hiiyaaarrghh-mork-khan-save-uz'
]
