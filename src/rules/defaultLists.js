// The ready-made armies the game offers: two legal ~2000-point Warhammer Armies Project lists,
// The Empire (Reikland Host) and Orcs & Goblins (Grimgut's Waaagh!). Both obey the army
// composition of WAP Rulebook p.83 and pass checkList (roster.js). Plain gear, no magic items
// (WAP magic items are not in the builder yet). MORE_LISTS: a 500-point starter army for each of the 26 armies.

import { unitByNames } from './roster.js'
import { QUICK_LISTS } from './quickLists.js'
import { RULE_TEST_LISTS } from './ruleTestLists.js'

const E = 'empire'
const O = 'orcs-goblins'

export const DEFAULT_LISTS = [
  {
    name: 'Reikland Host (2000)',
    army: E,
    points: 2000,
    builtIn: true,
    units: [
      unitByNames(E, 'commanders-general', 1, { mount: 'Warhorse', armor: 'Heavy armour', options: ['May take a shield'], command: ['General'] }),
      unitByNames(E, 'commanders-captain', 1, { armor: 'Medium armour', options: ['May take a shield'], command: ['Battle Standard Bearer'] }),
      unitByNames(E, 'warrior-priests-of-sigmar-warrior-priest', 1, {}),
      unitByNames(E, 'halberdiers', 30, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(E, 'spearmen', 30, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(E, 'handgunners', 25, { command: ['Leader (champion)', 'Musician'] }),
      unitByNames(E, 'crossbowmen', 15, { command: ['Leader (champion)'] }),
      unitByNames(E, 'demilancers', 8, { command: ['Leader (champion)', 'Musician'] }),
      unitByNames(E, 'knights', 8, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(E, 'greatswords', 15, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(E, 'outriders', 5, { command: ['Leader (champion)'] }),
      unitByNames(E, 'great-cannon', 1, {}),
      unitByNames(E, 'helblaster-volley-gun', 1, {}),
      unitByNames(E, 'steam-tank', 1, {})
    ]
  },
  {
    name: 'Grimgut\'s Waaagh! (2000)',
    army: O,
    points: 2000,
    builtIn: true,
    units: [
      unitByNames(O, 'orc-bosses-orc-warboss', 1, { command: ['General'] }),
      unitByNames(O, 'orc-bosses-orc-big-boss', 1, { command: ['Battle Standard Bearer'] }),
      unitByNames(O, 'orc-shamans-weirdboy', 1, {}),
      unitByNames(O, 'orc-boyz', 35, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(O, 'orc-boyz', 30, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(O, 'arrer-boyz', 20, { command: ['Leader (champion)', 'Musician'] }),
      unitByNames(O, 'goblin-gitz', 30, { command: ['Leader (champion)', 'Musician'] }),
      unitByNames(O, 'wolf-riders', 10, { command: ['Leader (champion)', 'Musician'] }),
      unitByNames(O, 'black-orcs', 20, { command: ['Leader (champion)', 'Musician', 'Standard bearer'] }),
      unitByNames(O, 'boar-chariot', 1, {}),
      unitByNames(O, 'trolls', 3, {}),
      unitByNames(O, 'rock-lobba', 1, {}),
      unitByNames(O, 'doom-diver-catapult', 1, {}),
      unitByNames(O, 'spider-riders', 5, {}),
      unitByNames(O, 'giant', 1, {})
    ]
  }
]

// the 500-point starter armies, one per army (src/rules/quickLists.js, made by tools/quick-lists.mjs)
export const MORE_LISTS = [...QUICK_LISTS, ...RULE_TEST_LISTS]
