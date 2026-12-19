import { parseFrontmatter } from './frontmatter.js'

/*
  Review answers written as Markdown: content/<subject>/answers/*.md

    ---
    questions: 2025-B3, b2017-B3        ← old-question ids and/or model ids ("set-a/a1")
    title: NetworkInterface             ← optional, for your own reference
    ---
    Markdown answer: definition, example, code with a line-by-line explanation, exam takeaways.

  One file can answer several questions (the same topic asked in different years).
  A file answer wins over an "answer" field in old-questions.json or model-questions.json.
  Pure module: used by content.js in the app and by scripts/validate-content.mjs in Node.
*/

/** [{ path, raw }] → Map(id → { body, file }) */
export function parseAnswerDocs(docs) {
  const map = new Map()
  for (const { path, raw } of docs) {
    const file = path.split('/').pop()
    if (file.startsWith('_')) continue
    const { data, body } = parseFrontmatter(raw)
    const ids = String(data.questions || '').split(',').map((s) => s.trim()).filter(Boolean)
    for (const id of ids) map.set(id, { body: body.trim(), file })
  }
  return map
}

/** Copy answers onto questions. Returns ids in the files that matched nothing. */
export function applyAnswers(subject, map) {
  const used = new Set()
  const take = (id, fallback) => {
    const hit = map.get(id)
    if (hit) { used.add(id); return hit.body }
    return fallback
  }
  subject.oldQuestions = {
    ...subject.oldQuestions,
    questions: (subject.oldQuestions.questions || []).map((q) => ({ ...q, answer: take(q.id, q.answer || '') })),
  }
  subject.modelSets = subject.modelSets.map((set) => ({
    ...set,
    questions: (set.questions || []).map((q) => ({ ...q, answer: take(`${set.id}/${q.id}`, q.answer || '') })),
  }))
  return [...map.keys()].filter((id) => !used.has(id))
}
