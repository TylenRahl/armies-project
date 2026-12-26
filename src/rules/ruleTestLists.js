// TWO ARMIES MADE TO TEST THE RULES (TylenRahl, 2026-12-22: "test as many of the normal rules as possible, Vanguard etc."), offered with
// the other 2000-point lists on the Battle setup screen (defaultLists.js MORE_LISTS). Both pass checkList.
//
// DARK ELVES, 1980 points, one unit or character for each rule worth trying: Vanguard (Serpent Elves, Dark Riders: Fast Cavalry), Scouts
// (Shades, Shadowstalkers), Ambushers (Winged Elves, the Fleetmaster, Corsairs upgraded to Ambushers), Skirmishers, Fly (a Supreme Sorceress
// on a Dark Pegasus, Harpies, Winged Elves), Hidden (the Assassin), a Wizard of Level 4, a Battle Standard Bearer, Fast Cavalry, Independent
// (Harpies), chariots, a bolt thrower (a rank-by-rank bolt), Stupidity and Fear (Cold Ones), Frenzy, Poison, Killing Blow, Magic Resistance.
//
// BEASTMEN, 1981 points, as many Minotaurs as the army rules allow: the Doombull and a Gorebull and 24 Minotaurs in three units (9, 9, 6),
// the most that keeps Core at 25% and Special at 50% (found by trying every split); the rest Gor and Lesser Beast herds to fill the Core.

import { unitByNames } from './roster.js'

const D = 'dark-elves'
const B = 'beastmen'
const cmd = ['Leader (champion)', 'Musician', 'Standard bearer']

export const RULE_TEST_LISTS = [
  {
    name: 'Dark Elf rules test (2000)',
    army: D,
    points: 2000,
    builtIn: true,
    units: [
      unitByNames(D, 'sorceresses-supreme-sorceress', 1, { mount: 'Dark Pegasus', options: ['May take an additional Wizard Level'], command: ['General'] }),
      unitByNames(D, 'commanders-dreadmaster', 1, { armor: 'Medium armour', options: ['May take a shield'], command: ['Battle Standard Bearer'] }),
      unitByNames(D, 'murder-cult-assassin', 1, {}),
      unitByNames(D, 'raider-fleet-fleetmaster', 1, {}),
      unitByNames(D, 'dreadspears', 25, { command: cmd }),
      unitByNames(D, 'raider-fleet-corsairs', 10, { options: ['May be upgraded to Ambushers'], command: ['Leader (champion)', 'Musician'] }),
      unitByNames(D, 'dark-riders', 5, { options: ['May take Deathrain crossbows'], command: cmd }),
      unitByNames(D, 'harpies', 6, {}),
      unitByNames(D, 'serpent-elves', 5, { command: ['Leader (champion)'] }),
      unitByNames(D, 'shades', 5, {}),
      unitByNames(D, 'winged-elves', 5, {}),
      unitByNames(D, 'reaper-bolt-thrower', 1, {}),
      unitByNames(D, 'scourgerunner-chariot', 1, {}),
      unitByNames(D, 'cold-one-chariot', 1, {}),
      unitByNames(D, 'cold-one-knights', 5, { command: cmd }),
      unitByNames(D, 'shadowstalkers', 5, {}),
      unitByNames(D, 'doomfire-warlocks', 5, {})
    ]
  },
  {
    name: 'Minotaur rules test (2000)',
    army: B,
    points: 2000,
    builtIn: true,
    units: [
      unitByNames(B, 'minotaur-champions-doombull', 1, { command: ['General'] }),
      unitByNames(B, 'minotaur-champions-gorebull', 1, { command: ['Battle Standard Bearer'] }),
      unitByNames(B, 'minotaurs', 9, { command: cmd }),
      unitByNames(B, 'minotaurs', 9, { command: cmd }),
      unitByNames(B, 'minotaurs', 6, { command: cmd }),
      unitByNames(B, 'beast-herd', 45, { command: cmd }),
      unitByNames(B, 'lesser-beast-herd', 40, { command: cmd })
    ]
  }
]
