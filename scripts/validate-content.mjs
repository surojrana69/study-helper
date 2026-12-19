#!/usr/bin/env node
/*
  npm run validate — checks every subject under content/ without starting the app.
  Errors (exit code 1): broken MCQs, unknown papers, marks that are not numbers, patterns that don't add up.
  Warnings: items left out of Exam mode, questions without answers, answer files that match nothing.
  Add --verbose to also list info lines (e.g. short-answer quiz items, old questions without answers).
*/
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateSubject, isValidMcq } from '../src/lib/contentSchema.js'
import { applyAnswers, parseAnswerDocs } from '../src/lib/answers.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content')
const verbose = process.argv.includes('--verbose')
const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback)
const walk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])) : [])

let errors = 0
for (const id of fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'subject.json')))) {
  const dir = path.join(root, id)
  const meta = readJson(path.join(dir, 'subject.json'), {})
  const subject = {
    id, ...meta, units: meta.units || [],
    quiz: readJson(path.join(dir, 'quiz.json'), { questions: [] }).questions || [],
    modelSets: readJson(path.join(dir, 'model-questions.json'), { sets: [] }).sets || [],
    oldQuestions: readJson(path.join(dir, 'old-questions.json'), { papers: [], questions: [] }),
  }
  const docs = walk(path.join(dir, 'answers')).filter((f) => f.endsWith('.md')).map((f) => ({ path: f.replace(/\\/g, '/'), raw: fs.readFileSync(f, 'utf8') }))
  subject.orphanAnswers = applyAnswers(subject, parseAnswerDocs(docs))
  const issues = validateSubject(subject)
  const shown = issues.filter((i) => verbose || i.level !== 'info')
  const count = (l) => issues.filter((i) => i.level === l).length
  console.log(`\n${id}: ${subject.quiz.filter(isValidMcq).length} valid MCQs for Group A, ${docs.length} answer files`)
  for (const i of shown) console.log(`  ${i.level.padEnd(5)} ${i.file} ${i.id}: ${i.message}`)
  console.log(`  ${count('error')} errors, ${count('warn')} warnings, ${count('info')} info`)
  errors += count('error')
}
process.exit(errors ? 1 : 0)
