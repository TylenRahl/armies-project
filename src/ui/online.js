// THE ONLINE SCREENS: playing a battle against a friend on another computer, the two browsers connected directly
// (net/rtc.js: no server; the codes are swapped by hand, net/codes.js). From the menu's Play online:
//
//   START   the player's name (at most 24 characters, kept in this browser), their Tailscale address (optional,
//           kept by net/rtc.js saveAddress), and Host a game / Join a game.
//   HOST    the host's own list and the battle's settings on the setup screen in its one-side mode (ui/setup.js
//           mode 'host': no dice seed), then the invite code to copy, a box for the friend's reply code, and once
//           connected the eight safety words (two rows of four). Then it waits for the guest's list.
//   JOIN    the invite code pasted in, the reply code to copy, the safety words, the guest's own list (ui/setup.js
//           mode 'guest'), then the host's settings to Accept or Leave.
//   CARRY ON  a saved battle loaded from Load battle, Continue online: the host hosts again, and the guest is sent the
//           battle (its setup and every action so far) and plays it again on its own copy before both carry on.
//
// THE ORDER OF THINGS, once connected (every message is checked by net/channel.js for its shape; this file checks
// that it comes at the right moment, and refuses it otherwise — MAX_OUT_OF_PLACE of those close the connection):
//   1. Both players read the safety words to each other and each presses "The words match" ("They don't match"
//      closes the connection). Nothing is sent or taken before this side has pressed it.
//   2. New battle: the guest sends its list as a setup { lists: [its list, its list] }; both agree the dice seed
//      (net/seed.js; net/channel.js closes the connection if it is not done within its SEED_MS); the host makes the
//      battle (its list blue, side 0; the guest's red, side 1; the agreed seed, never one either player chose) and
//      sends its setup; the guest checks that its own list and the agreed seed are in it, shows the host's
//      settings, and on Accept makes the same battle and answers
//      resume { count: 0, hash } with its board's fingerprint. The host checks it against its own: the battle begins.
//      Carry on: the host sends resume { count, hash } (how many actions, and the fingerprint they lead to), the setup,
//      and the actions in order in 'moves' messages of up to 200 (ui/lockstep.js resumeBatches; BATCHES_PER_SECOND at
//      most, under the channel's rate limit, so a battle of a thousand moves arrives in a moment); the guest takes
//      them only while it is receiving that battle (ui/lockstep.js takeMoves, MAX_RESUME_MOVES at most), plays them
//      again (rules/actions.js replay), and on Accept answers resume { count, hash } with its own; the host checks.
//   3. The battle (ui/battle.js with its online option; the lockstep, ui/lockstep.js).
// Every name, reason and message from the friend's side is shown with textContent only, never as HTML.

import { connectHost, connectGuest } from '../net/channel.js'
import { loadAddress, saveAddress } from '../net/rtc.js'
import { isName, MAX_NAME } from '../net/messages.js'
import { createGame } from '../rules/game.js'
import { showTutorial } from './tutorial.js'
import { replay, stateHash } from '../rules/actions.js'
import { SCENARIOS, DEFAULT_SCENARIO } from '../rules/scenarios.js'
import { MAPS } from '../rules/maps.js'
import { ARMY_NAMES } from '../rules/roster.js'
import { createLockstep, resumeBatches, takeMoves, MAX_RESUME_MOVES } from './lockstep.js'
import { showSetup } from './setup.js'

export const NAME_KEY = 'wap-net-name'
export const BATCHES_PER_SECOND = 20
export const MAX_OUT_OF_PLACE = 3
export const ADDRESS_HELP = 'Your Tailscale address, shown in the Tailscale app as 100.x.x.x — needed when your friend is not on your home network'
export const WORDS_HELP = 'Read these words to your friend. If theirs are different, close this game.'

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids) e.append(k); return e }

export function loadName () { try { const n = localStorage.getItem(NAME_KEY); return isName(n) ? n : '' } catch { return '' } }
function keepName (n) { try { localStorage.setItem(NAME_KEY, n) } catch {} }

