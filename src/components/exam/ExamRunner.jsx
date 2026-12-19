import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ExamGuard, { useExamGuard } from '../ExamGuard'
import AnswerEditor from './AnswerEditor'
import { useGame } from '../../lib/game'
import { go } from '../../lib/router'
import { isAnswered } from '../../lib/examEngine'
import { appendLog, clearWorkingState, readDraft, readLog, saveDraft, setActiveExam, startedHere } from '../../lib/examSession'
import { appendReceipt, saveAttempt } from '../../lib/examReceipt'
import { exitFullscreen, isFullscreen } from '../../lib/examIntegrity'
import { ChevronIcon, ClockIcon, FlagIcon, ShieldIcon } from '../Icons'

const fmtClock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(sec).padStart(2, '0')}`
}

/**
 * The live exam: timer, question view, palette, autosave, submit and abort.
 * `session` is the active attempt from examSession.
 */
export default function ExamRunner({ session }) {
  const { toast } = useGame()
  const { id, paper, endsAt, config } = session
  const questions = paper.questions
  const warnAt = session.warnings || [30, 10, 1]

  const [draft, setDraft] = useState(() => readDraft(id) || {
    answers: {}, flagged: {}, visited: { [questions[0]?.key]: true }, current: 0, warned: [],
  })
  const [log, setLog] = useState(() => readLog(id))
  const [now, setNow] = useState(Date.now())
  const [dialog, setDialog] = useState(null) // 'submit' | 'abort'
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [banner, setBanner] = useState(null)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const lockRef = useRef(config.singleSession ? 'checking' : 'held')
  const finishing = useRef(false)

  const strikes = log.filter((e) => e.strike).length
  const remaining = endsAt - now

  const record = useCallback((event) => setLog(appendLog(id, event)), [id])

  // log a resume (reload, crash, reopened tab) once per page load
  useEffect(() => {
    if (startedHere.has(id)) return
    startedHere.add(id)
    record({ type: 'resumed', at: Date.now(), strike: false, detail: { fullscreen: isFullscreen() } })
  }, [id, record])

  // clock
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])

  // autosave (only in the tab that holds the session lock)
  useEffect(() => {
    if (lockRef.current !== 'held') return
    const t = setTimeout(() => saveDraft(id, draft), 400)
    return () => clearTimeout(t)
  }, [id, draft])
  useEffect(() => {
    const flush = () => { if (lockRef.current === 'held' && !finishing.current) saveDraft(id, draftRef.current) }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); flush() }
  }, [id])

  const onLockChange = useCallback((status) => {
    const prev = lockRef.current
    lockRef.current = status
    if (status === 'held') setNow(Date.now()) // re-run the timer checks now that this tab may act
    // taking over from another tab: continue from what that tab saved
    if (prev === 'blocked' && status === 'held') {
      const saved = readDraft(id)
      if (saved) setDraft(saved)
      setLog(readLog(id))
    }
  }, [id])

  const finish = useCallback(async (status, reason) => {
    if (finishing.current) return
    finishing.current = true
    const at = Date.now()
    const violations = appendLog(id, { type: status === 'aborted' ? 'aborted' : 'submitted', at, strike: false, detail: { reason } })
    const attempt = {
      id, subjectId: session.subjectId, status, paper, config,
      startedAt: session.startedAt, endsAt, submittedAt: at, submitReason: reason,
      answers: draftRef.current.answers, violations, grading: null,
    }
    saveAttempt(attempt)
    const s = violations.filter((e) => e.strike).length
    try {
      await appendReceipt(attempt, status === 'aborted' ? 'aborted' : 'submitted', {
        kind: paper.kind, title: paper.title, fullMarks: paper.fullMarks, strikes: s, reason,
      })
    } catch { /* the attempt is saved; the review page reports a missing receipt */ }
    clearWorkingState(id)
    setActiveExam(null)
    await exitFullscreen()
    if (status === 'aborted') {
      toast({ kind: 'level', text: 'Attempt aborted', sub: 'Recorded as incomplete. No XP.' })
      go('#/exam')
    } else {
      if (reason === 'time-expired') toast({ kind: 'level', text: 'Time is up', sub: 'Your paper was submitted automatically.' })
      if (reason === 'integrity') toast({ kind: 'level', text: 'Exam ended', sub: 'The strike limit was reached.' })
      go(`#/exam/review?id=${encodeURIComponent(id)}`)
    }
  }, [id, session, paper, config, endsAt, toast])

  // time warnings and auto-submit
  useEffect(() => {
    if (lockRef.current !== 'held' || finishing.current) return
    if (remaining <= 0) { finish('submitted', 'time-expired'); return }
    const crossed = warnAt.filter((m) => remaining <= m * 60_000 && !draft.warned?.includes(m))
    if (!crossed.length) return
    const m = Math.min(...crossed)
    setDraft((d) => ({ ...d, warned: [...(d.warned || []), ...crossed] }))
    const text = m === 1 ? '1 minute left' : `${m} minutes left`
    setBanner({ text, urgent: m <= 10, id: Date.now() })
    toast({ kind: 'level', text, sub: m <= 1 ? 'Your paper submits itself when the clock reaches zero.' : 'Keep an eye on the clock.' })
    record({ type: 'time-warning', at: Date.now(), strike: false, detail: { minutesLeft: m } })
  }, [remaining, warnAt, draft.warned, finish, toast, record])

  useEffect(() => {
    if (!banner) return
    const t = setTimeout(() => setBanner(null), banner.urgent ? 12000 : 8000)
    return () => clearTimeout(t)
  }, [banner])

  const onStrikeLimit = useCallback(() => finish('submitted', 'integrity'), [finish])

  // ---------- answer state ----------
  const current = Math.min(draft.current || 0, questions.length - 1)
  const q = questions[current]
  const goTo = (i) => {
    const n = Math.max(0, Math.min(questions.length - 1, i))
    setDraft((d) => ({ ...d, current: n, visited: { ...d.visited, [questions[n].key]: true } }))
    setPaletteOpen(false)
    document.getElementById('exam-question')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }
  const setAnswer = (key, value) => setDraft((d) => ({ ...d, answers: { ...d.answers, [key]: value } }))
  const clearAnswer = (key) => setDraft((d) => { const answers = { ...d.answers }; delete answers[key]; return { ...d, answers } })
  const toggleFlag = (key) => setDraft((d) => ({ ...d, flagged: { ...d.flagged, [key]: !d.flagged[key] } }))

  const stats = useMemo(() => paper.groups.map((g) => {
    const qs = questions.filter((x) => x.group === g.id)
    return { ...g, answered: qs.filter((x) => isAnswered(x, draft.answers[x.key])).length }
  }), [paper.groups, questions, draft.answers])
  const flaggedCount = questions.filter((x) => draft.flagged[x.key]).length

  // 1–4 / A–D pick an option when not typing
  useEffect(() => {
    if (q?.kind !== 'mcq') return
    const onKey = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey || dialog) return
      if (e.key.length !== 1) return
      const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase())
      if (i >= 0 && i < q.options.length) { e.preventDefault(); setAnswer(q.key, { choice: i }) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, dialog]) // eslint-disable-line react-hooks/exhaustive-deps

  const group = paper.groups.find((g) => g.id === q.group)
  const groupStat = stats.find((g) => g.id === q.group)
  const low = remaining <= 10 * 60_000

  return (
    <ExamGuard attemptId={id} config={config} strikes={strikes} onEvent={record} onStrikeLimit={onStrikeLimit} onLockChange={onLockChange}>
      <div className="min-h-screen">
        <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted">{paper.subjectCode} · {paper.subjectTitle}</p>
              <p className="truncate font-extrabold leading-tight">{paper.title}</p>
            </div>
            <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-lg font-bold tabular-nums ${low ? 'bg-red-soft text-red' : 'bg-desk'}`}
              role="timer" aria-label={`Time left ${fmtClock(remaining)}`} title={`Ends at ${new Date(endsAt).toLocaleTimeString()}`}>
              <ClockIcon width={17} height={17} /> {fmtClock(remaining)}
            </div>
            <StrikeChip />
            <button onClick={() => setPaletteOpen((o) => !o)} aria-expanded={paletteOpen}
              className="rounded-lg border border-rule px-2.5 py-1.5 text-sm font-bold lg:hidden">{current + 1}/{questions.length}</button>
            <button onClick={() => setDialog('submit')} className="rounded-lg bg-pen px-3 py-1.5 text-sm font-bold text-sheet hover:opacity-90 sm:px-4">Submit</button>
          </div>
        </header>

        <p className="sr-only" aria-live="assertive">{banner?.text || ''}</p>
        {banner && (
          <div className={`pop-in mx-auto mt-3 flex max-w-6xl items-center gap-2 px-3 sm:px-6`}>
            <p className={`flex w-full items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${banner.urgent ? 'bg-red-soft text-red' : 'bg-gold/30 text-ink'}`}>
              <ClockIcon width={16} height={16} /> {banner.text}. {remaining <= 60_000 ? 'Your answers are saved and will be submitted at zero.' : 'Your answers are saved as you type.'}
            </p>
          </div>
        )}

        <div className="mx-auto grid max-w-6xl gap-6 px-3 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_290px]">
          <section id="exam-question" tabIndex={-1} className="min-w-0 outline-none" aria-label={`Question ${q.display}`}>
            <div className="border-b-2 border-ink pb-1.5">
              <p className="flex flex-wrap items-baseline gap-x-3 text-lg font-extrabold">
                Group {group.id} <span className="text-base font-normal text-muted">{group.title} · {group.rule} · {group.pattern}</span>
              </p>
            </div>
            {groupStat.answered > group.attempt && (
              <p className="mt-3 rounded-md bg-gold/25 px-3 py-2 text-sm">You have answered {groupStat.answered} in Group {group.id}. Only the best {group.attempt} will count.</p>
            )}

            <div className="mt-5 flex items-start gap-4">
              <span className="min-w-8 text-xl font-extrabold tabular-nums text-faint">{q.display}</span>
              <div className="min-w-0 flex-1">
                {q.text && <p className="text-[1.12rem] leading-relaxed">{q.text}</p>}
                <p className="mt-1 text-sm text-muted">
                  [{q.marksLabel}{q.partsAttempt ? '' : ` mark${q.max === 1 ? '' : 's'}`}]
                  {q.partsAttempt ? ` Short notes: attempt any ${q.partsAttempt} (${q.max} marks)` : ''}
                </p>

                <div className="mt-5">
                  <AnswerArea q={q} answer={draft.answers[q.key]} onChange={(v) => setAnswer(q.key, v)} />
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <button onClick={() => goTo(current - 1)} disabled={current === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-rule px-3 py-2 text-sm disabled:opacity-40">
                    <ChevronIcon width={15} height={15} className="rotate-180" /> Previous
                  </button>
                  <button onClick={() => toggleFlag(q.key)} aria-pressed={!!draft.flagged[q.key]}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm ${draft.flagged[q.key] ? 'border-gold bg-gold/30 font-bold' : 'border-rule'}`}>
                    <FlagIcon width={15} height={15} /> {draft.flagged[q.key] ? 'Flagged for review' : 'Flag for review'}
                  </button>
                  {isAnswered(q, draft.answers[q.key]) && (
                    <button onClick={() => clearAnswer(q.key)} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-red">Clear answer</button>
                  )}
                  <span className="flex-1" />
                  {current < questions.length - 1 ? (
                    <button onClick={() => goTo(current + 1)} className="inline-flex items-center gap-1 rounded-lg bg-ink px-4 py-2 text-sm font-bold text-paper hover:opacity-90">
                      Save and next <ChevronIcon width={15} height={15} />
                    </button>
                  ) : (
                    <button onClick={() => setDialog('submit')} className="rounded-lg bg-pen px-4 py-2 text-sm font-bold text-sheet hover:opacity-90">Review and submit</button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <aside className={`${paletteOpen ? 'fixed inset-x-0 bottom-0 top-14 z-40 overflow-y-auto bg-paper p-4' : 'hidden'} lg:static lg:block lg:p-0`} aria-label="Question palette">
            <div className="lg:sticky lg:top-20">
              <Palette paper={paper} draft={draft} current={current} stats={stats} onGo={goTo} />
              <div className="mt-4 rounded-xl border border-rule bg-sheet p-3 text-xs leading-relaxed text-muted">
                <p className="flex items-center gap-1.5 font-bold text-ink"><ShieldIcon width={14} height={14} /> Integrity</p>
                <p className="mt-1">Fullscreen, tab focus, clipboard and shortcuts are monitored. Study aids are locked until you submit.</p>
                <button onClick={() => setDialog('abort')} className="mt-2 font-bold text-red hover:underline">Abort attempt</button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {dialog === 'submit' && (
        <Dialog title="Submit your paper?" onClose={() => setDialog(null)}>
          <ul className="mt-3 divide-y divide-rule rounded-lg border border-rule text-sm">
            {stats.map((g) => (
              <li key={g.id} className="flex justify-between px-3 py-2">
                <span>Group {g.id} <span className="text-muted">({g.rule.toLowerCase()})</span></span>
                <span className={`tabular-nums font-bold ${g.answered < g.attempt ? 'text-red' : 'text-green'}`}>{g.answered} / {g.attempt}</span>
              </li>
            ))}
          </ul>
          {flaggedCount > 0 && <p className="mt-3 text-sm text-muted">{flaggedCount} question{flaggedCount === 1 ? ' is' : 's are'} still flagged for review.</p>}
          <p className="mt-3 text-sm text-muted">{fmtClock(remaining)} left. After submitting you can mark your written answers against the model answers.</p>
          <div className="mt-5 flex gap-2">
            <button onClick={() => setDialog(null)} className="flex-1 rounded-lg border border-rule py-2.5 font-bold">Keep working</button>
            <button onClick={() => { setDialog(null); finish('submitted', 'submitted') }} className="flex-1 rounded-lg bg-pen py-2.5 font-bold text-sheet">Submit now</button>
          </div>
        </Dialog>
      )}
      {dialog === 'abort' && (
        <Dialog title="Abort this attempt?" onClose={() => setDialog(null)}>
          <p className="mt-2 text-sm leading-relaxed text-muted">The attempt is saved as aborted and incomplete: no score, no XP. Study aids unlock again.</p>
          <div className="mt-5 flex gap-2">
            <button onClick={() => setDialog(null)} className="flex-1 rounded-lg border border-rule py-2.5 font-bold">Back to the exam</button>
            <button onClick={() => { setDialog(null); finish('aborted', 'aborted') }} className="flex-1 rounded-lg bg-red py-2.5 font-bold text-sheet">Abort attempt</button>
          </div>
        </Dialog>
      )}
    </ExamGuard>
  )
}

