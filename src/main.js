// The Warhammer Armies Project page: menu, army lists, battle setup, online play, options and the battle itself.
// The rules are src/rules (no rendering); the table is src/view/board.js.

import { showLists, allLists } from './ui/lists.js'
import { showSetup } from './ui/setup.js'
import { createGame } from './rules/game.js'
import { startBattleScreen } from './ui/battle.js'
import { showTutorial } from './ui/tutorial.js'
import { menuMusic, listsMusic, setupMusic, battleMusic, introSong } from './ui/music.js'
import { playIntro, introWanted } from './ui/intro.js'
import { loadCustomMaps } from './ui/customMapsStore.js'
import { showLoad } from './ui/savedBattles.js'
import { showOnline } from './ui/online.js'
import { showOptions } from './ui/options.js'
import { applySkins } from './shared/skins.js'

// the player's own maps (map-editor.html) join the named ones in rules/maps.js MAPS
loadCustomMaps()

applySkins() // the chosen style and colours (Options > Table)
const $ = id => document.getElementById(id)
const show = id => { for (const s of ['menu', 'lists', 'setup', 'help', 'load', 'online', 'options', 'battle']) $(s).hidden = s !== id }

// The music follows the screens (ui/music.js): Imperio Antiguo then its Minor on the menu, the
// builder's songs in Army Lists, the battle screen deck on the setup screen, silence in battle.
function menu () {
  show('menu')
  menuMusic()
}
$('m-lists').onclick = () => { show('lists'); listsMusic(); showLists({ onBack: menu }) }
$('m-battle').onclick = () => setup()
// How to Play: the rules in plain words and the buttons that do them (ui/tutorial.js)
$('m-help').onclick = () => { show('help'); showTutorial($('help'), { onBack: menu }) }
// Map builder: its own page (map-editor.html); a saved map is listed under Battlefield on the Battle setup screen
$('m-maps').onclick = () => { location.href = './map-editor.html' }
// Options: display, sound, the opening video, the table's ground (ui/options.js); the menu's music plays on
$('m-options').onclick = () => { show('options'); showOptions($('options'), { onBack: () => show('menu') }) }
// Load battle: a battle saved earlier (ui/savedBattles.js), played again from its actions and carried on from there
$('m-load').onclick = () => {
  show('load')
  showLoad($('load'), {
    onBack: menu,
    onLoad: (game, rec) => {
      show('battle')
      battleMusic()
      startBattleScreen(game, { onLeave: menu, restored: { message: `Loaded: ${rec.name}.`, loaded: true } })
    },
    // Continue online: the host hosts the loaded battle again (ui/online.js)
    onContinueOnline: (game, rec) => online({ game, rec })
  })
}

// Play online (ui/online.js): the host's or the guest's screens, then the battle screen with its online option
function online (resume = null) {
  loadCustomMaps()
  setupMusic()
  showOnline($('online'), {
    show,
    setupHost: $('setup'),
    onBack: menu,
    resume,
    startBattle: (game, o) => {
      show('battle')
      battleMusic()
      startBattleScreen(game, { onLeave: menu, ...o })
    }
  })
}
$('m-online').onclick = () => online()

// the Battle screen, laid out like the 40k one (ui/setup.js)
function setup () {
  loadCustomMaps() // (a map saved in the editor in another tab since the page opened)
  show('setup')
  setupMusic()
  showSetup($('setup'), {
    onBack: menu,
    onStart: opts => {
      const game = createGame(opts)
      show('battle')
      battleMusic()
      startBattleScreen(game, { onLeave: menu })
    }
  })
}

// ?battle=default skips the menus: the two default lists, seed 1 (for the headless harness).
// &blue=<army id> / &red=<army id> swaps in that army's built-in list for a side;
// &bluelist=<name> / &redlist=<name> picks that built-in list by its exact name (a test list: harnesses).
const q = new URLSearchParams(location.search)
// no intro will play: the menu (hidden from the first paint by index.html's .ow-intro) is usable at once
if (q.get('battle') === 'default' || !introWanted()) $('menu').classList.remove('ow-intro')
// ?film: the test match video (ui/film.js) drives the page from the menu; no intro
if (q.has('film')) $('menu').classList.remove('ow-intro')
// ?nettest=1: the connection layer's test hook (net/nettest.js, window.__net) for the two-tab headless check; no
// intro, no music, not reachable from the menu. Only in a development build (vite's dev server) or a build made with
// VITE_NETTEST=1 (for the harness): both are fixed when building, so the ordinary build leaves the hook out entirely.
if ((import.meta.env.DEV || import.meta.env.VITE_NETTEST === '1') && q.get('nettest') === '1') {
  $('menu').classList.remove('ow-intro')
  show('menu')
  import('./net/nettest.js').catch(e => { console.error('nettest', e); window.__netError = String(e?.stack || e) })
} else if (q.has('film')) {
  menu()
  import('./ui/film.js').then(m => m.runFilm({ q })).catch(e => { console.error('film', e); window.__filmError = String(e?.stack || e) })
} else if (q.get('battle') === 'default') {
  const lists = allLists()
  // (the tests' fixture lists, rules/testLists.js, loaded only when a harness names one)
  if (q.get('bluelist') || q.get('redlist')) {
    const t = await import('./rules/testLists.js')
    lists.push(...t.DEFAULT_LISTS, ...t.MORE_LISTS)
  }
  const pick = (k, d) => (q.get(k + 'list') && lists.find(l => l.builtIn && l.name === q.get(k + 'list'))) || (q.get(k) && lists.find(l => l.builtIn && l.army === q.get(k))) || d
  const game = createGame({ lists: [pick('blue', lists[0]), pick('red', lists[1])], seed: +(q.get('seed') || 1), terrain: q.get('terrain') !== '0', map: q.get('map') || null, channelling: q.get('channelling') === '1', arcane: q.get('arcane') === '1' })
  show('battle')
  startBattleScreen(game, { onLeave: menu })
} else {
  menu()
  // the intro, every time the page opens, timed to Imperio Antiguo
  if (introWanted()) playIntro($('menu'), { music: introSong() })
}