async function copyText (area, button) {
  area.select()
  let ok = false
  try { await navigator.clipboard.writeText(area.value); ok = true } catch { try { ok = document.execCommand('copy') } catch {} }
  button.textContent = ok ? 'Copied' : 'Select it and copy (Ctrl+C)'
  setTimeout(() => { button.textContent = 'Copy' }, 2500)
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

// The settings of a battle, as lines for the guest to read: [label, text]
export function settingsLines (setup) {
  const host = setup.lists[0]
  const map = setup.mapData?.name || (setup.map && MAPS[setup.map]?.name) || null
  const rules = [setup.channelling && 'Channelling', setup.arcane && 'Arcane Magic'].filter(Boolean)
  return [
    ['The host\'s army', `${ARMY_NAMES[host.army] || host.army} — ${host.name}`],
    ['Scenario', SCENARIOS[setup.scenario || DEFAULT_SCENARIO]?.name || 'Pitched battle'],
    ['Battlefield', map ? `Map: ${map}` : setup.terrain === false ? 'An open field, no terrain' : 'Terrain placed at random from the agreed dice seed'],
    ['Points', `${host.points ?? '?'} (your list: ${setup.lists[1].points ?? '?'})`],
    ['Optional rules', rules.length ? rules.join(', ') : 'None']
  ]
}

// `host` the #online section; `show(id)` shows a screen of the page; `setupHost` the setup screen's section;
// `startBattle(game, { online, restored })` starts the battle screen; `onBack` back to the menu.
// `resume`: { game, rec } to carry on a saved battle (from Load battle).
export function showOnline (host, { show, setupHost, onBack, startBattle, resume = null }) {
  let closer = null // what closes the connection being made, if any
  const back = () => { try { closer?.() } catch {} closer = null; onBack() }

  function page (title, ...kids) {
    show('online')
    host.replaceChildren(el('div', { className: 'online-screen' }, el('h2', { textContent: title }), ...kids))
  }
  const status = el('div', { className: 'ol-status', id: 'ol-status' })
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad) }

  // ---- START ----
  function start () {
    closer = null
    const name = el('input', { id: 'ol-name', maxLength: MAX_NAME, value: loadName(), placeholder: 'Your name', autocomplete: 'off' })
    const address = el('input', { id: 'ol-address', value: loadAddress() || '', placeholder: '100.x.x.x', autocomplete: 'off' })
    const msg = el('div', { className: 'ol-status', id: 'ol-start-msg' })
    const ready = () => {
      const n = name.value.trim()
      if (!isName(n)) { msg.textContent = 'Pick a name for your friend to see: letters, numbers and ordinary punctuation, up to 24 characters.'; msg.classList.add('bad'); return null }
      keepName(n)
      const r = saveAddress(address.value)
      if (!r.ok) { msg.textContent = `That Tailscale address was not kept: ${r.reason}`; msg.classList.add('bad'); return null }
      return n
    }
    const hostB = el('button', { className: 'big primary', id: 'ol-host', textContent: resume ? 'Host it again' : 'Host a game' })
    hostB.onclick = () => { const n = ready(); if (n) (resume ? hostConnect(n) : hostPick(n)) }
    const joinB = el('button', { className: 'big', id: 'ol-join', textContent: 'Join a game' })
    joinB.onclick = () => { const n = ready(); if (n) guestJoin(n) }
    page(resume ? 'Carry on online' : 'Play online',
      el('p', { className: 'ol-intro', textContent: resume ? `Carrying on: ${resume.rec.name}. You host it again (blue); your friend joins and is sent the battle so far.` : 'Play a battle against a friend on another computer. Your two browsers connect directly to each other: nothing goes through a server, so you need to be on the same home network, or both on Tailscale.' }),
      el('label', { className: 'ol-field' }, el('span', { textContent: 'Your name' }), name),
      el('label', { className: 'ol-field' }, el('span', { textContent: 'Your Tailscale address (optional)' }), address),
      el('p', { className: 'ol-hint', textContent: ADDRESS_HELP }),
      msg,
      el('div', { className: 'ol-buttons' }, hostB, ...(resume ? [] : [joinB])),
      // THE STEP-BY-STEP INSTRUCTIONS, here where they are needed (TylenRahl, 2026-12-07: "cant find online instruction page"): the
      // How to Play chapter 'Playing online against a friend' (ui/tutorial.js), opened from this button
      el('button', { id: 'ol-howto', className: 'big', textContent: 'How to play online (step by step)', onclick: () => { show('help'); showTutorial(document.getElementById('help'), { start: 2, onBack: () => { show('online'); start() } }) } }),
      el('button', { id: 'ol-back', textContent: 'Back', onclick: back }))
  }

  // the eight safety words in two rows of four, and the two buttons; `ok` once "The words match" is pressed
  function wordsBox (words, ok, closeIt) {
    const row = list => el('div', { className: 'ol-word-row' }, ...list.map(w => el('span', { className: 'ol-word', textContent: w })))
    const box = el('div', { className: 'ol-words', id: 'ol-words' }, row(words.slice(0, 4)), row(words.slice(4, 8)), el('p', { textContent: WORDS_HELP }))
    const yes = el('button', { className: 'primary', id: 'ol-words-ok', textContent: 'The words match' })
    const no = el('button', { id: 'ol-words-bad', textContent: 'They don\'t match' })
    yes.onclick = () => { yes.disabled = true; no.disabled = true; yes.textContent = 'Words checked'; ok() }
    no.onclick = () => { yes.disabled = true; no.disabled = true; closeIt(); say('Closed: the words did not match, so somebody may have swapped a code. Start again and swap the codes another way.', true) }
    box.append(el('div', { className: 'ol-buttons' }, yes, no))
    return box
  }

  // a connection that closed before the battle began
  function lost (info) { say(`Connection lost: ${info.message}`, true) }

  // counts messages that came at the wrong moment: a few close the connection
  function placeKeeper (ch) {
    let n = 0
    return why => {
      n++
      console.warn(`online: refused, ${why}`)
      if (n >= MAX_OUT_OF_PLACE) ch.close('local', 'Your friend\'s game sent messages out of place, so the connection was closed.')
    }
  }

  // ---- HOST: the list and the settings ----
  function hostPick (name) {
    show('setup')
    showSetup(setupHost, { mode: 'host', onBack: start, onStart: choice => hostConnect(name, choice) })
  }

  // ---- HOST: the codes, the words, the guest's list or the battle so far, then the battle ----
  async function hostConnect (name, choice = null) {
    const h = connectHost({ name })
    closer = () => h.close()
    const invite = el('textarea', { id: 'ol-invite', readOnly: true, rows: 4, value: 'Making your invite code…' })
    const copy = el('button', { id: 'ol-copy-invite', textContent: 'Copy', disabled: true })
    copy.onclick = () => copyText(invite, copy)
    const reply = el('textarea', { id: 'ol-reply', rows: 4, placeholder: 'Paste your friend\'s reply code here' })
    const connect = el('button', { className: 'primary', id: 'ol-connect', textContent: 'Connect', disabled: true })
    const wordsSlot = el('div')
    page(resume ? 'Carry on online — host' : 'Host a game',
      // (the whole exchange spelled out, both halves: TylenRahl, 2026-12-06 "not enough information, I do not understand what I
      // am meant to do with that code")
      el('p', { className: 'ol-step', textContent: '1. Press Copy and send this invite code to your friend (by chat or email). Keep this page open until you are connected: the code only works while it is.' }),
      invite, el('div', { className: 'ol-buttons' }, copy),
      el('p', { className: 'ol-help', textContent: 'Your friend opens Play online → Join a game, pastes your invite code, presses Make my reply, and sends you back the reply code it gives them.' }),
      el('p', { className: 'ol-step', textContent: '2. When their reply code arrives, paste it in this box and press Connect.' }),
      reply, el('div', { className: 'ol-buttons' }, connect),
      el('p', { className: 'ol-help', textContent: '3. Once connected you will both see the same eight safety words. Read them to each other; if they match, both press The words match. Then your friend picks their army and the battle starts.' }),
      wordsSlot, status,
      el('button', { id: 'ol-cancel', textContent: 'Cancel', onclick: back }))
    say('')
    try {
      invite.value = await h.createInvite()
      copy.disabled = false; connect.disabled = false
      say('Invite code ready: copy it and send it to your friend, then wait for their reply code and paste it in box 2.')
    } catch (e) { invite.value = ''; say(`No invite code: ${e?.message || e}`, true); return }
    let ch = null
    connect.onclick = async () => {
      if (ch) return
      connect.disabled = true
      say('Connecting…')
      try { ch = await h.acceptReply(reply.value.trim()) } catch (e) { say(`Not connected: ${e?.message || e}`, true); connect.disabled = false; return }
      closer = () => ch.close()
      const offs = []
      offs.push(ch.onClose(lost))
      const outOfPlace = placeKeeper(ch)
      const friend = ch.peer.name
      let state = 'words'
      let game = null
      let guestSetup = null
      say(`Connected to ${friend}. Check the safety words with them.`)
      wordsSlot.replaceChildren(wordsBox(ch.words, () => { state = resume ? 'sending' : 'waitList'; step() }, () => ch.close()))
      // (whatever the guest sends before this side has checked the words is kept, not used)
      offs.push(ch.on('setup', m => {
        if (resume || guestSetup || (state !== 'words' && state !== 'waitList')) return outOfPlace('a setup out of place')
        guestSetup = m.setup
        step()
      }))
      offs.push(ch.on('resume', m => {
        if (state !== 'waitAccept') return outOfPlace('a resume out of place')
        const count = game.actions.length
        const hash = stateHash(game)
        if (m.count !== count || m.hash !== hash) { ch.close('local', 'The games came out differently.'); say(`${friend}'s game came out differently from yours (${m.count} moves, ${m.hash}; here ${count}, ${hash}), so the connection was closed.`, true); return }
        state = 'battle'
        for (const off of offs) off()
        closer = null
        const lockstep = createLockstep({ game, channel: ch, mySide: 0, friendName: friend })
        startBattle(game, { online: { lockstep, channel: ch, isHost: true, friendName: friend }, restored: resume ? { message: `Carrying on the battle with ${friend}.`, loaded: true } : null })
      }))
      for (const t of ['action', 'answer', 'hash', 'moves', 'end', 'stop']) offs.push(ch.on(t, () => outOfPlace(`a ${t} before the battle`)))
      async function step () {
        if (ch.status !== 'open') return
        if (state === 'waitList' && !guestSetup) { say(`Waiting for ${friend} to pick their army…`); return }
        if (state === 'waitList') {
          state = 'seed'
          say('Agreeing the dice seed with your friend…')
          let seed
          // (net/channel.js closes the connection, with the reason, if the friend does not finish it in time)
          try { seed = await ch.agreeSeed() } catch (e) { ch.close('local', e.message); say(e.message, true); return }
          // (the host's settings, both lists, and the agreed seed: never one either player picked)
          const opts = { lists: [choice.list, guestSetup.lists[1]], terrain: choice.terrain, map: choice.map, scenario: choice.scenario, channelling: choice.channelling, arcane: choice.arcane, seed }
          try { game = createGame(opts) } catch (e) { ch.close('local', 'The battle could not be made.'); say(`The battle could not be made from ${friend}'s list (${e?.message || e}).`, true); return }
          game.setup.seed = seed
          try { ch.send('setup', { setup: game.setup }) } catch (e) { say(`The battle could not be sent: ${e?.message || e}`, true); return }
          state = 'waitAccept'
          say(`Waiting for ${friend} to accept the battle…`)
          return
        }
        if (state === 'sending') {
          game = resume.game
          const actions = game.actions
          try {
            const batches = resumeBatches(actions)
            ch.send('resume', { count: actions.length, hash: stateHash(game) })
            ch.send('setup', { setup: game.setup })
            let sent = 0
            for (const batch of batches) {
              if (ch.status !== 'open') return
              ch.send('moves', { actions: batch })
              sent += batch.length
              say(`Sending the battle to ${friend}: ${sent} of ${actions.length} moves…`)
              await pause(1000 / BATCHES_PER_SECOND)
            }
          } catch (e) { say(`The battle could not be sent: ${e?.message || e}`, true); return }
          state = 'waitAccept'
          say(`Sent. Waiting for ${friend} to play the battle again and accept…`)
        }
      }
    }
  }

  // ---- JOIN ----
  async function guestJoin (name) {
    const g = connectGuest({ name })
    closer = () => g.close()
    const invite = el('textarea', { id: 'ol-invite-in', rows: 4, placeholder: 'Paste the invite code from your friend here' })
    const make = el('button', { className: 'primary', id: 'ol-make-reply', textContent: 'Make my reply' })
    const reply = el('textarea', { id: 'ol-reply-out', readOnly: true, rows: 4 })
    const copy = el('button', { id: 'ol-copy-reply', textContent: 'Copy', disabled: true })
    copy.onclick = () => copyText(reply, copy)
    const replyPart = el('div', { hidden: true },
      el('p', { className: 'ol-step', textContent: '2. Press Copy and send this reply code back to your friend (by chat or email). Keep this page open.' }), reply, el('div', { className: 'ol-buttons' }, copy),
      el('p', { className: 'ol-help', textContent: 'Your friend pastes it into box 2 on their screen and presses Connect. This page connects by itself when they do; you then both see eight safety words to read to each other.' }))
    const wordsSlot = el('div')
    page('Join a game',
      el('p', { className: 'ol-step', textContent: '1. Paste the invite code your friend sent you, then press Make my reply.' }),
      invite, el('div', { className: 'ol-buttons' }, make),
      replyPart, wordsSlot, status,
      el('button', { id: 'ol-cancel', textContent: 'Cancel', onclick: back }))
    say('')
    let made = false
    make.onclick = async () => {
      if (made) return
      made = true; make.disabled = true
      say('Making your reply code…')
      try { reply.value = await g.acceptInvite(invite.value.trim()) } catch (e) { made = false; make.disabled = false; say(`Not accepted: ${e?.message || e}`, true); return }
      replyPart.hidden = false; copy.disabled = false
      say('Reply code ready: copy it and send it back to your friend. Waiting for them to paste it and press Connect…')
      let confirmed = false
      let ch = null
      wordsSlot.replaceChildren(wordsBox(g.words, () => { confirmed = true; step() }, () => { if (ch) ch.close(); else g.close() }))
      try { ch = await g.connected() } catch (e) { say(`Not connected: ${e?.message || e}`, true); return }
      closer = () => ch.close()
      const friend = ch.peer.name
      const offs = []
      offs.push(ch.onClose(info => { show('online'); lost(info) }))
      const outOfPlace = placeKeeper(ch)
      // what the host has sent: a battle to carry on (resume { count, hash }, then its setup and actions), or the
      // new battle's setup once this side has sent its list
      let state = 'words'
      let carry = null // { count, hash, setup, actions }
      let hostSetup = null
      let myList = null
      let seedP = null
      offs.push(ch.on('resume', m => {
        if (carry || hostSetup || state === 'accepting' || state === 'battle') return outOfPlace('a resume out of place')
        if (m.count > MAX_RESUME_MOVES) { ch.close('local', 'The battle is too long to carry on online.'); say(`${friend}'s battle has ${m.count} moves, more than ${MAX_RESUME_MOVES}: too many to carry on online, so the connection was closed.`, true); return }
        carry = { count: m.count, hash: m.hash, setup: null, actions: [] }
        step()
      }))
      offs.push(ch.on('setup', m => {
        if (carry && !carry.setup) { carry.setup = m.setup; return step() }
        if (carry || hostSetup || state !== 'waitSetup') return outOfPlace('a setup out of place')
        hostSetup = m.setup
        step()
      }))
      // (a saved battle's actions come in batches, taken only while that battle is being received)
      offs.push(ch.on('moves', m => {
        if (state === 'accepting' || state === 'battle') return outOfPlace('moves out of place')
        const bad = takeMoves(carry, m.actions)
        if (bad) return outOfPlace(bad)
        step()
      }))
      for (const t of ['action', 'answer', 'hash', 'end', 'stop']) offs.push(ch.on(t, () => outOfPlace(`a ${t} before the battle`)))
      say(`Connected to ${friend}. Check the safety words with them.`)
      step()
      function begin (game, restored) {
        state = 'battle'
        for (const off of offs) off()
        closer = null
        const lockstep = createLockstep({ game, channel: ch, mySide: 1, friendName: friend })
        // (the lockstep listens before the host hears the answer and starts)
        ch.send('resume', { count: game.actions.length, hash: stateHash(game) })
        startBattle(game, { online: { lockstep, channel: ch, isHost: false, friendName: friend }, restored })
      }
      async function step () {
        if (!confirmed || ch.status !== 'open' || state === 'accepting' || state === 'battle') return
        // CARRY ON: everything received, then shown to accept
        if (carry) {
          if (!carry.setup || carry.actions.length < carry.count) { show('online'); say(`${friend} is carrying on a saved battle: receiving ${carry.actions.length} of ${carry.count} moves…`); return }
          if (state === 'review') return
          state = 'review'
          review(carry.setup, `${friend} is carrying on a saved battle (${carry.count} moves played). You play red.`, async () => {
            state = 'accepting'
            say('Playing the battle again from its moves…')
            let game
            try { game = await replay(carry.setup, carry.actions) } catch (e) { ch.close('local', 'The battle could not be played again.'); say(`The battle could not be played again here (${e?.message || e}), so the connection was closed.`, true); return }
            if (stateHash(game) !== carry.hash) { ch.close('local', 'The games came out differently.'); say(`Your game came out differently from ${friend}'s (${stateHash(game)}, theirs ${carry.hash}), so the connection was closed.`, true); return }
            begin(game, { message: `Carrying on the battle with ${friend}.`, loaded: true })
          })
          return
        }
        if (state === 'words') {
          state = 'pickList'
          show('setup')
          showSetup(setupHost, {
            mode: 'guest',
            onBack: () => { ch.close(); show('online'); say('You left before picking a list.', true) },
            onStart: ({ list }) => {
              if (carry) return step()
              if (state !== 'pickList' || ch.status !== 'open') return
              myList = JSON.parse(JSON.stringify(list))
              try { ch.send('setup', { setup: { lists: [myList, myList] } }) } catch (e) { show('online'); say(`Your list could not be sent: ${e?.message || e}`, true); return }
              state = 'waitSetup'
              show('online')
              say(`Waiting for ${friend}'s battle…`)
              seedP = ch.agreeSeed()
              seedP.catch(() => {})
              step()
            }
          })
          return
        }
        if (state === 'waitSetup' && hostSetup) {
          state = 'review'
          let seed
          try { seed = await seedP } catch (e) { ch.close('local', e.message); say(e.message, true); return }
          // (the host's battle must have this player's list as it was sent, and the seed both agreed)
          if (JSON.stringify(hostSetup.lists[1]) !== JSON.stringify(myList)) { ch.close('local', 'The battle did not have my list.'); say(`${friend}'s battle does not have your list as you sent it, so it was refused and the connection closed.`, true); return }
          if (hostSetup.seed !== seed) { ch.close('local', 'The battle did not use the agreed dice seed.'); say(`${friend}'s battle does not use the dice seed you both agreed, so it was refused and the connection closed.`, true); return }
          const setup = { ...hostSetup, seed }
          review(setup, `${friend} has set up this battle. You play red with your list.`, () => {
            state = 'accepting'
            let game
            try { game = createGame(setup) } catch (e) { ch.close('local', 'The battle could not be made.'); say(`The battle could not be made (${e?.message || e}).`, true); return }
            begin(game, null)
          })
        }
      }
      // the host's settings, Accept or Leave
      function review (setup, line, onAccept) {
        const rows = settingsLines(setup).map(([k, v]) => el('div', { className: 'ol-setting' }, el('span', { textContent: k }), el('b', { textContent: v })))
        const accept = el('button', { className: 'big primary', id: 'ol-accept', textContent: 'Accept' })
        accept.onclick = () => { accept.disabled = true; onAccept() }
        page('The host\'s battle', el('p', { className: 'ol-intro', textContent: line }), el('div', { className: 'ol-settings', id: 'ol-settings' }, ...rows), status,
          el('div', { className: 'ol-buttons' }, accept, el('button', { className: 'big', id: 'ol-leave', textContent: 'Leave', onclick: back })))
        say('')
      }
    }
  }

  start()
}
