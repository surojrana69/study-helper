import { useEffect, useRef, useState } from 'react'
import Markdown from '../Markdown'
import { CodeIcon, EyeIcon, PenIcon } from '../Icons'

const LANGS = ['java', 'javascript', 'python', 'text']

/** True when the caret sits inside a ``` fenced block. */
const inFence = (text, pos) => ((text.slice(0, pos).match(/^```/gm) || []).length % 2) === 1

/**
 * Plain textarea for written answers, with a code-block helper and a Markdown preview.
 * Tab indents (4 spaces) inside a code block, and moves focus normally elsewhere.
 */
export default function AnswerEditor({ value = '', onChange, rows = 10, label, id }) {
  const ref = useRef(null)
  const [preview, setPreview] = useState(false)
  const [lang, setLang] = useState('java')
  const [mono, setMono] = useState(() => /```/.test(value))
  const pending = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, rows * 26)}px`
  }, [value, rows, preview, mono])

  // restore the caret after programmatic inserts
  useEffect(() => {
    if (pending.current == null || !ref.current) return
    ref.current.focus()
    ref.current.setSelectionRange(pending.current, pending.current)
    pending.current = null
  })

  const insert = (before, after = '', placeholder = '') => {
    const el = ref.current
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const selected = value.slice(start, end) || placeholder
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    pending.current = start + before.length + selected.length
    onChange(next)
  }

  const addCode = () => {
    const el = ref.current
    const pos = el ? el.selectionStart : value.length
    const lead = pos > 0 && value[pos - 1] !== '\n' ? '\n\n' : ''
    setMono(true)
    setPreview(false)
    insert(`${lead}\`\`\`${lang}\n`, '\n```\n')
  }

  const onKeyDown = (e) => {
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return
    const el = e.currentTarget
    if (!inFence(value, el.selectionStart)) return
    e.preventDefault()
    const { selectionStart: s, selectionEnd: t } = el
    if (e.shiftKey) {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const strip = value.slice(lineStart, lineStart + 4).match(/^ {1,4}/)?.[0].length || 0
      if (!strip) return
      pending.current = Math.max(lineStart, s - strip)
      onChange(value.slice(0, lineStart) + value.slice(lineStart + strip))
      return
    }
    pending.current = s + 4
    onChange(value.slice(0, s) + '    ' + value.slice(t))
  }

  const words = value.trim() ? value.trim().split(/\s+/).length : 0

  return (
    <div className="rounded-xl border border-rule bg-sheet focus-within:border-pen/60">
      <div className="flex flex-wrap items-center gap-1 border-b border-rule px-2 py-1.5 text-sm">
        <button type="button" onClick={() => setPreview(false)} aria-pressed={!preview}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 ${!preview ? 'bg-desk font-bold' : 'text-muted hover:text-ink'}`}>
          <PenIcon width={15} height={15} /> Write
        </button>
        <button type="button" onClick={() => setPreview(true)} aria-pressed={preview}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 ${preview ? 'bg-desk font-bold' : 'text-muted hover:text-ink'}`}>
          <EyeIcon width={15} height={15} /> Preview
        </button>
        <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
        <button type="button" onClick={addCode} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-muted hover:bg-desk hover:text-ink">
          <CodeIcon width={15} height={15} /> Code block
        </button>
        <label className="sr-only" htmlFor={`${id}-lang`}>Code language</label>
        <select id={`${id}-lang`} value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-md border border-rule bg-paper px-1 py-0.5 text-xs">
          {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <label className="ml-auto flex items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={mono} onChange={(e) => setMono(e.target.checked)} className="accent-[var(--color-pen)]" />
          Monospace
        </label>
      </div>
      {preview ? (
        <div className="exam-preview min-h-40 px-4 py-3">
          {value.trim() ? <Markdown source={value} safe className="prose-notes text-[15px]" /> : <p className="text-sm text-faint">Nothing written yet.</p>}
        </div>
      ) : (
        <textarea ref={ref} id={id} value={value} aria-label={label}
          onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
          spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" data-gramm="false"
          placeholder="Write your answer. Use “Code block” for Java programs; Tab indents inside a code block."
          className={`block w-full resize-none bg-transparent px-4 py-3 leading-relaxed outline-none placeholder:text-faint ${mono ? 'font-mono text-[14px]' : 'text-[16px]'}`} />
      )}
      <p className="flex justify-between border-t border-rule px-3 py-1 text-xs tabular-nums text-faint">
        <span>{words} words</span><span>Saved automatically</span>
      </p>
    </div>
  )
}
