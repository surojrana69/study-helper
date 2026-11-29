import { unitTitle, unitsOf } from './content'

export const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const sample = (arr, n) => shuffle(arr).slice(0, n)

export const KIND_LABELS = { class: 'Java classes', method: 'Methods', option: 'Socket options', port: 'Port numbers', concept: 'Concepts', quiz: 'Quiz facts' }

/** Flashcards: every key term, plus every quiz question turned into front/back. */
export function flashDeck(subject) {
  const fromTerms = subject.terms.map((t) => ({
    id: t.id, unit: t.unit, kind: t.kind || 'concept', front: t.term, back: t.definition, detail: t.detail || '',
  }))
  const fromQuiz = subject.quiz.map((q) => ({
    id: q.id, unit: q.unit, kind: 'quiz', front: q.question,
    back: q.type === 'mcq' ? q.options[q.answer] : q.accept[0], detail: q.explanation || '',
  }))
  return [...fromTerms, ...fromQuiz]
}

/** Term Matcher: n terms whose names and meanings are all different. */
export function matcherRound(subject, unit, n = 6) {
  const pool = subject.terms.filter((t) => unit === 'all' || t.unit === Number(unit))
  const picked = []
  const seenDef = new Set(), seenTerm = new Set()
  for (const t of shuffle(pool)) {
    if (seenDef.has(t.definition) || seenTerm.has(t.term)) continue
    seenDef.add(t.definition); seenTerm.add(t.term); picked.push(t)
    if (picked.length === n) break
  }
  return picked
}

/**
 * Rapid Fire questions from three sources:
 *  - quiz.json multiple-choice questions
 *  - terms.json ("Which one is: …?")
 *  - old-questions.json ("Which unit is this past question from?")
 */
export function rapidPool(subject, unit = 'all') {
  const inUnit = (u) => unit === 'all' || u === Number(unit)
  const out = []

  for (const q of subject.quiz) {
    if (q.type !== 'mcq' || !inUnit(q.unit)) continue
    const order = shuffle(q.options.map((_, i) => i))
    out.push({ id: q.id, source: 'Quiz', prompt: q.question, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer), explain: q.explanation })
  }

  for (const t of subject.terms) {
    if (!inUnit(t.unit)) continue
    const sameKind = subject.terms.filter((x) => x.id !== t.id && x.kind === t.kind && x.term !== t.term)
    const others = sameKind.length >= 3 ? sameKind : subject.terms.filter((x) => x.id !== t.id && x.term !== t.term)
    const distract = sample(others, 3).map((x) => x.term)
    const options = shuffle([t.term, ...distract])
    const prompt = t.kind === 'port'
      ? `Which port is used by ${t.definition}?`
      : `Which term matches: “${t.definition}”?`
    out.push({ id: t.id, source: 'Terms', prompt, options, answer: options.indexOf(t.term), explain: t.detail })
  }

  const unitNos = subject.units.map((u) => u.unit)
  for (const q of subject.oldQuestions.questions || []) {
    const us = unitsOf(q)
    if (us.length !== 1 || !inUnit(us[0]) || q.text.length > 140) continue
    const wrong = sample(unitNos.filter((u) => u !== us[0]), 3)
    const choices = shuffle([us[0], ...wrong])
    out.push({
      id: q.id, source: 'Past paper', prompt: `Which unit is this past question from? “${q.text}”`,
      options: choices.map((u) => `${u}. ${unitTitle(subject, u)}`), answer: choices.indexOf(us[0]),
    })
  }
  return shuffle(out)
}
