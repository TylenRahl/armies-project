// The Battle screen: pick a list for each player and the battle's settings, then go to the table.
//
// THE LAYOUT IS THE 40K BATTLE SCREEN'S: armies are chosen the way the 40k game's src/ui/setup.js
// renderDiorama does it. The blue player's card on
// the left, the red player's on the right, each an Army drop-down over that army's default and saved
// lists; in the middle VS and the battlefield; along the bottom one console of settings and TO
// BATTLE. The markup and class names are copied, not imported: the 40k screen is full of 40k rules.
// Not copied: its ruined-battlefield backdrop and entrance animations (40k art), and the settings
// the known world game has none of (mission, table size, opponent, timer, weather). A named map (rules/maps.js) can be
// picked in place of the random terrain since 2026-11-04.
//
// ONLINE (ui/online.js) the same screen comes in two one-side modes (`mode`):
//   'host'   the host's own list (the blue card) and the battle's settings; no dice seed (it is agreed with the friend
//            when they connect, net/seed.js) and no red list (the friend picks it). onStart({ list, terrain, map,
//            scenario, channelling, arcane }).
//   'guest'  the guest's own list only (the red card) and the Points filter for the lists; the settings are the
//            host's. onStart({ list }).
// The default, 'both', is the hotseat screen as it always was.

import { TABLE_SIZES } from '../rules/table.js'
import { PLAYABLE, ARMY_NAMES, checkList } from '../rules/roster.js'
import { createGame, TABLE, deployZone } from '../rules/game.js'
import { TERRAIN_KINDS } from '../rules/terrain.js'
import { MAPS } from '../rules/maps.js'
import { SCENARIO_LIST, DEFAULT_SCENARIO } from '../rules/scenarios.js'
import { savedLists } from './lists.js'
import { DEFAULT_LISTS, MORE_LISTS } from '../rules/defaultLists.js'

const esc = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const SIDES = ['blue', 'red']

// the battlefield picture's colours: the battle table's own (view/board.js drawTerrain)
const TERRAIN_LOOK = {
  hill: ['#6b7a45', '#4a5530'], wood: ['#2c3b22', '#1b2614'], wall: ['#8a8378', '#3c3934'],
  marsh: ['#3f4a32', '#2a3322'], stream: ['#3f6f8a', '#6b5a3a'], building: ['#6b4a32', '#2a1a10'],
  herdstone: ['#4a3f3a', '#8a1a1a'], rocks: ['#5a5650', '#2a2826']
}

