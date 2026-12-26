// THE BATTLE SCREEN'S STYLES AND COLOURS (Options > Table), after Void Wars' own choices (its src/ui/settings/theme.js:
// battle screen style, the Glass layouts, accent colours, light/dark, panel edges, type). The looks themselves are in
// src/ui/skins.css, keyed on classes this puts on <html>. Looks only: no rule of the game reads any of it.
// With everything at its first choice no class that changes anything is set, so the game looks as it always did.

import { ARMY_SKINS } from './armySkinTable.js'

const read = key => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, value) => { try { localStorage.setItem(key, value) } catch {} }

export const SKINS = {
  style: {
    key: 'wap.skin.style',
    cls: 'sk',
    choices: [
      { id: 'oldworld', label: 'earlier-edition', note: 'Blackened iron and brass, the look the game always had' },
      { id: 'bevel', label: 'Notched bevel', note: 'Blue-slate plates with blue light trim' },
      { id: 'glass', label: 'Glass', note: 'Blurred see-through panels with corner brackets' },
      { id: 'lectern', label: 'Lectern', note: 'A reading desk down the left: the roll log and unit card on parchment' },
      { id: 'banner', label: 'Banner', note: 'The turn on a red standard at the top' },
      { id: 'spotlight', label: 'Spotlight', note: 'A warm light on the table, the edges dark' },
      { id: 'throne', label: 'Throne', note: 'The turn and steps in a column on the left, the roll log a strip under the table' },
      // the army styles (ui/armySkins.css): Void Wars' army skins, on any army here
      { id: 'concord', army: true, label: 'Concord', note: 'Gunmetal with blue light bars' },
      { id: 'dominion', army: true, label: 'Dominion', note: 'Black-red iron, brass and blood' },
      { id: 'freemen', army: true, label: 'Freemen', note: 'Olive canvas, rivets, a green radio screen for the log' },
      { id: 'rukkas', army: true, label: 'Rukkas', note: 'Rusted scrap plate, crooked corners' },
      { id: 'phages', army: true, label: 'Phages', note: 'The bugs: violet flesh, bone carapace, magenta' },
      { id: 'isos', army: true, label: 'Isos', note: 'Pale composite panels with a teal edge' },
      { id: 'athanatoi', army: true, label: 'Athanatoi', note: 'Bone curves on midnight, emerald' },
      { id: 'dark', army: true, label: 'Dark Athanatoi', note: 'Violet razor cuts on black' },
      { id: 'katharos', army: true, label: 'Katharos', note: 'Black living metal, stepped corners, green glow' },
      { id: 'gilt', army: true, label: 'Gilt', note: 'Gold on black, scooped corners, oxblood buttons' },
      { id: 'parchment', army: true, label: 'Parchment', note: 'Ink on parchment, red rubrics, steel buttons' }
    ]
  },
  colour: {
    key: 'wap.skin.colour',
    cls: 'acc',
    choices: [
      ...['own', 'gold', 'blue', 'green', 'pink', 'crimson', 'amber', 'teal', 'violet', 'steel']
        .map(id => ({ id, label: id === 'own' ? 'Style\'s own' : id[0].toUpperCase() + id.slice(1) })),
      // one for each army: its main colour (ui/skins.css)
      ...ARMY_SKINS.map(a => ({ id: a.id, label: a.label, note: a.note }))
    ]
  },
  mode: {
    key: 'wap.skin.mode',
    cls: 'mode',
    choices: [{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }]
  },
  edge: {
    key: 'wap.skin.edge',
    cls: 'edge',
    choices: [
      { id: 'own', label: 'Style\'s own' },
      { id: 'corners', label: 'Two corners' },
      { id: 'all', label: 'Four corners' },
      { id: 'hairline', label: 'Hairline' },
      { id: 'double', label: 'Double hairline' },
      { id: 'glow', label: 'Glow' },
      { id: 'rule', label: 'Top rule' },
      { id: 'none', label: 'None' }
    ]
  },
  type: {
    key: 'wap.skin.type',
    cls: 'font',
    choices: [
      { id: 'oldworld', label: 'earlier-edition' },
      { id: 'armybook', label: 'Army Book' },
      { id: 'system', label: 'System' },
      { id: 'mono', label: 'Terminal' },
      { id: 'serif', label: 'Serif' }
    ]
  }
}

// the stored choice of one setting ('style', 'colour', 'mode', 'edge', 'type'), or its first
export function skin (name) {
  const { key, choices } = SKINS[name]
  const id = read(key)
  return choices.some(c => c.id === id) ? id : choices[0].id
}

export function setSkin (name, id) {
  if (!SKINS[name].choices.some(c => c.id === id)) return
  write(SKINS[name].key, id)
  applySkins()
}

// the classes on <html> for the stored choices. 'tinted' is on whenever the colours differ from the plain earlier-edition.
export function skinClasses () {
  const out = Object.keys(SKINS).map(name => `${SKINS[name].cls}-${skin(name)}`)
  if (SKINS.style.choices.find(c => c.id === skin('style')).army) out.push('army')
  if (skin('style') !== 'oldworld' || skin('colour') !== 'own' || skin('mode') !== 'dark') out.push('tinted')
  return out
}

export function applySkins () {
  if (typeof document === 'undefined') return
  const html = document.documentElement
  const ours = [...html.classList].filter(c => c === 'tinted' || c === 'army' || Object.values(SKINS).some(s => c.startsWith(`${s.cls}-`)))
  html.classList.remove(...ours)
  html.classList.add(...skinClasses())
}
