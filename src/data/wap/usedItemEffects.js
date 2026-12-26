// MAGIC ITEMS THEIR PLAYER USES, once a game: offered as a "Use ..." button (rules/commandItems.js; the fields are
// described at `use` in effectHelpers.js). Each is an army magic item whose whole text is "at this moment, gain this
// for this long"; the text is the army book's.
import { use } from './effectHelpers.js'

const REGEN = 'Regeneration (4+)'
export const USED_ITEM_EFFECTS = {
  albion: { 'ardagh-chalice': use({ when: 'turn', stats: { S: 1, T: 1, A: 1 }, last: 'next' }) },
  araby: { 'horn-of-shadhavar': use({ when: 'turn', radius: 12, stats: { Ld: 1 }, last: 'next' }) },
  knightland: {
    'battle-stone-of-the-marquis': use({ when: 'combat', stats: { A: 3 }, noMount: true })
  },
  'chaos-daemons': { 'the-bloody-shackle': use({ when: 'phase', rules: [REGEN] }) },
  'dark-elves': { 'gem-of-nightmares': use({ when: 'any-turn', unit: true, rules: ['Terror'] }) },
  dwarfs: {
    'healing-salve-of-hearthmother': use({ when: 'turn', heal: 'D3' }),
    'resounding-starmetal-horn': use({ when: 'turn', radius: 12, stats: { Ld: 1 } })
  },
  'cathay': {
    'alchemists-elixir-of-iron-skin': use({ when: 'phase', rules: ['Natural Armour (3+)'] }),
    'alchemists-elixir-of-puissance': use({ when: 'phase', stats: { S: 1, A: 1 } }),
    'alchemists-elixir-of-venom': use({ when: 'phase', rules: ['Poisoned Attacks'] })
  },
  hobgoblins: { 'spirit-banner': use({ when: 'turn', unit: true, rules: ['Ethereal'] }) },
  'kingdoms-of-ind': {
    'nectar-of-the-gods': use({ when: 'phase', heal: 10, rules: [REGEN], last: 'next' }),
    'shankha-shell-horn': use({ when: 'combat', radius: 12, rules: ['Devastating Charge'] })
  },
  frostland: { 'steppe-hunters-horn': use({ when: 'phase', unit: true, rules: ['Multiple Wounds (D3)'] }) },
  northland: { 'vial-of-troll-blood': use({ when: 'combat', rules: ['Unbreakable'] }) },
  'ogre-clans': {
    'alvagr-rune-tokens': use({ when: 'combat', rules: ['Ice Attacks'] }),
    'tokens-of-the-everwinter': use({ when: 'combat', noMount: true, stats: { S: 1 }, rules: ['Always Strikes First', 'Natural Armour (5+)'] })
  },
  'orcs-goblins': {
    'dokk-juice': use({ when: 'any-turn', rules: [REGEN] }),
    'crunchy-shinies': use({ when: 'turn', stats: { M: 2, I: 2 } }),
    'fungus-wine': use({ when: 'turn', unit: true, rules: ['Immunity (Psychology)'], last: 'next' }),
    'noggs-banner-of-butchery': use({ when: 'combat', unit: true, noMount: true, stats: { A: 1 } })
  },
  ratmen: { skalm: use({ when: 'any-turn', heal: 10 }) },
  'desert-dead': { 'hieratic-jar': use({ when: 'magic', power: 'D3' }) },
  'wood-elves': { 'wardroth-horn': use({ when: 'combat', noMount: true, radius: 12, stats: { A: 1 } }) }
}
