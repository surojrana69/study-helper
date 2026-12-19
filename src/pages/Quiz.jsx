import { useEffect, useMemo, useRef, useState } from 'react'
import { useStored } from '../lib/store'
import { unitTitle } from '../lib/content'
import { CrossIcon, TickIcon } from '../components/Icons'
import { Empty } from './Notes'
import { useGame } from '../lib/game'

const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
// "three-tier", "Three Tier" and "3-tier" should all compare equal to their accepted forms
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')
const isRight = (q, given) => q.type === 'mcq'
  ? given === q.answer
  : (q.accept || []).some((a) => norm(a) === norm(given))

export default function Quiz({ subject, route }) {
  const pool = subject.quiz
  const [history, setHistory] = useStored(`sh:${subject.id}:quiz-history`, [])
  const [run, setRun] = useState(null) // { questions, i, answers: [{given, right, overridden}] }
  const initialUnit = route.query.get('unit')

  if (!pool.length) {
    return <Empty title="No quiz questions yet">Add multiple-choice and short-answer questions to <code>content/{subject.id}/quiz.json</code>.</Empty>
  }

  const finish = (answers, questions) => {
    const score = answers.filter((a) => a.right).length
    const units = [...new Set(questions.map((q) => q.unit))].sort((a, b) => a - b)
    setHistory((h) => [{ at: Date.now(), score, total: questions.length, units }, ...h].slice(0, 12))
  }

  if (!run) {
    return <Setup subject={subject} pool={pool} history={history} initialUnit={initialUnit}
      onStart={(questions) => setRun({ questions, i: 0, answers: [] })} />
  }
  if (run.i >= run.questions.length) {
    return <Results subject={subject} run={run}
      onRetry={(qs) => setRun({ questions: shuffle(qs), i: 0, answers: [] })}
      onNew={() => setRun(null)} />
  }
  return (
    <Runner key={run.i} subject={subject} run={run}
      onAnswer={(a) => setRun((r) => { const answers = [...r.answers]; answers[r.i] = a; return { ...r, answers } })}
      onNext={() => setRun((r) => {
        const next = { ...r, i: r.i + 1 }
        if (next.i >= r.questions.length) finish(r.answers, r.questions)
        return next
      })}
      onQuit={() => setRun(null)} />
  )
}