function StrikeChip() {
  const { strikes, maxStrikes } = useExamGuard()
  if (!maxStrikes && !strikes) return null
  return (
    <span className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold tabular-nums sm:flex ${strikes ? 'bg-red-soft text-red' : 'bg-desk text-muted'}`}
      title="Integrity strikes: leaving fullscreen or the exam window">
      <ShieldIcon width={15} height={15} /> {strikes}{maxStrikes ? `/${maxStrikes}` : ''}
    </span>
  )
}

const LETTERS = ['A', 'B', 'C', 'D']

function AnswerArea({ q, answer, onChange }) {
  if (q.kind === 'mcq') {
    return (
      <div role="radiogroup" aria-label="Options: choose one" className="grid gap-2">
        {q.options.map((opt, i) => {
          const on = answer?.choice === i
          return (
            <button key={i} role="radio" aria-checked={on} onClick={() => onChange({ choice: i })}
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${on ? 'border-pen bg-pen-soft' : 'border-rule bg-sheet hover:border-faint'}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${on ? 'border-pen bg-pen text-sheet' : 'border-rule text-muted'}`}>{LETTERS[i]}</span>
              <span className="pt-0.5">{opt}</span>
            </button>
          )
        })}
        <p className="text-xs text-faint">Choose one answer. Keys 1–4 or A–D also select an option; you can change it until you submit.</p>
      </div>
    )
  }
  const rows = q.max >= 10 ? 16 : 10
  if (q.parts) {
    const parts = answer?.parts || {}
    return (
      <div className="space-y-5">
        {q.parts.map((p) => (
          <div key={p.id}>
            <p className="mb-2 leading-relaxed"><span className="font-bold">({p.label})</span> {p.text} <span className="text-sm text-muted">[{p.marksLabel}]</span></p>
            <AnswerEditor id={`ans-${q.key}-${p.id}`} label={`Answer to part ${p.label}`} rows={6}
              value={parts[p.id] || ''} onChange={(v) => onChange({ parts: { ...parts, [p.id]: v } })} />
          </div>
        ))}
      </div>
    )
  }
  return <AnswerEditor id={`ans-${q.key}`} label="Your answer" rows={rows} value={answer?.text || ''} onChange={(v) => onChange({ text: v })} />
}

