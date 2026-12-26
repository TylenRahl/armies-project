// THE OPTIONS SCREEN, from the menu's Options button (main.js). Four sections:
//   DISPLAY   full screen on or off, the picture quality the table is drawn at, the table's size and unit names
//   SOUND     the music volume, the menu, battle setup and battle music on or off, and the
//             battle's table-top sounds on or off and their loudness
//   INTRO     the opening video on or off
//   TABLE     the ground the battle is fought on, with a small picture of each, and what lies around the table
//   KEYBOARD  a layout (QWERTY or AZERTY) and each key of the battle screen's view and unit turning (src/shared/keys.js)
// Every choice takes effect at once and is remembered in this browser. The settings themselves live in
// src/shared/options.js (this game's own) and src/shared/theme.js (those shared with the 40k game).
//
// A web page always fills its window, so there is no list of screen sizes here: full screen gives the game the whole
// monitor, and picture quality sets how many pixels the table is drawn with.

import { RESOLUTIONS, resolution, setResolution, menuMusicOn, setMenuMusic, battleMusicOn, setBattleMusic } from '../shared/theme.js'
import { introOn, setIntroOn, TABLES, tableSurface, setTableSurface, surround, setSurround, WEATHERS, weather, setWeather, musicVolume, setMusicVolume, battleSoundOn, setBattleSoundOn, battleSoundVolume, setBattleSoundVolume, tableMusicOn, setTableMusicOn, TABLE_VIEWS, tableView, setTableView, UNIT_NAMES, unitNames, setUnitNames, DEPLOY_LAYOUTS, deployLayout, setDeployLayout, EXTRAS, extraOn, setExtra, whatNowShown, setWhatNowShown } from '../shared/options.js'
import { battleSound } from '../view/battleSound.js'
import { SKINS, skin, setSkin } from '../shared/skins.js'
import { KEY_ACTIONS, LAYOUTS, keyMap, setKey, useLayout, keyLabel, keyOf } from '../shared/keys.js'
import { surfaceTile } from '../view/tables.js'
import { SURROUNDS, surroundThumb } from '../view/surrounds.js'
import { musicSettingsChanged } from './music.js'

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) if (k) e.append(k); return e }

// A row of buttons, one per choice, the chosen one lit. `choices` [{ id, label, note }]; `onPick(id)` stores it.
function choiceRow (choices, current, onPick) {
  const row = el('div', { className: 'opt-choices' })
  const draw = chosen => {
    row.replaceChildren(...choices.map(c => {
      const b = el('button', { className: 'opt-choice' + (c.id === chosen ? ' chosen' : ''), textContent: c.label, title: c.note || '' })
      b.setAttribute('aria-pressed', String(c.id === chosen))
      b.onclick = () => { onPick(c.id); draw(c.id) }
      return b
    }))
  }
  draw(current)
  return row
}
const ON_OFF = [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }]

// One setting: its name, a line saying what it does, and its control.
const setting = (name, help, control) => el('div', { className: 'opt-setting' },
  el('div', { className: 'opt-name' }, el('b', { textContent: name }), el('span', { textContent: help })), control)