function Setup({ subject, pool, history, initialUnit, onStart }) {
  const allUnits = [...new Set(pool.map((q) => q.unit))].sort((a, b) => a - b)
  const [units, setUnits] = useState(() => (initialUnit && allUnits.includes(Number(initialUnit)) ? [Number(initialUnit)] : []))
  const [type, setType] = useState('both')
  const [length, setLength] = useState('10')

  const matching = pool.filter((q) => (!units.length || units.includes(q.unit)) && (type === 'both' || q.type === type))
  const count = length === 'all' ? matching.length : Math.min(Number(length), matching.length)
  const toggleUnit = (u) => setUnits((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]))

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Quiz</h1>
      <p className="mt-2 text-lg text-muted">Pick the units you want to drill. Wrong answers come with the reason.</p>

      <fieldset className="mt-8">
        <legend className="font-bold">Units</legend>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip on={!units.length} onClick={() => setUnits([])}>All units</Chip>
          {allUnits.map((u) => (
            <Chip key={u} on={units.includes(u)} onClick={() => toggleUnit(u)} title={unitTitle(subject, u)}>
              {u}. {unitTitle(subject, u)}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="mt-7 grid gap-7 sm:grid-cols-2">
        {pool.some((q) => q.type === 'short') && (
          <fieldset>
            <legend className="font-bold">Question type</legend>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[['both', 'Both'], ['mcq', 'Multiple choice'], ['short', 'Short answer']].map(([v, l]) => (
                <Chip key={v} on={type === v} onClick={() => setType(v)}>{l}</Chip>
              ))}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="font-bold">Length</legend>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[['10', '10 questions'], ['20', '20 questions'], ['all', 'Every match']].map(([v, l]) => (
              <Chip key={v} on={length === v} onClick={() => setLength(v)}>{l}</Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-rule pt-6">
        <button disabled={!count} onClick={() => onStart(shuffle(matching).slice(0, count))}
          className="rounded-md bg-pen px-5 py-2.5 font-bold text-sheet hover:opacity-90 disabled:opacity-40">
          Start quiz
        </button>
        <span className="text-muted">{count ? `${count} of ${matching.length} matching questions` : 'No questions match. Pick another unit or type.'}</span>
      </div>

      {history.length > 0 && (
        <section className="mt-12">
          <h2 className="font-bold">Recent attempts</h2>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-rule border-y border-rule">
              {history.map((h) => {
                const pct = Math.round((h.score / h.total) * 100)
                return (
                  <tr key={h.at}>
                    <td className="py-2 pr-4 text-muted">{new Date(h.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
                    <td className="py-2 pr-4">{h.units.length === allUnits.length ? 'All units' : `Units ${h.units.join(', ')}`}</td>
                    <td className="py-2 text-right font-bold tabular-nums">
                      <span className={pct >= 80 ? 'text-green' : pct < 50 ? 'text-red' : ''}>{h.score}/{h.total}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  )
}

function Runner({ subject, run, onAnswer, onNext, onQuit }) {
  const q = run.questions[run.i]
  const answer = run.answers[run.i]
  const [text, setText] = useState('')
  const nextRef = useRef(null)
  const inputRef = useRef(null)
  const score = run.answers.filter((a) => a?.right).length
  const locked = !!answer

  useEffect(() => { if (q.type === 'short') inputRef.current?.focus() }, [q])
  useEffect(() => { if (locked) nextRef.current?.focus() }, [locked])
  useEffect(() => {
    const onKey = (e) => {
      if (locked || q.type !== 'mcq' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return
      const n = Number(e.key) - 1
      if (n >= 0 && n < q.options.length) pick(n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const { award } = useGame()
  const reward = (right) => award(right
    ? { xp: 10, reason: 'Correct answer', counters: { 'quiz-correct': 1, [`quiz-correct:${subject.id}:${q.unit}`]: 1 } }
    : { xp: 2, reason: 'Good try, read the explanation' })
  const pick = (given) => { const right = isRight(q, given); reward(right); onAnswer({ given, right }) }
  const last = run.i === run.questions.length - 1

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Question {run.i + 1} of {run.questions.length}</span>
        <span className="flex items-center gap-4">
          <span>{score} right so far</span>
          <button onClick={onQuit} className="text-pen hover:underline">End quiz</button>
        </span>
      </div>
      <div className="mt-2 flex h-1 gap-0.5" aria-hidden="true">
        {run.questions.map((_, i) => {
          const a = run.answers[i]
          return <span key={i} className={`flex-1 rounded-full ${a ? (a.right ? 'bg-green' : 'bg-red') : i === run.i ? 'bg-pen' : 'bg-rule'}`} />
        })}
      </div>

      <p className="mt-10 text-sm text-muted">{unitTitle(subject, q.unit)}</p>
      <h1 className="mt-1 text-2xl font-bold leading-snug">{q.question}</h1>

      {q.type === 'mcq' ? (
        <ul className="mt-6 space-y-2">
          {q.options.map((opt, i) => {
            const isAnswer = i === q.answer
            const isPicked = answer?.given === i
            let cls = 'border-rule bg-sheet hover:border-pen'
            if (locked) cls = isAnswer ? 'border-green bg-green-soft' : isPicked ? 'border-red bg-red-soft' : 'border-rule bg-sheet opacity-60'
            return (
              <li key={i}>
                <button disabled={locked} onClick={() => pick(i)}
                  className={`flex w-full items-start gap-3 rounded-md border-[1.5px] px-4 py-3 text-left ${cls}`}>
                  <span className="w-5 shrink-0 font-bold text-faint">{String.fromCharCode(65 + i)}</span>
                  <span className={`flex-1 ${locked && isPicked && !isAnswer ? 'line-through decoration-red decoration-2' : ''}`}>{opt}</span>
                  {locked && isAnswer && <TickIcon className="shrink-0 text-green" />}
                  {locked && isPicked && !isAnswer && <CrossIcon className="shrink-0 text-red" />}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (!locked && text.trim()) pick(text.trim()) }}>
          <label className="sr-only" htmlFor="short-answer">Your answer</label>
          <div className="flex gap-2">
            <input id="short-answer" ref={inputRef} value={locked ? answer.given : text} onChange={(e) => setText(e.target.value)} disabled={locked}
              autoComplete="off" spellCheck="false" placeholder="Type your answer"
              className={`h-11 flex-1 rounded-md border-[1.5px] bg-sheet px-3 font-mono text-[15px] ${locked ? (answer.right ? 'border-green' : 'border-red') : 'border-rule'}`} />
            {!locked && <button type="submit" disabled={!text.trim()} className="rounded-md bg-pen px-4 font-bold text-sheet disabled:opacity-40">Check</button>}
          </div>
        </form>
      )}

      {locked && (
        <div className={`mt-6 rounded-md border-l-4 px-4 py-3 ${answer.right ? 'border-green bg-green-soft' : 'border-red bg-red-soft'}`} role="status">
          <p className="font-bold">
            {answer.right
              ? (answer.overridden ? 'Counted as right.' : 'Right.')
              : q.type === 'mcq' ? `Not quite. The answer is ${String.fromCharCode(65 + q.answer)}.` : `Not quite. Accepted: ${q.accept.join(', ')}`}
          </p>
          {q.explanation && <p className="mt-1 leading-relaxed">{q.explanation}</p>}
          {!answer.right && q.type === 'short' && (
            <button onClick={() => { award({ xp: 8, quiet: true, counters: { 'quiz-correct': 1, [`quiz-correct:${subject.id}:${q.unit}`]: 1 } }); onAnswer({ ...answer, right: true, overridden: true }) }} className="mt-2 text-sm text-pen hover:underline">
              My answer means the same thing — count it
            </button>
          )}
        </div>
      )}

      {locked && (
        <button ref={nextRef} onClick={onNext} className="mt-6 rounded-md bg-ink px-5 py-2.5 font-bold text-paper hover:opacity-90">
          {last ? 'See results' : 'Next question'}
        </button>
      )}
      {!locked && q.type === 'mcq' && <p className="mt-6 text-sm text-faint">Tip: press 1–{q.options.length} to answer.</p>}
    </div>
  )
}

function Results({ subject, run, onRetry, onNew }) {
  const { questions, answers } = run
  const score = answers.filter((a) => a?.right).length
  const missed = questions.filter((_, i) => !answers[i]?.right)
  const pct = Math.round((score / questions.length) * 100)
  const perUnit = useMemo(() => {
    const m = {}
    questions.forEach((q, i) => { (m[q.unit] ||= { right: 0, total: 0 }); m[q.unit].total++; if (answers[i]?.right) m[q.unit].right++ })
    return Object.entries(m).sort((a, b) => a[0] - b[0])
  }, [questions, answers])

  const verdict = pct >= 80 ? 'Solid. Move on to the next unit.' : pct >= 50 ? 'Getting there. Go through the misses below, then retry them.' : 'Reread the notes for these units before the next attempt.'

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-6">
        <div className="relative grid size-28 shrink-0 place-items-center">
          {/* score circled in red pen, like a marked paper */}
          <svg viewBox="0 0 120 120" className="absolute inset-0" aria-hidden="true">
            <path d="M62 8C30 6 9 30 10 60c1 31 25 52 54 50 29-2 48-25 46-54C108 28 86 10 56 12 40 13 27 20 20 30"
              fill="none" stroke="var(--color-red)" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="text-3xl font-extrabold tabular-nums text-red">{score}/{questions.length}</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{pct}% right</h1>
          <p className="mt-1 text-muted">{verdict}</p>
        </div>
      </div>

      <table className="mt-8 w-full text-sm">
        <thead><tr className="border-b-2 border-ink text-left"><th className="py-1.5 font-bold">Unit</th><th className="py-1.5 text-right font-bold">Right</th></tr></thead>
        <tbody className="divide-y divide-rule">
          {perUnit.map(([u, r]) => (
            <tr key={u}><td className="py-2">{u}. {unitTitle(subject, Number(u))}</td><td className="py-2 text-right tabular-nums">{r.right}/{r.total}</td></tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 flex flex-wrap gap-3">
        {missed.length > 0 && <button onClick={() => onRetry(missed)} className="rounded-md bg-pen px-5 py-2.5 font-bold text-sheet hover:opacity-90">Retry the {missed.length} I missed</button>}
        <button onClick={onNew} className="rounded-md border border-rule px-5 py-2.5 font-bold hover:border-faint">New quiz</button>
      </div>

      {missed.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-extrabold">What you missed</h2>
          <ol className="mt-3 divide-y divide-rule border-y border-rule">
            {questions.map((q, i) => {
              const a = answers[i]
              if (a?.right) return null
              const yours = a == null ? 'skipped' : q.type === 'mcq' ? q.options[a.given] : a.given
              const correct = q.type === 'mcq' ? q.options[q.answer] : q.accept[0]
              return (
                <li key={q.id} className="py-4">
                  <p className="font-bold leading-snug">{q.question}</p>
                  <p className="mt-1.5 text-sm"><span className="text-red line-through decoration-red/60">{yours}</span> <span className="ml-2 text-green">{correct}</span></p>
                  {q.explanation && <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{q.explanation}</p>}
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}

function Chip({ on, children, ...rest }) {
  return (
    <button type="button" aria-pressed={on} {...rest}
      className={`rounded-full border px-3 py-1 text-sm ${on ? 'border-pen bg-pen text-sheet' : 'border-rule bg-sheet text-muted hover:border-faint hover:text-ink'}`}>
      {children}
    </button>
  )
}
