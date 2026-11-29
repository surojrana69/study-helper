import { unitTitle, unitsOf } from './content'

/** Flatten a subject into searchable entries: { kind, title, text, href }. */
export function buildIndex(subject) {
  const items = []
  for (const note of subject.notes) {
    for (const s of note.sections) {
      items.push({
        kind: 'Notes',
        title: s.heading ? `${note.title}: ${s.heading}` : note.title,
        text: s.text,
        href: `#/notes/${note.slug}${s.id ? `?h=${s.id}` : ''}`,
      })
    }
  }
  for (const u of subject.syllabus.units || []) {
    for (const t of u.topics) {
      items.push({ kind: 'Syllabus', title: `${t.id} ${t.title}`, text: unitTitle(subject, u.unit), href: `#/syllabus?t=${t.id}` })
    }
  }
  const papers = Object.fromEntries((subject.oldQuestions.papers || []).map((p) => [p.id, p.label]))
  for (const q of subject.oldQuestions.questions || []) {
    items.push({
      kind: 'Old questions',
      title: q.text,
      text: `${papers[q.paper] ?? q.paper} Q${q.no} ${unitsOf(q).map((u) => unitTitle(subject, u)).join(' ')}`,
      href: `#/questions?q=${encodeURIComponent(q.id)}`,
    })
  }
  for (const set of subject.modelSets) {
    for (const q of set.questions) {
      items.push({ kind: 'Model questions', title: q.text, text: `${set.title} ${q.answer || ''}`, href: `#/models/${set.id}?q=${q.id}` })
    }
  }
  for (const q of subject.quiz) {
    items.push({ kind: 'Quiz', title: q.question, text: q.explanation || '', href: `#/quiz?unit=${q.unit}` })
  }
  return items
}

/** Every word must appear; title hits rank above body hits. */
export function search(index, query, limit = 40) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const out = []
  for (const item of index) {
    const title = item.title.toLowerCase()
    const hay = `${title} ${item.text.toLowerCase()}`
    if (!words.every((w) => hay.includes(w))) continue
    let score = 0
    for (const w of words) score += title.includes(w) ? 3 : 1
    if (title.startsWith(words[0])) score += 2
    out.push({ ...item, score })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit)
}

/** A short excerpt of `text` around the first matching word. */
export function excerpt(text, query, size = 120) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const lower = text.toLowerCase()
  const at = Math.min(...words.map((w) => { const i = lower.indexOf(w); return i < 0 ? Infinity : i }))
  if (!isFinite(at)) return text.slice(0, size)
  const start = Math.max(0, at - 40)
  return (start ? '…' : '') + text.slice(start, start + size) + (start + size < text.length ? '…' : '')
}
