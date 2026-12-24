import { spellById } from '../data/wap/lores.js'

// The unit card's wizard line: level, lore and each spell the wizard knows, from the WAP lore table (data/wap/lores.js)
export const wizardLine = u => `Level ${u.wizard.level} Wizard, ${u.wizard.lore.replace(/-/g, ' ')}: ` + u.wizard.spells.map(id => { const s = spellById(id); return s ? `${s.name} (${s.spellType}, ${s.castingValue}+, ${s.range})` : id }).join('; ')
