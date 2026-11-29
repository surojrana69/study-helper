import { useEffect, useMemo, useRef, useState } from 'react'
import { search, excerpt } from '../lib/search'
import { go } from '../lib/router'
import Highlight from './Highlight'
import { SearchIcon } from './Icons'

export default function SearchDialog({ index, open, onClose }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const results = useMemo(() => {
    // keep the best-scoring kind first, and keep each kind's results together
    const hits = search(index, query)
    const order = [...new Set(hits.map((h) => h.kind))]
    return order.flatMap((k) => hits.filter((h) => h.kind === k))
  }, [index, query])

  useEffect(() => {
    if (open) { setQuery(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 0) }
  }, [open])
  useEffect(() => setActive(0), [query])
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open) return null

  const choose = (r) => {
    if (!r) return
    const sep = r.href.includes('?') ? '&' : '?'
    go(r.kind === 'Notes' ? `${r.href}${sep}find=${encodeURIComponent(query)}` : r.href)
    onClose()
  }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
    else if (e.key === 'Escape') onClose()
  }

  let lastKind = null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 px-3 pt-[10vh]" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Search everything"
        className="w-full max-w-2xl overflow-hidden rounded-lg border border-rule bg-sheet shadow-[0_20px_50px_-12px_rgb(15_23_42/0.35)]"
        onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-rule px-4">
          <SearchIcon className="shrink-0 text-faint" />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey}
            placeholder="Search notes, syllabus, questions and quiz"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-faint"
            role="combobox" aria-expanded="true" aria-controls="search-results" aria-activedescendant={`sr-${active}`} />
          <kbd className="hidden rounded border border-rule px-1.5 text-xs text-faint sm:block">Esc</kbd>
        </div>
        <ul id="search-results" ref={listRef} role="listbox" className="max-h-[60vh] overflow-y-auto py-2">
          {!query && <li className="px-5 py-6 text-sm text-muted">Type a class name, a topic or a word from your notes — for example <em>SO_TIMEOUT</em> or <em>multicast</em>.</li>}
          {query && !results.length && <li className="px-5 py-6 text-sm text-muted">Nothing matches “{query}”. Try fewer words or a class name.</li>}
          {results.map((r, i) => {
            const header = r.kind !== lastKind ? (lastKind = r.kind) : null
            return (
              <li key={`${r.href}-${i}`} role="presentation">
                {header && <p className="px-5 pb-1 pt-3 text-xs font-bold text-faint">{header}</p>}
                <button id={`sr-${i}`} data-i={i} role="option" aria-selected={i === active}
                  onMouseMove={() => setActive(i)} onClick={() => choose(r)}
                  className={`block w-full px-5 py-2 text-left ${i === active ? 'bg-pen-soft' : ''}`}>
                  <span className="block truncate text-[15px] font-bold"><Highlight text={r.title} query={query} /></span>
                  {r.text && <span className="mt-0.5 block truncate text-sm text-muted"><Highlight text={excerpt(r.text, query)} query={query} /></span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
