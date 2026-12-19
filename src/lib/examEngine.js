// same rule as content.js unitsOf (kept local so this module stays importable from plain Node for tests)
const unitsOf = (q) => (Array.isArray(q.unit) ? q.unit : q.unit == null ? [] : [q.unit])
import { isValidMcq } from './contentSchema.js'

/*
  Exam engine — pure functions, no React.

  Builds a paper from the subject's content and grades an attempt.

  Paper sources
    mock   — "TU Standard Mock": a fresh paper generated from quiz.json (Group A),
             model-questions.json and old-questions.json (Groups B and C),
             spread across units and seeded per attempt.
    model  — one set from model-questions.json, as written.
    paper  — one past paper from old-questions.json, as written.

  The exam pattern comes from subject.json → exam. Every field is optional:

    "exam": {
      "fullMarks": 60, "passMarks": 24,
      "durationMinutes": 180,            // or "time": "3 hours"
      "warningsAtMinutes": [30, 10, 1],
      "groups": [
        { "id": "A", "title": "Objective", "type": "objective", "count": 10, "attempt": 10, "marks": 1,
          "sources": ["quiz"] },                        // MCQ-only: 4 options, one answer (contentSchema.js)
        { "id": "B", "rule": "Attempt any six", "type": "descriptive", "count": 7, "attempt": 6, "marks": 5,
          "sources": ["model", "old"] },
        { "id": "C", "rule": "Attempt any two", "type": "long", "count": 3, "attempt": 2, "marks": 10,
          "sources": ["model", "old"] }
      ],
      "integrity": { ... }   // see examIntegrity.js
    }

  The stored paper holds no answer keys: keys are looked up from content at grading time.
*/

// ---------- seeded randomness ----------

