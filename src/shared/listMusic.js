// The army builder's music: a list of tracks played one after another, round and round, while the builder is open.
// createListMusic matches each track's loudness (measured LUFS) to the menu song's, so the switch is not jarring.
// Used by src/ui/music.js. Decoration only: it decides nothing and reads no game state.
import { menuMusicOn } from './theme.js'
import { setLevel, levelOf } from './volume.js' // (the Options screen's music volume slider)
export const CROSSFADE = 5 // seconds: "slowly"
const LIST_LEVEL = 0.6

// The tracks of a Vite glob (path -> url), in file-name order.
export function tracksOf (files) {
  return Object.entries(files).sort(([a], [b]) => a.localeCompare(b))
    .map(([path, url]) => ({ name: path.split('/').pop(), url }))
}

// AN ARMY BUILDER'S MUSIC, for either game: `tracks` round and round, each at the volume that
// sounds as loud as the menu's song at `menuVolume` (its loudness `menuLufs`, each track's in
// `lufs`), times LIST_LEVEL. The earlier-edition page has one too (src/ui/music.js),
// with its own songs and its own menu song to match.
export function createListMusic ({ tracks, lufs = {}, menuLufs, menuVolume }) {
  // The volume that sounds as loud as the menu's song at menuVolume.
  const levelFor = name => {
    const loudness = lufs[name]
    if (loudness === undefined) return menuVolume * LIST_LEVEL
    return Math.min(1, menuVolume * LIST_LEVEL * 10 ** ((menuLufs - loudness) / 20))
  }

  let playing = null // { stop() } while the lists' music is running, or waiting to

  // Starts the music, or leaves it playing if it already is. `after(fn)`, when given, calls fn
  // when the music may start and returns a function that cancels the wait.
  function start ({ after = null } = {}) {
    if (playing) return
    if (!menuMusicOn() || tracks.length === 0 || typeof Audio === 'undefined') return
    let left = false
    let music = null
    let cancelWait = null
    playing = { stop () { left = true; cancelWait?.(); music?.stop() } }
    const go = () => { cancelWait = null; if (!left) music = play() }
    if (after) cancelWait = after(go)
    else go()
  }

  function play () {
    let n = 0
    let first = true
    let ramp = null
    let stopped = false
    const audio = new Audio()

    // squared on the way up and the way down, as every fade in menuMusic.js
    function rampTo (target, seconds, then = null) {
      if (ramp !== null) clearInterval(ramp)
      const from = levelOf(audio)
      const t0 = performance.now()
      ramp = setInterval(() => {
        const f = Math.min(1, (performance.now() - t0) / 1000 / seconds)
        setLevel(audio, target >= from ? from + (target - from) * f * f : target + (from - target) * (1 - f) * (1 - f))
        if (f >= 1) { clearInterval(ramp); ramp = null; then?.() }
      }, 50)
    }

    function next () {
      if (stopped) return
      const track = tracks[n % tracks.length]
      n++
      audio.src = track.url
      setLevel(audio, first ? 0 : levelFor(track.name))
      audio.play().then(() => {
        if (first) { first = false; rampTo(levelFor(track.name), CROSSFADE) }
      }).catch(() => setTimeout(next, 1000))
    }
    audio.addEventListener('ended', next)
    next()

    function halt () {
      if (ramp !== null) clearInterval(ramp)
      audio.removeEventListener('ended', next)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }

    return {
      // out over CROSSFADE, under the menu's song coming back
      stop () {
        if (stopped) return
        stopped = true
        if (audio.paused) halt()
        else rampTo(0, CROSSFADE, halt)
      }
    }
  }

  // True when there was music to stop.
  function stop () {
    const was = playing !== null
    playing?.stop()
    playing = null
    return was
  }

  return { start, stop, levelFor }
}