export function showSetup (host, { onBack, onStart, mode = 'both' }) {
  // every list on offer: the built-in ones (rules/defaultLists.js), then the ones saved in Army Lists
  const builtIn = [...DEFAULT_LISTS, ...MORE_LISTS]
  const saved = savedLists()
  const all = [...builtIn, ...saved]
  // A LIST IS OFFERED AT THE LIMIT IT WAS BUILT FOR (the 40k screen's rule), so
  // the Points drop-down offers the limits the lists were built to
  const limits = [...new Set(all.map(l => l.points))].sort((a, b) => a - b)
  let points = limits.includes(500) ? 500 : limits[0]
  let seed = Math.floor(Date.now() % 100000) || 1
  let terrain = true
  // a named map (rules/maps.js) in place of the random terrain, or null
  let map = null
  // the table (rules/table.js). A bigger one is played on one of its own fixed layouts (maps.js): never random terrain
  let size = '6x4'
  // the pitched battle (rules/scenarios.js, WAP Rulebook p.87-89)
  let scenario = DEFAULT_SCENARIO
  let channelling = false
  let arcane = false
  // the red side played by the computer (rules/computer.js)
  let computer = false
  // each side's army and picked list (an index into `all`): the first two built-in lists' armies (The Empire and
  // Orcs & Goblins), each on its list at the starting points (the 500-point starter armies, rules/quickLists.js)
  const armyOf = { blue: builtIn[0]?.army ?? PLAYABLE[0], red: builtIn[1]?.army ?? PLAYABLE[0] }
  const firstAt = army => { const i = all.findIndex(l => l.army === army && l.points === points); return i < 0 ? null : i }
  const chosen = { blue: firstAt(armyOf.blue), red: firstAt(armyOf.red) }

  const offeredFor = side => all.map((l, i) => ({ l, i })).filter(({ l }) => l.army === armyOf[side] && l.points === points)
  // the sides this screen picks a list for: both in hotseat, one online
  const picking = mode === 'host' ? ['blue'] : mode === 'guest' ? ['red'] : SIDES
  const bothPicked = () => picking.every(s => chosen[s] !== null)
  const online = mode !== 'both'
  const heading = { both: 'CHOOSE A BATTLE', host: 'HOST A BATTLE ONLINE', guest: 'PICK YOUR ARMY' }[mode]
  const goLabel = { both: 'TO BATTLE', host: 'HOST THIS BATTLE', guest: 'USE THIS LIST' }[mode]
  // the card of the side the friend picks for (online): a plain note in its place
  const friendCard = text => `<div class="bl-saved-heading">Your friend</div><div class="bl-empty-state"><div class="bl-empty-text">${esc(text)}</div></div>`

  function render () {
    host.classList.add('ow-setup')
    host.innerHTML = `
      <div class="df-screen">
        <div class="bl-topbar">
          <div class="bl-topbar-title">${heading}</div>
          <button class="bl-back-btn" data-back>&#8592; Back</button>
        </div>
        <div class="df-versus">
          <div class="df-card blue">${mode === 'guest' ? friendCard('The host plays blue with the list they picked.') : renderPicker('blue', 0)}</div>
          <div class="df-mid">
            <div class="df-vs">VS</div>
            ${mode === 'guest' ? '<div class="df-sub">You play red. The host has chosen the scenario, the battlefield and the optional rules: you will see them before you accept.</div>' : renderField()}
          </div>
          <div class="df-card red">${mode === 'host' ? friendCard('Your friend picks their own list when they join. You play blue.') : renderPicker('red', 1)}</div>
        </div>
        <div class="df-console">
          <div class="df-cell"><label class="df-label" for="setup-points">Points</label>
            <select id="setup-points">${limits.map(p => `<option value="${p}" ${p === points ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          ${online ? '' : `<div class="df-cell df-seed"><label class="df-label" for="setup-seed" title="The same seed and the same moves replay the same battle">Dice seed</label>
            <input type="number" id="setup-seed" value="${seed}" min="1" step="1"></div>`}
          ${mode === 'guest' ? '' : `<div class="df-cell"><label class="df-label" for="setup-scenario">Scenario</label>
            <select id="setup-scenario" title="${esc(SCENARIO_LIST.find(x => x.id === scenario).blurb)}">${SCENARIO_LIST.map(x => `<option value="${x.id}" ${x.id === scenario ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
          <div class="df-cell"><label class="df-label" for="setup-size">Table size</label>
            <select id="setup-size" title="A bigger table has a set layout: no random terrain and no rivers">${TABLE_SIZES.map(t => `<option value="${t.id}" ${size === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
          <div class="df-cell df-tick"><label class="df-label">Battlefield</label>
            <select id="setup-map" title="A battlefield laid out by hand, or terrain placed at random from the seed">
              ${size === '6x4' ? `<option value="" ${map ? '' : 'selected'}>Random from the seed</option>` : ''}
              ${Object.values(MAPS).filter(m => (m.table || '6x4') === size).map(m => `<option value="${m.id}" ${map === m.id ? 'selected' : ''}>${esc(m.name)} ${m.table ? '' : ` (${m.points} pts${m.custom ? ', your map' : ''})`}</option>`).join('')}
            </select>
            ${map ? '' : `<label title="Six features (woods, hills, a wall, rocks) and a marsh, a stream and a building, placed at random from the seed"><input type="checkbox" id="setup-terrain" ${terrain ? 'checked' : ''}> Terrain</label>`}</div></div>`}
          <button class="df-go" data-go ${bothPicked() ? '' : `disabled title="${online ? 'Pick your list' : 'Pick a list for each player'}"`}>${goLabel}</button>
        </div>
      </div>`
    wire()
  }

  function renderPicker (side, index) {
    const lists = offeredFor(side)
    const none = what => `<div class="bl-empty-state"><div class="bl-empty-icon">&#9632;</div>
      <div class="bl-empty-text">No ${what} ${esc(ARMY_NAMES[armyOf[side]])} list at ${points} points</div></div>`
    const group = (what, items) => `<div class="bl-picker-group">${what === 'default' ? 'Default lists' : 'Saved lists'}</div>
      ${items.length ? items.map(({ l, i }) => renderPickCard(side, l, i)).join('') : none(what)}`
    return `
      <div class="bl-saved-heading">Player ${index + 1} &mdash; ${side}</div>
      <div class="bl-field">
        <label class="bl-label" for="army-${side}">Army</label>
        <select id="army-${side}" data-army-side="${side}">
          ${PLAYABLE.map(a => `<option value="${a}" ${a === armyOf[side] ? 'selected' : ''}>${esc(ARMY_NAMES[a])}</option>`).join('')}
        </select>
      </div>
      ${side === 'red' && mode === 'both' ? `<label class="bl-computer" title="The computer deploys and plays the red army"><input type="checkbox" id="setup-computer" ${computer ? 'checked' : ''}> Played by the computer</label>` : ''}
      ${group('default', lists.filter(({ l }) => l.builtIn))}
      ${group('saved', lists.filter(({ l }) => !l.builtIn))}`
  }

  function renderPickCard (side, l, i) {
    return `
      <div class="bl-list-card pickable${chosen[side] === i ? ' chosen' : ''}" data-pick-side="${side}" data-pick="${i}">
        <div class="bl-list-card-header">
          <div class="bl-list-card-name">${esc(l.name)}</div>
          <div class="bl-list-card-pts">${checkList(l).total} / ${l.points} pts</div>
        </div>
        <div class="bl-list-card-meta"><span>${esc(ARMY_NAMES[l.army])}</span><span>${l.builtIn ? 'default' : 'saved'}</span></div>
      </div>`
  }

  // THE BATTLEFIELD, drawn from the game the button will make: createGame with these lists, this
  // seed and this terrain setting, so the picture is the table you get. Without both lists picked,
  // the two lists it falls back on only stand in so the terrain can be placed (it does not read them).
  function renderField () {
    const lists = SIDES.map((s, k) => all[chosen[s] ?? k] ?? all[0])
    let game = null
    // (online the seed is agreed later: random terrain is not known yet, so none is drawn)
    try { game = createGame({ lists, seed, terrain: online && !map ? false : terrain, map, scenario, channelling: false, arcane: false }) } catch {}
    const W = TABLE.w; const H = TABLE.h
    const depth = game?.deploy?.zoneDepth ?? 12
    // the deployment zones of the chosen scenario, from the same function the battle uses (game.js deployZone)
    const zoneShapes = game ? [[1, '#e0705f'], [0, '#79a6e6']].map(([s, c]) => { const pts = deployZone(game, s).map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' '); return `<polygon points="${pts}" fill="${c}" opacity=".16"/><polygon points="${pts}" fill="none" stroke="${c}" stroke-width="0.2" stroke-dasharray="1 1"/>` }).join('') : ''
    const feats = game?.terrain ?? []
    const shapes = feats.map(f => {
      const [fill, line] = TERRAIN_LOOK[f.kind] || ['#555', '#222']
      return `<polygon points="${f.poly.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="${fill}" stroke="${line}" stroke-width="0.25"><title>${esc(TERRAIN_KINDS[f.kind]?.name ?? f.kind)}</title></polygon>`
    }).join('')
    const names = feats.map(f => TERRAIN_KINDS[f.kind]?.name ?? f.kind)
    const mapName = map && MAPS[map] ? MAPS[map].name : null
    const counted = [...new Set(names)].map(n => { const c = names.filter(x => x === n).length; return c > 1 ? `${n} ×${c}` : n })
    const pick = s => chosen[s] === null ? null : all[chosen[s]]
    // (each list's name without its points in brackets, which the pickers and the Points box already show: a shorter title)
    const shortName = l => esc(l.name.replace(/\s*\(\d+\)\s*$/, ''))
    const title = mode === 'host' ? (pick('blue') ? `${shortName(pick('blue'))} <span>v</span> your friend` : 'Pick your list') : bothPicked() ? `${shortName(pick('blue'))} <span>v</span> ${shortName(pick('red'))}` : 'Pick a list for each player'
    return `
      <div class="df-frame"><svg class="ow-field" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <rect width="${W}" height="${H}" fill="#3b4a35"/>
        ${zoneShapes}
        ${shapes}
      </svg></div>
      ${mapName ? `<div class="df-legend"><span>Map: ${esc(mapName)}</span></div>` : ''}
      <div class="df-legend">${online && !map ? `<span>${terrain ? 'Terrain placed at random from the dice seed you and your friend agree when they connect' : 'No terrain: an open field'}</span>` : counted.length ? counted.map(n => `<span>${esc(n)}</span>`).join('') : '<span>No terrain: an open field</span>'}</div>
      <div class="df-mission">${title}</div>
      <div class="df-sub">${W}" &times; ${H}" &middot; blue deploys along the near (bottom) edge, red along the far (top) edge</div>`
  }

  function wire () {
    host.querySelector('[data-back]').onclick = onBack
    for (const s of host.querySelectorAll('[data-army-side]')) {
      // (a new army comes with its first list at these points already picked: the starter army at 500)
      s.onchange = () => { armyOf[s.dataset.armySide] = s.value; chosen[s.dataset.armySide] = firstAt(s.value); render() }
    }
    for (const c of host.querySelectorAll('[data-pick]')) {
      c.onclick = () => { chosen[c.dataset.pickSide] = +c.dataset.pick; render() }
    }
    host.querySelector('#setup-points').onchange = e => {
      points = +e.target.value
      // a list belongs to the limit it was built for: a pick at the old limit gives way to the army's first list at
      // the new one (none if it has none)
      for (const s of SIDES) if (chosen[s] === null || all[chosen[s]].points !== points) chosen[s] = firstAt(armyOf[s])
      render()
    }
    const on = (sel, fn) => { const x = host.querySelector(sel); if (x) x.onchange = fn }
    on('#setup-seed', e => { seed = Math.max(1, Math.floor(+e.target.value) || 1); render() })
    on('#setup-computer', e => { computer = e.target.checked })
    on('#setup-terrain', e => { terrain = e.target.checked; render() })
    on('#setup-scenario', e => { scenario = e.target.value; render() })
    on('#setup-size', e => { size = e.target.value; map = size === '6x4' ? null : `table-${size}`; render() })
    on('#setup-map', e => { map = e.target.value || null; render() })
    host.querySelector('[data-go]').onclick = () => {
      if (!bothPicked()) return
      if (mode === 'host') return onStart({ list: all[chosen.blue], terrain, map, scenario, channelling, arcane })
      if (mode === 'guest') return onStart({ list: all[chosen.red] })
      onStart({ lists: [all[chosen.blue], all[chosen.red]], seed, terrain, map, scenario, channelling, arcane, ...(computer ? { computer: 1 } : {}) })
    }
  }

  render()
}
