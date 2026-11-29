import { useEffect, useState } from 'react'
import Markdown from '../components/Markdown'
import { unitTitle, unitsOf } from '../lib/content'
import { ChevronIcon } from '../components/Icons'
import { Empty } from './Notes'

export default function ModelQuestions({ subject, route }) {
  const sets = subject.modelSets
  const set = sets.find((s) => s.id === route.param) || sets[0]
  const [open, setOpen] = useState({})
  const focus = route.query.get('q')

  useEffect(() => {
    if (!focus) return
    setOpen((o) => ({ ...o, [`${focus}:answer`]: true }))
    setTimeout(() => document.getElementById(`mq-${focus}`)?.scrollIntoView({ block: 'start' }), 30)
  }, [focus])

  if (!set) {
    return <Empty title="No model sets yet">Add practice sets to <code>content/{subject.id}/model-questions.json</code>. Each question can have a hint and a sample answer in Markdown.</Empty>
  }

  const toggle = (key) => setOpen((o) => ({ ...o, [key]: !o[key] }))
  const allOpen = set.questions.every((q) => open[`${q.id}:answer`])
  const setAll = (value) => setOpen(Object.fromEntries(set.questions.flatMap((q) => [[`${q.id}:answer`, value], [`${q.id}:hint`, value]])))
  const groups = [...new Set(set.questions.map((q) => q.group || ''))]
  const rule = (g) => subject.exam?.groups?.find((x) => x.id === g)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Model questions</h1>
      <p className="mt-2 text-lg text-muted">Write your answer on paper first, then open the hint or the sample answer to check it.</p>

      {sets.length > 1 && (
        <nav className="mt-7 flex gap-1 border-b border-rule" aria-label="Model sets">
          {sets.map((s) => (
            <a key={s.id} href={`#/models/${s.id}`} aria-current={s.id === set.id ? 'page' : undefined}
              className={`-mb-px border-b-2 px-3 py-2 text-[15px] ${s.id === set.id ? 'border-pen font-bold text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
              {s.title}
            </a>
          ))}
        </nav>
      )}

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-3">
        <p className="max-w-xl text-muted">{set.description}{set.time ? ` Suggested time: ${set.time}.` : ''}</p>
        <button onClick={() => setAll(!allOpen)} className="text-sm text-pen hover:underline">
          {allOpen ? 'Hide all answers' : 'Show all answers'}
        </button>
      </div>

      {groups.map((g) => (
        <section key={g} className="mt-8">
          {g && (
            <h2 className="border-b-2 border-ink pb-1.5 text-lg font-extrabold">
              Group {g}{rule(g) ? <span className="ml-3 text-base font-normal text-muted">{rule(g).rule}, {rule(g).pattern}</span> : null}
            </h2>
          )}
          <ol className="divide-y divide-rule">
            {set.questions.filter((q) => (q.group || '') === g).map((q) => {
              const n = set.questions.indexOf(q) + 1
              return (
                <li key={q.id} id={`mq-${q.id}`} className="scroll-mt-20 py-6">
                  <div className="flex gap-4">
                    <span className="w-6 shrink-0 text-lg font-extrabold tabular-nums text-faint">{n}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[1.1rem] leading-relaxed">{q.text}</p>
                      <p className="mt-1 text-sm text-muted">
                        {q.marks} marks{unitsOf(q).length ? `, ${unitsOf(q).map((u) => unitTitle(subject, u)).join(' and ')}` : ''}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {q.hint && <Toggle on={open[`${q.id}:hint`]} onClick={() => toggle(`${q.id}:hint`)} label="Hint" />}
                        {q.answer && <Toggle on={open[`${q.id}:answer`]} onClick={() => toggle(`${q.id}:answer`)} label="Sample answer" />}
                      </div>

                      {q.hint && (
                        <div className="reveal" data-open={!!open[`${q.id}:hint`]}>
                          <div>
                            <p className="mt-3 border-l-[3px] border-marker pl-3 text-[15px] leading-relaxed">{q.hint}</p>
                          </div>
                        </div>
                      )}
                      {q.answer && (
                        <div className="reveal" data-open={!!open[`${q.id}:answer`]}>
                          <div>
                            {open[`${q.id}:answer`] && (
                              <div className="mt-4 rounded-md border border-rule bg-sheet px-5 py-4">
                                <Markdown source={q.answer} className="prose-notes text-[15px]" />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

function Toggle({ on, onClick, label }) {
  return (
    <button onClick={onClick} aria-expanded={!!on}
      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm ${on ? 'border-pen/40 bg-pen-soft text-pen' : 'border-rule text-muted hover:border-faint hover:text-ink'}`}>
      <ChevronIcon width={14} height={14} className={`transition-transform ${on ? 'rotate-90' : ''}`} />
      {on ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
    </button>
  )
}
