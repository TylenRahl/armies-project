// Spell sweep part 2: structured effects for the army-book lores the generic parser left manual or partial. Keyed by lore + spell slug
// and registered for every army that owns that lore. Page numbers are WAP <Army> (sources/text/<army>.txt, '=== PAGE n ===' markers).
// Still manual: Cave Beast Lure, Mesmerise, Call da Moon, Deadly Webbing, Web of Fear, Raise Great Idol, Entomb, Cavernous Crevasse (template placed
// by hand), Glamour of Loremage Prince, Forgefather's Unmaking, Missile Mirror, Ancestral Warriors, Beguilement, Doom of Dol, Curse of the Lady, Feast of the Fallen,
// Voracious Maw, Itchy Nuisance etc. where listed in docs/rules/spell-coverage.md.
const NMP = 'next-magic-phase'; const RIP = 'remains-in-play'
const flag = (f, duration = NMP) => ({ kind: 'flag', flag: f, duration })
const touch = (o) => ({ kind: 'vortex', template: 'small', firstMove: { artillery: 1 }, later: 'artillery-random', ...o })
const build = (army, lore, map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [`${army}-${lore}-${k}`, v]))

export const TK_SPELLS = build('desert-dead', 'old-desert', {
  'the-desert-incantation-of-the-desert-wind': { kind: 'bonus-move', dist: 'M' }, // p.5
  'sunlords-incantation-of-righteous-smiting': { kind: 'multi', partial: true, unparsed: 'The additional missile shot is not applied.', effects: [{ kind: 'augment', stat: 'A', delta: 1, duration: NMP }] }, // p.5
  'moonladys-incantation-of-protection': { kind: 'grant-rule', rule: 'Magical Ward (5+)', duration: NMP }, // p.5
  'soulweighers-incantation-of-vengeance': { kind: 'hex', stat: 'M', delta: '-D3', duration: NMP, partial: true, unparsed: 'All terrain counting as Dangerous Terrain is not applied.' }, // p.5
  'the-quaking-incantation-of-quaking-horror': { kind: 'hex', stat: 'Ld', multiply: true, delta: 0.5, duration: NMP }, // p.5 (halved, rounded up)
  'the-hasty-incantation-of-urgency': { kind: 'bonus-move', dist: '3D6' }, // p.5
  'lionesss-incantation-of-the-skullstorm': touch({ onTouch: { kind: 'hits-extra', S: 5, panic: true } }) // p.5
})
const BATTLE = {
  'flight-of-zimmeran': { kind: 'bonus-move', dist: 10 }, // p.5 (Fly 10)
  'dread-of-aramar': flag('treats-foes-as-fear'), // p.5, read by combat.js fearBonus
  'arcane-urgency': { kind: 'bonus-move', dist: 'M' }, // p.5
  'hands-of-karkora': flag('karkora'), // p.5, read by combat.js (to-hit caps)
  'gleaming-arrow': { kind: 'hits', count: 'D3', S: 4, target: 'single-model' }, // p.5
  'manacle-of-caloe': { kind: 'hex', stat: 'M', multiply: true, delta: 0.5, duration: NMP } // p.5
}
export const DW_SPELLS = build('dogs-of-war', 'battle-magic', BATTLE)
const GEO = {
  'tectonic-shift': { kind: 'terrain-move', distance: '2D3', partial: true, unparsed: 'Units in the terrain do not move with it; Earth Tremors are not applied.' }, // p.4
  'uproot-the-mountains': { kind: 'terrain-summon', terrain: 'hill', diameter: 6, partial: true, unparsed: 'Removing an existing hill and Earth Tremors are not done.' }, // p.4
  'telepathic-summons': { kind: 'relocate', within: 12, from: 'caster' }, // p.4
  'gravitic-redirection': { kind: 'per-model-roll', need: 4, wound: { ignoresArmour: true } } // p.4
}
export const LM_SPELLS = build('lizardmen', 'geomancy', GEO)
export const GC_SPELLS = {
  ...build('cathay', 'yin', {
    'cloak-of-jet': flag('no-enemy-spells'), // p.4, read by magic.js spellTargets
    'talons-of-night': touch({ onTouch: { kind: 'hits-extra', S: 4, ap: 1 } }) // p.4
  }),
  ...build('cathay', 'yang', { 'jade-shield': { kind: 'grant-rule', rule: 'Magical Ward (6+)', duration: NMP } }) // p.5
}
export const WE_SPELLS = build('wood-elves', 'elder-forest', {
  'tree-singing': { kind: 'terrain-move', terrain: 'wood', distance: 'D6+1' }, // p.5
  'spiteful-torrent': touch({ onTouch: { kind: 'hits-extra', S: 2, ap: 1 } }), // p.5
  'madrigal-of-greening': { kind: 'terrain-summon', terrain: 'wood', diameter: 12 }, // p.5
  'the-call-of-the-hunt': { kind: 'multi', effects: [{ kind: 'bonus-move', dist: '2D6', toward: 'enemy' }, { kind: 'augment', stat: 'A', delta: 1, duration: NMP }] }, // p.5
  'verdurous-harmony': { kind: 'heal', wounds: 'D3', models: true, target: 'all-friendly-within-12' }, // p.5
  'sapping-blight': { kind: 'multi', effects: [{ kind: 'hex', stat: 'S', delta: -1, duration: RIP }, { kind: 'hex', stat: 'T', delta: -1, duration: RIP }] } // p.5
})
export const BT_SPELLS = build('knightland', 'lady', {
  'steed-of-the-lady': { kind: 'bonus-move', dist: 'M' }, // p.4
  'the-ladys-gift': { kind: 'grant-rule', rule: 'Regeneration (6+)', duration: RIP }, // p.4
  'shield-of-the-lady': { kind: 'augment', stat: 'reroll', what: 'armourSave', which: 'failed', duration: NMP } // p.4
})
export const DE_SPELLS = build('dark-elves', 'dark-magic', {
  'death-spasm': { kind: 'multi', effects: [{ kind: 'tests-wound', count: 'D3', stat: 'T' }, { kind: 'contact-hits' }] }, // p.4
  'power-of-darkness': { kind: 'multi', effects: [{ kind: 'augment', stat: 'S', delta: 1, duration: NMP }, { kind: 'power-dice', count: 'D3', sixWound: true }] }, // p.4
  'anchan-rogar-the-soul-stealer': { kind: 'multi', partial: true, unparsed: 'The caster does not gain Wounds back for unsaved Wounds.', effects: [{ kind: 'per-model-roll', need: 5, wound: { ignoresArmour: true } }] }, // p.4
  'sorcerous-black-horror': touch({ template: 'small', onTouch: { kind: 'test-per-wound', stat: 'S' }, partial: true, unparsed: 'The Regeneration clause is not applied.' }) // p.4
})
export const HE_SPELLS2 = build('high-elves', 'high-magic', {
  'hand-of-glory': { kind: 'choose-stat', stats: ['WS', 'BS', 'I', 'M'], roll: 'D3' } // p.4
})
export const CD_SPELLS = build('chaos-dwarfs', 'bullfather', {
  'magma-pool': { kind: 'teleport', distance: 12 }, // p.5
  'curse-of-bullfather': { kind: 'hits', count: '2D6', countMinus: 'T', S: 4, toWound: 4, target: 'single-model', ignoresArmour: true }, // p.5 (hits Wound on 4+)
  'flaming-hide': { kind: 'grant-rule', rule: 'Blazing Body', duration: RIP }
})
export const OK_SPELLS = build('ogre-clans', 'great-maw', {
  'the-great-maw-awakens': touch({ onTouch: { kind: 'test-split', stat: 'I', pass: { S: 3 }, fail: { S: 7, multipleWounds: 'D6' } } }) // p.5
})
export const HG_SPELLS = build('hobgoblins', 'hiiyaaarrghh', {
  'the-hand-of-brawn-khan': { kind: 'teleport', distance: '4D6' }, // p.4
  'itchy-nuisance': { kind: 'stat-drain', stats: ['M', 'I'], roll: 'D6', duration: NMP }, // p.4
  'oi-gerroff': { kind: 'shove', distance: '2D3', collide: { count: 'D6', S: 3 } }, // p.4
  'cunning-khan-wants-ya': { kind: 'hits', count: 'D3', S: 10, target: 'single-model' } // p.4
})
export const OG2_SPELLS = build('orcs-goblins', 'bad-moon', {
  'curse-of-da-bad-moon': touch({ onTouch: { kind: 'random-stat', table: [[[1, 2], 'I'], [[3, 4], 'S'], [[5, 6], 'T']] } }) // p.8
})
export const OG3_SPELLS = {
  ...OG2_SPELLS,
  ...build('orcs-goblins', 'savage-war-cry', { 'breath-of-cunning': { kind: 'bonus-move', dist: 10 }, 'the-evil-sun': touch({ onTouch: { kind: 'hits-extra', S: 5 }, partial: true, unparsed: 'Savage Orc re-rolls of 1 are not applied.' }) }), // p.6
  ...build('orcs-goblins', 'spider-god', { 'scuttling-terrors': { kind: 'bonus-move', dist: 'M' }, 'scuttletide': touch({ template: 'large', onTouch: { kind: 'hits-extra', S: 2, poisoned: true } }) }), // p.9
  ...build('orcs-goblins', 'troll-magic', { 'foetid-whirlpool': touch({ onTouch: { kind: 'dangerous' } }) }) // p.10
}
