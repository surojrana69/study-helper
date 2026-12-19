import { useEffect, useMemo, useState } from 'react'
import { subjects, unitTitle } from '../lib/content'
import { buildPaper, examPattern, newAttemptId } from '../lib/examEngine'
import { appendLog, setActiveExam, startedHere, useActiveExam } from '../lib/examSession'
import { enterFullscreen, fullscreenSupported, isFullscreen } from '../lib/examIntegrity'
import { readAttempt, verifyLedger } from '../lib/examReceipt'
import { go } from '../lib/router'
import ExamRunner from '../components/exam/ExamRunner'
import ExamReview from '../components/exam/ExamReview'
import { ClockIcon, ExamIcon, PaperIcon, PenIcon, ShieldIcon } from '../components/Icons'

/*
  #/exam                 setup, integrity disclosure and history
  #/exam?start=mock      the same, with the TU Standard Mock disclosure open (Home's quick start)
  #/exam/review?id=…     review, self-grading and receipt of one attempt
  While an attempt is running every route shows the runner (App keeps the hash on #/exam).
*/
export default function Exam({ subject, route }) {
  const active = useActiveExam()
  if (active?.status === 'running') {
    return <ExamRunner key={active.id} session={active} />
  }
  if (route.param === 'review') {
    const id = route.query.get('id')
    const attemptSubject = subjects.find((s) => s.id === (id && readAttempt(id)?.subjectId)) || subject
    return <ExamReview key={id} subject={attemptSubject} attemptId={id} />
  }
  return <ExamHome subject={subject} route={route} />
}

