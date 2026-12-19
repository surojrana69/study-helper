/*
  Content schema checks — pure functions, no React, no Vite APIs.
  Used by the app (dev-mode warnings, the exam generator) and by `npm run validate`.

  Objective questions (Exam mode Group A) are MCQ-only. An item qualifies when:
    type: "mcq", a non-empty question, exactly 4 non-empty, distinct options, and
    answer = the zero-based index (0–3) of the one correct option.
  Anything else in quiz.json (legacy "short" typed answers, 2- or 5-option items, missing answers)
  is never used in Exam mode. The Quiz page still shows valid "short" items for other subjects.
*/

export const MCQ_OPTIONS = 4

/** True when a quiz.json item is a valid single-answer, four-option MCQ. */
export function isValidMcq(q) {
  if (!q || q.type !== 'mcq') return false
  if (typeof q.question !== 'string' || !q.question.trim()) return false
  if (!Array.isArray(q.options) || q.options.length !== MCQ_OPTIONS) return false
  if (!q.options.every((o) => typeof o === 'string' && o.trim())) return false
  if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== MCQ_OPTIONS) return false
  return Number.isInteger(q.answer) && q.answer >= 0 && q.answer < MCQ_OPTIONS
}

/** Why an MCQ is invalid (for messages), or null. */
export function mcqProblem(q) {
  if (q.type !== 'mcq') return `type "${q.type}" is not used in Exam mode (Group A is MCQ-only)`
  if (!Array.isArray(q.options)) return 'missing options'
  if (q.options.length !== MCQ_OPTIONS) return `has ${q.options.length} options, needs exactly ${MCQ_OPTIONS}`
  if (!q.options.every((o) => typeof o === 'string' && o.trim())) return 'an option is empty'
  if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== MCQ_OPTIONS) return 'two options are the same'
  if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < MCQ_OPTIONS)) return `answer must be 0–${MCQ_OPTIONS - 1}`
  if (!q.question?.trim()) return 'empty question'
  return null
}

const parseMarks = (m) => String(m ?? '').split('+').reduce((s, x) => s + (parseFloat(x) || 0), 0)

/**
 * Check one subject's data. Returns [{ level: 'error'|'warn'|'info', file, id, message }].
 * `subject` has the shape built by content.js (quiz, modelSets, oldQuestions, exam, units).
 */
export function validateSubject(subject) {
  const out = []
  const add = (level, file, id, message) => out.push({ level, file, id, message })
  const unitNos = new Set((subject.units || []).map((u) => u.unit))
  const unitOk = (u) => u == null || (Array.isArray(u) ? u.every((x) => unitNos.has(x)) : unitNos.has(u))

  // quiz.json
  const ids = new Set()
  let validMcq = 0
  for (const q of subject.quiz || []) {
    if (ids.has(q.id)) add('error', 'quiz.json', q.id, 'duplicate id')
    ids.add(q.id)
    if (!unitOk(q.unit)) add('warn', 'quiz.json', q.id, `unknown unit ${q.unit}`)
    if (q.type === 'mcq') {
      const p = mcqProblem(q)
      if (p) add('error', 'quiz.json', q.id, `${p} — left out of Exam mode`)
      else validMcq++
    } else if (q.type === 'short') {
      if (!q.accept?.length) add('error', 'quiz.json', q.id, 'short answer without "accept" list')
      add('info', 'quiz.json', q.id, 'short answer: Quiz page only, never in Exam mode')
    } else add('error', 'quiz.json', q.id, `unknown type "${q.type}"`)
  }

  // exam pattern
  const groups = subject.exam?.groups || []
  for (const g of groups) {
    const objective = g.type === 'objective' || Number(g.marks) <= 1
    if (objective) {
      if (g.objectiveTypes && g.objectiveTypes.some((t) => t !== 'mcq')) add('warn', 'subject.json', `exam.groups.${g.id}`, 'objectiveTypes other than "mcq" are ignored: Group A is MCQ-only')
      if (g.sources && g.sources.some((s) => s !== 'quiz')) add('warn', 'subject.json', `exam.groups.${g.id}`, 'objective groups draw only from quiz.json')
      if ((g.count || 0) > validMcq) add('warn', 'subject.json', `exam.groups.${g.id}`, `count ${g.count} but only ${validMcq} valid MCQs: the paper will have ${validMcq}`)
    }
    if (g.pattern) {
      const m = String(g.pattern).match(/(\d+)\s*[×x*]\s*([\d.]+)\s*=\s*([\d.]+)/)
      if (m && Math.abs(Number(m[1]) * Number(m[2]) - Number(m[3])) > 0.01) add('error', 'subject.json', `exam.groups.${g.id}`, `pattern "${g.pattern}" does not add up`)
    }
  }

  // model-questions.json
  for (const set of subject.modelSets || []) {
    for (const q of set.questions || []) {
      const id = `${set.id}/${q.id}`
      if (!q.text) add('error', 'model-questions.json', id, 'missing text')
      if (!parseMarks(q.marks)) add('error', 'model-questions.json', id, `marks "${q.marks}" not a number`)
      if (!unitOk(q.unit)) add('warn', 'model-questions.json', id, `unknown unit ${q.unit}`)
      if (groups.length && !groups.some((g) => g.id === (q.group || 'B'))) add('warn', 'model-questions.json', id, `group ${q.group} is not in the exam pattern`)
      if (!q.answer) add('warn', 'model-questions.json', id, 'no answer (add answers/<file>.md listing this id)')
    }
  }

  // old-questions.json
  const papers = new Set((subject.oldQuestions?.papers || []).map((p) => p.id))
  for (const q of subject.oldQuestions?.questions || []) {
    if (!papers.has(q.paper)) add('error', 'old-questions.json', q.id, `unknown paper ${q.paper}`)
    if (!parseMarks(q.marks)) add('error', 'old-questions.json', q.id, `marks "${q.marks}" not a number`)
    if (!unitOk(q.unit)) add('warn', 'old-questions.json', q.id, `unknown unit ${JSON.stringify(q.unit)}`)
    if (!q.answer) add('info', 'old-questions.json', q.id, 'no review answer')
  }
  for (const id of subject.orphanAnswers || []) add('warn', 'answers/', id, 'answer file lists an id that matches no question')
  return out
}
