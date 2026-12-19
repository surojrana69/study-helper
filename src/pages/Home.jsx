import { useMemo, useState } from 'react'
import { useGame, lastDays } from '../lib/game'
import { unitsOf } from '../lib/content'
import Ring from '../components/Ring'
import Tally from '../components/Tally'
import BadgeIcon from '../components/BadgeIcon'
import { BoltIcon, BookIcon, CardsIcon, ExamIcon, FlameIcon, PuzzleIcon, ShieldIcon, TargetIcon, TickIcon, TimerIcon } from '../components/Icons'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Studying late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Home({ subject, checked, progress }) {
  const { state, level, streak, badgesFor, patch, examStats } = useGame()
  const sid = subject.id
  const goal = state.dailyGoal || 60
  const days = lastDays(state.log, 7)
  const todayXp = days[days.length - 1].xp
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  const badges = useMemo(() => badgesFor(subject), [badgesFor, subject])
  const earned = badges.filter((b) => b.earnedAt).length
  const [allBadges, setAllBadges] = useState(false)

  const finished = (u) => !!state.once[`${sid}:notes:${u}`]
  const unitNotes = subject.units.map((u) => ({ ...u, note: subject.notes.find((n) => n.unit === u.unit) }))
  const nextUnit = unitNotes.find((u) => u.note && !finished(u.unit))
  const last = state.last[sid]

  const examDate = state.examDate?.[sid]
  const daysLeft = examDate ? Math.ceil((new Date(`${examDate}T00:00:00`) - new Date(new Date().toDateString())) / 86400000) : null

  // Most-asked topics across papers
  const { topics = {}, questions = [] } = subject.oldQuestions
  const hot = useMemo(() => {
    const seen = {}
    for (const q of questions) for (const t of q.topics || []) (seen[t] ||= new Set()).add(q.paper)
    return Object.entries(seen).map(([t, s]) => ({ t, n: s.size })).sort((a, b) => b.n - a.n).slice(0, 6)
  }, [questions])

  const startFocus = () => window.dispatchEvent(new CustomEvent('focus:start'))

  return (
    <div className="mx-auto max-w-6xl">
      {/* greeting + today's goal */}
      <section className="rise flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="text-[2.1rem] font-extrabold leading-[1.1] tracking-tight sm:text-[2.6rem]">{greeting()}.</h1>
          <p className="mt-2 text-lg leading-relaxed text-muted">
            {streak.count
              ? streak.todayDone
                ? <>You are on a <strong className="text-ink">{streak.count}-day streak</strong>. Nice work today.</>
                : <>You are on a <strong className="text-ink">{streak.count}-day streak</strong>. Earn any XP today to make it {streak.count + 1}.</>
              : <>Earn some XP today to start a streak. Ten focused minutes is enough.</>}
          </p>
          <ExamCountdown daysLeft={daysLeft} examDate={examDate} onSet={(d) => patch({ examDate: { ...state.examDate, [sid]: d } })} />
        </div>
        <div className="flex w-full items-center gap-4 rounded-2xl border border-rule bg-sheet px-5 py-4 sm:w-auto">
          <Ring value={todayXp / goal} size={76} stroke={8} color={todayXp >= goal ? 'var(--color-green)' : 'var(--color-pen)'} label="Today's goal">
            {todayXp >= goal ? <TickIcon className="text-green" width={26} height={26} /> : <span className="text-lg font-extrabold tabular-nums">{todayXp}</span>}
          </Ring>
          <div>
            <p className="font-bold">Today's goal</p>
            <p className="text-sm text-muted">{todayXp >= goal ? `Done: ${todayXp} XP earned` : `${todayXp} of ${goal} XP`}</p>
            <label className="mt-1 flex items-center gap-1.5 text-xs text-faint">
              Goal
              <select value={goal} onChange={(e) => patch({ dailyGoal: Number(e.target.value) })} className="rounded border border-rule bg-paper px-1 py-0.5 text-xs text-ink">
                {[30, 60, 100, 150, 250].map((g) => <option key={g} value={g}>{g} XP</option>)}
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* continue + streak */}
      <section className="mt-8 grid gap-4 lg:grid-cols-3">
        <ContinueCard subject={subject} last={last} nextUnit={nextUnit} />

        <div className="rounded-2xl border border-rule bg-sheet p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted">Study streak</p>
              <p className="mt-1 flex items-center gap-2 text-4xl font-extrabold tabular-nums">
                <FlameIcon width={30} height={30} className={streak.count ? 'text-flame' : 'text-faint'} />
                {streak.count} <span className="text-base font-bold text-muted">{streak.count === 1 ? 'day' : 'days'}</span>
              </p>
            </div>
            <p className="text-right text-xs text-faint">Best<br /><span className="text-sm font-bold text-muted">{streak.best} days</span></p>
          </div>
          <ol className="mt-5 grid grid-cols-7 gap-1.5" aria-label="Last seven days">
            {days.map((d) => (
              <li key={d.key} className="flex flex-col items-center gap-1.5" title={`${d.key}: ${d.xp} XP`}>
                <span className={`grid size-8 place-items-center rounded-full text-xs font-bold ${d.xp ? 'bg-flame text-white' : d.isToday ? 'border-2 border-dashed border-flame/60 text-flame' : 'bg-desk text-faint'}`}>
                  {d.xp ? <TickIcon width={14} height={14} /> : ''}
                </span>
                <span className={`text-[11px] ${d.isToday ? 'font-bold text-ink' : 'text-faint'}`}>{d.label}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted">
            {streak.todayDone ? 'Today is in the bag. Come back tomorrow to grow the streak.' : 'Today is still open. Any XP keeps the streak alive.'}
          </p>
        </div>
      </section>

      {/* level + syllabus */}
      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-rule bg-sheet p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted">Level</p>
            <p className="text-sm tabular-nums text-muted">{state.xp} XP total</p>
          </div>
          <p className="mt-1 text-2xl font-extrabold">{level.level}. {level.title}</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-desk">
            <div className="h-full rounded-full bg-gold transition-[width] duration-700" style={{ width: `${level.progress * 100}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">{level.next - state.xp} XP to level {level.level + 1}. Ticking a topic is +5, finishing a unit +50, a focus session +25.</p>
        </div>

        <a href="#/syllabus" className="group rounded-2xl border border-rule bg-sheet p-5 transition-colors hover:border-faint">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-muted">Syllabus covered</p>
            <p className="text-sm tabular-nums text-muted">{progress.done} of {progress.total} topics</p>
          </div>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{pct}%</p>
          <div className="mt-4 flex h-3 gap-[3px]" aria-hidden="true">
            {subject.syllabus.units.map((u) => {
              const d = u.topics.filter((t) => checked[t.id]).length
              const hours = subject.units.find((x) => x.unit === u.unit)?.hours || 1
              return (
                <div key={u.unit} className="overflow-hidden rounded-[3px] bg-desk" style={{ flex: hours }} title={`Unit ${u.unit}: ${d}/${u.topics.length}`}>
                  <div className="h-full bg-pen transition-[width] duration-700" style={{ width: `${(d / u.topics.length) * 100}%` }} />
                </div>
              )
            })}
          </div>
          <p className="mt-2 text-sm text-muted group-hover:text-ink">One segment per unit, sized by teaching hours. Open the tracker to tick topics.</p>
        </a>
      </section>

      {/* exam mode */}
      <ExamCard subject={subject} stats={examStats} daysLeft={daysLeft} />

      {/* quick start */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Quick start</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Quick href={nextUnit ? `#/notes/${nextUnit.note.slug}` : '#/notes'} icon={BookIcon} title="Read notes" sub={nextUnit ? `Unit ${nextUnit.unit}` : 'All units'} />
          <Quick href="#/arcade/rapid" icon={BoltIcon} title="Rapid Fire" sub="60 seconds" accent />
          <Quick href="#/arcade/flashcards" icon={CardsIcon} title="Flashcards" sub="Flip and recall" />
          <Quick href="#/arcade/matcher" icon={PuzzleIcon} title="Term Matcher" sub="Beat your time" />
          <Quick href="#/quiz" icon={TargetIcon} title="Quiz" sub={`${subject.quiz.length} questions`} />
          <Quick onClick={startFocus} icon={TimerIcon} title="Focus 25" sub="+25 XP when done" />
        </div>
      </section>

      {/* units */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight">Your units</h2>
          <p className="text-sm text-muted">{subject.units.filter((u) => finished(u.unit)).length} of {subject.units.length} finished</p>
        </div>
        <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {unitNotes.map((u) => {
            const topics = subject.syllabus.units.find((x) => x.unit === u.unit)?.topics || []
            const d = topics.filter((t) => checked[t.id]).length
            const qn = questions.filter((q) => unitsOf(q).includes(u.unit)).length
            const done = finished(u.unit)
            return (
              <li key={u.unit}>
                <a href={u.note ? `#/notes/${u.note.slug}` : '#/notes'}
                  className={`group flex h-full flex-col rounded-xl border p-3 sm:p-4 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-faint ${done ? 'border-green/40 bg-green-soft/60' : 'border-rule bg-sheet'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-2xl font-extrabold tabular-nums leading-none text-faint group-hover:text-pen sm:text-3xl">{u.unit}</span>
                    {done && <span className="flex items-center gap-1 rounded-full bg-green px-2 py-0.5 text-xs font-bold text-sheet"><TickIcon width={12} height={12} /><span className="hidden sm:inline">Done</span></span>}
                  </div>
                  <p className="mt-3 font-bold leading-snug">{u.title}</p>
                  <p className="mt-auto pt-3 text-xs text-muted">{d}/{topics.length} topics<span className="hidden sm:inline">, {u.hours} hrs, {qn} past Qs</span></p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-desk">
                    <div className="h-full rounded-full bg-pen" style={{ width: `${topics.length ? (d / topics.length) * 100 : 0}%` }} />
                  </div>
                </a>
              </li>
            )
          })}
        </ol>
      </section>

      {/* badges + hot topics */}
      <section className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold tracking-tight">Badges</h2>
            <p className="text-sm text-muted">{earned} of {badges.length} earned</p>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[...badges].sort((a, b) => (!!b.earnedAt - !!a.earnedAt) || b.progress - a.progress).slice(0, allBadges ? undefined : 6).map((b) => (
              <li key={b.id} className={`flex gap-3 rounded-xl p-3 ${b.earnedAt ? 'bg-sheet' : ''}`} title={b.description}>
                <BadgeIcon icon={b.icon} earned={!!b.earnedAt} progress={b.progress} size={46} />
                <div className="min-w-0">
                  <p className={`text-sm font-bold leading-tight ${b.earnedAt ? '' : 'text-muted'}`}>{b.title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-faint">{b.earnedAt ? `Earned ${new Date(b.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : b.description}</p>
                </div>
              </li>
            ))}
          </ul>
          {badges.length > 6 && (
            <button onClick={() => setAllBadges((v) => !v)} className="mt-3 text-sm font-bold text-pen hover:underline">
              {allBadges ? 'Show fewer' : `Show all ${badges.length} badges`}
            </button>
          )}
        </div>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Most asked in exams</h2>
          <ol className="mt-4 divide-y divide-rule rounded-xl border border-rule bg-sheet">
            {hot.map(({ t, n }) => (
              <li key={t} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="font-bold leading-snug">{topics[t] || t}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-muted"><Tally count={n} /> {n}/{subject.oldQuestions.papers.length}</span>
              </li>
            ))}
          </ol>
          <a href="#/questions" className="mt-3 inline-block text-sm font-bold text-pen hover:underline">Open the question bank</a>
        </div>
      </section>
    </div>
  )
}

function ContinueCard({ subject, last, nextUnit }) {
  const target = last
    ? { href: last.href, unit: last.unit, title: last.title, line: last.section ? `You were reading “${last.section}”.` : 'Pick up where you stopped.', cta: 'Resume reading' }
    : nextUnit
      ? { href: `#/notes/${nextUnit.note.slug}`, unit: nextUnit.unit, title: nextUnit.title, line: 'A good place to begin. Read it through, then mark it finished for +50 XP.', cta: 'Start reading' }
      : null
  if (!target) return <div className="rounded-2xl border border-rule bg-sheet p-6 lg:col-span-2">Add notes to get started.</div>
  return (
    <a href={target.href}
      className="group relative overflow-hidden rounded-2xl bg-pen p-6 text-sheet shadow-[0_14px_34px_-18px_var(--color-pen)] transition-transform hover:-translate-y-0.5 sm:p-7 lg:col-span-2 dark:text-[#0f1623]">
      <svg className="pointer-events-none absolute -right-6 -top-6 hidden h-52 w-52 opacity-[.14] sm:block" viewBox="0 0 200 200" aria-hidden="true">
        {/* packets travelling between two hosts */}
        <circle cx="40" cy="100" r="18" fill="none" stroke="currentColor" strokeWidth="6" />
        <circle cx="160" cy="100" r="18" fill="none" stroke="currentColor" strokeWidth="6" />
        <path d="M60 85h80M140 115H60" stroke="currentColor" strokeWidth="5" strokeDasharray="12 10" />
      </svg>
      <p className="text-sm font-bold opacity-80">{last ? 'Continue where you left off' : 'Start here'}</p>
      <p className="mt-3 flex items-baseline gap-3">
        {target.unit ? <span className="text-5xl font-extrabold tabular-nums leading-none opacity-50">{target.unit}</span> : null}
        <span className="text-[1.7rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">{target.title}</span>
      </p>
      <p className="mt-3 max-w-lg leading-relaxed opacity-90">{target.line}</p>
      <span className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 font-extrabold text-[#1b2330] transition-transform group-hover:translate-x-0.5">
        {target.cta}
      </span>
      {last && nextUnit && last.unit !== nextUnit.unit && (
        <p className="mt-4 text-sm opacity-80">Next unfinished unit: {nextUnit.unit}. {nextUnit.title}</p>
      )}
    </a>
  )
}

function ExamCard({ subject, stats, daysLeft }) {
  const e = subject.exam || {}
  const minutes = e.durationMinutes || 180
  return (
    <section className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border-2 border-ink/80 bg-sheet p-5 sm:flex-nowrap">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink text-paper"><ExamIcon width={24} height={24} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-extrabold leading-tight">TU mock exam</p>
        <p className="mt-0.5 text-sm text-muted">
          {minutes / 60} hours · {e.fullMarks || 60} marks · Groups {(e.groups || []).map((g) => g.id).join(', ') || 'A, B, C'} · fullscreen, study aids locked
          {daysLeft > 0 && daysLeft <= 30 ? ` · ${daysLeft} days to the real one` : ''}
        </p>
        {stats?.graded > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <ShieldIcon width={13} height={13} /> {stats.graded} graded, best {Math.round(stats.bestPercent)}%{stats.verifiedPasses ? `, ${stats.verifiedPasses} passed` : ''}
          </p>
        )}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <a href="#/exam" className="flex-1 rounded-lg border border-rule px-4 py-2.5 text-center font-bold hover:border-faint sm:flex-none">Options</a>
        <a href="#/exam?start=mock" className="flex-1 rounded-lg bg-pen px-4 py-2.5 text-center font-extrabold text-sheet hover:opacity-90 sm:flex-none">Start mock exam</a>
      </div>
    </section>
  )
}

function Quick({ href, onClick, icon: Icon, title, sub, accent }) {
  const cls = `group flex flex-col gap-3 rounded-xl border p-4 text-left transition-[border-color,transform] hover:-translate-y-0.5 ${accent ? 'border-gold bg-gold/25 hover:border-ink/30' : 'border-rule bg-sheet hover:border-faint'}`
  const body = (
    <>
      <span className={`grid size-10 place-items-center rounded-lg ${accent ? 'bg-gold text-[#1b2330]' : 'bg-pen-soft text-pen'}`}><Icon width={20} height={20} /></span>
      <span><span className="block font-bold">{title}</span><span className="block text-sm text-muted">{sub}</span></span>
    </>
  )
  return href ? <a href={href} className={cls}>{body}</a> : <button onClick={onClick} className={cls}>{body}</button>
}

function ExamCountdown({ daysLeft, examDate, onSet }) {
  const [editing, setEditing] = useState(false)
  if (editing || !examDate) {
    return (
      <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        {examDate ? 'Exam date' : 'Add your exam date for a countdown:'}
        <input type="date" defaultValue={examDate || ''} onChange={(e) => { if (e.target.value) { onSet(e.target.value); setEditing(false) } }}
          className="rounded-md border border-rule bg-sheet px-2 py-1 text-ink" />
      </label>
    )
  }
  return (
    <p className="mt-3 text-sm text-muted">
      {daysLeft > 0 ? <><strong className="text-ink">{daysLeft} days</strong> until your exam on {new Date(`${examDate}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}.</>
        : daysLeft === 0 ? <strong className="text-ink">Exam day. You've got this.</strong> : 'Your exam date has passed.'}
      {' '}<button onClick={() => setEditing(true)} className="text-pen hover:underline">Change</button>
    </p>
  )
}
