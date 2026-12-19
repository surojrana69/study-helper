import { parseFrontmatter } from './frontmatter'
import { stripMarkdown, slugify } from './markdown'
import { applyAnswers, parseAnswerDocs } from './answers'
import { validateSubject } from './contentSchema'

/*
  Everything under /content is bundled at build time with import.meta.glob.
  Each folder in /content is one subject. Drop in a new folder with the same
  file names and it shows up in the subject switcher — no code changes.

  content/<subject>/subject.json         required
  content/<subject>/research.md          master file (listed first in Notes)
  content/<subject>/notes/*.md           unit notes (files starting with _ are ignored)
  content/<subject>/syllabus.json
  content/<subject>/old-questions.json
  content/<subject>/model-questions.json
  content/<subject>/quiz.json
  content/<subject>/terms.json           optional — key terms for the Study Arcade games
  content/<subject>/answers/*.md         optional — review answers for old and model questions (see answers.js)
*/
const jsonFiles = import.meta.glob('/content/*/*.json', { eager: true, import: 'default' })
const mdFiles = import.meta.glob(['/content/*/*.md', '/content/*/notes/**/*.md'], {
  eager: true, query: '?raw', import: 'default',
})
const answerFiles = import.meta.glob('/content/*/answers/**/*.md', { eager: true, query: '?raw', import: 'default' })

const subjectIdOf = (path) => path.split('/')[2]
const fileNameOf = (path) => path.split('/').pop()

function buildNotes(id) {
  const notes = []
  for (const [path, raw] of Object.entries(mdFiles)) {
    if (subjectIdOf(path) !== id) continue
    const file = fileNameOf(path)
    if (file.startsWith('_')) continue
    const { data, body } = parseFrontmatter(raw)
    const slug = file.replace(/\.md$/, '')
    const firstH1 = body.match(/^#\s+(.+)$/m)?.[1]
    const isMaster = slug === 'research' && !path.includes('/notes/')
    notes.push({
      slug,
      path,
      isMaster,
      title: data.title || firstH1 || slug,
      unit: data.unit ?? (isMaster ? 0 : null),
      summary: data.summary || '',
      body,
      sections: splitSections(body),
    })
  }
  return notes.sort((a, b) =>
    (b.isMaster - a.isMaster) || ((a.unit ?? 999) - (b.unit ?? 999)) || a.slug.localeCompare(b.slug))
}

// Split a note into heading-led sections for search results.
function splitSections(body) {
  const out = []
  let current = { heading: '', id: '', lines: [] }
  let inFence = false
  for (const line of body.split('\n')) {
    if (/^(```|~~~)/.test(line)) inFence = !inFence
    const h = !inFence && line.match(/^(#{2,3})\s+(.+)$/)
    if (h) {
      out.push(current)
      current = { heading: h[2].replace(/[`*_]/g, ''), id: slugify(h[2]), lines: [] }
    } else current.lines.push(line)
  }
  out.push(current)
  return out
    .map((s) => ({ heading: s.heading, id: s.id, text: stripMarkdown(s.lines.join('\n')) }))
    .filter((s) => s.text || s.heading)
}

function buildSubject(id) {
  const get = (name, fallback) => jsonFiles[`/content/${id}/${name}.json`] ?? fallback
  const meta = get('subject', {})
  const subject = {
    id,
    ...meta,
    title: meta.title || id,
    units: meta.units || [],
    notes: buildNotes(id),
    syllabus: get('syllabus', { units: [] }),
    oldQuestions: get('old-questions', { papers: [], topics: {}, questions: [] }),
    modelSets: get('model-questions', { sets: [] }).sets || [],
    quiz: get('quiz', { questions: [] }).questions || [],
    terms: get('terms', { terms: [] }).terms || [],
    badges: meta.badges || [],
  }
  const docs = Object.entries(answerFiles).filter(([p]) => subjectIdOf(p) === id).map(([path, raw]) => ({ path, raw }))
  subject.orphanAnswers = applyAnswers(subject, parseAnswerDocs(docs))
  if (import.meta.env.DEV) {
    const issues = validateSubject(subject).filter((i) => i.level !== 'info')
    if (issues.length) console.warn(`[content] ${id}: ${issues.length} issue(s) — run "npm run validate" for details`, issues)
  }
  return subject
}

export const subjects = Object.keys(jsonFiles)
  .filter((p) => p.endsWith('/subject.json'))
  .map(subjectIdOf)
  .sort()
  .map(buildSubject)

export const unitTitle = (subject, unit) =>
  subject.units.find((u) => u.unit === unit)?.title ?? (unit == null ? 'Outside syllabus' : `Unit ${unit}`)

export const unitsOf = (q) => (Array.isArray(q.unit) ? q.unit : q.unit == null ? [] : [q.unit])
