// Turns every PDF in sources/pdfs/ (and sources/pdfs/armies/) into plain text in sources/text/, one .txt per book.
// Each page starts with a marker line "=== PAGE n ===" so code comments and tests can cite and find "p.n".
// Uses pdftotext (poppler-utils). Army books use -layout, which keeps the profile tables in their columns; the rulebook
// is a two-column web print that -layout interleaves, so it is read in plain reading order instead. The browser's
// print header (date and page title) is dropped from every page.
// Run: node tools/extract-text.mjs
import { execFileSync } from 'node:child_process'
import { readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, basename } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const OUT = join(ROOT, 'sources/text')
mkdirSync(OUT, { recursive: true })

// A book's short file name: "Warhammer - Orcs & Goblins 3.1.pdf" -> "orcs-goblins"; the rulebook -> "rulebook".
export function slugOf (file) {
  const name = basename(file, '.pdf')
  if (/Digital Rulebook/i.test(name)) return 'rulebook'
  return name.replace(/^Warhammer - /, '').replace(/ \d+(\.\d+)*$/, '').replace(/^The /, '')
    .toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const dirs = [join(ROOT, 'sources/pdfs'), join(ROOT, 'sources/pdfs/armies')]
for (const dir of dirs) {
  for (const f of readdirSync(dir).filter(f => f.endsWith('.pdf'))) {
    const path = join(dir, f)
    const pages = +execFileSync('pdfinfo', [path]).toString().match(/Pages:\s+(\d+)/)[1]
    const slug = slugOf(f)
    const mode = slug === 'rulebook' ? [] : ['-layout']
    let text = `SOURCE: ${f}\n`
    for (let p = 1; p <= pages; p++) {
      const page = execFileSync('pdftotext', [...mode, '-f', String(p), '-l', String(p), path, '-']).toString()
      const clean = page.replace(/\f/g, '').split('\n')
        .filter(l => !/^\s*\d\d\/\d\d\/\d{4}, \d\d:\d\d/.test(l) && !/^\s*Digital Rulebook \| Warhammer Armies Project/.test(l) && !/^\s*https:\/\/9th\.whfb\.app\/digital-rulebook\s*$/.test(l) && !/^\s*\d+\/98\s*$/.test(l))
        .join('\n')
      text += `\n=== PAGE ${p} ===\n${clean}`
    }
    writeFileSync(join(OUT, slug + '.txt'), text)
    console.log(slug.padEnd(18), pages, 'pages')
  }
}
