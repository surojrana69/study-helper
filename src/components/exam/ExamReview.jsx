import { useEffect, useMemo, useState } from 'react'
import Markdown from '../Markdown'
import { useGame } from '../../lib/game'
import { useStored } from '../../lib/store'
import { unitTitle } from '../../lib/content'
import { answerKey, examXp, gradeAttempt } from '../../lib/examEngine'
import { appendReceipt, buildSubmissionPayload, readAttempt, saveAttempt, submitToBackend, verifyLedger } from '../../lib/examReceipt'
import { ChevronIcon, CrossIcon, ShieldIcon, TickIcon } from '../Icons'

const REASONS = { submitted: 'Submitted', 'time-expired': 'Time ran out (auto-submitted)', integrity: 'Ended at the strike limit', aborted: 'Aborted' }
const EVENT_LABELS = {
  started: 'Exam started', resumed: 'Reopened (reload or another tab)', submitted: 'Submitted', aborted: 'Aborted',
  'fullscreen-exit': 'Left fullscreen', 'fullscreen-timeout': 'Stayed out of fullscreen', 'fullscreen-restored': 'Back in fullscreen',
  'fullscreen-unsupported': 'Fullscreen not supported here', 'focus-lost': 'Left the exam window', 'focus-returned': 'Returned',
  'clipboard-blocked': 'Clipboard blocked', 'shortcut-blocked': 'Shortcut blocked', 'context-menu-blocked': 'Right-click blocked',
  'drop-blocked': 'Drop blocked', 'print-attempt': 'Print attempted', 'session-takeover': 'Moved to another tab', 'time-warning': 'Time warning',
}
const STATUS = {
  verified: { label: 'Receipt verified', cls: 'bg-green-soft text-green' },
  unsigned: { label: 'Hash only (no Web Crypto)', cls: 'bg-desk text-muted' },
  'other-key': { label: 'Signed on another device', cls: 'bg-desk text-muted' },
  tampered: { label: 'Receipt does not match', cls: 'bg-red-soft text-red' },
  missing: { label: 'Attempt record missing', cls: 'bg-red-soft text-red' },
  none: { label: 'No receipt', cls: 'bg-red-soft text-red' },
}