function ExamHome({ subject, route }) {
  const pattern = useMemo(() => examPattern(subject), [subject])
  const papers = useMemo(() => [...subject.oldQuestions.papers].sort((a, b) => (b.order ?? 0) - (a.order ?? 0)), [subject])
  const [kind, setKind] = useState('mock')
  const [setId, setSetId] = useState(subject.modelSets[0]?.id || '')
  const [paperId, setPaperId] = useState(papers[0]?.id || '')
  const [units, setUnits] = useState([])
  const [withObjective, setWithObjective] = useState(true)
  const [disclose, setDisclose] = useState(route.query.get('start') === 'mock')
  const [history, setHistory] = useState(null)

  useEffect(() => {
    verifyLedger().then(({ entries }) => {
      const latest = new Map()
      for (const e of entries) if (e.subjectId === subject.id) latest.set(e.attemptId, e)
      setHistory([...latest.values()].reverse())
    })
  }, [subject.id])

  const opts = { kind, sourceId: kind === 'model' ? setId : kind === 'paper' ? paperId : null, units: kind === 'mock' ? units : [], includeObjective: withObjective }
  // a preview paper shows structure only — the real one gets a fresh seed when the exam starts
  const preview = useMemo(() => {
    try { return buildPaper(subject, { ...opts, seed: 'preview' }) } catch { return null }
  }, [subject, kind, setId, paperId, units, withObjective]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    const id = newAttemptId()
    const paper = buildPaper(subject, { ...opts, seed: id })
    window.dispatchEvent(new CustomEvent('focus:pause'))
    if (pattern.integrity.fullscreen && fullscreenSupported()) await enterFullscreen()
    const startedAt = Date.now()
    startedHere.add(id)
    appendLog(id, { type: 'started', at: startedAt, strike: false, detail: { fullscreen: isFullscreen(), kind: paper.kind, seed: paper.seed } })
    setActiveExam({
      id, subjectId: subject.id, paper, status: 'running',
      startedAt, endsAt: startedAt + paper.durationMinutes * 60_000,
      warnings: pattern.warningsAtMinutes, config: pattern.integrity,
    })
    go('#/exam')
    window.scrollTo({ top: 0 })
  }

  const allUnits = subject.units.map((u) => u.unit)
  const toggleUnit = (u) => setUnits((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]))

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm font-bold text-muted">{subject.university || 'Tribhuvan University'} · {subject.program || 'BCA'} · {subject.code}</p>
      <h1 className="mt-1 text-[2.4rem] font-extrabold leading-tight tracking-tight">Exam mode</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">Sit a timed paper under exam conditions: fullscreen, no notes, no search. Then mark it against the model answers.</p>

      <section className="mt-6 flex flex-wrap gap-2 text-sm">
        <Fact icon={ClockIcon}>{pattern.durationMinutes / 60 >= 1 ? `${pattern.durationMinutes / 60} hours` : `${pattern.durationMinutes} min`}</Fact>
        <Fact icon={PaperIcon}>Full marks {pattern.fullMarks}, pass {pattern.passMarks}</Fact>
        {pattern.groups.map((g) => <Fact key={g.id}>Group {g.id}: {g.pattern || `${g.attempt} × ${g.marks}`}</Fact>)}
      </section>

      <fieldset className="mt-8">
        <legend className="text-xl font-extrabold tracking-tight">Choose a paper</legend>
        <div role="radiogroup" aria-label="Paper type" className="mt-4 grid gap-3 md:grid-cols-3">
          <ModeCard on={kind === 'mock'} onClick={() => setKind('mock')} icon={ExamIcon} title="TU Standard Mock" badge="Recommended"
            text="A new paper every time, built from past papers, model sets and the quiz bank, spread across all units." />
          <ModeCard on={kind === 'model'} onClick={() => setKind('model')} icon={PenIcon} title="Model set" disabled={!subject.modelSets.length}
            text={subject.modelSets.length ? 'One of the bundled model sets, with sample answers for every written question.' : 'No model sets in this subject yet.'} />
          <ModeCard on={kind === 'paper'} onClick={() => setKind('paper')} icon={PaperIcon} title="Past paper" disabled={!papers.length}
            text={papers.length ? 'A real past paper, question for question, in the original order.' : 'No past papers in this subject yet.'} />
        </div>
      </fieldset>

      <div className="mt-5 rounded-2xl border border-rule bg-sheet p-5">
        {kind === 'mock' && (
          <>
            <p className="font-bold">Units to cover</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip on={!units.length} onClick={() => setUnits([])}>All units</Chip>
              {allUnits.map((u) => <Chip key={u} on={units.includes(u)} onClick={() => toggleUnit(u)} title={unitTitle(subject, u)}>{u}. {unitTitle(subject, u)}</Chip>)}
            </div>
          </>
        )}
        {kind === 'model' && (
          <label className="flex flex-wrap items-center gap-2"><span className="font-bold">Set</span>
            <select value={setId} onChange={(e) => setSetId(e.target.value)} className="rounded-md border border-rule bg-paper px-2 py-1.5">
              {subject.modelSets.map((s) => <option key={s.id} value={s.id}>{s.title}{s.time ? ` (${s.time})` : ''}</option>)}
            </select>
          </label>
        )}
        {kind === 'paper' && (
          <label className="flex flex-wrap items-center gap-2"><span className="font-bold">Paper</span>
            <select value={paperId} onChange={(e) => setPaperId(e.target.value)} className="rounded-md border border-rule bg-paper px-2 py-1.5">
              {papers.map((p) => <option key={p.id} value={p.id}>{p.label}{p.note ? ` (${p.note})` : ''}</option>)}
            </select>
          </label>
        )}
        {kind !== 'mock' && pattern.groups.some((g) => g.type === 'objective') && (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withObjective} onChange={(e) => setWithObjective(e.target.checked)} className="accent-[var(--color-pen)]" />
            Add Group A objective questions from the quiz bank (the bundled papers list Groups B and C only)
          </label>
        )}

        {preview && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b-2 border-ink text-left"><th className="py-1.5 pr-3">Group</th><th className="py-1.5 pr-3">Rule</th><th className="py-1.5 pr-3">Questions</th><th className="py-1.5 text-right">Marks</th></tr></thead>
              <tbody>
                {preview.groups.map((g) => (
                  <tr key={g.id} className="border-b border-rule">
                    <td className="py-1.5 pr-3 font-bold">{g.id} <span className="font-normal text-muted">{g.title}</span></td>
                    <td className="py-1.5 pr-3">{g.rule}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{g.count}</td>
                    <td className="py-1.5 text-right tabular-nums">{g.max}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={3} className="pt-2 text-muted">{preview.durationMinutes} minutes · pass {preview.passMarks}</td><td className="pt-2 text-right font-extrabold tabular-nums">{preview.fullMarks}</td></tr></tfoot>
            </table>
          </div>
        )}

        <button onClick={() => setDisclose(true)} disabled={!preview}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-pen px-5 py-2.5 font-extrabold text-sheet hover:opacity-90 disabled:opacity-40">
          <ExamIcon width={18} height={18} /> Start exam
        </button>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Your attempts</h2>
        {history == null ? <p className="mt-3 text-sm text-muted">Checking receipts…</p>
          : !history.length ? <p className="mt-3 text-sm text-muted">No attempts yet. Your first finished paper shows up here with its signed receipt.</p>
            : (
              <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-sheet">
                {history.map((e) => <HistoryRow key={e.attemptId} e={e} />)}
              </ul>
            )}
      </section>

      {disclose && <Disclosure pattern={pattern} preview={preview} onCancel={() => setDisclose(false)} onStart={start} />}
    </div>
  )
}

