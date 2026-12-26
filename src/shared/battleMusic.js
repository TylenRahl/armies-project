// The battle setup screen's music: a shuffled deck of tracks, so no song plays twice in a row.
// The shuffle has its own clock-seeded generator, never the game's seeded dice, so music never moves a roll.
// Used by src/ui/music.js. Decoration only: it decides nothing and reads no game state.
import { createRng } from '../rules/dice.js'
import { battleMusicOn } from './theme.js'
import { shuffled } from './playlist.js'
import { setLevel, forget } from './volume.js' // (the Options screen's music volume slider)

// Under the guns: the gun sounds play at 0.35 through their own gain (src/ui/gunSound.js).
export const VOLUME = 0.3
const FADE_IN = 4 // seconds for the first track to rise from silence

// A CHOOSE-A-BATTLE SCREEN'S MUSIC, for either game: `tracks` (urls) as a shuffled deck at
// `volume`. The earlier-edition page has one too (src/ui/music.js).
// `on` says whether it may play (the setup screen's setting by default; the battle's own for the table music).
export function createShuffledMusic ({ tracks, volume = VOLUME, on = battleMusicOn }) {
  let playing = null // { audio, stop() } while the music is running

  // Starts the music, or leaves it playing if it already is (coming back to the choose-a-battle
  // screen from a battle's setup keeps the song it had).
  function start () {
    if (playing) return
    if (!on() || tracks.length === 0 || typeof Audio === 'undefined') return
    const random = createRng(Date.now() % 2147483647)
    let deck = []
    let last = null
    let first = true
    let fade = null
    let stopped = false
    const audio = new Audio()

    function next () {
      if (stopped) return
      if (deck.length === 0) deck = shuffled(tracks, random, last)
      last = deck.shift()
      audio.src = last
      setLevel(audio, first ? 0 : volume)
      audio.play().then(() => {
        if (!first) return
        first = false
        // squared, as the menu's: a straight line in volume sounds like it arrives at once
        fade = setInterval(() => {
          const f = Math.min(1, audio.currentTime / FADE_IN)
          setLevel(audio, volume * f * f)
          if (f >= 1) { clearInterval(fade); fade = null }
        }, 50)
      }).catch(() => {
        // Refused (no click on the page yet, or a file that will not play): try the next
        // track rather than fall silent for good.
        setTimeout(next, 1000)
      })
    }
    audio.addEventListener('ended', next)
    next()

    playing = {
      audio,
      stop () {
        stopped = true
        if (fade !== null) clearInterval(fade)
        audio.removeEventListener('ended', next)
        audio.pause()
        forget(audio)
        audio.removeAttribute('src')
        audio.load()
      }
    }
  }

  function stop () {
    playing?.stop()
    playing = null
  }

  return { start, stop }
}
