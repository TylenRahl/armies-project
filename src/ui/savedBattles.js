// Saved battles in this browser, and as files: the battle screen's Save battle button keeps one here (and offers it
// as a file), the menu's Load battle screen lists them, takes a file chosen or dropped on it, and starts the battle
// screen where the battle was saved. What a saved battle is, how it is checked and played again: rules/savedBattle.js.
//
// Everything read back — from the browser's store as much as from a file — is checked there before it is used, and
// every name or message from it is shown as text (textContent), never as HTML.

import { readSavedBattle, checkSavedBattle, loadSavedBattle, parseRecordText, MAX_BYTES, VERSION } from '../rules/savedBattle.js'

export const STORE_KEY = 'wap-saved-battles'
const KEEP = 20

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) e.append(k); return e }

// the saved battles in this browser, newest first. The store is read as a file is (rules/savedBattle.js
// parseRecordText: bounded in size, no prototype keys), and any record that does not pass the same checks as a file
// is left out.
export function storedBattles () {
  let text
  try { text = localStorage.getItem(STORE_KEY) } catch { return [] }
  if (text == null) return []
  const r = parseRecordText(text, KEEP * MAX_BYTES)
  if (!r.ok || !Array.isArray(r.value)) return []
  return r.value.slice(0, KEEP).filter(rec => !checkSavedBattle(rec))
}
function writeStore (list) { localStorage.setItem(STORE_KEY, JSON.stringify(list)) }

// Keep `rec` first in the list (twenty at most). A store too full for it drops the oldest until it fits.
// Returns { ok: true } or { ok: false, reason }.
export function storeBattle (rec) {
  const bad = checkSavedBattle(rec)
  if (bad) return { ok: false, reason: `It cannot be kept: ${bad}.` }
  let list
  try { list = [rec, ...storedBattles()].slice(0, KEEP) } catch (e) { return { ok: false, reason: `This browser does not keep saved battles (${e?.message || e}).` } }
  for (;;) {
    try { writeStore(list); return { ok: true } } catch (e) {
      if (list.length <= 1) return { ok: false, reason: `It is too big for this browser's store (${e?.message || e}): keep the file instead.` }
      list = list.slice(0, -1)
    }
  }
}
// Forget the saved battle at `index` in storedBattles(): only if it is still `rec` there (the same date, name and
// fingerprint), so a list changed meanwhile in another tab loses nothing it did not mean to.
export function forgetBattle (index, rec) {
  try {
    const list = storedBattles()
    const at = list[index]
    if (!at || (rec && (at.savedAt !== rec.savedAt || at.name !== rec.name || at.hash !== rec.hash))) return
    list.splice(index, 1)
    writeStore(list)
  } catch {}
}

// the same saved battle as a file to keep: wap-battle-<date>.json
export function downloadBattle (rec) {
  const blob = new Blob([JSON.stringify(rec)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = el('a', { href: url, download: `wap-battle-${rec.savedAt.slice(0, 19).replace(/[:T]/g, '-')}.json` })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const when = iso => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString() }

// THE LOAD BATTLE SCREEN (from the menu): the saved battles, newest first, each with Load and Forget; a file chosen
// or dropped here is loaded the same way. `onLoad(game, rec)`: the battle made again, where it was saved.
// `onContinueOnline(game, rec)`: the same, carried on online with a friend (ui/online.js); each saved battle offers it.
export function showLoad (host, { onBack, onLoad, onContinueOnline = null }) {
  const msg = el('div', { className: 'load-msg' })
  const say = (text, bad = true) => { msg.textContent = text; msg.className = 'load-msg' + (bad ? ' bad' : '') }
  let busy = false
  async function load (rec, then = onLoad) {
    if (busy) return
    busy = true
    say('Playing the battle again from its actions…', false)
    // (a long battle: how far the replay has got, once it has taken more than half a second)
    const began = Date.now()
    const onProgress = (done, total) => { if (Date.now() - began > 500) say(`Playing the battle again from its actions… ${done} of ${total}`, false) }
    try {
      const r = await loadSavedBattle(rec, { onProgress })
      if (!r.ok) { say(`Not loaded: ${r.reason}`); return }
      then(r.game, rec)
    } catch (e) { console.error(e); say(`Not loaded: ${e?.message || e}`) } finally { busy = false }
  }
  function readFile (file) {
    if (!file) return
    if (file.size > MAX_BYTES) { say(`Not loaded: the file is bigger than ${MAX_BYTES / 1024 / 1024} MB.`); return }
    file.text().then(text => {
      const r = readSavedBattle(text)
      if (!r.ok) { say(`Not loaded: ${r.reason}.`); return }
      load(r.record)
    }, e => say(`Not loaded: the file could not be read (${e?.message || e}).`))
  }
  function draw () {
    const list = storedBattles()
    const rows = list.length
      ? list.map((rec, index) => el('li', { className: 'saved-battle' },
        el('div', { className: 'saved-name', textContent: rec.name }),
        el('div', { className: 'saved-when', textContent: `${when(rec.savedAt)} · ${rec.actions.length} actions${rec.version !== VERSION ? ` · saved by version ${rec.version}` : ''}` }),
        el('button', { className: 'primary', textContent: 'Load', onclick: () => load(rec) }),
        ...(onContinueOnline ? [el('button', { className: 'ol-continue', textContent: 'Continue online', title: 'Host this battle again for a friend on another computer', onclick: () => load(rec, onContinueOnline) })] : []),
        el('button', { textContent: 'Forget', onclick: () => { forgetBattle(index, rec); draw() } })))
      : [el('li', { className: 'saved-none', textContent: 'No battle saved in this browser yet. Save one with Save battle on the battle screen, or load a file below.' })]
    const input = el('input', { type: 'file', accept: '.json,application/json', id: 'load-file' })
    input.onchange = () => readFile(input.files?.[0])
    const drop = el('div', { className: 'load-drop', textContent: 'Or drop a saved battle file (.json) here, or choose one: ' }, input)
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over') }
    drop.ondragleave = () => drop.classList.remove('over')
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); readFile(e.dataTransfer?.files?.[0]) }
    host.replaceChildren(el('div', { className: 'load-screen' },
      el('h2', { textContent: 'Load battle' }),
      el('ul', { className: 'saved-list' }, ...rows),
      drop,
      msg,
      el('button', { id: 'load-back', textContent: 'Back', onclick: onBack })))
  }
  draw()
}