const LETTERS = ['A', 'B', 'C', 'D']
const fmtDur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` }
const describe = (e) => {
  const d = e.detail || {}
  if (e.type === 'focus-lost') return d.via === 'tab' ? 'switched tab or minimised' : 'another window took focus'
  if (e.type === 'focus-returned') return `away ${Math.round((d.awayMs || 0) / 1000)} s`
  if (e.type === 'clipboard-blocked') return d.action
  if (e.type === 'shortcut-blocked') return d.key
  if (e.type === 'time-warning') return `${d.minutesLeft} min left`
  if (e.type === 'submitted' || e.type === 'aborted') return REASONS[d.reason] || d.reason
  return ''
}

/** Post-submission review: model answers, self-grading, unit breakdown, integrity log, receipt and XP. */
export default function ExamReview({ subject, attemptId }) {
  const { award } = useGame()
  const [attempt, setAttempt] = useState(() => readAttempt(attemptId))
  const [selfDraft, setSelfDraft] = useStored(`sh:exam:grading:${attemptId}`, {})
  const [verify, setVerify] = useState(null)
  const [backend, setBackend] = useState(null)
  const [busy, setBusy] = useState(false)

  const refreshVerify = () => verifyLedger().then((v) => setVerify(v.entries.filter((e) => e.attemptId === attemptId)))
  useEffect(() => { refreshVerify() }, [attemptId]) // eslint-disable-line react-hooks/exhaustive-deps

  const finalized = !!attempt?.grading
  const self = finalized ? attempt.grading.self : selfDraft
  const grade = useMemo(() => attempt && attempt.status !== 'aborted' ? gradeAttempt(subject, attempt.paper, attempt.answers, self) : null, [subject, attempt, self])

  if (!attempt) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <h1 className="text-2xl font-extrabold">Attempt not found</h1>
        <p className="mt-3 text-muted">This attempt is not saved in this browser. <a href="#/exam" className="font-bold text-pen hover:underline">Back to Exam mode</a></p>
      </div>
    )
  }

  const { paper } = attempt
  const latest = verify?.[verify.length - 1]
  const status = verify == null ? null : latest ? latest.status : 'none'
  const strikes = (attempt.violations || []).filter((e) => e.strike).length
  const timeUsed = (attempt.submittedAt || attempt.endsAt) - attempt.startedAt

  const finalize = async () => {
    if (!grade || finalized || busy) return
    setBusy(true)
    const selfAll = Object.fromEntries(grade.results.filter((r) => !r.auto).map((r) => [r.key, r.marks]))
    const xp = examXp(grade, { strikes, reason: attempt.submitReason })
    const next = {
      ...attempt, status: 'graded',
      grading: {
        self: selfAll, gradedAt: Date.now(), xp,
        total: grade.total, cappedTotal: grade.cappedTotal, percent: grade.percent, cappedPercent: grade.cappedPercent,
        passed: grade.passed, cappedPassed: grade.cappedPassed,
      },
    }
    saveAttempt(next)
    const receipt = await appendReceipt(next, 'graded', {
      kind: paper.kind, title: paper.title, fullMarks: paper.fullMarks, strikes, reason: attempt.submitReason,
      total: grade.total, cappedTotal: grade.cappedTotal, percent: Math.round(grade.cappedPercent * 10) / 10, passed: grade.cappedPassed,
    })
    setAttempt(next)
    setSelfDraft({})
    award({ key: `exam:${attempt.id}`, xp, reason: `${paper.title} graded`, counters: { 'exam-graded': 1 } })
    await refreshVerify()
    const endpoint = attempt.config?.submitEndpoint
    if (endpoint || import.meta.env?.VITE_EXAM_ENDPOINT) setBackend(await submitToBackend(buildSubmissionPayload(next, receipt), endpoint))
    setBusy(false)
  }

  const exportJson = () => {
    const payload = buildSubmissionPayload(attempt, latest)
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `exam-${attempt.id}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const setMark = (key, value, max) => setSelfDraft((s) => ({ ...s, [key]: Math.max(0, Math.min(max, Math.round(value * 2) / 2)) }))

  return (
    <div className="mx-auto max-w-4xl pb-24">
      <a href="#/exam" className="text-sm font-bold text-pen hover:underline">← Exam mode</a>
      <h1 className="mt-2 text-[2.2rem] font-extrabold leading-tight tracking-tight">{paper.title}</h1>
      <p className="mt-1 text-muted">
        {new Date(attempt.startedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · {REASONS[attempt.submitReason] || attempt.status} · {fmtDur(timeUsed)} of {fmtDur(paper.durationMinutes * 60000)}
      </p>

      {/* summary */}
      <section className="mt-6 grid gap-4 sm:grid-cols-[1.2fr_1fr]">
        <div className="rounded-2xl border border-rule bg-sheet p-5">
          {grade ? (
            <>
              <p className="text-sm text-muted">{finalized ? 'Final score' : 'Score so far'}</p>
              <p className="mt-1 flex items-baseline gap-3">
                <span className="text-5xl font-extrabold tabular-nums">{grade.total}</span>
                <span className="text-xl font-bold text-muted">/ {paper.fullMarks}</span>
                <span className={`ml-auto rounded-full px-3 py-1 text-sm font-extrabold ${grade.passed ? 'bg-green text-sheet' : 'bg-red-soft text-red'}`}>
                  {grade.passed ? 'Pass' : 'Below pass'} ({paper.passMarks})
                </span>
              </p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-desk">
                <div className={`h-full rounded-full ${grade.passed ? 'bg-green' : 'bg-red'}`} style={{ width: `${Math.min(100, grade.percent)}%` }} />
              </div>
              <p className="mt-3 text-sm text-muted">
                Integrity-adjusted score: <strong className="text-ink">{grade.cappedTotal}</strong>. Badges and XP use this one: each self-grade is capped at what keyword coverage and answer length support, and blank answers score 0.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {grade.groups.map((g) => <li key={g.id} className="rounded-md bg-desk px-2 py-0.5 tabular-nums">Group {g.id}: {g.marks}/{g.max}</li>)}
              </ul>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">Attempt</p>
              <p className="mt-1 text-3xl font-extrabold">Aborted</p>
              <p className="mt-2 text-sm text-muted">Recorded as incomplete. No score or XP.</p>
            </>
          )}
        </div>
        <div className="rounded-2xl border border-rule bg-sheet p-5 text-sm">
          <p className="flex items-center gap-2 font-bold"><ShieldIcon width={16} height={16} /> Integrity</p>
          <p className="mt-2"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS[status]?.cls || 'bg-desk'}`}>{status ? STATUS[status].label : 'Checking…'}</span></p>
          {latest?.problems?.length > 0 && <p className="mt-2 text-red">{latest.problems.join(', ')}</p>}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted">
            <dt>Strikes</dt><dd className="font-bold text-ink tabular-nums">{strikes}{attempt.config?.maxStrikes ? ` of ${attempt.config.maxStrikes}` : ''}</dd>
            <dt>Events</dt><dd className="tabular-nums">{(attempt.violations || []).length} logged</dd>
            {latest && <><dt>Receipt</dt><dd className="truncate font-mono text-xs" title={latest.entryHash}>{latest.entryHash.slice(0, 16)}…</dd></>}
            {latest && <><dt>Signed</dt><dd>{latest.alg}{latest.keyId ? ` · key ${latest.keyId}` : ''}</dd></>}
          </dl>
          {finalized && <p className="mt-3 rounded-md bg-gold/30 px-2 py-1 font-bold">+{attempt.grading.xp} XP earned</p>}
          <button onClick={exportJson} className="mt-3 text-sm font-bold text-pen hover:underline">Export submission (JSON)</button>
          {backend && !backend.skipped && <p className={`mt-1 text-xs ${backend.ok ? 'text-green' : 'text-red'}`}>{backend.ok ? 'Sent to the exam server.' : `Exam server: ${backend.error || backend.status}`}</p>}
        </div>
      </section>

      {grade && !finalized && (
        <p className="mt-6 rounded-xl border border-pen/30 bg-pen-soft px-4 py-3 text-[15px] leading-relaxed">
          Objective answers are marked for you. For written answers, read the model answer, then set your marks honestly. The suggested mark comes from keyword coverage and length. When you are done, finalize to save a signed receipt and claim XP.
        </p>
      )}

      {/* unit breakdown */}
      {grade?.units.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold tracking-tight">By unit</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {grade.units.map((u) => (
              <li key={u.unit ?? 'none'} className="rounded-lg border border-rule bg-sheet px-3 py-2">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-bold">{u.unit != null ? `${u.unit}. ` : ''}{unitTitle(subject, u.unit)}</span>
                  <span className="shrink-0 tabular-nums text-muted">{u.marks}/{u.max}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-desk">
                  <div className={`h-full rounded-full ${u.pct >= 0.6 ? 'bg-green' : u.pct >= 0.4 ? 'bg-gold' : 'bg-red'}`} style={{ width: `${u.pct * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {grade.units.some((u) => u.pct < 0.4 && u.unit != null) && (
            <p className="mt-3 text-sm text-muted">Revise first: {grade.units.filter((u) => u.pct < 0.4 && u.unit != null).map((u) => {
              const note = subject.notes.find((n) => n.unit === u.unit)
              return note ? <a key={u.unit} href={`#/notes/${note.slug}`} className="mr-2 font-bold text-pen hover:underline">Unit {u.unit}</a> : <span key={u.unit} className="mr-2">Unit {u.unit}</span>
            })}</p>
          )}
        </section>
      )}

      {/* questions */}
      {grade && paper.groups.map((g) => (
        <section key={g.id} className="mt-10">
          <h2 className="border-b-2 border-ink pb-1.5 text-lg font-extrabold">
            Group {g.id} <span className="ml-2 text-base font-normal text-muted">{g.rule} · {g.pattern}{g.attempt < g.count ? ` · best ${g.attempt} count` : ''}</span>
            {g.type === 'objective' && <span className="float-right text-base tabular-nums">MCQ score {grade.groups.find((x) => x.id === g.id)?.marks} / {g.max}</span>}
          </h2>
          <ol className="divide-y divide-rule">
            {paper.questions.filter((q) => q.group === g.id).map((q) => (
              <QuestionReview key={q.key} subject={subject} q={q} r={grade.results.find((x) => x.key === q.key)}
                answer={attempt.answers[q.key]} finalized={finalized} onMark={(v) => setMark(q.key, v, q.max)} />
            ))}
          </ol>
        </section>
      ))}

      {/* integrity log */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Integrity log</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-rule bg-sheet">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-rule text-left text-muted"><th className="px-3 py-2 font-bold">Time</th><th className="px-3 py-2 font-bold">Event</th><th className="px-3 py-2 font-bold">Detail</th></tr></thead>
            <tbody>
              {(attempt.violations || []).map((e, i) => (
                <tr key={i} className={`border-b border-rule last:border-0 ${e.strike ? 'bg-red-soft/60' : ''}`}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-xs tabular-nums">{new Date(e.at).toLocaleTimeString()}</td>
                  <td className="px-3 py-1.5">{EVENT_LABELS[e.type] || e.type}{e.strike && <span className="ml-2 rounded bg-red px-1.5 text-[11px] font-bold text-sheet">strike</span>}</td>
                  <td className="px-3 py-1.5 text-muted">{describe(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Browser-only checks deter casual cheating; they cannot see a second device or stop DevTools opened from the menu. The receipt is hashed and signed with a key this browser cannot export, so hand-editing scores in storage shows up here. Real proctoring needs a server; the exported JSON is ready for one.
        </p>
      </section>

      {grade && !finalized && (
        <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:bottom-0 lg:left-64">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
            <p className="flex-1 text-sm"><strong className="tabular-nums">{grade.total} / {paper.fullMarks}</strong><span className="text-muted"> · adjusted {grade.cappedTotal} · about +{examXp(grade, { strikes, reason: attempt.submitReason })} XP</span></p>
            <button onClick={finalize} disabled={busy} className="rounded-lg bg-pen px-4 py-2.5 font-bold text-sheet hover:opacity-90 disabled:opacity-50">
              {busy ? 'Signing…' : 'Finalize grades and claim XP'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function QuestionReview({ subject, q, r, answer, finalized, onMark }) {
  const [open, setOpen] = useState(false)
  const key = useMemo(() => answerKey(subject, q) || {}, [subject, q])
  const modelMd = key.answer || key.related?.answer || ''
  const notes = q.units.map((u) => subject.notes.find((n) => n.unit === u)).filter(Boolean)
  const answerMd = answer?.parts ? q.parts.map((p) => `**(${p.label})** ${answer.parts[p.id] || '_not answered_'}`).join('\n\n') : answer?.text || ''

  return (
    <li className="py-6">
      <div className="flex gap-4">
        <span className="min-w-8 text-lg font-extrabold tabular-nums text-faint">{q.display}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {q.text && <p className="text-[1.05rem] leading-relaxed">{q.text}</p>}
              {q.parts && <ul className="space-y-1">{q.parts.map((p) => <li key={p.id}>({p.label}) {p.text} <span className="text-sm text-muted">[{p.marksLabel}]</span></li>)}</ul>}
              <p className="mt-1 text-sm text-muted">
                {q.max} mark{q.max === 1 ? '' : 's'}{q.units.length ? ` · ${q.units.map((u) => `Unit ${u}`).join(', ')}` : ''}
                {q.source === 'old' ? ` · past paper ${subject.oldQuestions.papers.find((p) => p.id === q.paper)?.label || q.paper}` : q.source === 'model' ? ' · model set' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {r.counted ? <span className="rounded-full bg-desk px-2 py-0.5 text-xs font-bold text-muted">Counted</span>
                : r.answered ? <span className="rounded-full bg-desk px-2 py-0.5 text-xs text-faint">Not counted</span> : null}
              <span className={`rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums ${r.marks >= q.max * 0.6 ? 'bg-green-soft text-green' : r.marks > 0 ? 'bg-gold/30' : 'bg-desk text-muted'}`}>{r.marks}/{q.max}</span>
            </div>
          </div>

          {q.kind === 'mcq' ? (
            <ul className="mt-3 grid gap-1.5">
              <li className="text-sm">
                {r.answered
                  ? <>Your answer <strong>{LETTERS[answer.choice]}</strong> · Correct <strong>{LETTERS[r.correctIndex] ?? '?'}</strong> · {r.right ? <span className="font-bold text-green">+{q.max}</span> : <span className="font-bold text-red">0</span>}</>
                  : <>Not answered · Correct <strong>{LETTERS[r.correctIndex] ?? '?'}</strong></>}
              </li>
              {q.options.map((opt, i) => {
                const mine = answer?.choice === i, right = r.correctIndex === i
                if (!mine && !right) return null
                return (
                  <li key={i} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[15px] ${right ? 'border-green/50 bg-green-soft' : mine ? 'border-red/40 bg-red-soft' : 'border-rule'}`}>
                    <span className="font-bold text-muted">{LETTERS[i]}.</span>
                    <span className="flex-1">{opt}</span>
                    {right && <TickIcon width={16} height={16} className="mt-1 text-green" />}
                    {mine && !right && <CrossIcon width={16} height={16} className="mt-1 text-red" />}
                  </li>
                )
              })}
              {r.explanation && <li className="mt-1 border-l-[3px] border-marker pl-3 text-sm leading-relaxed"><span className="font-bold">Why: </span>{r.explanation}</li>}
            </ul>
          ) : q.kind !== 'descriptive' ? (
            <p className="mt-3 text-sm text-muted">This item type is no longer used in Exam mode and scores 0.</p>
          ) : (
            <>
              <div className="mt-3 rounded-lg border border-rule bg-sheet px-4 py-3">
                <p className="mb-1 text-xs font-bold text-muted">Your answer{r.answered ? ` · ${r.chars} characters` : ''}</p>
                {r.answered ? <Markdown source={answerMd} safe className="prose-notes text-[15px]" /> : <p className="text-sm text-faint">Not answered.</p>}
              </div>

              {r.keywords.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-bold text-muted">Keywords {r.hits.length}/{r.keywords.length}</p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {r.keywords.map((k) => {
                      const hit = r.hits.includes(k)
                      return <li key={k} className={`rounded px-1.5 py-0.5 font-mono text-xs ${hit ? 'bg-green-soft text-green' : 'bg-desk text-faint line-through decoration-1'}`}>{k}</li>
                    })}
                  </ul>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {(modelMd || key.hint) && (
                  <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm ${open ? 'border-pen/40 bg-pen-soft text-pen' : 'border-rule text-muted hover:text-ink'}`}>
                    <ChevronIcon width={14} height={14} className={open ? 'rotate-90' : ''} /> {key.answer ? (q.source === 'old' ? 'Review answer' : 'Model answer') : 'Related model answer'}
                  </button>
                )}
                {notes.map((n) => <a key={n.slug} href={`#/notes/${n.slug}`} className="text-sm font-bold text-pen hover:underline">Unit {n.unit} notes</a>)}
              </div>
              {open && (
                <div className="mt-3 rounded-lg border border-rule bg-sheet px-4 py-3">
                  {key.hint && <p className="mb-3 border-l-[3px] border-marker pl-3 text-sm">{key.hint}</p>}
                  {key.related && <p className="mb-2 text-xs text-muted">From a model question on the same topic: “{key.related.text}”</p>}
                  {modelMd && <Markdown source={modelMd} className="prose-notes text-[15px]" />}
                </div>
              )}
              {!modelMd && (
                <p className="mt-3 text-sm text-muted">No review answer is written for this question yet. Mark it against your notes: a clear definition, a correct example or program, and the points the question asks for.</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-desk px-3 py-2 text-sm">
                {r.answered && !finalized ? (
                  <>
                    <span className="font-bold">Your mark</span>
                    <button onClick={() => onMark(r.marks - 0.5)} className="size-8 rounded-md border border-rule bg-sheet font-bold" aria-label="Half a mark less">−</button>
                    <input type="number" min={0} max={q.max} step={0.5} value={r.marks} onChange={(e) => onMark(Number(e.target.value))}
                      className="w-16 rounded-md border border-rule bg-sheet px-2 py-1 text-center tabular-nums" aria-label={`Marks for question ${q.display}`} />
                    <button onClick={() => onMark(r.marks + 0.5)} className="size-8 rounded-md border border-rule bg-sheet font-bold" aria-label="Half a mark more">+</button>
                    <span className="text-muted">of {q.max} · suggested {r.suggested}</span>
                  </>
                ) : (
                  <span className="text-muted">{r.answered ? `Marked ${r.marks} of ${q.max}` : 'Not answered: 0 marks'}</span>
                )}
                {r.answered && r.marks > r.cap && <span className="text-xs text-muted">Badge score caps this at {r.cap}</span>}
              </div>
            </>
          )}
        </div>
      </div>
    </li>
  )
}