/** 32-bit FNV-1a hash of a string. */
export function hashString(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/** Small, fast seeded PRNG (mulberry32). Returns a function giving floats in [0, 1). */
export function seededRandom(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hashString(String(seed))
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle(arr, rand) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export function newAttemptId() {
  const rnd = globalThis.crypto?.randomUUID?.() || `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
  return `ex-${Date.now().toString(36)}-${rnd.replace(/-/g, '').slice(0, 10)}`
}

// ---------- parsing helpers ----------

/** "2.5+2.5" → 5, "7+3" → 10, "5" → 5 */
export const parseMarks = (m) => String(m ?? '').split('+').reduce((s, x) => s + (parseFloat(x) || 0), 0)

/** "3 hours" → 180, "90 minutes" → 90, "1.5 hrs" → 90. Unknown → fallback. */
export function parseMinutes(text, fallback = 180) {
  if (typeof text === 'number') return text
  const m = String(text || '').match(/([\d.]+)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b/i)
  if (!m) return fallback
  const n = parseFloat(m[1])
  return Math.round(/^h/i.test(m[2]) ? n * 60 : n)
}

const roundHalf = (n) => Math.round(n * 2) / 2
const clamp01 = (n) => Math.max(0, Math.min(1, n))

// ---------- exam pattern ----------

const DEFAULT_GROUPS = [
  { id: 'A', title: 'Objective', rule: 'Attempt all', type: 'objective', count: 10, attempt: 10, marks: 1, sources: ['quiz'] },
  { id: 'B', title: 'Short answer', rule: 'Attempt any six', type: 'descriptive', count: 7, attempt: 6, marks: 5, sources: ['model', 'old'] },
  { id: 'C', title: 'Long answer', rule: 'Attempt any two', type: 'long', count: 3, attempt: 2, marks: 10, sources: ['model', 'old'] },
]

export const DEFAULT_INTEGRITY = {
  fullscreen: true, graceSeconds: 15, maxStrikes: 3,
  blockClipboard: true, blockShortcuts: true,
  shuffleQuestions: true, shuffleOptions: true, singleSession: true,
  submitEndpoint: '',
}

/** Exam pattern for a subject with sensible TU BCA defaults filled in. */
export function examPattern(subject) {
  const e = subject.exam || {}
  const rawGroups = e.groups?.length ? e.groups : DEFAULT_GROUPS
  const groups = rawGroups.map((g) => {
    const def = DEFAULT_GROUPS.find((d) => d.id === g.id) || {}
    // "6 × 5 = 30" → count-to-attempt 6, marks 5
    const pat = String(g.pattern || '').match(/(\d+)\s*[×x*]\s*([\d.]+)/)
    const attempt = g.attempt ?? (pat ? Number(pat[1]) : def.attempt ?? 1)
    const marks = g.marks ?? (pat ? Number(pat[2]) : def.marks ?? 5)
    const type = g.type || def.type || (marks <= 1 ? 'objective' : marks >= 10 ? 'long' : 'descriptive')
    return {
      ...def, ...g, attempt, marks, type,
      count: g.count ?? def.count ?? attempt + (type === 'objective' ? 0 : 1),
      sources: g.sources || def.sources || (type === 'objective' ? ['quiz'] : ['model', 'old']),
      title: g.title || def.title || `Group ${g.id}`,
      rule: g.rule || def.rule || (attempt ? `Attempt ${attempt}` : ''),
    }
  })
  return {
    fullMarks: e.fullMarks ?? 60,
    passMarks: e.passMarks ?? 24,
    durationMinutes: e.durationMinutes ?? parseMinutes(e.time, 180),
    warningsAtMinutes: e.warningsAtMinutes || [30, 10, 1],
    groups,
    integrity: { ...DEFAULT_INTEGRITY, ...(e.integrity || {}) },
  }
}

// ---------- question pools ----------

/** Old questions grouped by paper + group + question number ("8a", "8b" → question 8 with parts). */
function oldItems(subject, filter = () => true) {
  const byKey = new Map()
  for (const q of subject.oldQuestions.questions || []) {
    if (!filter(q)) continue
    const num = String(q.no ?? '').match(/^\d+/)?.[0] ?? q.id
    const key = `${q.paper}|${q.group}|${num}`
    if (!byKey.has(key)) byKey.set(key, [])
    byKey.get(key).push(q)
  }
  return [...byKey.values()].map((parts) => {
    parts.sort((a, b) => String(a.no).localeCompare(String(b.no), undefined, { numeric: true }))
    const first = parts[0]
    const units = [...new Set(parts.flatMap(unitsOf))]
    const topics = [...new Set(parts.flatMap((p) => p.topics || []))]
    return {
      source: 'old',
      ref: parts.map((p) => p.id).join('+'),
      paper: first.paper,
      group: first.group,
      no: String(first.no).match(/^\d+/)?.[0] ?? first.no,
      units, topics,
      parts: parts.length > 1
        ? parts.map((p) => ({ id: p.id, label: String(p.no).replace(/^\d+/, '') || p.no, text: p.text, marks: parseMarks(p.marks), marksLabel: p.marks }))
        : null,
      text: parts.length > 1 ? '' : first.text,
      rawMarks: parts.reduce((s, p) => s + parseMarks(p.marks), 0),
      marksLabel: parts.length > 1 ? parts.map((p) => p.marks).join(' + ') : first.marks,
    }
  })
}

function modelItems(subject, setFilter = () => true) {
  const out = []
  for (const set of subject.modelSets) {
    if (!setFilter(set)) continue
    for (const q of set.questions || []) {
      out.push({
        source: 'model', ref: `${set.id}/${q.id}`, setId: set.id, group: q.group || 'B',
        units: unitsOf(q), topics: [], text: q.text, parts: null,
        rawMarks: parseMarks(q.marks), marksLabel: q.marks,
      })
    }
  }
  return out
}

/** Fit a candidate to a group's marks. "Short notes on any two" (3 × 2.5 in a 5-mark slot) → attempt 2 parts. */
function fitToGroup(item, group) {
  let max = item.rawMarks
  let partsAttempt = null
  if (item.parts && item.rawMarks > group.marks) {
    const each = item.parts[0].marks
    if (each > 0 && item.parts.every((p) => p.marks === each)) {
      partsAttempt = Math.max(1, Math.floor(group.marks / each))
      max = partsAttempt * each
    }
  }
  return { ...item, max, partsAttempt }
}

// ---------- paper building ----------

/** Group A: valid four-option MCQs only (no typed or gap-fill items), spread round-robin over units. */
function objectiveQuestions(subject, group, { rand, units, shuffleOptions, count }) {
  const inUnits = (q) => !units?.length || units.includes(q.unit)
  const pool = subject.quiz.filter((q) => isValidMcq(q) && inUnits(q))

  const byUnit = new Map()
  for (const q of seededShuffle(pool, rand)) {
    if (!byUnit.has(q.unit)) byUnit.set(q.unit, [])
    byUnit.get(q.unit).push(q)
  }
  const order = seededShuffle([...byUnit.keys()], rand)
  const picked = []
  while (picked.length < count && order.some((u) => byUnit.get(u).length)) {
    for (const u of order) {
      const next = byUnit.get(u).shift()
      if (next) picked.push(next)
      if (picked.length === count) break
    }
  }
  return picked.map((q) => toObjective(q, group, rand, shuffleOptions))
}

function toObjective(q, group, rand, shuffleOptions) {
  // optionOrder[i] = index in quiz.json of the option shown at position i (A–D); seeded per attempt
  const optionOrder = shuffleOptions ? seededShuffle([0, 1, 2, 3], rand) : [0, 1, 2, 3]
  return {
    source: 'quiz', ref: q.id, group: group.id, kind: 'mcq',
    text: q.question, units: [q.unit], topics: [],
    options: optionOrder.map((i) => q.options[i]),
    optionOrder, max: group.marks, marksLabel: String(group.marks),
  }
}

/**
 * Greedy pick that favours unused units and topics, avoids two near-identical questions,
 * and slightly prefers model questions (they come with sample answers).
 */
function pickCovering(candidates, count, rand, usedUnits, usedTopics, pickedSoFar) {
  const words = (c) => new Set(tokenWords(c.text || c.parts?.map((p) => p.text).join(' ')))
  const sim = (a, b) => {
    let n = 0
    for (const w of a) if (b.has(w)) n++
    return n / Math.max(1, Math.min(a.size, b.size))
  }
  const pool = seededShuffle(candidates, rand).map((c) => ({ c, w: words(c), r: rand() }))
  const picked = []
  const groupUnits = new Set()
  let hasNotes = false // TU papers carry at most one "short notes on any two" question per group
  while (picked.length < count && pool.length) {
    let bestI = 0, best = -Infinity
    pool.forEach(({ c, w, r }, i) => {
      const newUnits = c.units.filter((u) => !usedUnits.has(u)).length
      const repeats = c.topics.filter((t) => usedTopics.has(t)).length
      const sameGroupUnit = c.units.filter((u) => groupUnits.has(u)).length
      const similar = Math.max(0, ...pickedSoFar.map((p) => sim(w, p.w)))
      const score = newUnits * 3 - repeats * 6 - sameGroupUnit * 4 - similar * 8 - (hasNotes && c.partsAttempt ? 12 : 0) + (c.source === 'model' ? 0.6 : 0) + r
      if (score > best) { best = score; bestI = i }
    })
    const [chosen] = pool.splice(bestI, 1)
    picked.push(chosen.c)
    if (chosen.c.partsAttempt) hasNotes = true
    pickedSoFar.push(chosen)
    chosen.c.units.forEach((u) => { usedUnits.add(u); groupUnits.add(u) })
    chosen.c.topics.forEach((t) => usedTopics.add(t))
  }
  return picked
}

/**
 * Build a paper.
 * opts: { kind: 'mock'|'model'|'paper', sourceId, seed, units, includeObjective }
 */
export function buildPaper(subject, opts) {
  const pattern = examPattern(subject)
  const { kind, sourceId, seed, units = [], includeObjective = true } = opts
  const rand = seededRandom(seed)
  const integ = pattern.integrity
  const usedUnits = new Set(), usedTopics = new Set(), pickedSoFar = []
  const inUnits = (c) => !units.length || c.units.some((u) => units.includes(u))

  let title = 'TU Standard Mock Exam'
  let durationMinutes = pattern.durationMinutes
  let groupsSrc = pattern.groups
  let byGroup = {}

  if (kind === 'model') {
    const set = subject.modelSets.find((s) => s.id === sourceId)
    if (!set) throw new Error(`Model set ${sourceId} not found`)
    title = set.title
    durationMinutes = parseMinutes(set.time, pattern.durationMinutes)
    const items = modelItems(subject, (s) => s.id === set.id)
    for (const g of groupsSrc) byGroup[g.id] = items.filter((i) => i.group === g.id)
  } else if (kind === 'paper') {
    const paper = subject.oldQuestions.papers.find((p) => p.id === sourceId)
    if (!paper) throw new Error(`Past paper ${sourceId} not found`)
    title = `Past paper ${paper.label}`
    const items = oldItems(subject, (q) => q.paper === paper.id)
    for (const g of groupsSrc) byGroup[g.id] = items.filter((i) => i.group === g.id).sort((a, b) => Number(a.no) - Number(b.no))
  }

  const groups = []
  const questions = []
  for (const g of groupsSrc) {
    let qs
    if (g.type === 'objective') {
      if (kind !== 'mock' && !includeObjective) continue
      qs = objectiveQuestions(subject, g, { rand, units, shuffleOptions: integ.shuffleOptions, count: g.count })
    } else if (kind === 'mock') {
      const cands = []
      if (g.sources.includes('model')) cands.push(...modelItems(subject).filter((i) => i.group === g.id))
      if (g.sources.includes('old')) cands.push(...oldItems(subject, (q) => q.group === g.id && unitsOf(q).length))
      const fitted = cands.map((c) => fitToGroup(c, g)).filter((c) => c.max === g.marks && c.units.length && inUnits(c))
      qs = pickCovering(fitted, g.count, rand, usedUnits, usedTopics, pickedSoFar)
    } else {
      qs = (byGroup[g.id] || []).map((c) => fitToGroup(c, g))
    }
    if (!qs.length) continue
    if (integ.shuffleQuestions && kind === 'mock') qs = seededShuffle(qs, rand)
    const attempt = Math.min(g.attempt, qs.length)
    const maxes = qs.map((q) => q.max).sort((a, b) => b - a)
    const groupMax = maxes.slice(0, attempt).reduce((s, x) => s + x, 0)
    groups.push({
      id: g.id, title: g.title, type: g.type, count: qs.length, attempt,
      marksEach: g.marks, max: groupMax,
      rule: attempt < qs.length ? `Attempt any ${numberWord(attempt)}` : 'Attempt all',
      pattern: `${attempt} × ${g.marks} = ${roundHalf(attempt * g.marks)}`,
    })
    qs.forEach((q) => questions.push({ ...q, group: g.id, kind: q.kind || 'descriptive', max: q.max ?? q.rawMarks }))
  }

  // number questions the TU way: group A is one question with parts, B and C continue the count
  let no = 0
  let sub = 0
  const numbered = questions.map((q, i) => {
    const isObj = q.kind === 'mcq'
    if (isObj) { if (sub === 0) no++; sub++ } else { sub = 0; no++ }
    return { ...q, key: `q${i + 1}`, display: isObj ? `${no}.${String.fromCharCode(96 + sub)}` : String(no) }
  })

  const fullMarks = groups.reduce((s, g) => s + g.max, 0)
  const passMarks = roundHalf(fullMarks * (pattern.passMarks / pattern.fullMarks))
  return {
    kind, sourceId: sourceId || null, seed: String(seed), title,
    subjectId: subject.id, subjectCode: subject.code || '', subjectTitle: subject.title,
    durationMinutes, fullMarks, passMarks, groups, questions: numbered,
    units: units.length ? units : null,
  }
}

const numberWord = (n) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n)

// ---------- answer keys (looked up at grading time) ----------

export function answerKey(subject, q) {
  if (q.source === 'quiz') {
    const src = subject.quiz.find((x) => x.id === q.ref)
    if (!src || !q.optionOrder) return null
    return { correctIndex: q.optionOrder.indexOf(src.answer), explanation: src.explanation || '' }
  }
  if (q.source === 'model') {
    const [setId, id] = q.ref.split('/')
    const src = subject.modelSets.find((s) => s.id === setId)?.questions.find((x) => x.id === id)
    return src ? { answer: src.answer || '', hint: src.hint || '' } : null
  }
  if (q.source === 'old') {
    // answers come from content/<subject>/answers/*.md (or an "answer" field); parts are joined
    const byId = new Map((subject.oldQuestions.questions || []).map((x) => [x.id, x]))
    const ids = q.ref.split('+')
    const parts = ids.map((id) => byId.get(id)).filter(Boolean)
    const label = (x) => String(x.no).replace(/^\d+/, '')
    const answer = parts.length > 1
      ? parts.filter((x) => x.answer).map((x) => `### (${label(x)}) ${x.text}\n\n${x.answer}`).join('\n\n')
      : parts[0]?.answer || ''
    if (answer) return { answer }
    // nothing written yet: borrow a model answer on the same unit if the texts overlap
    const words = new Set(tokenWords(q.parts ? q.parts.map((p) => p.text).join(' ') : q.text))
    let best = null, bestScore = 0
    for (const set of subject.modelSets) {
      for (const m of set.questions) {
        if (!m.answer || !unitsOf(m).some((u) => q.units.includes(u))) continue
        const mw = tokenWords(m.text)
        const overlap = mw.filter((w) => words.has(w)).length / Math.max(4, mw.length)
        if (overlap > bestScore) { bestScore = overlap; best = m }
      }
    }
    return { answer: '', related: bestScore >= 0.3 ? best : null }
  }
  return null
}

// ---------- keyword scoring ----------

const STOP = new Set(('the a an and or of to in on for with is are be by as at it this that from what how why explain describe write ' +
  'program short note notes example examples difference differentiate between using use java class method methods its their ' +
  'any two three each give list role part parts system string println print out main args public static void new import true ' +
  'false null int byte try catch throws throw return else while final private protected extends implements override').split(' '))

const tokenWords = (s) => String(s || '').toLowerCase().match(/[a-z][a-z0-9_]{2,}/g)?.filter((w) => !STOP.has(w)) || []

/** Pull marking keywords out of a model answer (bold terms, inline code, Java identifiers) or a question. */
export function extractKeywords(markdown, fallbackText = '', topicLabels = []) {
  const found = []
  const add = (raw, weight) => {
    const k = String(raw).replace(/\(.*$/, '').replace(/[^A-Za-z0-9_.\s-]/g, '').trim()
    if (k.length < 3 || k.length > 40 || !/[A-Za-z]{2,}/.test(k) || STOP.has(k.toLowerCase())) return
    if (!found.some((f) => f.k.toLowerCase() === k.toLowerCase())) found.push({ k, weight })
  }
  if (markdown) {
    for (const m of markdown.matchAll(/\*\*([^*]+)\*\*/g)) add(m[1].split(/[—:(]/)[0], 3)
    const prose = markdown.replace(/```[\s\S]*?```/g, ' ')
    for (const m of prose.matchAll(/`([^`]+)`/g)) add(m[1], 2)
    for (const block of markdown.matchAll(/```\w*\n([\s\S]*?)```/g)) {
      for (const m of block[1].matchAll(/\b([A-Z][a-z]+[A-Z][A-Za-z]+|[A-Z][a-z]{3,}(?:Socket|Stream|Channel|Buffer|Packet|Address|Factory|Connection|Exception))\b/g)) add(m[1], 1)
      for (const m of block[1].matchAll(/\.([a-z][A-Za-z]{3,})\(/g)) add(m[1], 1)
    }
  }
  if (found.length < 4) {
    const text = fallbackText
    for (const m of text.matchAll(/\b([A-Z][a-z]+[A-Z][A-Za-z]+|[A-Z]{2,}(?:_[A-Z]+)+|[A-Z]{3,})\b/g)) add(m[1], 2)
    for (const m of text.matchAll(/\b([a-z]+[A-Z][A-Za-z]*)\(\)?/g)) add(m[1], 2)
    for (const label of topicLabels) for (const w of tokenWords(label)) if (w.length > 3) add(w, 1)
  }
  return found.sort((a, b) => b.weight - a.weight).slice(0, 12).map((f) => f.k)
}

const answerText = (a) => {
  if (!a) return ''
  if (a.parts) return Object.values(a.parts).join('\n')
  return a.text || ''
}

/** True if the answer has any content worth grading. */
export function isAnswered(q, a) {
  if (!a) return false
  if (q.kind === 'mcq') return a.choice != null
  return answerText(a).trim().length > 0
}

/**
 * Grade one attempt. `self` maps question key → marks the student gave themselves.
 * Returns per-question results, per-group totals, unit breakdown and two totals:
 *   total       — what the student awarded (objective auto + self-graded)
 *   cappedTotal — the "integrity-adjusted" score used for badges: each self grade is capped
 *                 at what keyword coverage and answer length can support, blank answers score 0.
 */
export function gradeAttempt(subject, paper, answers = {}, self = {}) {
  const topicLabels = subject.oldQuestions.topics || {}
  const results = paper.questions.map((q) => {
    const a = answers[q.key]
    const key = answerKey(subject, q) || {}
    const answered = isAnswered(q, a)
    const base = { key: q.key, group: q.group, max: q.max, answered, units: q.units }

    if (q.kind === 'mcq') {
      const right = answered && a.choice === key.correctIndex
      return { ...base, auto: true, right, marks: right ? q.max : 0, capped: right ? q.max : 0, correctIndex: key.correctIndex, explanation: key.explanation }
    }
    if (q.kind !== 'descriptive') {
      // legacy objective kinds (typed / gap-fill) are no longer generated; never score them
      return { ...base, auto: true, right: false, marks: 0, capped: 0, legacy: true }
    }

    const text = answerText(a)
    const lower = text.toLowerCase()
    const modelMd = key.answer || key.related?.answer || ''
    const qText = q.parts ? q.parts.map((p) => p.text).join(' ') : q.text
    const keywords = extractKeywords(modelMd, qText, (q.topics || []).map((t) => topicLabels[t] || t))
    const hits = keywords.filter((k) => lower.includes(k.toLowerCase()))
    const coverage = keywords.length ? hits.length / keywords.length : 0
    const lengthFactor = clamp01(text.trim().length / (40 * q.max))
    const strength = keywords.length >= 3 ? clamp01(coverage / 0.7) * (0.4 + 0.6 * lengthFactor) : 0.6 * lengthFactor
    const suggested = answered ? roundHalf(q.max * strength) : 0
    const cap = answered ? roundHalf(q.max * clamp01(strength + 0.35)) : 0
    const given = self[q.key]
    const marks = !answered ? 0 : Math.max(0, Math.min(q.max, given == null ? suggested : Number(given)))
    return {
      ...base, auto: false, keywords, hits, coverage, suggested, cap, marks,
      capped: Math.min(marks, cap), selfGraded: given != null, chars: text.trim().length,
    }
  })

  // "attempt any X of Y": count the best X answers in each group
  const groups = paper.groups.map((g) => {
    const rs = results.filter((r) => r.group === g.id)
    const best = [...rs].sort((a, b) => b.marks - a.marks).slice(0, g.attempt)
    const bestCapped = [...rs].sort((a, b) => b.capped - a.capped).slice(0, g.attempt)
    best.forEach((r) => { r.counted = true })
    const answered = rs.filter((r) => r.answered).length
    return {
      id: g.id, max: g.max, attempt: g.attempt, answered,
      overAttempted: answered > g.attempt,
      marks: best.reduce((s, r) => s + r.marks, 0),
      capped: bestCapped.reduce((s, r) => s + r.capped, 0),
    }
  })

  const total = roundHalf(groups.reduce((s, g) => s + g.marks, 0))
  const cappedTotal = roundHalf(groups.reduce((s, g) => s + g.capped, 0))

  // unit breakdown over compulsory objective questions and every answered descriptive question
  const unitMap = new Map()
  for (const r of results) {
    if (!r.auto && !r.answered) continue
    const us = r.units?.length ? r.units : [null]
    for (const u of us) {
      const cur = unitMap.get(u) || { unit: u, marks: 0, max: 0, questions: 0 }
      cur.marks += r.marks / us.length
      cur.max += r.max / us.length
      cur.questions += 1
      unitMap.set(u, cur)
    }
  }
  const units = [...unitMap.values()].sort((a, b) => (a.unit ?? 99) - (b.unit ?? 99))
    .map((u) => ({ ...u, marks: roundHalf(u.marks), max: roundHalf(u.max), pct: u.max ? u.marks / u.max : 0 }))

  const percent = paper.fullMarks ? (total / paper.fullMarks) * 100 : 0
  const cappedPercent = paper.fullMarks ? (cappedTotal / paper.fullMarks) * 100 : 0
  return {
    results, groups, units, total, cappedTotal, percent, cappedPercent,
    passed: total >= paper.passMarks, cappedPassed: cappedTotal >= paper.passMarks,
  }
}

/** XP for a finished attempt. Integrity auto-submits get the base only. */
export function examXp(grade, { strikes = 0, reason = 'submitted' } = {}) {
  const base = 20
  if (reason === 'integrity') return base
  let xp = base + Math.round(Math.min(100, grade.cappedPercent) * 0.6)
  if (grade.cappedPassed) xp += 25
  if (grade.cappedPassed && strikes === 0) xp += 15
  return xp
}
