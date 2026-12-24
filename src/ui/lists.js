// The army list builder: pick an army and a points limit, add units, set their size, weapons,
// armour, mount, options and command, and save. Lists live in localStorage under LIST_KEY; the
// default lists (src/rules/defaultLists.js) are always offered as well.
//
// THE LAYOUT: the 40k builder's Classic layout, which is better organised. A top bar with the
// points; on the left the army's categories, each with the units taken and an add button per entry;
// in the middle ONE unit at a time, its choices grouped under headings; on the right the checks.
// The markup and class names are the 40k builder's (src/ui/roster.js, src/ui/screens.css), copied,
// not imported: the 40k builder is full of 40k rules.

import { statsBlock, fieldedFor } from './unitStats.js'
import { mountOptions, PLAYABLE, ARMY_NAMES, armyEntries, findEntry, newUnit, unitCost, checkList, itemChoices, fanaticsAllowed, FANATIC_POINTS, canBeRegiment, detachmentChoices, nextKey, isWizardSel, optionOffered, onlyWhy, oneOnly, loresFor, champItemChoices, compositionFor } from '../rules/roster.js'
import { DEFAULT_LISTS, MORE_LISTS } from '../rules/defaultLists.js'
import { QUIRK_NAMES, quirkProblems } from '../rules/armies/dogs-of-war.js'
import { NETTER_ENTRIES } from './netters.js'
import { loreById, LORES } from '../data/wap/lores.js'
import { ruleHelp } from '../data/wap/ruleHelp.js'
import { spellTicks, infoButton } from './spellPicker.js'
import { explain, hideTip } from './helpTip.js'
import { optionHelp, mountHelp } from '../data/wap/optionHelp.js'
import { wizardLevel } from '../rules/magic.js'

// a lore's name in the lists (data/wap/lores.js: all 42 WAP lores are in the game); a lore id the data does not know
// is marked so it is never chosen by mistake
const loreLabel = l => loreById(l)?.name || `${l.replace(/-/g, ' ')} (not playable yet)`
import { isPlayableMountName } from '../rules/mounts.js'
import { spriteKey } from '../view/spriteMap.js'

// What a dropdown of choices is about, from what is in it. The book heads most of them only "May choose one of the
// following", and the first list of a character is sometimes not weapons at all (Black Orc / Savage Orc, Wizard levels).
const WEAPON = /weapon|spear|lance|bow|pistol|handgun|flail|polearm|axe|sword|blade|gauntlet|whip|sling|javelin|blunderbuss|rifle|musket|halberd|hammer|ironfist|censer|staff|glaive|buckler|shield|pipe|stars?\b|claw|club|mace|glaive|bombs|knives/i
export function choiceLabel (choices, heading = '') {
  const names = choices.map(c => c.name).filter(n => n !== 'None' && n !== 'As listed')
  if (!names.length) return heading || 'Choice'
  if (names.every(n => /wizard/i.test(n))) return 'Wizard level'
  if (names.every(n => /^mark of/i.test(n))) return 'Mark'
  if (names.every(n => /^(light|medium|heavy)? ?armou?r\b/i.test(n))) return 'Armour'
  if (names.every(n => WEAPON.test(n))) return 'Weapons'
  if (heading && !/^may (choose|take) (one|any)( of the following)?$/i.test(heading)) return heading.replace(/^may /i, '').replace(/^./, c => c.toUpperCase())
  return 'Upgrade'
}

export const LIST_KEY = 'ow-army-lists'

export function savedLists () {
  try { return JSON.parse(localStorage.getItem(LIST_KEY) || '[]') } catch { return [] }
}
function storeLists (lists) {
  try { localStorage.setItem(LIST_KEY, JSON.stringify(lists)) } catch {}
}
export function allLists () {
  return [...DEFAULT_LISTS, ...MORE_LISTS, ...savedLists()]
}

const CAT_NAMES = { lords: 'Lords', heroes: 'Heroes', characters: 'Lords and Heroes together', core: 'Core', special: 'Special', rare: 'Rare', mercenaries: 'Mercenaries' }
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  for (const k of kids) e.append(k)
  return e
}

// the unit pictures (the battle's own manifest, view/board.js), loaded once
let manifest = null
let manifestLoad = null
function loadManifest (then) {
  if (manifest || manifestLoad) return
  manifestLoad = fetch('/images/manifest.json').then(r => r.json()).then(m => { manifest = m; then() }).catch(() => {})
}