function Palette({ paper, draft, current, stats, onGo }) {
  const counts = { answered: 0, flagged: 0, visited: 0, unvisited: 0 }
  paper.questions.forEach((q) => {
    const a = isAnswered(q, draft.answers[q.key])
    if (draft.flagged[q.key]) counts.flagged++
    if (a) counts.answered++
    else if (draft.visited[q.key]) counts.visited++
    else counts.unvisited++
  })
  return (
    <div className="rounded-xl border border-rule bg-sheet p-4">
      <p className="font-extrabold">Questions</p>
      {paper.groups.map((g) => {
        const st = stats.find((s) => s.id === g.id)
        return (
          <div key={g.id} className="mt-4">
            <p className="flex justify-between text-sm"><span className="font-bold">Group {g.id}</span><span className="tabular-nums text-muted">{st.answered} / {g.attempt}</span></p>
            <ol className="mt-2 grid grid-cols-5 gap-1.5">
              {paper.questions.map((q, i) => {
                if (q.group !== g.id) return null
                const answered = isAnswered(q, draft.answers[q.key])
                const flagged = draft.flagged[q.key]
                const visited = draft.visited[q.key]
                const state = answered ? 'answered' : visited ? 'not answered' : 'not visited'
                return (
                  <li key={q.key}>
                    <button onClick={() => onGo(i)} aria-current={i === current ? 'step' : undefined}
                      aria-label={`Question ${q.display}, ${state}${flagged ? ', flagged' : ''}`}
                      className={`relative h-9 w-full rounded-md border text-xs font-bold tabular-nums ${
                        answered ? 'border-green bg-green text-sheet'
                          : visited ? 'border-red/60 bg-red-soft text-red'
                            : 'border-rule bg-desk text-muted'} ${i === current ? 'ring-2 ring-pen ring-offset-2 ring-offset-sheet' : ''}`}>
                      {q.display}
                      {flagged && <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-sheet bg-gold" aria-hidden="true" />}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        )
      })}
      <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-muted">
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-green" /> Answered {counts.answered}</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-gold" /> Flagged {counts.flagged}</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm border border-red/60 bg-red-soft" /> Not answered {counts.visited}</li>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm border border-rule bg-desk" /> Not visited {counts.unvisited}</li>
      </ul>
    </div>
  )
}

function Dialog({ title, children, onClose }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/40 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className="pop-in w-full max-w-md rounded-2xl border border-rule bg-sheet p-6 shadow-[0_24px_60px_-20px_rgb(15_23_42/.45)]">
        <h2 className="text-xl font-extrabold">{title}</h2>
        {children}
      </div>
    </div>
  )
}
