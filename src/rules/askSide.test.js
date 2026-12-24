// Every question names the side that answers it (rules/actions.js askingSide): `ask(question, options, { side })`.
// A question with no side goes to the side whose turn it is, which is wrong for a charge reaction, a dispel, a
// challenge answered... so this reads the source of the rules and of the battle screen and finds every question
// asked without a side. (A question that is the acting side's names it too: then nothing here needs to know which is which.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const src = join(here, '..')
const walk = dir => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p] })

// the text of the call whose '(' is at s[i], up to its matching ')' (strings and template literals skipped over)
function callText (s, i) {
  const stack = []
  for (let j = i; j < s.length; j++) {
    const c = s[j]
    const top = stack[stack.length - 1]
    if (top === '`') {
      if (c === '\\') j++
      else if (c === '`') stack.pop()
      else if (c === '$' && s[j + 1] === '{') { stack.push('${'); j++ }
      continue
    }
    // (a quote string ends on its line: an apostrophe in a regular expression does not run on past it)
    if (c === '\'' || c === '"') { for (j++; j < s.length && s[j] !== c && s[j] !== '\n'; j++) if (s[j] === '\\') j++; continue }
    if (c === '`') { stack.push('`'); continue }
    if (c === '(' || c === '[' || c === '{') { stack.push(c); continue }
    if (c === ')' || c === ']' || c === '}') {
      stack.pop()
      if (!stack.length) return s.slice(i + 1, j)
    }
  }
  throw new Error('no end to the call')
}
// the arguments at the top level of a call's text (as callText reads it: strings and template literals skipped over)
function topArgs (t) {
  const out = []; const stack = []; let from = 0
  for (let j = 0; j < t.length; j++) {
    const c = t[j]
    const top = stack[stack.length - 1]
    if (top === '`') {
      if (c === '\\') j++
      else if (c === '`') stack.pop()
      else if (c === '$' && t[j + 1] === '{') { stack.push('${'); j++ }
      continue
    }
    if (c === '\'' || c === '"') { for (j++; j < t.length && t[j] !== c && t[j] !== '\n'; j++) if (t[j] === '\\') j++; continue }
    if (c === '`') stack.push('`')
    else if ('([{'.includes(c)) stack.push(c)
    else if (')]}'.includes(c)) stack.pop()
    else if (c === ',' && !stack.length) { out.push(t.slice(from, j)); from = j + 1 }
  }
  out.push(t.slice(from))
  return out.map(x => x.trim())
}
const stripComments = text => text.split('\n').map(l => /^\s*\/\//.test(l) ? '' : l).join('\n')
// the questions in `file` (calls to `names`) that do not name a side in their last argument
function sideless (file, names) {
  const text = stripComments(readFileSync(file, 'utf8'))
  const re = new RegExp(`(?<![\\w$])((?:[\\w$]+\\.)*)(${names.join('|')})\\(`, 'g')
  const bad = []
  for (const m of text.matchAll(re)) {
    const open = m.index + m[0].length - 1
    const args = topArgs(callText(text, open))
    const last = args[args.length - 1]
    if (!/^\{[^]*\bside\b/.test(last)) bad.push(`${relative(src, file)}:${text.slice(0, m.index).split('\n').length}: ${m[0]}${args[0].slice(0, 60)}...`)
  }
  return bad
}

// HELPERS THAT TAKE ASK UNDER ANOTHER NAME: a function handed `ask` (or io.ask, ui.askAsync, pickPoint...) as an
// argument, whose parameter in that place has another name (`question`, `choose`...), asks through that name: those
// calls must name a side too. Found by looking up every call that passes one of `names` and the parameter it lands
// on in the function's definition (`function f (a, b)` or `const f = (a, b) =>`, in any of `texts`).
function askAliases (texts, names) {
  const isAsk = a => new RegExp(`^(?:[\\w$]+\\.)*(?:${names.join('|')})$`).test(a)
  const defs = {}
  for (const t of texts) {
    for (const m of t.matchAll(/(?:function\s+([\w$]+)\s*|(?:const|let)\s+([\w$]+)\s*=\s*(?:async\s*)?)\(/g)) {
      const params = topArgs(callText(t, m.index + m[0].length - 1)).map(p => p.replace(/\s*=[^]*$/, '').trim())
      ;(defs[m[1] || m[2]] ||= []).push(params)
    }
  }
  const out = new Set()
  for (const t of texts) {
    for (const m of t.matchAll(/(?<![\w$.])([\w$]+)\(/g)) {
      if (!defs[m[1]]) continue
      let args
      try { args = topArgs(callText(t, m.index + m[0].length - 1)) } catch { continue }
      args.forEach((a, i) => {
        if (!isAsk(a)) return
        for (const params of defs[m[1]]) {
          const p = params[i]
          if (p && /^[\w$]+$/.test(p) && !names.includes(p)) out.add(p)
        }
      })
    }
  }
  return [...out]
}

const NAMES = ['ask', 'askAsync', 'pickPoint']

test('every question in the rules names the side that answers it', () => {
  const files = walk(here).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'))
  const texts = files.map(f => stripComments(readFileSync(f, 'utf8')))
  const names = [...NAMES, ...askAliases(texts, NAMES)]
  // A spell's own point (ctx.pickPoint in rules/spells.js, the spell effects) names no side because the cast action
  // (rules/actions.js, cast: resolve) hands the spell a pickPoint that puts in the caster's side itself. That is the
  // only place a sideless question is allowed; anywhere else, ctx.pickPoint must name its side like any question.
  const spells = join(here, 'spells.js')
  const bad = files.flatMap(f => sideless(f, names).filter(x => !(f === spells && /ctx\.pickPoint\(/.test(x))))
  assert.deepEqual(bad, [], `questions with no side:\n${bad.join('\n')}`)
})

test('the exemption for a spell\'s point holds: the cast action puts in the caster\'s side', () => {
  const text = readFileSync(join(here, 'actions.js'), 'utf8')
  assert.match(text, /pickPoint: \(q, ok, cl, o\) => io\.pickPoint\(q, ok, cl, \{ side: caster\.side, \.\.\.o \}\)/)
})

test('every question the battle screen puts to a player names that player', () => {
  const ui = ['phases.js', 'battle.js'].map(f => join(src, 'ui', f))
  const texts = ui.map(f => stripComments(readFileSync(f, 'utf8')))
  // (ui.ask, ui.askAsync and the screen's pickPoint, and whatever helper takes one of them under another name)
  const names = [...NAMES, ...askAliases(texts, NAMES)]
  const bad = ui.flatMap(f => sideless(f, names))
  assert.deepEqual(bad, [], `questions with no side:\n${bad.join('\n')}`)
})

test('a helper that takes ask under another name is found', () => {
  const t = 'function offer (game, side, question) { return question(\'Go?\', [[\'Go\', 1]]) }\nconst r = offer(game, 0, io.ask)'
  assert.deepEqual(askAliases([t], NAMES), ['question'])
})

test('the scanner finds a question with no side', () => {
  const t = "const x = await ask(`${u.name}: go?`, [['Go', true], ['No', false]])\nconst y = await ask('ok?', opts, { side: u.side })"
  const args = topArgs(callText(t, t.indexOf('ask(') + 3))
  assert.equal(args.length, 2)
  const args2 = topArgs(callText(t, t.lastIndexOf('ask(') + 3))
  assert.match(args2[2], /side/)
})
