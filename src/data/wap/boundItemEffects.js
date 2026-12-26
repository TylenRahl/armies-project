// MAGIC ITEMS THAT HOLD A BOUND SPELL (WAP Rulebook p.24; each item's own page is in the army book). Either the item
// names a lore spell, cast at the Power Level it prints or at the spell's casting value, or its spell is its own and
// is written in itemSpells.js. Items that hold a spell the engine cannot run yet are left as printed text.
import { bound, ward, combo } from './effectHelpers.js'

const own = (id, power) => bound(`item-${id}`, power)
export const BOUND_ITEM_EFFECTS = {
  albion: { 'harp-of-dagda': own('harp-of-dagda', 5) },
  beastmen: {
    'staff-of-darkness': bound('beastmen-wild-viletide', 5),
    'horn-of-the-great-hunt': bound('beastmen-wild-bestial-surge', 4)
  },
  'chaos-dwarfs': {
    'furnace-blast-gem': bound('chaos-dwarfs-bullfather-hell-hammer', 13),
    'malignant-totem': combo(bound('chaos-dwarfs-bullfather-breath-of-hatred', 5), { kind: 'aura', radius: 1, who: 'enemy', ld: -1 }),
    'gauntlets-of-punishment': own('gauntlets-of-punishment', 6)
  },
  'chaos-daemons': {
    'banner-of-infernal-fire': own('banner-of-infernal-fire', 8),
    'banner-of-change': own('banner-of-change', 7)
  },
  'dogs-of-war': { 'scroll-of-lykos': bound('dogs-of-war-battle-magic-arcane-urgency', 7) },
  empire: { 'the-silver-horn': own('the-silver-horn', 7) },
  'cathay': {
    'robes-of-shang-yang': combo(bound('cathay-yang-wall-of-wind-and-fire', 10), ward(6, { vs: 'missile' })),
    'alchemists-mask': bound('metal-transmutation-of-lead', 12),
    'icon-of-the-spirit-dragon': bound('cathay-yin-ancestral-warriors', 13)
  },
  halflings: { 'jade-sickle': bound('life-regrowth', 9) },
  'high-elves': {
    'murders-ring-of-fury': bound('high-elves-high-magic-fury-of-murder', 7),
    'ring-of-corin': bound('high-elves-high-magic-forgefathers-unmaking', 13)
  },
  'kingdoms-of-ind': { 'staff-of-brahambhu': own('staff-of-brahambhu', 11) },
  lizardmen: {
    'rod-of-the-storm': bound('heavens-urannons-thunderbolt', 11),
    displacement: bound('lizardmen-geomancy-tectonic-shift', 8)
  },
  'ogre-clans': { bangstick: own('bangstick', 8) },
  ratmen: {
    'storm-banner': bound('ratmen-ruin-howling-hexgale', 7),
    hexscroll: own('hexscroll', 9)
  },
  'desert-dead': { 'staff-of-ravening': own('staff-of-ravening', 5) },
  'wood-elves': { 'a-befuddlement-of-mischiefs': own('befuddlement-of-mischiefs', 7) }
}
