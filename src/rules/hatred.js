// Who counts as what for Hatred (X). WAP Rulebook p.46 (Hatred). Armies are told apart by their army id; Undead and
// Daemonic models by their own special rules as well. (Moved out of the Old World orders.js; the Empire's own rules
// are in armies/empire.js.)
// Who is who, for Hatred (X) and the like. Armies are told apart by their army id; Undead and
// Daemonic models by their own special rules as well.
const ELVES = new Set(['high-elf-realms', 'wood-elf-realms', 'dark-elves'])
export const isElf = u => ELVES.has(u?.army)
const has = (u, name) => [...(u?.special || [])].some(r => r === name || r.startsWith(name + ' ('))
const KINDS = [
  [/^all enemies$/i, () => true],
  [/^enemy wizards?$/i, b => [...(b.special || [])].some(r => /^(Level \d )?Wizard$/.test(r))],
  [/^(enemy )?characters?$/i, b => (b.troopType || []).includes('Character')],
  [/^orcs? (&|and) goblins?$/i, b => b.army === 'orc-and-goblin-tribes'],
  [/^undead( models)?$/i, b => has(b, 'Undead') || ['vampire-counts', 'tomb-kings-of-khemri'].includes(b.army)],
  [/^warriors of chaos$/i, b => b.army === 'warriors-of-chaos'],
  [/^(beastmen brayherds|beasts of chaos|beastmen)$/i, b => b.army === 'beastmen-brayherds'],
  [/^daemonic( models)?$/i, b => has(b, 'Daemonic') || b.army === 'daemons-of-chaos'],
  // (an army named: High Elves are the High Elf Realms' models, not every elf)
  [/^high elves$/i, b => b.army === 'high-elf-realms'],
  [/^wood elves$/i, b => b.army === 'wood-elf-realms'],
  [/^dark elves$/i, b => b.army === 'dark-elves'],
  [/^elves$/i, b => isElf(b)],
  // (magic-item__dwarf-hide-banner.md: the Dwarfs' army)
  [/^dwarfs$/i, b => b.army === 'dwarfen-mountain-holds'],
  [/^skaven$/i, b => b.army === 'skaven'],
  // (special-rules__daemon-of-khorne.md and the rest: a god's Daemons — the same reading as daemons.js godOf)
  [/^daemons? of (khorne|nurgle|slaanesh|tzeentch)$/i, (b, part) => { const g = part.split(' ').pop().toLowerCase(); return [...(b?.special || [])].some(r => r.toLowerCase() === `daemons of ${g}` || r.toLowerCase() === `daemon of ${g}`) }]
]
// Does a unit with these rules hate `b`? tow: special-rules__hatred.md: "Hatred (X)" names whom.
export function hates (rules, b) {
  for (const r of rules.filter(r => r.startsWith('Hatred'))) {
    const inside = (r.match(/\(([^)]*)\)/) || [])[1] || 'all enemies'
    // ('Orcs & Goblins' is one name; elsewhere '&' joins two: 'Beastmen Brayherds & Daemonic models')
    for (const part of inside.replace(/Orcs? & Goblins?/gi, 'Orcs and Goblins').split(/[+,&]/).map(x => x.trim()).filter(Boolean)) {
      const k = KINDS.find(([re]) => re.test(part))
      // (a name that is none of the kinds: the enemy's unit name or army, as a whole word)
      if (k ? k[1](b, part) : part.length > 2 && new RegExp(`\\b${part.replace(/s$/i, '').replace(/[^\w ]/g, '')}`, 'i').test(b.name + ' ' + (b.army || '').replace(/-/g, ' '))) return true
    }
  }
  return false
}