// `host` the #options section; `onBack` back to the menu.
export function showOptions (host, { onBack }) {
  // ---- DISPLAY ----
  const fullButton = el('button', { className: 'opt-choice', id: 'opt-fullscreen' })
  const fullLabel = () => { fullButton.textContent = document.fullscreenElement ? 'Leave full screen' : 'Go full screen' }
  fullButton.onclick = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() } catch {}
    fullLabel()
  }
  document.addEventListener('fullscreenchange', fullLabel)
  fullLabel()

  // ---- SOUND ----
  const volumeText = el('span', { className: 'opt-volume-text', textContent: `${musicVolume()}%` })
  const slider = el('input', { type: 'range', min: 0, max: 100, step: 5, value: musicVolume(), id: 'opt-volume' })
  slider.oninput = () => { setMusicVolume(+slider.value); volumeText.textContent = `${slider.value}%` }

  // ---- BATTLE SOUNDS: their loudness (a roll of dice plays as the slider is let go, to hear it) ----
  const fxText = el('span', { className: 'opt-volume-text', textContent: `${battleSoundVolume()}%` })
  const fxSlider = el('input', { type: 'range', min: 0, max: 100, step: 5, value: battleSoundVolume(), id: 'opt-fx-volume' })
  fxSlider.oninput = () => { setBattleSoundVolume(+fxSlider.value); fxText.textContent = `${fxSlider.value}%` }
  fxSlider.onchange = () => battleSound('dice', 3)

  // ---- TABLE: a button per surface, each with a little square of the painted ground ----
  const tableRow = el('div', { className: 'opt-tables' })
  const drawTables = chosen => {
    tableRow.replaceChildren(...TABLES.map(t => {
      const swatch = el('canvas', { className: 'opt-swatch', width: 96, height: 64 })
      swatch.getContext('2d').drawImage(surfaceTile(t.id), 0, 0, 288, 192, 0, 0, 96, 64) // (about 7 by 4.5 inches of it)
      const b = el('button', { className: 'opt-table' + (t.id === chosen ? ' chosen' : ''), title: t.note }, swatch, el('span', { textContent: t.label }))
      b.setAttribute('aria-pressed', String(t.id === chosen))
      b.onclick = () => { setTableSurface(t.id); drawTables(t.id) }
      return b
    }))
  }
  drawTables(tableSurface())


  // ---- KEYBOARD: a layout for all the keys at once, then each key: click it, then press the key wanted ----
  const keyRows = el('div', { className: 'opt-keys' })
  const keyMsg = el('div', { className: 'opt-key-msg', id: 'opt-key-msg' })
  let capture = null // the key press being waited for: () => remove its listener
  const stopCapture = () => { capture?.(); capture = null }
  const drawKeys = () => {
    const map = keyMap()
    keyRows.replaceChildren(...KEY_ACTIONS.map(a => {
      const b = el('button', { className: 'opt-choice opt-key', textContent: keyLabel(map[a.id]), title: 'Click, then press the key you want' })
      b.dataset.action = a.id
      b.onclick = () => {
        stopCapture()
        b.textContent = 'Press a key…'
        keyMsg.textContent = `Press the key for "${a.label}". Escape keeps ${keyLabel(map[a.id])}.`
        const onKey = e => {
          e.preventDefault(); e.stopPropagation()
          stopCapture()
          const k = keyOf(e)
          if (k === 'escape') { keyMsg.textContent = ''; drawKeys(); return }
          const clash = setKey(a.id, k)
          keyMsg.textContent = clash ? `${keyLabel(k)} is already "${clash}": change that one first.` : `${a.label}: ${keyLabel(k)}.`
          drawKeys()
        }
        window.addEventListener('keydown', onKey, true)
        capture = () => window.removeEventListener('keydown', onKey, true)
      }
      return el('div', { className: 'opt-key-row' }, el('span', { textContent: a.label }), b)
    }))
  }
  drawKeys()
  const layoutRow = el('div', { className: 'opt-choices' }, ...LAYOUTS.map(l => {
    const b = el('button', { className: 'opt-choice', textContent: l.label })
    b.onclick = () => { stopCapture(); useLayout(l.id); keyMsg.textContent = `Every key set for ${l.label}.`; drawKeys() }
    return b
  }))

  const back = el('button', { className: 'big', id: 'opt-back', textContent: 'Back to the menu' })
  back.onclick = () => { stopCapture(); document.removeEventListener('fullscreenchange', fullLabel); onBack() }

  // a button per surround, each with a little picture of it
  const aroundRow = el('div', { className: 'opt-tables' })
  const drawAround = chosen => {
    aroundRow.replaceChildren(...SURROUNDS.map(t => {
      const picture = el('canvas', { className: 'opt-around', width: 144, height: 96 })
      surroundThumb(t.id, picture)
      const b = el('button', { className: 'opt-table' + (t.id === chosen ? ' chosen' : ''), title: t.note }, picture, el('span', { textContent: t.label }))
      b.setAttribute('aria-pressed', String(t.id === chosen))
      b.onclick = () => { setSurround(t.id); drawAround(t.id) }
      return b
    }))
  }
  drawAround(surround())

  // THE SUB-MENUS (TylenRahl, 2026-12-12: "3 submenus screen, sound and gameplay", then "another sub menu called table")
  const section = (title, ...rows) => el('section', { className: 'opt-section' }, el('h3', { textContent: title }), ...rows)
  const extra = x => setting(x.name, x.help, choiceRow(ON_OFF, extraOn(x.id) ? 'on' : 'off', id => setExtra(x.id, id === 'on')))
  const seen = ['cinematicZoom', 'challengeScene', 'dispelFx', 'fizzleFx', 'pierceFx', 'fallFlash', 'spellMarks', 'panicMarks', 'joinedMarks', 'zoomIcons'] // (the marks and animations: how the table looks)
  const skinRows = [] // each redraws after any pick: the two style rows share one choice
  const skinSetting = (name, title, help, show = () => true) => {
    const holder = el('div', {})
    const draw = () => holder.replaceChildren(choiceRow(SKINS[name].choices.filter(show), skin(name), id => { setSkin(name, id); skinRows.forEach(d => d()) }))
    skinRows.push(draw); draw()
    return setting(title, help, holder)
  }
  const pages = [
    { id: 'screen', label: 'Screen', body: [
    section('Display',
      setting('Full screen', 'The game fills the whole monitor. Press Escape to leave it.', fullButton),
      setting('Resolution', 'How many pixels the table is drawn with: Low is lighter on an older computer, Standard is one pixel per screen pixel, Sharp uses your screen\'s full density, Ultra draws at twice the pixels on any screen. Applies at once to an open battle.',
        choiceRow(RESOLUTIONS, resolution(), setResolution)),
      setting('Table view', 'Fill the screen draws the whole table as big as the window allows, with the panels over its edges (move the view with WASD); Between the panels keeps it smaller in the middle. Takes effect when the next battle opens, or press Home.',
        choiceRow(TABLE_VIEWS, tableView(), setTableView)),
      setting('Unit names on the table', 'A small plate over each unit with its name, how many models and what kind it is, so units can be told apart without zooming in.',
        choiceRow(UNIT_NAMES, unitNames(), setUnitNames))),
    section('Marks and animations', ...EXTRAS.filter(x => seen.includes(x.id)).map(extra)),
    section('Opening video',
      setting('Play the opening video', 'The animated intro when the game opens. Off: the menu appears at once.',
        choiceRow(ON_OFF, introOn() ? 'on' : 'off', id => setIntroOn(id === 'on'))))] },
    { id: 'table', label: 'Table', body: [
    section('Style and colours',
      skinSetting('style', 'Themed interface', 'The whole battle screen dressed as one of Void Wars\' armies: its own colours, panel shapes and lettering. Any army may wear any of them. One choice with Screen style: picking one replaces the other.', c => c.army),
      skinSetting('style', 'Screen style', 'The look and layout of the battle screen: where the panels sit and how they are drawn.', c => !c.army),
      skinSetting('colour', 'Colour', 'The colour of the trim, the current step, the End button and the headings: ten plain colours, or the main colour of any army. Works with every style.'),
      skinSetting('mode', 'Light or dark', 'Light: pale panels with dark writing. Glass, Throne and the army styles keep their own panels.'),
      skinSetting('edge', 'Panel edges', 'How the battle screen\'s panels are edged.'),
      skinSetting('type', 'Type', 'The lettering.')),
    section('Table',
      setting('Battlefield ground', 'The surface the battle is fought on. Looks only: it changes no rule. Takes effect when the next battle opens.', tableRow),
      setting('Around the table', 'The scenery beyond the table\'s edge: the sky, the sea, a floating field, a giant pond. It moves and pans with the table. Takes effect when the next battle opens.',
        aroundRow),
      setting('Weather', 'Looks only. It falls round the table, never on it. Takes effect when the next battle opens.',
        choiceRow(WEATHERS, weather(), setWeather)))] },
    { id: 'sound', label: 'Sound', body: [
    section('Sound',
      setting('Music volume', 'How loud every song plays.', el('div', { className: 'opt-volume' }, slider, volumeText)),
      setting('Menu and army builder music', 'Imperio Antiguo on the menu, and the army builder\'s songs.',
        choiceRow(ON_OFF, menuMusicOn() ? 'on' : 'off', id => { setMenuMusic(id); musicSettingsChanged() })),
      setting('Battle setup music', 'The songs on the screen where you choose a battle.',
        choiceRow(ON_OFF, battleMusicOn() ? 'on' : 'off', id => setBattleMusic(id))),
      setting('Battle music', 'Songs on the table while the battle is fought (Army Forming Ranks, Determined Path, Grim Resolve), shuffled.',
        choiceRow(ON_OFF, tableMusicOn() ? 'on' : 'off', id => setTableMusicOn(id === 'on'))),
      setting('Battle sounds', 'The table-top sounds of a battle: dice, bows, cannon, clashing blades, spells, marching feet.',
        choiceRow(ON_OFF, battleSoundOn() ? 'on' : 'off', id => { setBattleSoundOn(id === 'on'); if (id === 'on') battleSound('dice', 3) })),
      setting('Battle sounds volume', 'How loud the battle sounds play. Let go of the slider to hear a roll of dice.', el('div', { className: 'opt-volume' }, fxSlider, fxText)))] },
    { id: 'gameplay', label: 'Gameplay', body: [
    section('Battle screen',
      setting('Deployment', 'Where the units still to place are listed: a tray of unit cards with their pictures down the left of the table, as in Void Wars, or buttons in the side panel.',
        choiceRow(DEPLOY_LAYOUTS, deployLayout(), setDeployLayout)),
      setting('What now? panel', 'The panel on the right with the help text, the questions and the selected unit\'s buttons. Hidden: its tab stays on the edge, glows when a question is waiting, and opens it.',
        choiceRow([{ id: 'hidden', label: 'Hidden' }, { id: 'shown', label: 'Shown' }], whatNowShown() ? 'shown' : 'hidden', id => setWhatNowShown(id === 'shown'))),
      ...EXTRAS.filter(x => !seen.includes(x.id)).map(extra)),
    el('section', { className: 'opt-section' }, el('h3', { textContent: 'Keyboard' }),
      setting('Layout', 'Sets every key below for your keyboard. The arrow keys always move the view too.', layoutRow),
      el('div', { className: 'opt-setting opt-keys-wrap' }, el('div', { className: 'opt-name' }, el('b', { textContent: 'Keys' }), el('span', { textContent: 'Click a key, then press the one you want. Zoom and turning a unit may share a key: while you are placing or turning a unit the key turns it, otherwise it zooms.' }), keyMsg), keyRows))] }
  ].map(p => ({ ...p, page: el('div', { className: 'opt-page', id: `opt-page-${p.id}` }, ...p.body), tab: el('button', { className: 'opt-choice opt-tab', id: `opt-tab-${p.id}`, textContent: p.label }) }))
  const open = id => {
    stopCapture()
    for (const p of pages) { p.page.hidden = p.id !== id; p.tab.classList.toggle('chosen', p.id === id); p.tab.setAttribute('aria-pressed', String(p.id === id)) }
    drawKeys()
  }
  for (const p of pages) p.tab.onclick = () => open(p.id)
  open('screen')

  host.replaceChildren(el('div', { className: 'options-screen' },
    el('h2', { textContent: 'Options' }),
    el('div', { className: 'opt-tabs' }, ...pages.map(p => p.tab)),
    ...pages.map(p => p.page),
    back))
}
