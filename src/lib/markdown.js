import { Marked } from 'marked'
import hljs from 'highlight.js/lib/core'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import python from 'highlight.js/lib/languages/python'
import bash from 'highlight.js/lib/languages/bash'
import xml from 'highlight.js/lib/languages/xml'
import json from 'highlight.js/lib/languages/json'
import sql from 'highlight.js/lib/languages/sql'
import c from 'highlight.js/lib/languages/c'
import markdown from 'highlight.js/lib/languages/markdown'
import plaintext from 'highlight.js/lib/languages/plaintext'

// Register the languages you need. Add more from highlight.js/lib/languages/*.
Object.entries({ java, javascript, python, bash, xml, json, sql, c, markdown, plaintext })
  .forEach(([name, lang]) => hljs.registerLanguage(name, lang))
hljs.registerAliases(['js', 'node'], { languageName: 'javascript' })
hljs.registerAliases(['sh', 'shell', 'console'], { languageName: 'bash' })
hljs.registerAliases(['html'], { languageName: 'xml' })
hljs.registerAliases(['md'], { languageName: 'markdown' })
hljs.registerAliases(['text', 'txt'], { languageName: 'plaintext' })

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const slugify = (s) =>
  s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[`*_]/g, '')
    .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'section'

// Quote blocks that open with a bold label become styled callouts:
//   > **Definition:** …   > **Example:** …   > **Think of it like this:** …
//   > **Exam takeaways:** …   > **Line by line:** …   > **Common mistake:** …
const CALLOUTS = [
  [/^definition/i, 'definition'],
  [/^(example|real[- ]world example|tu exam scenario|scenario)/i, 'example'],
  [/^think of it like this/i, 'analogy'],
  [/^(exam takeaways?|remember|memori[sz]e|key terms)/i, 'takeaway'],
  [/^line[- ]by[- ]line/i, 'lines'],
  [/^(common mistake|watch out|exam tip)/i, 'warn'],
]
const calloutKind = (tokens) => {
  const first = tokens.find((t) => t.type !== 'space')
  const strong = first?.type === 'paragraph' && first.tokens?.[0]?.type === 'strong' ? first.tokens[0].text : ''
  return strong ? CALLOUTS.find(([re]) => re.test(strong))?.[1] : null
}

const renderer = {
  blockquote({ tokens }) {
    const kind = calloutKind(tokens)
    return `<blockquote${kind ? ` class="callout callout-${kind}"` : ''}>\n${this.parser.parse(tokens)}</blockquote>\n`
  },
  heading(token) {
    const inner = this.parser.parseInline(token.tokens)
    const id = token.id || slugify(token.text)
    return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`
  },
  code({ text, lang }) {
    const name = (lang || '').trim().split(/\s+/)[0].toLowerCase()
    const known = name && hljs.getLanguage(name)
    const html = known ? hljs.highlight(text, { language: name }).value : escapeHtml(text)
    // Blocks without a language are usually ASCII diagrams: tighter lines so box edges join up
    return `<div class="code-block${name ? '' : ' code-diagram'}"><div class="code-bar"><span>${escapeHtml(name || 'diagram')}</span>` +
      `<button type="button" data-copy>Copy</button></div>` +
      `<pre><code class="hljs">${html}</code></pre></div>\n`
  },
  link({ href, title, tokens }) {
    const inner = this.parser.parseInline(tokens)
    const external = /^https?:/.test(href)
    return `<a href="${escapeHtml(href)}"${title ? ` title="${escapeHtml(title)}"` : ''}` +
      `${external ? ' target="_blank" rel="noreferrer"' : ''}>${inner}</a>`
  },
}

const marked = new Marked({ gfm: true, renderer })

// For text the student typed (exam answers): raw HTML is shown as text and only http(s)/# links survive.
const safeMarked = new Marked({
  gfm: true,
  renderer: {
    ...renderer,
    html({ text }) { return escapeHtml(text) },
    link(token) {
      if (!/^(https?:|#)/i.test(token.href || '')) return this.parser.parseInline(token.tokens)
      return renderer.link.call(this, token)
    },
    image({ text }) { return escapeHtml(text || '') },
  },
})

/**
 * Render Markdown to HTML and return the table of contents (h2/h3).
 * Heading ids are made unique per document so in-page links never collide.
 */
export function renderMarkdown(md, { dropFirstH1 = false, safe = false } = {}) {
  const engine = safe ? safeMarked : marked
  const tokens = engine.lexer(md)
  if (dropFirstH1) {
    const i = tokens.findIndex((t) => t.type !== 'space')
    if (i >= 0 && tokens[i].type === 'heading' && tokens[i].depth === 1) tokens.splice(i, 1)
  }
  const used = new Map()
  const toc = []
  for (const t of tokens) {
    if (t.type !== 'heading') continue
    const base = slugify(t.text)
    const n = used.get(base) || 0
    used.set(base, n + 1)
    t.id = n ? `${base}-${n}` : base
    if (t.depth === 2 || t.depth === 3) toc.push({ id: t.id, text: t.text.replace(/[`*_]/g, ''), depth: t.depth })
  }
  return { html: engine.parser(tokens), toc }
}

/** Plain text of a Markdown string, used for search. */
export const stripMarkdown = (md) =>
  md.replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*/g, ' '))
    .replace(/[#>*`|]/g, ' ').replace(/:?-{3,}:?/g, ' ').replace(/(^|\s)_+|_+(\s|$)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ').trim()
