import { useCallback, useEffect, useMemo, useState } from 'react'
import Markdown from '../components/Markdown'
import { unitsOf } from '../lib/content'
import { go } from '../lib/router'
import { useGame } from '../lib/game'
import { CardsIcon, TargetIcon, TickIcon } from '../components/Icons'
import { SearchIcon } from '../components/Icons'

export default function Notes({ subject, route }) {
  const { notes } = subject
  const [filter, setFilter] = useState(route.query.get('find') || '')
  const [toc, setToc] = useState([])
  const [activeId, setActiveId] = useState('')
  const [readPct, setReadPct] = useState(0)
  const { state: game, award, unset, setLast } = useGame()

  const words = filter.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (n) => {
    if (!words.length) return true
    const hay = `${n.title} ${n.summary} ${n.sections.map((s) => `${s.heading} ${s.text}`).join(' ')}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  }
  const visible = notes.filter(matches)
  const note = notes.find((n) => n.slug === route.param) || visible[0] || notes[0]
  const heading = route.query.get('h')

  useEffect(() => { const f = route.query.get('find'); if (f) setFilter(f) }, [route]) // eslint-disable-line react-hooks/exhaustive-deps

  // jump to a heading when arriving from search or the table of contents
  useEffect(() => {
    if (!heading) { window.scrollTo({ top: 0 }); return }
    const t = setTimeout(() => document.getElementById(heading)?.scrollIntoView({ block: 'start' }), 30)
    return () => clearTimeout(t)
  }, [note?.slug, heading])

  // highlight the section you are reading in the contents list
  useEffect(() => {
    if (!toc.length) return
    const els = toc.map((t) => document.getElementById(t.id)).filter(Boolean)
    const obs = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (top) setActiveId(top.target.id)
    }, { rootMargin: '-64px 0px -70% 0px' })
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [toc])

  const onToc = useCallback((t) => setToc(t), [])

  // remember where you are for "Continue where you left off"
  useEffect(() => {
    if (!note || note.isMaster) return
    const section = toc.find((t) => t.id === activeId)?.text
    const t = setTimeout(() => setLast(subject.id, {
      href: `#/notes/${note.slug}${activeId ? `?h=${activeId}` : ''}`, unit: note.unit, title: note.title, section,
    }), 600)
    return () => clearTimeout(t)
  }, [note, activeId, toc, subject.id, setLast])

  // reading progress line
  useEffect(() => {
    const on = () => {
      const el = document.getElementById('note-article')
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight + 120
      setReadPct(Math.max(0, Math.min(1, total > 0 ? (120 - r.top) / total : 1)))
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [note?.slug])

  const unitInfo = note && subject.units.find((u) => u.unit === note.unit)
  const related = useMemo(() => {
    if (!note || !note.unit) return []
    return subject.oldQuestions.questions.filter((q) => unitsOf(q).includes(note.unit))
  }, [note, subject])
  const paperLabel = Object.fromEntries(subject.oldQuestions.papers.map((p) => [p.id, p.label]))
  const idx = notes.indexOf(note)

  if (!notes.length) {
    return (
      <Empty title="No notes yet">
        Create <code>content/{subject.id}/research.md</code> or add files to <code>content/{subject.id}/notes/</code>. They appear here as soon as you save.
      </Empty>
    )
  }

  return (
    <div className="mx-auto grid max-w-[78rem] gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_12rem]">
      {/* note list */}
      <div className="lg:sticky lg:top-22 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
        <label className="relative block">
          <span className="sr-only">Filter notes</span>
          <SearchIcon width={15} height={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter notes"
            className="h-9 w-full rounded-md border border-rule bg-sheet pl-8 pr-2 text-sm placeholder:text-faint" />
        </label>
        <label className="mt-3 block lg:hidden">
          <span className="sr-only">Choose a note</span>
          <select value={note.slug} onChange={(e) => go(`#/notes/${e.target.value}`)}
            className="h-10 w-full rounded-md border border-rule bg-sheet px-2 text-[15px]">
            {visible.map((n) => <option key={n.slug} value={n.slug}>{n.isMaster ? 'Course master file' : `${n.unit}. ${n.title}`}</option>)}
          </select>
        </label>
        <ul className="mt-3 hidden space-y-px lg:block">
          {visible.map((n) => {
            const active = n.slug === note.slug
            return (
              <li key={n.slug}>
                <a href={`#/notes/${n.slug}`}
                  className={`flex gap-3 rounded-md px-2.5 py-1.5 text-sm leading-snug ${active ? 'bg-pen-soft font-bold text-ink' : 'text-muted hover:text-ink'}`}>
                  <span className="w-5 shrink-0 text-right tabular-nums text-faint">{n.isMaster ? '' : n.unit ?? ''}</span>
                  <span className="flex-1">{n.isMaster ? 'Course master file' : n.title}</span>
                  {!n.isMaster && game.once[`${subject.id}:notes:${n.unit}`] && <TickIcon width={14} height={14} className="mt-0.5 shrink-0 text-green" />}
                </a>
              </li>
            )
          })}
          {!visible.length && <li className="px-2.5 py-2 text-sm text-muted">No note contains “{filter}”.</li>}
        </ul>
        <p className="mt-4 hidden px-2.5 text-xs leading-relaxed text-faint lg:block">
          Units without a file: {subject.units.filter((u) => !notes.some((n) => n.unit === u.unit)).map((u) => u.unit).join(', ') || 'none'}.
        </p>
      </div>

      {/* article */}
      <div className="read-bar fixed left-0 right-0 top-14 z-20 h-[3px] bg-pen lg:left-64" style={{ transform: `scaleX(${readPct})` }} aria-hidden="true" />
      <article id="note-article" className="min-w-0">
        <header className="mb-8 max-w-[70ch]">
          <h1 className="text-[2rem] font-extrabold leading-[1.15] tracking-tight sm:text-[2.4rem]">
            {note.isMaster ? subject.title : note.title}
          </h1>
          <p className="mt-2 text-muted">
            {note.isMaster ? `${subject.code ? `${subject.code}, ` : ''}${subject.program || ''}`
              : `Unit ${note.unit}${unitInfo?.hours ? `, ${unitInfo.hours} teaching hours` : ''}`}
          </p>
          {note.summary && <p className="mt-4 text-lg leading-relaxed">{note.summary}</p>}
        </header>

        <Markdown source={note.body} query={filter} dropFirstH1 onToc={onToc} />

        {!note.isMaster && note.unit != null && (
          <FinishCard note={note} related={related.length}
            doneAt={game.once[`${subject.id}:notes:${note.unit}`]}
            onFinish={() => award({ key: `${subject.id}:notes:${note.unit}`, xp: 50, reason: `Unit ${note.unit} finished` })}
            onUndo={() => unset(`${subject.id}:notes:${note.unit}`)} />
        )}

        <nav className="mt-10 flex max-w-[70ch] justify-between gap-4 border-t border-rule pt-5 text-sm" aria-label="Next and previous notes">
          {idx > 0 ? <a className="text-pen hover:underline" href={`#/notes/${notes[idx - 1].slug}`}>Previous: {notes[idx - 1].isMaster ? 'Course master file' : notes[idx - 1].title}</a> : <span />}
          {idx < notes.length - 1 && <a className="text-right text-pen hover:underline" href={`#/notes/${notes[idx + 1].slug}`}>Next: {notes[idx + 1].title}</a>}
        </nav>
      </article>

      {/* table of contents */}
      {toc.length > 1 && (
        <aside className="hidden xl:block">
          <div className="sticky top-22">
            <p className="text-sm font-bold">On this page</p>
            <ul className="mt-2 space-y-1 border-l border-rule text-sm">
              {toc.map((t) => (
                <li key={t.id}>
                  <button onClick={() => go(`#/notes/${note.slug}?h=${t.id}`)}
                    className={`-ml-px block border-l-2 py-0.5 text-left leading-snug ${t.depth === 3 ? 'pl-6' : 'pl-3'} ${activeId === t.id ? 'border-pen text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
                    {t.text}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      )}
    </div>
  )
}

function FinishCard({ note, related, doneAt, onFinish, onUndo }) {
  return (
    <section className={`mt-14 max-w-[70ch] rounded-2xl border p-5 sm:p-6 ${doneAt ? 'border-green/40 bg-green-soft' : 'border-rule bg-sheet'}`}>
      {doneAt ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-green text-sheet"><TickIcon width={20} height={20} /></span>
          <div className="flex-1">
            <p className="font-extrabold">Unit {note.unit} finished</p>
            <p className="text-sm text-muted">Marked on {new Date(doneAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}. <button onClick={onUndo} className="underline underline-offset-2 hover:text-ink">Mark as unread</button></p>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-extrabold">Read to the end?</p>
            <p className="text-sm text-muted">Mark this unit finished to earn 50 XP and move it to done on your dashboard.</p>
          </div>
          <button onClick={onFinish} className="rounded-lg bg-pen px-4 py-2.5 font-bold text-sheet hover:opacity-90">Mark unit finished +50 XP</button>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2 border-t border-ink/10 pt-4 text-sm">
        <a href={`#/quiz?unit=${note.unit}`} className="inline-flex items-center gap-1.5 rounded-lg border border-rule bg-sheet px-3 py-1.5 font-bold hover:border-faint"><TargetIcon width={15} height={15} />Quiz this unit</a>
        <a href={`#/arcade/flashcards?unit=${note.unit}`} className="inline-flex items-center gap-1.5 rounded-lg border border-rule bg-sheet px-3 py-1.5 font-bold hover:border-faint"><CardsIcon width={15} height={15} />Flashcards</a>
        {related > 0 && <a href={`#/questions?unit=${note.unit}`} className="inline-flex items-center rounded-lg border border-rule bg-sheet px-3 py-1.5 font-bold hover:border-faint">{related} past questions</a>}
      </div>
    </section>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="mx-auto max-w-xl py-16">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{children}</p>
    </div>
  )
}