function HistoryRow({ e }) {
  const s = e.summary || {}
  const ok = e.status === 'verified' || e.status === 'unsigned'
  const what = e.stage === 'graded' ? `${s.total} / ${s.fullMarks}${s.passed ? ' · pass' : ''}`
    : e.stage === 'submitted' ? 'Submitted · needs grading' : 'Aborted'
  return (
    <li>
      <a href={e.stage === 'aborted' ? undefined : `#/exam/review?id=${encodeURIComponent(e.attemptId)}`}
        className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 ${e.stage === 'aborted' ? '' : 'hover:bg-desk/60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{s.title || 'Exam'}</span>
          <span className="block text-xs text-muted">{new Date(e.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}{s.strikes ? ` · ${s.strikes} strike${s.strikes === 1 ? '' : 's'}` : ''}</span>
        </span>
        <span className={`text-sm font-bold tabular-nums ${e.stage === 'submitted' ? 'text-pen' : ''}`}>{what}</span>
        <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${ok ? 'bg-green-soft text-green' : e.status === 'other-key' ? 'bg-desk text-muted' : 'bg-red-soft text-red'}`}
          title={e.problems?.join(', ') || ''}>
          <ShieldIcon width={12} height={12} /> {ok ? 'Verified' : e.status === 'other-key' ? 'Other device' : e.status === 'missing' ? 'Missing' : 'Tampered'}
        </span>
      </a>
    </li>
  )
}

function Disclosure({ pattern, preview, onCancel, onStart }) {
  const [agree, setAgree] = useState(false)
  const [starting, setStarting] = useState(false)
  const i = pattern.integrity
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCancel])
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-ink/40 p-4" onMouseDown={onCancel}>
      <div role="dialog" aria-modal="true" aria-labelledby="disclosure-title" onMouseDown={(e) => e.stopPropagation()}
        className="pop-in my-8 w-full max-w-lg rounded-2xl border border-rule bg-sheet p-6 shadow-[0_24px_60px_-20px_rgb(15_23_42/.45)]">
        <p className="flex items-center gap-2 text-sm font-bold text-muted"><ShieldIcon width={16} height={16} /> Before you start</p>
        <h2 id="disclosure-title" className="mt-1 text-2xl font-extrabold">{preview?.title}</h2>
        <p className="mt-1 text-sm text-muted">{preview?.durationMinutes} minutes · {preview?.fullMarks} marks · the clock starts when you press Start.</p>

        <ul className="mt-4 space-y-2 text-[15px] leading-snug">
          {i.fullscreen && <li>• The exam opens in <strong>fullscreen</strong>. Leaving it hides the questions; you have {i.graceSeconds ?? 15} seconds to return before another strike.</li>}
          <li>• Switching tabs or windows is logged as a <strong>strike</strong>.{i.maxStrikes ? ` At ${i.maxStrikes} strikes the paper is submitted automatically.` : ''}</li>
          {i.blockClipboard && <li>• Copy, paste, right-click and drag-and-drop are turned off. {i.blockShortcuts ? 'DevTools and print shortcuts are blocked where the browser allows.' : ''}</li>}
          <li>• Notes, syllabus, old questions, quiz, arcade, search and the focus timer are <strong>locked</strong> until you submit or abort.</li>
          {i.singleSession && <li>• The attempt works in one tab at a time.</li>}
          <li>• Answers save as you type. A reload resumes the same attempt; the clock keeps running.</li>
          <li>• Warnings at {pattern.warningsAtMinutes.join(', ')} minutes left; the paper submits itself at zero. Aborting records an incomplete attempt.</li>
        </ul>

        <div className="mt-4 rounded-xl bg-desk px-4 py-3 text-sm leading-relaxed">
          <p className="font-bold">How strict is this?</p>
          <p className="mt-1 text-muted">These checks run in your browser. They discourage casual cheating and keep an honest log, but a browser cannot see a phone or a second computer, and anyone determined can get around them. Real proctoring needs an exam server (server-side timer, device lock, Safe Exam Browser or webcam). Your result is stored with a signed receipt so hand-edited scores are detected.</p>
        </div>

        <label className="mt-4 flex items-start gap-2 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 accent-[var(--color-pen)]" />
          I understand the rules and want to start now.
        </label>
        <div className="mt-5 flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-lg border border-rule py-2.5 font-bold">Not yet</button>
          <button disabled={!agree || starting} onClick={async () => { setStarting(true); await onStart() }}
            className="flex-1 rounded-lg bg-pen py-2.5 font-extrabold text-sheet hover:opacity-90 disabled:opacity-40">
            {i.fullscreen && fullscreenSupported() ? 'Start in fullscreen' : 'Start exam'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Fact({ icon: Icon, children }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-sheet px-3 py-1">{Icon && <Icon width={15} height={15} className="text-muted" />}{children}</span>
}

function ModeCard({ on, onClick, icon: Icon, title, text, badge, disabled }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} disabled={disabled}
      className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors disabled:opacity-40 ${on ? 'border-pen bg-pen-soft' : 'border-rule bg-sheet hover:border-faint'}`}>
      <span className="flex items-center justify-between">
        <span className={`grid size-9 place-items-center rounded-lg ${on ? 'bg-pen text-sheet' : 'bg-desk text-muted'}`}><Icon width={18} height={18} /></span>
        {badge && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-[#1b2330]">{badge}</span>}
      </span>
      <span className="font-extrabold">{title}</span>
      <span className="text-sm leading-snug text-muted">{text}</span>
    </button>
  )
}

function Chip({ on, onClick, children, title }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} title={title}
      className={`rounded-full border px-3 py-1 text-sm ${on ? 'border-pen bg-pen-soft font-bold text-pen' : 'border-rule text-muted hover:border-faint hover:text-ink'}`}>{children}</button>
  )
}
