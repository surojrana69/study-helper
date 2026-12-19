import { useEffect, useMemo, useRef } from 'react'
import { renderMarkdown } from '../lib/markdown'

/**
 * Renders trusted Markdown (your own files). Adds copy buttons to code blocks
 * and, when `query` is set, marks every match in the rendered text.
 * Pass `safe` for text a person typed (exam answers): raw HTML is escaped.
 */
export default function Markdown({ source, query = '', dropFirstH1 = false, safe = false, className = 'prose-notes', onToc }) {
  const ref = useRef(null)
  const { html, toc } = useMemo(() => renderMarkdown(source, { dropFirstH1, safe }), [source, dropFirstH1, safe])

  useEffect(() => { onToc?.(toc) }, [toc, onToc])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onClick = async (e) => {
      const btn = e.target.closest('[data-copy]')
      if (!btn) return
      const code = btn.closest('.code-block')?.querySelector('pre')?.innerText ?? ''
      try { await navigator.clipboard.writeText(code); btn.textContent = 'Copied' } catch { btn.textContent = 'Select and copy' }
      setTimeout(() => { btn.textContent = 'Copy' }, 1400)
    }
    el.addEventListener('click', onClick)
    return () => el.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = html
    const words = query.trim().split(/\s+/).filter((w) => w.length > 1)
    if (words.length) markText(el, words)
  }, [html, query])

  return <div ref={ref} className={className} />
}

function markText(root, words) {
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('.code-bar, mark') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  })
  const test = new RegExp(re.source, 'i')
  const targets = []
  while (walker.nextNode()) if (test.test(walker.currentNode.nodeValue)) targets.push(walker.currentNode)
  for (const node of targets) {
    const frag = document.createDocumentFragment()
    node.nodeValue.split(re).forEach((part, i) => {
      if (i % 2) { const m = document.createElement('mark'); m.textContent = part; frag.appendChild(m) }
      else if (part) frag.appendChild(document.createTextNode(part))
    })
    node.replaceWith(frag)
  }
}
