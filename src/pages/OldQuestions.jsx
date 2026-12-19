import { useEffect, useMemo, useState } from 'react'
import { unitTitle, unitsOf } from '../lib/content'
import { useStored } from '../lib/store'
import Tally from '../components/Tally'
import Highlight from '../components/Highlight'
import Markdown from '../components/Markdown'
import { ChevronIcon, SearchIcon, TickIcon } from '../components/Icons'
import { Empty } from './Notes'
import { useGame } from '../lib/game'

export default function OldQuestions({ subject, route }) {
  const { papers, topics = {}, questions } = subject.oldQuestions
  const [text, setText] = useState('')
  const [unit, setUnit] = useState(route.query.get('unit') || 'all')
  const [paperSel, setPaperSel] = useState([])
  const [group, setGroup] = useState('all')
  const [view, setView] = useState('list')
  const [sort, setSort] = useState('freq')
  const [hideDone, setHideDone] = useState(false)
  const [practised, setPractised] = useStored(`sh:${subject.id}:practised`, {})
  const focus = route.query.get('q')
  const { award } = useGame()

  useEffect(() => { const u = route.query.get('unit'); if (u) setUnit(u) }, [route])
  useEffect(() => {
    if (focus) setTimeout(() => document.getElementById(`q-${focus}`)?.scrollIntoView({ block: 'center' }), 30)
  }, [focus])

  const paperById = useMemo(() => Object.fromEntries(papers.map((p) => [p.id, p])), [papers])

  // How many different papers has each topic appeared in?
  const topicFreq = useMemo(() => {
    const seen = {}
    for (const q of questions) for (const t of q.topics || []) (seen[t] ||= new Set()).add(q.paper)
    return Object.fromEntries(Object.entries(seen).map(([t, s]) => [t, s.size]))
  }, [questions])
  const freqOf = (q) => Math.max(1, ...(q.topics || []).map((t) => topicFreq[t] || 1))

  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const filtered = questions.filter((q) => {
    if (unit === 'none' ? unitsOf(q).length : unit !== 'all' && !unitsOf(q).includes(Number(unit))) return false
    if (paperSel.length && !paperSel.includes(q.paper)) return false
    if (group !== 'all' && q.group !== group) return false
    if (hideDone && practised[q.id]) return false
    if (words.length) {
      const hay = `${q.text} ${(q.topics || []).map((t) => topics[t] || t).join(' ')}`.toLowerCase()
      if (!words.every((w) => hay.includes(w))) return false
    }
    return true
  })

  const order = (p) => paperById[p]?.order ?? 0
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'freq') return freqOf(b) - freqOf(a) || order(b.paper) - order(a.paper)
    if (sort === 'unit') return (unitsOf(a)[0] ?? 99) - (unitsOf(b)[0] ?? 99) || order(b.paper) - order(a.paper)
    return order(b.paper) - order(a.paper) || a.id.localeCompare(b.id, undefined, { numeric: true })
  })

  const byTopic = useMemo(() => {
    const map = {}
    for (const q of filtered) for (const t of q.topics || ['other']) (map[t] ||= []).push(q)
    return Object.entries(map)
      .map(([t, qs]) => ({ topic: t, label: topics[t] || t, qs, papers: new Set(qs.map((q) => q.paper)).size, freq: topicFreq[t] || 0 }))
      .sort((a, b) => b.freq - a.freq || a.label.localeCompare(b.label))
  }, [filtered, topics, topicFreq])

  if (!questions.length) {
    return <Empty title="No past questions yet">Add papers and questions to <code>content/{subject.id}/old-questions.json</code>.</Empty>
  }

  const togglePaper = (id) => setPaperSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const doneCount = questions.filter((q) => practised[q.id]).length
  const clear = () => { setText(''); setUnit('all'); setPaperSel([]); setGroup('all'); setHideDone(false) }
  const filtersOn = text || unit !== 'all' || paperSel.length || group !== 'all' || hideDone

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Old questions</h1>
      <p className="mt-2 text-lg text-muted">
        {questions.length} questions from {papers.length} papers. You have practised {doneCount}.
        Tally marks count how many papers a topic has appeared in.
      </p>

      {/* filters */}
      <div className="mt-7 space-y-3 rounded-md border border-rule bg-sheet p-4">
        <div className="flex flex-wrap gap-2">
          <label className="relative min-w-56 flex-1">
            <span className="sr-only">Search questions</span>
            <SearchIcon width={15} height={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search question text"
              className="h-9 w-full rounded-md border border-rule bg-paper pl-8 pr-2 text-sm placeholder:text-faint" />
          </label>
          <Select label="Unit" value={unit} onChange={setUnit}
            options={[['all', 'All units'], ...subject.units.map((u) => [String(u.unit), `${u.unit}. ${u.title}`]), ['none', 'Outside syllabus']]} />
          <Select label="Group" value={group} onChange={setGroup} options={[['all', 'Both groups'], ['B', 'Group B (short)'], ['C', 'Group C (long)']]} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted">Papers</span>
          {papers.map((p) => {
            const on = paperSel.includes(p.id)
            return (
              <button key={p.id} onClick={() => togglePaper(p.id)} aria-pressed={on} title={p.note || undefined}
                className={`rounded-full border px-3 py-0.5 text-sm ${on ? 'border-pen bg-pen text-sheet' : 'border-rule text-muted hover:border-faint hover:text-ink'}`}>
                {p.label}
              </button>
            )
          })}
          <label className="ml-auto flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="accent-[var(--color-pen)]" />
            Hide practised
          </label>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
        <div role="radiogroup" aria-label="View" className="flex rounded-md border border-rule bg-sheet p-0.5">
          {[['list', 'Question list'], ['topic', 'By topic']].map(([id, label]) => (
            <button key={id} role="radio" aria-checked={view === id} onClick={() => setView(id)}
              className={`rounded px-3 py-1 ${view === id ? 'bg-pen font-bold text-sheet' : 'text-muted hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        {view === 'list' && (
          <Select label="Sort" value={sort} onChange={setSort} options={[['freq', 'Most asked first'], ['year', 'Newest paper first'], ['unit', 'By unit']]} />
        )}
        <span className="text-muted">{filtered.length} shown</span>
        {filtersOn ? <button onClick={clear} className="text-pen hover:underline">Clear filters</button> : null}
      </div>

      {!filtered.length && <p className="mt-10 text-muted">No question matches these filters. <button onClick={clear} className="text-pen hover:underline">Clear filters</button></p>}

      {view === 'list' ? (
        <ol className="mt-4 divide-y divide-rule border-y border-rule">
          {sorted.map((q) => (
            <QuestionRow key={q.id} q={q} paper={paperById[q.paper]} subject={subject} topics={topics} topicFreq={topicFreq}
              query={text} done={!!practised[q.id]} focused={focus === q.id}
              onDone={() => {
                if (!practised[q.id]) award({ key: `${subject.id}:practised:${q.id}`, xp: 15, reason: 'Past question practised' })
                setPractised((p) => ({ ...p, [q.id]: !p[q.id] }))
              }} />
          ))}
        </ol>
      ) : (
        <div className="mt-4 divide-y divide-rule border-y border-rule">
          {byTopic.map((t) => (
            <section key={t.topic} className="grid gap-x-6 gap-y-2 py-5 sm:grid-cols-[15rem_1fr]">
              <div>
                <h2 className="font-bold leading-snug">{t.label}</h2>
                <div className="mt-1.5 flex items-center gap-2 text-sm text-muted">
                  <Tally count={t.freq} />
                  <span>{t.freq} of {papers.length} papers</span>
                </div>
              </div>
              <ul className="space-y-2 text-[15px]">
                {t.qs.map((q) => (
                  <li key={q.id} className="flex gap-3">
                    <a href={`#/questions?q=${q.id}`} onClick={() => setView('list')} className="w-28 shrink-0 whitespace-nowrap text-sm text-faint hover:text-pen">
                      {paperById[q.paper]?.label} Q{q.no}
                    </a>
                    <span className={practised[q.id] ? 'text-muted' : ''}><Highlight text={q.text} query={text} /></span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function QuestionRow({ q, paper, subject, topics, topicFreq, query, done, focused, onDone }) {
  const [open, setOpen] = useState(false)
  return (
    <li id={`q-${q.id}`} className={`grid gap-x-5 gap-y-2 py-4 sm:grid-cols-[7.5rem_1fr_auto] ${focused ? 'bg-pen-soft/60 -mx-3 px-3 rounded-md' : ''}`}>
      <div className="text-sm leading-snug">
        <p className="font-bold">{paper?.label ?? q.paper}</p>
        <p className="text-muted">Q{q.no}, group {q.group}</p>
        <p className="text-faint">{q.marks} marks</p>
      </div>
      <div className="min-w-0">
        <p className={`text-[1.05rem] leading-relaxed ${done ? 'text-muted' : ''}`}><Highlight text={q.text} query={query} /></p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
          {(q.topics || []).map((t) => (
            <span key={t} className="inline-flex items-center gap-2" title={`Appears in ${topicFreq[t]} papers`}>
              <span>{topics[t] || t}</span>
              <Tally count={topicFreq[t] || 1} />
            </span>
          ))}
          <span className="text-faint">{unitsOf(q).length ? unitsOf(q).map((u) => `Unit ${u}`).join(' and ') : unitTitle(subject, null)}</span>
        </div>
        {q.answer && (
          <>
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
              className={`mt-3 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm ${open ? 'border-pen/40 bg-pen-soft text-pen' : 'border-rule text-muted hover:border-faint hover:text-ink'}`}>
              <ChevronIcon width={14} height={14} className={`transition-transform ${open ? 'rotate-90' : ''}`} />
              {open ? 'Hide answer' : 'Show answer'}
            </button>
            {open && (
              <div className="mt-3 rounded-md border border-rule bg-sheet px-5 py-4">
                <Markdown source={q.answer} className="prose-notes text-[15px]" />
              </div>
            )}
          </>
        )}
      </div>
      <div>
        <button onClick={onDone} aria-pressed={done}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm ${done ? 'border-green/40 bg-green-soft text-green' : 'border-rule text-muted hover:border-faint hover:text-ink'}`}>
          {done && <TickIcon width={14} height={14} />}
          {done ? 'Practised' : 'Mark practised'}
        </button>
      </div>
    </li>
  )
}

export function Select({ label, value, onChange, options }) {
  return (
    <label className="flex items-center">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-md border border-rule bg-paper px-2 text-sm text-ink">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}