export function showLists ({ onBack }) {
  const host = document.getElementById('lists')
  host.hidden = false
  let list = { name: 'New army', army: PLAYABLE[0], points: 2000, units: [] }
  let sel = -1            // the unit shown in the middle (an index into list.units)
  let loadOpen = false    // the Load screen: a folder for each army
  let folder = null       // the folder open in it ('mine', or an army id)
  let boardZoom = null    // the Board's size: null fits every unit in view
  let boardWide = false   // the Board fills the screen, without the unit column
  let boardOpen = false   // the middle shows the whole list stood on a table instead of one unit

  function render () {
    loadManifest(render)
    hideTip()
    if (sel >= list.units.length) sel = list.units.length - 1
    const check = checkList(list)
    // every render rebuilds the page: keep the left column where it was scrolled to (otherwise
    // adding a unit throws the sidebar back to the top)
    const sideScroll = host.querySelector('.sidebar')?.scrollTop || 0
    host.replaceChildren()
    const wrap = el('div', { className: 'ow-builder' })
    wrap.append(topBar(check))
    if (loadOpen) { wrap.append(loadMenu()); host.append(wrap); return }
    // (with the Board on the Checks column is dropped, so the table gets its width)
    const wide = boardOpen && boardWide
    const body = el('div', { className: 'builder-body' + (boardOpen ? ' board-on' : '') + (wide ? ' board-wide' : '') })
    if (!wide) body.append(sidebar(check))
    body.append(boardOpen ? boardPanel() : mainPanel(check))
    if (!boardOpen) body.append(checksPanel(check))
    wrap.append(body)
    host.append(wrap)
    if (!wide) body.querySelector('.sidebar').scrollTop = sideScroll
    if (boardOpen) fitBoard()
  }

  // shrink the Board until every unit is in view; with a size chosen by hand, use that and scroll
  function fitBoard () {
    const view = host.querySelector('.board-scroll')
    const table = view?.querySelector('.ow-board')
    if (!table) return
    table.style.zoom = 1
    const fit = Math.min(1, view.clientHeight / table.scrollHeight, view.clientWidth / table.scrollWidth)
    table.style.zoom = boardZoom ?? Math.max(0.25, fit * 0.99)
  }

  // ---- the top bar: the list's name, army, points used of the limit, Load / Save / Back
  function topBar (check) {
    const bar = el('div', { className: 'top-bar' })
    bar.append(el('div', { className: 'top-bar-title', textContent: 'Army Lists' }))
    const name = el('input', { className: 'list-name', value: list.name, size: 18, title: 'The list\'s name (Save keeps it under this name)' })
    name.oninput = () => { list.name = name.value }
    const army = el('select', { className: 'list-army' })
    for (const a of PLAYABLE) army.append(el('option', { value: a, textContent: ARMY_NAMES[a], selected: a === list.army }))
    army.onchange = () => { list = { ...list, army: army.value, units: [] }; sel = -1; render() }
    bar.append(name, army)
    const over = check.total > list.points
    const pts = el('input', { className: 'points-limit', type: 'number', value: list.points, min: 500, step: 250, title: 'The points limit' })
    pts.onchange = () => { list.points = +pts.value || 2000; render() }
    const pct = Math.min(100, Math.round(100 * check.total / (list.points || 1)))
    bar.append(el('div', { className: 'points-display' },
      el('div', {},
        el('span', { className: 'points-used' + (over ? ' over' : ''), textContent: String(check.total) }),
        el('span', { className: 'points-total' }, ' / ', pts, ' pts'),
        el('div', { className: 'points-bar-wrap' }, el('div', { className: 'points-bar' + (over ? ' over' : ''), style: `width:${pct}%` })))))
    const load = el('button', { className: 'validate-btn' + (loadOpen ? ' on' : ''), textContent: 'Load' })
    load.onclick = () => { loadOpen = !loadOpen; folder = null; render() }
    const board = el('button', { className: 'validate-btn' + (boardOpen ? ' on' : ''), textContent: 'Board', title: 'Every unit in the list stood on a table' })
    board.onclick = () => { boardOpen = !boardOpen; render() }
    const save = el('button', { className: 'validate-btn go', textContent: 'Save' })
    save.onclick = () => {
      const lists = savedLists().filter(l => l.name !== list.name)
      lists.push(structuredClone({ ...list, saved: true }))
      storeLists(lists)
      render()
    }
    const back = el('button', { className: 'validate-btn', textContent: 'Back' })
    back.onclick = () => { host.hidden = true; onBack() }
    bar.append(board, load, save, back)
    return bar
  }

  // ---- Load: folders on the left (your own saved lists, then one per army), the lists in the open one on the right
  function loadMenu () {
    const all = allLists()
    const mine = savedLists()
    const armies = PLAYABLE.filter(a => all.some(l => l.army === a)).sort((a, b) => ARMY_NAMES[a].localeCompare(ARMY_NAMES[b]))
    folder ??= armies.includes(list.army) ? list.army : mine.length ? 'mine' : armies[0]
    const folders = el('div', { className: 'load-folders' })
    const tab = (id, name, count) => {
      const b = el('button', { className: 'load-folder' + (folder === id ? ' on' : '') },
        el('span', { textContent: `${folder === id ? '\u{1F4C2}' : '\u{1F4C1}'} ${name}` }), el('span', { className: 'load-count', textContent: String(count) }))
      b.onclick = () => { folder = id; render() }
      folders.append(b)
    }
    tab('mine', 'My saved lists', mine.length)
    for (const a of armies) tab(a, ARMY_NAMES[a], all.filter(l => l.army === a).length)

    const files = el('div', { className: 'load-files' })
    const card = l => {
      const open = el('button', { className: 'load-card' },
        el('b', { textContent: l.name }),
        el('span', { textContent: [folder === 'mine' ? ARMY_NAMES[l.army] : null, `${checkList(l).total} / ${l.points} pts`, `${l.units.length} units`].filter(Boolean).join(' · ') }))
      open.onclick = () => { list = structuredClone(l); delete list.saved; delete list.builtIn; sel = list.units.length ? 0 : -1; loadOpen = false; render() }
      const row = el('div', { className: 'load-row' }, open)
      if (l.saved) {
        const del = el('button', { className: 'load-delete', textContent: '✕', title: 'Delete this saved list' })
        del.onclick = () => { if (confirm(`Delete the saved list "${l.name}"?`)) { storeLists(savedLists().filter(x => x.name !== l.name)); render() } }
        row.append(del)
      }
      return row
    }
    const group = (title, lists, empty) => {
      files.append(el('div', { className: 'section-label', textContent: title }))
      if (!lists.length) files.append(el('div', { className: 'empty-text', textContent: empty }))
      for (const l of [...lists].sort((a, b) => a.points - b.points || a.name.localeCompare(b.name))) files.append(card(l))
    }
    if (folder === 'mine') group('My saved lists', mine, 'Nothing saved yet: build a list and press Save')
    else {
      group('Your lists', mine.filter(l => l.army === folder), 'You have not saved a list for this army')
      group('Ready-made lists', all.filter(l => l.army === folder && !l.saved), 'No ready-made list for this army')
    }
    return el('div', { className: 'load-browser' }, folders, files)
  }

  // ---- the left column: a heading per category with its share of the points, the units taken
  // (green edge legal, red edge with a problem), then a button per entry to add one
  function sidebar (check) {
    const side = el('div', { className: 'sidebar entry-list' })
    const entries = armyEntries(list.army)
    const comp = compositionFor(list.army)
    for (const cat of Object.keys(CAT_NAMES)) {
      const of = entries.filter(e => e.category === cat)
      if (!of.length) continue
      const sec = el('div', { className: 'sidebar-section' })
      const p = check.byCat[cat] || 0
      const rule = comp[cat] || {}
      const limit = rule.max != null ? `up to ${Math.round(rule.max * 100)}%` : rule.min != null ? `at least ${Math.round(rule.min * 100)}%` : ''
      const bad = (rule.max != null && p > rule.max * list.points) || (rule.min != null && p < rule.min * list.points)
      sec.append(el('div', { className: 'sidebar-heading' + (bad ? ' bad' : '') }, el('span', { textContent: `${CAT_NAMES[cat]} · ${p} pts${limit ? ' · ' + limit : ''}` })))
      list.units.forEach((u, i) => {
        const e = findEntry(list.army, u.entryId)
        if (e.category !== cat) return
        const mine = unitProblems(check, e)
        const row = el('div', { className: `sidebar-slot ${mine.length ? 'invalid' : 'valid'}${i === sel ? ' active' : ''}${u.detachmentOf ? ' detachment' : ''}`, title: mine.join('\n') })
        row.onclick = () => { sel = i; render() }
        const rm = el('button', { className: 'slot-remove', textContent: '✕', title: 'Remove' })
        rm.onclick = ev => { ev.stopPropagation(); removeUnit(i) }
        row.append(el('span', { className: 'slot-name', textContent: (u.detachmentOf ? '↳ ' : '') + e.name }),
          el('span', { className: 'slot-badge', textContent: String(u.count) }),
          el('span', { className: 'slot-pts', textContent: String(unitCost(e, u).total) }), rm)
        sec.append(row)
      })
      for (const e of of) {
        const b = el('button', { className: 'add-slot-btn' }, el('span', { textContent: '+ ' + e.name }), el('span', { textContent: `${e.points}`, className: 'pts' }))
        b.onclick = () => { list.units.push(newUnit(e)); sel = list.units.length - 1; render() }
        sec.append(b)
      }
      side.append(sec)
    }
    return side
  }

  // another unit just like this one, straight after it: its size, weapons, options and items. Not what an army has only
  // one of (the General, the Battle Standard), and not the spells, which two Wizards may not share
  function copyUnit (i) {
    const u = list.units[i]
    const e = findEntry(list.army, u.entryId)
    const twin = structuredClone(u)
    twin.command = (twin.command || []).filter(c => !/^(general|battle standard bearer|the hierophant)$/i.test(e.command[c]?.name || ''))
    delete twin.chosenSpells
    if (twin.key) twin.key = nextKey(list)
    list.units.splice(i + 1, 0, twin)
    sel = i + 1
    render()
  }

  function removeUnit (i) {
    // removing a regiment removes its detachments too
    const k = list.units[i].key
    list.units.splice(i, 1)
    if (k) list.units = list.units.filter(x => x.detachmentOf !== k)
    if (sel >= i) sel = Math.max(list.units.length ? 0 : -1, sel - 1)
    render()
  }

  // the list's problems that name this entry (checkList words each one "<entry name>: ...")
  const unitProblems = (check, e) => check.problems.filter(p => p.startsWith(e.name + ':') || p.startsWith(e.name + ' '))

  // ---- the right column: the army composition by category, then every problem checkList found
  function checksPanel (check) {
    const panel = el('div', { className: 'checks-panel' })
    panel.append(el('div', { className: 'val-title', textContent: 'Checks' }),
      el('div', { className: 'val-source', textContent: 'Grand Army composition and the army list rules' }))
    const item = (pass, text) => el('div', { className: `val-item ${pass ? 'pass' : 'fail'}` }, el('span', { className: `val-icon ${pass ? 'pass' : 'fail'}`, textContent: pass ? '✓' : '✕' }), el('span', { className: 'val-text', textContent: text }))
    panel.append(item(check.total <= list.points, `${check.total} of ${list.points} points`))
    const comp = compositionFor(list.army)
    for (const [cat, rule] of Object.entries(comp)) {
      const p = check.byCat[cat] || 0
      if (rule.max != null) panel.append(item(p <= rule.max * list.points, `${CAT_NAMES[cat]}: ${p} points, up to ${Math.round(rule.max * 100)}% (${Math.floor(rule.max * list.points)})`))
      if (rule.min != null) panel.append(item(p >= rule.min * list.points, `${CAT_NAMES[cat]}: ${p} points, at least ${Math.round(rule.min * 100)}% (${Math.ceil(rule.min * list.points)})`))
    }
    // (the points and percentage problems are already the rows above)
    const others = check.problems.filter(p => !/is over the .*-point limit$/.test(p) && !/^(lords|heroes|characters|core|special|rare|mercenaries): \d+ points is (over|under) /.test(p))
    for (const p of others) panel.append(item(false, p))
    panel.append(el('div', { className: check.problems.length ? 'problems' : 'ok', textContent: check.problems.length ? `${check.problems.length} problem${check.problems.length === 1 ? '' : 's'}` : 'A legal army.' }))
    return panel
  }

  // ---- the middle, with Board on: the whole list stood on a table, a column per category, each
  // unit's models drawn with the battle's own pictures (as the 40k builder's Tabletop page,
  // src/ui/roster.js renderTabletop). Clicking a unit opens it.
  function boardPanel () {
    const main = el('div', { className: 'main-panel board-panel' })
    const tools = el('div', { className: 'board-tools' })
    const tool = (text, title, act, on) => { const b = el('button', { className: 'validate-btn' + (on ? ' on' : ''), textContent: text, title }); b.onclick = act; tools.append(b) }
    const now = () => parseFloat(host.querySelector('.ow-board')?.style.zoom) || 1
    tool('−', 'Smaller', () => { boardZoom = Math.max(0.25, now() / 1.25); fitBoard() })
    tool('+', 'Bigger', () => { boardZoom = Math.min(2.5, now() * 1.25); fitBoard() })
    tool('Fit all', 'Every unit in view', () => { boardZoom = null; render() }, boardZoom === null)
    tool(boardWide ? 'Shrink' : 'Expand', boardWide ? 'Bring back the unit column' : 'Fill the screen with the table', () => { boardWide = !boardWide; render() }, boardWide)
    const table = el('div', { className: 'ow-board' })
    const cats = Object.keys(CAT_NAMES).filter(c => list.units.some(u => findEntry(list.army, u.entryId)?.category === c))
    table.style.gridTemplateColumns = `repeat(${Math.max(cats.length, 1)}, 1fr)`
    for (const cat of cats) {
      const units = el('div', { className: 'board-col-units' })
      const col = el('div', { className: 'board-col' }, el('div', { className: 'board-col-head', textContent: CAT_NAMES[cat] }), units)
      list.units.forEach((u, i) => {
        const e = findEntry(list.army, u.entryId)
        if (e?.category !== cat) return
        const fielded = fieldedFor(list.army, u)
        const models = el('div', { className: 'board-models' })
        const all = fielded ? fielded.models : []
        for (const m of all.slice(0, 30)) {
          const k = manifest && spriteKey(fielded, m, manifest)
          if (!k) { models.append(el('span', { className: 'board-base', textContent: (m.name || e.name)[0] })); continue }
          // a bigger base stands taller: 30px for a 25mm base, a monster up to 84px
          const mm = Math.max(...(manifest[k].baseMm || [25, 25]))
          models.append(el('img', { src: `/images/${manifest[k].file}`, alt: m.name, title: m.name, style: `height:${Math.min(84, Math.round(30 * mm / 25))}px`, onload: () => fitBoard() }))
        }
        const g = el('div', { className: 'board-unit' + (i === sel ? ' active' : ''), title: e.name },
          models, el('span', { className: 'board-tag', textContent: `${e.name}${all.length > 1 ? ' ×' + all.length : ''} · ${unitCost(e, u).total}` }))
        g.onclick = () => { sel = i; boardOpen = false; render() }
        units.append(g)
      })
      table.append(col)
    }
    if (!cats.length) table.append(el('div', { className: 'empty-text board-empty', textContent: 'Nothing on the table yet: add a unit from the left' }))
    main.append(tools, el('div', { className: 'board-scroll' }, table))
    return main
  }

  // ---- the middle: the one selected unit
  function mainPanel (check) {
    const main = el('div', { className: 'main-panel' })
    if (sel < 0 || !list.units[sel]) {
      main.append(el('div', { className: 'empty-state' }, el('div', { className: 'empty-text', textContent: list.units.length ? 'Pick a unit on the left' : 'Add a unit from the left' })))
      return main
    }
    main.append(unitPanel(list.units[sel], sel, check))
    return main
  }

  function unitPanel (u, i, check) {
    const e = findEntry(list.army, u.entryId)
    const panel = el('div', { className: 'unit-row' })
    const cost = unitCost(e, u)
    const reg = u.detachmentOf ? list.units.find(x => x.key === u.detachmentOf) : null
    const mine = unitProblems(check, e)
    const del = el('button', { className: 'remove-unit-btn', textContent: 'Remove' })
    del.onclick = () => removeUnit(i)
    const copy = el('button', { className: 'remove-unit-btn copy-unit-btn', textContent: 'Duplicate', title: 'Add another just like this one' })
    copy.onclick = () => copyUnit(i)
    panel.append(el('header', { className: 'panel-header' },
      el('div', {},
        el('b', { className: 'panel-title', textContent: e.name }),
        el('div', { className: 'panel-subtitle', textContent: [CAT_NAMES[e.category], reg ? `detachment of ${findEntry(list.army, reg.entryId).name}` : ''].filter(Boolean).join(' · ') }),
        ...mine.map(p => el('div', { className: 'panel-problem', textContent: p }))),
      el('div', {}, copy, del)))
    const section = (name) => { const s = el('div', { className: 'ow-section' }); s.append(el('div', { className: 'section-label', textContent: name })); return s }
    const add = (s) => { if (s.children.length > 1) panel.append(s) }
    const field = (label, ...kids) => el('label', { className: 'roster-field' }, el('span', { textContent: label }), ...kids)

    // the unit's size: a stepper, the number typed in the middle
    const sizeS = section('Size')
    if (!(e.category === 'lords' || e.category === 'heroes' || e.unitSize === '1')) {
      const min = u.detachmentOf ? 5 : (e.minimum || 1)
      const set = n => { u.count = Math.max(1, n || 1); render() }
      const minus = el('button', { className: 'qty-btn', textContent: '−', disabled: u.count <= min, title: u.count <= min ? `at least ${min}` : '' })
      minus.onclick = () => set(u.count - 1)
      const plus = el('button', { className: 'qty-btn', textContent: '+', disabled: !!e.maximum && u.count >= e.maximum, title: e.maximum && u.count >= e.maximum ? `at most ${e.maximum}` : '' })
      plus.onclick = () => set(u.count + 1)
      const val = el('input', { className: 'qty-val unit-count', type: 'number', value: u.count, min })
      val.onchange = () => set(+val.value)
      sizeS.append(el('div', { className: 'roster-field' }, el('span', { textContent: 'Models' }), el('div', { className: 'qty-control' }, minus, val, plus), el('span', { className: 'roster-note', textContent: `${min}${e.maximum ? ' to ' + e.maximum : ' or more'}` })))
    }
    add(sizeS)

    // its stat lines, saves and weapons, as they stand with the choices below (ui/unitStats.js), and its pictures
    const fielded = fieldedFor(list.army, u)
    const statsS = section('Profile')
    statsS.append(statsBlock(fielded))
    if (manifest && fielded) {
      const seen = new Set()
      const pics = el('div', { className: 'ow-pics' })
      for (const m of fielded.models) {
        const k = spriteKey(fielded, m, manifest)
        if (!k || seen.has(k) || seen.size >= 6) continue
        seen.add(k)
        pics.append(el('img', { src: `/images/${manifest[k].file}`, alt: m.name, title: m.name + (m.role && m.role !== 'rank' ? ` (${m.role})` : '') }))
      }
      if (seen.size) statsS.append(pics)
    }
    add(statsS)

    // its special rules (Aquatic, Cold Blooded...), as the battle's unit card lists them (ui/battle.js)
    const rules = fielded ? [...fielded.special] : (e.specialRules || []).map(r => (r.name || r).replace(/\*+$/, ''))
    const rulesS = section('Special rules')
    // (each explains itself when the mouse rests on it, or on a click)
    const chip = r => explain(el('span', { className: 'rule-chip', textContent: r }), r, ruleHelp(list.army, e, r))
    if (rules.length) rulesS.append(el('div', { className: 'special-rules' }, ...rules.map(chip)))
    add(rulesS)

    const pick = (into, label, key, opts) => {
      const optional = key === 'armor' && opts.length && !opts.some(o => o.active)
      if (!opts.length || (opts.length === 1 && !optional)) return
      const s = el('select')
      if (optional) s.append(el('option', { value: -1, textContent: 'None', selected: u[key] == null }))
      opts.forEach((o, j) => {
        const why = key === 'mount' ? null : onlyWhy(e, u, o)
        s.append(el('option', { value: j, disabled: !!why && u[key] !== j, textContent: `${o.name}${o.points ? ` (+${o.points}${o.perModel ? '/model' : ''})` : ''}${key === 'mount' && !isPlayableMountName(o.name, list.army) && !(e.profile || []).some(r => r.Name === o.name) ? ' (not playable yet)' : ''}`, selected: u[key] === j }))
      })
      s.onchange = () => { u[key] = +s.value < 0 ? null : +s.value; render() }
      const row = field(label, s)
      // (it explains what is chosen now)
      const now = opts[u[key]]
      // (what is chosen now; with nothing chosen, every choice on offer)
      const say = o => (key === 'mount' ? mountHelp(list.army, e, o.name) : optionHelp(list.army, e, o.name))
      const mine = now && say(now)
      explain(row, mine ? now.name : label, mine || [...new Set(opts.flatMap(o => say(o) || []))])
      into.append(row)
    }
    const tick = (into, key, opts) => opts.forEach((o, j) => {
      if (o.hidden) return
      if (o.needs && !u[key].some(x => opts[x]?.name === o.needs)) return
      const why = key === 'options' ? onlyWhy(e, u, o) : null
      const c = el('input', { type: 'checkbox', checked: u[key].includes(j), disabled: !!why && !u[key].includes(j) })
      c.onchange = () => {
        u[key] = c.checked ? [...u[key], j] : u[key].filter(x => x !== j)
        // an 'exclusive' option replaces the one ticked before it (one Order, one specialism)
        if (c.checked && oneOnly(e, u, o)) u[key] = u[key].filter(x => x === j || !opts[x]?.exclusive || (opts[x].group || '') !== (o.group || ''))
        // (an option that needs another goes when that one is unticked: a Noble Outlaw's handgun)
        if (!c.checked) u[key] = u[key].filter(x => opts[x]?.needs !== o.name)
        render()
      }
      const line = el('label', { className: 'tick', title: why || '' }, c, ` ${o.name}`, o.points ? el('span', { className: 'pts', textContent: ` +${o.points}${o.perModel ? '/model' : ''}` }) : '')
      into.append(explain(line, o.name, optionHelp(list.army, e, o.name)))
    })

    // weapons, armour and mount
    const gearS = section('Wargear')
    pick(gearS, choiceLabel(e.equipment || []), 'equipment', e.equipment || [])
    pick(gearS, 'Armour', 'armor', e.armor)
    pick(gearS, 'Mount', 'mount', e.mounts)
    // the chosen mount's own upgrades and barding, priced in its book entry (rules/roster.js mountOptions)
    for (const o of mountOptions(list.army, e, u)) {
      const c = el('input', { type: 'checkbox', checked: (u.mountOptions || []).includes(o.name) })
      c.onchange = () => { u.mountOptions = c.checked ? [...(u.mountOptions || []), o.name] : (u.mountOptions || []).filter(x => x !== o.name); render() }
      gearS.append(explain(el('label', { className: 'tick' }, c, ` Mount: ${o.name}`, el('span', { className: 'pts', textContent: ` +${o.points}` })), o.name, optionHelp(list.army, e, o.name)))
    }

    // the command group (General, Battle Standard Bearer; champion, standard, musician)
    const cmdS = section('Command')
    if (!u.detachmentOf) tick(cmdS, 'command', e.command)

    // a Wizard's level, its lore, a second lore with an Arcane Familiar, a Sorcerous Ruse
    const magicS = section('Wizard')
    // a list to choose one from (the book's "May choose one of the following"): a dropdown of its own, beside the
    // other wargear; only a choice of Wizard levels belongs under Wizard
    e.options.forEach((o, i) => {
      if (!o.options || !optionOffered(list.army, o)) return
      const none = o.options[0]?.name === 'None'
      const taken = u.options.includes(i)
      const now = taken ? (u.optionSub?.[i] ?? 0) : (none ? 0 : -1)
      const sel_ = el('select')
      if (!none) sel_.append(el('option', { value: -1, textContent: 'None', selected: now === -1 }))
      o.options.forEach((x, j) => sel_.append(el('option', { value: j, disabled: !!onlyWhy(e, u, x) && now !== j, textContent: `${x.name}${x.points ? ` (+${x.points})` : ''}`, selected: now === j })))
      sel_.onchange = () => {
        const v = +sel_.value
        const off = v < 0 || (none && v === 0)
        u.options = off ? u.options.filter(x => x !== i) : [...new Set([...u.options, i])]
        if (v >= 0) u.optionSub = { ...(u.optionSub || {}), [i]: v }
        render()
      }
      const label = choiceLabel(o.options, o.name)
      const wizard = label === 'Wizard level' || /wizard/i.test(o.name)
      const row = field(label, sel_)
      const now_ = o.options[now]
      // (what is chosen now, or every choice on offer when none is)
      const said = now_ && now_.name !== 'None' ? optionHelp(list.army, e, now_.name) : o.options.flatMap(x => optionHelp(list.army, e, x.name) || [])
      explain(row, now_ && now_.name !== 'None' ? now_.name : label, [...new Set(said || [])])
      ;(wizard ? magicS : gearS).append(row)
    })
    add(gearS)
    add(cmdS)
    const lores = loresFor(e, u)
    if (lores.length) {
      if (!u.lore || !lores.includes(u.lore)) u.lore = lores[0]
      const s = el('select')
      for (const l of lores) s.append(el('option', { value: l, textContent: loreLabel(l), selected: u.lore === l }))
      s.onchange = () => { u.lore = s.value; render() }
      const loreRow = field('Lore', s)
      loreRow.append(infoButton(u.lore))
      magicS.append(loreRow)
      // magic-item__arcane-familiar.md: spells from a second lore
      if ((u.items || []).includes('arcane-familiar')) {
        const s2 = el('select')
        for (const l of lores.filter(l => l !== u.lore)) s2.append(el('option', { value: l, textContent: loreLabel(l), selected: u.lore2 === l }))
        if (!u.lore2 || u.lore2 === u.lore) u.lore2 = lores.find(l => l !== u.lore) || null
        s2.onchange = () => { u.lore2 = s2.value; render() }
        const row2 = field('Second lore (Arcane Familiar)', s2)
        if (u.lore2) row2.append(infoButton(u.lore2))
        magicS.append(row2)
      }
    }
    // its spells (WAP Rulebook p.34: chosen, not rolled). Left unticked, the game picks them; either way they can be
    // chosen again before the battle starts
    const level = fielded ? wizardLevel(fielded) : 0
    if (level && LORES[u.lore] && !LORES[u.lore].fixed && !rules.some(r => /^Loremaster/.test(r))) {
      const taken = new Map(list.units.filter(x => x !== u).flatMap(x => (x.chosenSpells || []).map(id => [id, findEntry(list.army, x.entryId).name])))
      const mine = [u.lore, ...((u.items || []).includes('arcane-familiar') && LORES[u.lore2] ? [u.lore2] : [])]
      magicS.append(el('div', { className: 'section-label', textContent: 'Spells' }))
      magicS.append(spellTicks({ lores: mine, level, chosen: u.chosenSpells || [], taken, onChange: ids => { u.chosenSpells = ids; render() } }))
      if (u.chosenSpells?.length) {
        const clear = el('button', { className: 'validate-btn', textContent: 'Clear my choice' })
        clear.onclick = () => { delete u.chosenSpells; render() }
        magicS.append(clear)
      } else magicS.append(el('div', { className: 'roster-note', textContent: 'None ticked: the game will pick for you, and you can change them before the battle.' }))
    }
    // magic__sorcerous-ruses.md (an optional rule): 0-1 per Wizard, +25 points
    if (isWizardSel(e, u) || u.ruse) {
      const c = el('input', { type: 'checkbox', checked: !!u.ruse })
      c.onchange = () => { u.ruse = c.checked; render() }
      magicS.append(el('label', { className: 'tick', title: 'Optional Winds of Magic rule: a roll on the Sorcerous Ruses table before the battle' }, c, ' Sorcerous Ruse', el('span', { className: 'pts', textContent: ' +25' })))
    }

    // the unit's other options; 'Detachment' is not playable yet (see armyEntries in roster.js)
    const optS = section('Options')
    tick(optS, 'options', e.options.map(o => o.name === 'Detachment' || o.stackable || o.options || !optionOffered(list.army, o) ? { ...o, hidden: true } : o))
    // Night Goblin Fanatics hidden in the mob (unit__night-goblin-mob.md)
    if (e.id === 'night-goblin-mob') {
      const max = fanaticsAllowed(e, u)
      const s = el('select')
      for (let k = 0; k <= Math.max(max, u.fanatics || 0); k++) s.append(el('option', { value: k, textContent: `${k}${k ? ` (+${k * FANATIC_POINTS})` : ''}${k > max ? ' — too many' : ''}`, selected: (u.fanatics || 0) === k }))
      s.onchange = () => { u.fanatics = +s.value; render() }
      optS.append(field('Fanatics (one per 10, up to 3)', s))
    }
    // tow: special-rules__all-sneaky-like.md: with Kiknik in the list, 0-1 Wolf Rider Mob may have Ambushers
    if ((e.id === 'goblin-wolf-rider-mob' && list.units.some(x => x.entryId === 'kiknik-toofsnatcha')) || u.ambushers) {
      const c = el('input', { type: 'checkbox', checked: !!u.ambushers })
      c.onchange = () => { u.ambushers = c.checked; render() }
      optS.append(el('label', { className: 'tick', title: "Kiknik's All Sneaky Like: held in reserve, arriving from a table edge" }, c, ' Ambushers (All Sneaky Like, free)'))
    }
    // Orcs & Goblins Netters (p.34): the data has no option, so a count is kept on the selection and copied into the battle (ui/netters.js)
    if (NETTER_ENTRIES.includes(e.id)) {
      const max = Math.max(0, u.count || 0)
      const s = el('select')
      for (let k = 0; k <= max; k++) s.append(el('option', { value: k, textContent: k ? `${k} Netter${k === 1 ? '' : 's'}` : 'none', selected: (u.netters || 0) === k }))
      s.onchange = () => { u.netters = +s.value; render() }
      optS.append(field('Models carrying nets (Netters, p.34)', s))
    }
    // Dogs of War Quirks of Character (WAP Dogs of War p.6-7): up to two, chosen here, saved as sel.quirks. The engine checks the limits
    // (quirkProblems); the panel shows what it says, it does not decide.
    if (list.army === 'dogs-of-war') {
      u.quirks ||= []
      const qS = section('Quirks of Character (up to two)')
      for (let slot = 0; slot < 2; slot++) {
        const s = el('select')
        s.append(el('option', { value: '', textContent: slot === 0 ? 'No quirk' : 'No second quirk' }))
        for (const q of QUIRK_NAMES) s.append(el('option', { value: q, textContent: q, selected: u.quirks[slot] === q }))
        s.onchange = () => { const next = [0, 1].map(k => (k === slot ? s.value : u.quirks[k])).filter(Boolean); u.quirks = next; render() }
        qS.append(s)
      }
      const entries = list.units.map(x => ({ name: findEntry(list.army, x.entryId)?.name || x.entryId, isCharacter: ['lords', 'heroes'].includes(findEntry(list.army, x.entryId)?.category), quirks: x.quirks || [] }))
      for (const p of quirkProblems(entries, check.total || 0)) qS.append(el('div', { className: 'panel-problem', textContent: p }))
      add(qS)
    }
    // per-model options (Motley Crew weapons, Squig Herders): how many models take each, as a stepper
    e.options.forEach((o, i) => {
      if (!o.stackable) return
      u.counts = u.counts || {}
      const min = o.minimum || 0
      const v = u.counts[i] ?? 0
      const set = n => { u.counts[i] = Math.max(min, n || 0); render() }
      const minus = el('button', { className: 'qty-btn', textContent: '−', disabled: v <= min })
      minus.onclick = () => set(v - 1)
      const plus = el('button', { className: 'qty-btn', textContent: '+', disabled: !!o.maximum && v >= o.maximum })
      plus.onclick = () => set(v + 1)
      const val = el('input', { className: 'qty-val', type: 'number', value: v, min })
      val.onchange = () => set(+val.value)
      optS.append(el('div', { className: 'model-row' }, explain(el('span', { className: 'model-row-name', textContent: o.name }), o.name, optionHelp(list.army, e, o.name)), el('div', { className: 'qty-control' }, minus, val, plus), el('span', { className: 'model-row-pts', textContent: `+${o.points} each` })))
    })
    add(optS)
    add(magicS)

    // magic items, then the champion's
    const itemsS = section('Magic items')
    itemsS.append(itemsLine(e, u, 'items', choices => itemChoices(list.army, e, u), 'Add a magic item…'))
    itemsS.append(itemsLine(e, u, 'champItems', () => champItemChoices(list.army, e, u), 'Add a champion\'s item…', "Champion's items:"))
    if ([...itemsS.querySelectorAll('select')].length) panel.append(itemsS)

    // a regimental unit may take up to two detachments (warhammer-armies__using-regiments-and-detachments.md)
    if (canBeRegiment(e) && !u.detachmentOf) {
      const detS = section('Detachments')
      const have = list.units.filter(x => u.key && x.detachmentOf === u.key).length
      const s = el('select')
      s.append(el('option', { value: '', textContent: have >= 2 ? 'Two detachments (the most)' : `Add a detachment (${have} of 2)…` }))
      if (have < 2) for (const d of detachmentChoices(list.army)) s.append(el('option', { value: d.id, textContent: `${d.name} (${d.points}/model, 5 to ${Math.floor(u.count / 2)})` }))
      s.onchange = () => {
        if (!s.value) return
        if (!u.key) u.key = nextKey(list)
        const d = newUnit(findEntry(list.army, s.value))
        d.count = 5
        d.command = []
        d.detachmentOf = u.key
        const after = i + 1 + list.units.slice(i + 1).findIndex(x => x.detachmentOf !== u.key)
        list.units.splice(after <= i ? list.units.length : after, 0, d)
        render()
      }
      detS.append(el('div', { className: 'choices' }, s))
      panel.append(detS)
    }

    panel.append(el('div', { className: 'roster-cost' }, el('span', { className: 'roster-cost-label', textContent: 'Unit total' }), el('span', { className: 'roster-cost-pts pts', textContent: `${cost.total} pts` })))
    return panel
  }

  // Magic items: the ones taken (click ✕ to drop one), and a menu of the rest by category. An
  // item the unit cannot take says why; one whose rules are not in the game yet says so.
  const TYPE_NAMES = { weapon: 'Magic weapons', armor: 'Magic armour', talisman: 'Talismans', 'enchanted-item': 'Enchanted items', 'arcane-item': 'Arcane items', banner: 'Magic standards', 'knightly-virtue': 'Knightly Virtues', 'weapon-runes': 'Weapon runes', 'ranged-weapon-runes': "Engineers' weapon runes", 'armor-runes': 'Armour runes', 'talismanic-runes': 'Talismanic runes', 'banner-runes': 'Standard runes', 'engineering-runes': 'Engineering runes', 'runic-tattoos': 'Runic tattoos', 'gift-of-chaos': 'Gifts of Chaos', 'chaotic-trait': 'Chaotic Traits', 'chaos-mutation': 'Chaos Mutations', 'big-name': 'Big Names', 'elven-honour': 'Elven Honours', 'forest-spite': 'Forest Spites', 'gift-of-khaine': 'Gifts of Khaine', 'forbidden-poison': 'Forbidden Poisons', 'vampiric-power': 'Vampiric Powers', 'incantation-scroll': 'Incantation Scrolls', 'discipline-old-ones': 'Disciplines of the Old Ones', 'daemonic-gift': 'Daemonic Gifts' }
  // (key 'items' for the unit's own, 'champItems' for its champion's: rules/roster.js itemChoices, champItemChoices)
  function itemsLine (e, u, key, choicesOf, prompt, label = '') {
    u[key] = u[key] || []
    const choices = choicesOf()
    const line = el('div', { className: 'choices items' + (key === 'champItems' ? ' champ' : '') })
    if (!choices.length && !u[key].length) return line
    if (label) line.append(el('span', { textContent: label }))
    u[key].forEach((id, k) => {
      const c = choices.find(x => x.id === id)
      const x = el('button', { textContent: `${c?.item.name || id} (${c?.item.points ?? '?'}) ✕` })
      if (c?.item.text) explain(x, `${c.item.name} (click to remove)`, [c.item.text])
      x.onclick = () => { u[key].splice(k, 1); render() }
      line.append(x)
    })
    const s = el('select')
    s.append(el('option', { value: '', textContent: prompt }))
    for (const [type, name] of Object.entries(TYPE_NAMES)) {
      const of = choices.filter(c => c.item.type === type)
      if (!of.length) continue
      const g = el('optgroup', { label: name })
      for (const c of of.sort((a, b) => b.item.points - a.item.points)) g.append(el('option', { value: c.id, disabled: !!c.why, textContent: `${c.item.name} (${c.item.points})${c.item.extremelyCommon || c.item.duplicable ? ' *' : ''}${c.why ? ` — ${c.why}` : ''}`, title: c.item.text }))
      s.append(g)
    }
    s.onchange = () => { if (s.value) { u[key].push(s.value); render() } }
    line.append(s)
    return line
  }

  render()
}
