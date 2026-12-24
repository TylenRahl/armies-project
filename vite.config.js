import { defineConfig } from 'vite'

// WAP: the game page. Port 5177, so it can run beside the other games (5173 to 5176).
// Pictures, music, the rulebook sources and the build folder are served but not watched for changes.
//
// GITHUB PAGES. The game is played from an address such as https://<user>.github.io/<repo>/, not from the site's root.
// The Pages build (.github/workflows/pages.yml) sets PAGES_BASE=/<repo>/, and then every '/images/...' path in the
// built code gets that prefix. The source and an ordinary build keep '/images/...'.
const BASE = process.env.PAGES_BASE ?? '/'
const DIRS = 'images|sfx'
const escaped = BASE.replace(/\//g, '\\/')
const pagesPaths = {
  name: 'pages-paths',
  apply: 'build',
  renderChunk (code) {
    if (BASE === '/') return null
    return code.replace(new RegExp(`(['"\`(])/(${DIRS})/`, 'g'), `$1${BASE}$2/`)
               .replace(new RegExp(`\\\\/(${DIRS})\\\\/`, 'g'), `${escaped}$1\\/`)
  },
  transformIndexHtml (html) { return BASE === '/' ? html : html.replace(/href="\/"/g, `href="${BASE}"`) }
}

export default defineConfig({
  server: {
    port: 5177,
    watch: { ignored: ['**/dist/**', '**/dist-nettest/**', '**/public/**', '**/sound_screen/**', '**/sources/**', '**/node_modules/**'] }
  },
  plugins: [pagesPaths],
  base: BASE,
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    // (spell-lab.html: every lore's spell look, a page for looking at them, src/lab/spellLab.js)
    rollupOptions: { input: { main: 'index.html', mapEditor: 'map-editor.html', spellLab: 'spell-lab.html' } }
  }
})
