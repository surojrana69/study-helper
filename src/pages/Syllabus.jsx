import { useEffect, useState } from 'react'
import { unitsOf } from '../lib/content'
import { TickIcon } from '../components/Icons'
import { Empty } from './Notes'
import { useGame } from '../lib/game'

const VIEWS = [['all', 'All topics'], ['left', 'Still to cover'], ['done', 'Covered']]

export default function Syllabus({ subject, route, checked, setChecked }) {
  const units = subject.syllabus.units || []
  const [view, setView] = useState('all')
  const [confirmReset, setConfirmReset] = useState(false)
  const focus = route.query.get('t')
  const { award, toast, state: game } = useGame()

  useEffect(() => {
    if (focus) setTimeout(() => document.getElementById(`topic-${focus}`)?.scrollIntoView({ block: 'center' }), 30)
  }, [focus])

  if (!units.length) {
    return <Empty title="No syllabus yet">Add <code>content/{subject.id}/syllabus.json</code> with a list of units and topics.</Empty>
  }

  const all = units.flatMap((u) => u.topics)
  const done = all.filter((t) => checked[t.id]).length
  const pct = Math.round((done / all.length) * 100)

  // Exam marks roughly follow teaching hours, so weight progress by hours too.
  const hoursOf = (u) => subject.units.find((x) => x.unit === u.unit)?.hours || 0
  const totalHours = units.reduce((s, u) => s + hoursOf(u), 0)
  const weighted = totalHours
    ? Math.round(units.reduce((s, u) => s + hoursOf(u) * (u.topics.filter((t) => checked[t.id]).length / u.topics.length), 0) / totalHours * 100)
    : null

  const XP_TOPIC = 5
  const rewardTopics = (ids) => {
    const fresh = ids.filter((id) => !game.once[`${subject.id}:topic:${id}`])
    fresh.forEach((id) => award({ key: `${subject.id}:topic:${id}`, xp: XP_TOPIC, quiet: true }))
    if (fresh.length) toast({ kind: 'xp', xp: fresh.length * XP_TOPIC, text: fresh.length === 1 ? `Topic ${fresh[0]} ticked` : `${fresh.length} topics ticked` })
  }
  const toggle = (id) => {
    if (!checked[id]) rewardTopics([id])
    setChecked((c) => ({ ...c, [id]: !c[id] }))
  }
  const setUnit = (u, value) => {
    if (value) rewardTopics(u.topics.filter((t) => !checked[t.id]).map((t) => t.id))
    setChecked((c) => ({ ...c, ...Object.fromEntries(u.topics.map((t) => [t.id, value])) }))
  }
  const questionCount = (unit) => subject.oldQuestions.questions.filter((q) => unitsOf(q).includes(unit)).length
  const noteFor = (unit) => subject.notes.find((n) => n.unit === unit)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Syllabus</h1>
      <p className="mt-2 text-lg text-muted">
        You have covered <strong className="text-ink">{done} of {all.length}</strong> topics.
        {weighted != null && <> Weighted by teaching hours, that is <strong className="text-ink">{weighted}%</strong> of the course.</>}
      </p>

      <div className="mt-6" aria-hidden="true">
        <div className="relative h-5 rounded-sm bg-desk dark:bg-rule/60">
          <div className="hl-anim absolute inset-y-0 left-0 rounded-[2px_8px_3px_6px] bg-marker" style={{ width: `${pct}%` }} />
          <span className="absolute inset-y-0 left-2 flex items-center text-sm font-bold tabular-nums">{pct}%</span>
        </div>
        <div className="mt-1.5 flex h-1.5 gap-px overflow-hidden rounded-sm">
          {units.map((u) => {
            const d = u.topics.filter((t) => checked[t.id]).length
            return (
              <div key={u.unit} className="relative bg-desk" style={{ flex: hoursOf(u) || 1 }} title={`Unit ${u.unit}: ${d}/${u.topics.length}`}>
                <div className="hl-anim h-full bg-pen/70" style={{ width: `${(d / u.topics.length) * 100}%` }} />
              </div>
            )
          })}
        </div>
        <p className="mt-1.5 text-xs text-faint">Lower bar: one segment per unit, sized by teaching hours.</p>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-rule pb-4">
        <div role="radiogroup" aria-label="Show" className="flex rounded-md border border-rule bg-sheet p-0.5 text-sm">
          {VIEWS.map(([id, label]) => (
            <button key={id} role="radio" aria-checked={view === id} onClick={() => setView(id)}
              className={`rounded px-3 py-1 ${view === id ? 'bg-pen text-sheet font-bold' : 'text-muted hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        <button onClick={() => { if (confirmReset) { setChecked({}); setConfirmReset(false) } else setConfirmReset(true) }}
          onBlur={() => setConfirmReset(false)}
          className={`ml-auto rounded-md px-3 py-1.5 text-sm ${confirmReset ? 'bg-red-soft font-bold text-red' : 'text-muted hover:text-ink'}`}>
          {confirmReset ? 'Click again to clear all ticks' : 'Reset progress'}
        </button>
      </div>

      <div className="divide-y divide-rule">
        {units.map((u) => {
          const meta = subject.units.find((x) => x.unit === u.unit)
          const d = u.topics.filter((t) => checked[t.id]).length
          const topics = u.topics.filter((t) => view === 'all' || (view === 'done') === !!checked[t.id])
          if (!topics.length) return null
          const note = noteFor(u.unit)
          const qn = questionCount(u.unit)
          const complete = d === u.topics.length
          return (
            <section key={u.unit} className="py-7" aria-labelledby={`unit-${u.unit}`}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 id={`unit-${u.unit}`} className="text-xl font-extrabold tracking-tight">
                  <span className="mr-2 tabular-nums text-faint">{u.unit}</span>{meta?.title || `Unit ${u.unit}`}
                </h2>
                <span className="text-sm text-muted">{meta?.hours ? `${meta.hours} hrs, ` : ''}{d}/{u.topics.length} covered</span>
                <button onClick={() => setUnit(u, !complete)} className="ml-auto text-sm text-pen hover:underline">
                  {complete ? 'Untick unit' : 'Tick whole unit'}
                </button>
              </div>
              <div className="mt-1 flex gap-4 text-sm">
                {note && <a href={`#/notes/${note.slug}`} className="text-muted underline decoration-rule underline-offset-2 hover:text-ink">Notes</a>}
                {qn > 0 && <a href={`#/questions?unit=${u.unit}`} className="text-muted underline decoration-rule underline-offset-2 hover:text-ink">{qn} past {qn === 1 ? 'question' : 'questions'}</a>}
                <a href={`#/quiz?unit=${u.unit}`} className="text-muted underline decoration-rule underline-offset-2 hover:text-ink">Quiz this unit</a>
              </div>
              <ul className="mt-4 space-y-1">
                {topics.map((t) => {
                  const on = !!checked[t.id]
                  return (
                    <li key={t.id} id={`topic-${t.id}`}>
                      <label className={`group flex cursor-pointer gap-3 rounded-md px-2 py-1.5 hover:bg-desk/70 ${focus === t.id ? 'ring-2 ring-pen/50' : ''}`}>
                        <input type="checkbox" checked={on} onChange={() => toggle(t.id)} className="peer sr-only" />
                        <span aria-hidden="true"
                          className={`mt-[3px] flex size-[18px] shrink-0 items-center justify-center rounded-[4px] border-[1.5px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-pen ${on ? 'border-pen bg-pen text-sheet' : 'border-faint bg-sheet text-transparent group-hover:border-muted'}`}>
                          <TickIcon width={13} height={13} />
                        </span>
                        <span className="w-9 shrink-0 tabular-nums text-faint">{t.id}</span>
                        <span className="leading-relaxed"><span className={`hl hl-anim ${on ? '' : 'hl-off'}`}>{t.title}</span></span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
