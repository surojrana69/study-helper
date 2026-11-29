// Tiny front-matter reader for the `---` block at the top of a Markdown file.
// Supports `key: value` lines only (strings and numbers), which is all the notes need.
export function parseFrontmatter(raw) {
  const text = raw.replace(/^﻿/, '').replace(/\r\n/g, '\n')
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!match) return { data: {}, body: text }
  const data = {}
  for (const line of match[1].split('\n')) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!m) continue
    let value = m[2].trim().replace(/^["']|["']$/g, '')
    if (/^-?\d+(\.\d+)?$/.test(value)) value = Number(value)
    data[m[1]] = value
  }
  return { data, body: text.slice(match[0].length) }
}
