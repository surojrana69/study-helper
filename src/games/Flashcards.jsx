import { useEffect, useMemo, useRef, useState } from 'react'
import { useGame } from '../lib/game'
import { useStored } from '../lib/store'
import { flashDeck, shuffle, KIND_LABELS } from '../lib/gameData'
import { GameHeader, UnitSelect } from '../pages/Arcade'
import { unitTitle } from '../lib/content'

const SESSION = 15

export default function Flashcards({ subject, route }) {
  const sid = subject.id
  const { award } = useGame()
  const all = useMemo(() => flashDeck(subject), [subject])
  const [boxes, setBoxes] = useStored(`sh:${sid}:cards`, {})
  const [unit, setUnit] = useState(route.query.get('unit') || 'all')
  const [kind, setKind] = useState('all')
  const [queue, setQueue] = useState(null)
  const [stats, setStats] = useState({ got: 0, again: 0 })
  const [flipped, setFlipped] = useState(false)
  const [drag, setDrag] = useState(0)
  const [leaving, setLeaving] = useState(null)
  const [plus, setPlus] = useState(0)
  const startX = useRef(null)

  const kinds = ['all', ...Object.keys(KIND_LABELS).filter((k) => all.some((c) => c.kind === k))]
  const pool = all.filter((c) => (unit === 'all' || c.unit === Number(unit)) && (kind === 'all' || c.kind === kind))

  const start = () => {
    // weakest cards first, shuffled within each box
    const byBox = {}
    for (const c of pool) (byBox[boxes[c.id] || 0] ||= []).push(c)
    const ordered = Object.keys(byBox).sort((a, b) => a - b).flatMap((b) => shuffle(byBox[b]))
    setQueue(ordered.slice(0, SESSION)); setStats({ got: 0, again: 0 }); setFlipped(false)
  }
  useEffect(() => { setQueue(null) }, [unit, kind])

  const card = queue?.[0]
  const answer = (got) => {
    if (!card || leaving) return
    setLeaving(got ? 'right' : 'left')
    setTimeout(() => {
      setBoxes((b) => ({ ...b, [card.id]: got ? Math.min(5, (b[card.id] || 0) + 1) : 0 }))
      setStats((s) => ({ got: s.got + (got ? 1 : 0), again: s.again + (got ? 0 : 1) }))
      if (got) { award({ xp: 2, quiet: true, counters: { 'flash-got': 1 } }); setPlus((p) => p + 1) }
      setQueue((q) => {
        const [, ...rest] = q
        if (got) return rest
        const at = Math.min(rest.length, 3) // see it again a few cards later
        return [...rest.slice(0, at), card, ...rest.slice(at)]
      })
      setFlipped(false); setDrag(0); setLeaving(null)
    }, 220)
  }

  // finished a session
  const done = queue && queue.length === 0
  useEffect(() => {
    if (done && stats.got) award({ xp: 15, reason: `Deck finished: ${stats.got} cards`, counters: { 'games-played': 1 } })
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!card) return
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f) }
      else if (e.key === 'ArrowRight') answer(true)
      else if (e.key === 'ArrowLeft') answer(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onDown = (e) => { startX.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const onMove = (e) => { if (startX.current != null) setDrag(e.clientX - startX.current) }
  const onUp = () => {
    if (startX.current == null) return
    const d = drag; startX.current = null
    if (Math.abs(d) < 8) { setFlipped((f) => !f); setDrag(0) }
    else if (d > 110) answer(true)
    else if (d < -110) answer(false)
    else setDrag(0)
  }

  const mastered = pool.filter((c) => (boxes[c.id] || 0) >= 2).length
  const tx = leaving === 'right' ? 600 : leaving === 'left' ? -600 : drag

  return (
    <div className="mx-auto max-w-2xl">
      <GameHeader title="Flashcard Flip">
        <UnitSelect subject={subject} value={unit} onChange={setUnit} />
      </GameHeader>

      <div className="no-scrollbar mt-5 flex gap-1.5 overflow-x-auto pb-1">
        {kinds.map((k) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm ${kind === k ? 'border-pen bg-pen font-bold text-sheet' : 'border-rule bg-sheet text-muted hover:text-ink'}`}>
            {k === 'all' ? 'All cards' : KIND_LABELS[k]}
          </button>
        ))}
      </div>

      {!queue && (
        <div className="mt-8 rounded-2xl border border-rule bg-sheet p-6 text-center">
          <p className="text-4xl font-extrabold tabular-nums">{pool.length}</p>
          <p className="text-muted">cards in this deck, {mastered} mastered</p>
          <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-desk">
            <div className="h-full rounded-full bg-green" style={{ width: `${pool.length ? (mastered / pool.length) * 100 : 0}%` }} />
          </div>
          <button onClick={start} disabled={!pool.length} className="mt-6 rounded-lg bg-pen px-6 py-2.5 font-bold text-sheet hover:opacity-90 disabled:opacity-40">
            Start {Math.min(SESSION, pool.length)} cards
          </button>
          <p className="mt-4 text-sm text-faint">Click or press Space to flip. Swipe right or press → for "Got it", swipe left or ← to review again.</p>
        </div>
      )}

      {card && (
        <>
          <div className="mt-6 flex items-center justify-between text-sm text-muted">
            <span>{queue.length} left in this round</span>
            <span className="relative">
              <span className="text-green">{stats.got} got it</span>, <span className="text-red">{stats.again} again</span>
              {plus > 0 && <span key={plus} className="float-up absolute -top-4 right-0 text-xs font-extrabold text-pen">+2 XP</span>}
            </span>
          </div>
          <div className="flip mt-3 h-80 touch-pan-y select-none sm:h-72" data-flipped={flipped}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            style={{ transform: `translateX(${tx}px) rotate(${tx / 24}deg)`, transition: startX.current != null ? 'none' : 'transform .22s ease-out', opacity: leaving ? 0 : 1 }}>
            <div className="flip-inner cursor-pointer">
              <div className="flip-face flex flex-col rounded-2xl border border-rule bg-sheet p-6 shadow-[0_18px_40px_-22px_rgb(15_23_42/.45)]">
                <p className="text-sm text-muted">{KIND_LABELS[card.kind] || 'Card'}, unit {card.unit}</p>
                <p className={`m-auto text-center font-extrabold leading-snug ${card.front.length > 60 ? 'text-xl' : 'text-3xl'} ${card.kind === 'class' || card.kind === 'option' || card.kind === 'method' ? 'font-mono tracking-tight' : ''}`}>{card.front}</p>
                <p className="text-center text-xs text-faint">Tap to flip</p>
              </div>
              <div className="flip-face flip-back flex flex-col rounded-2xl border-2 border-pen bg-sheet p-6">
                <p className="text-sm text-muted">{unitTitle(subject, card.unit)}</p>
                <p className="m-auto text-center text-2xl font-bold leading-snug">{card.back}</p>
                {card.detail && <p className="text-center leading-relaxed text-muted">{card.detail}</p>}
              </div>
            </div>
          </div>
          {/* swipe hints */}
          <div className="pointer-events-none mt-2 flex justify-between px-1 text-xs font-bold">
            <span className={`text-red transition-opacity ${drag < -40 ? 'opacity-100' : 'opacity-0'}`}>Review again</span>
            <span className={`text-green transition-opacity ${drag > 40 ? 'opacity-100' : 'opacity-0'}`}>Got it</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button onClick={() => answer(false)} className="rounded-xl border-2 border-red/50 bg-red-soft py-3 font-bold text-red hover:border-red">Review again</button>
            <button onClick={() => answer(true)} className="rounded-xl border-2 border-green/50 bg-green-soft py-3 font-bold text-green hover:border-green">Got it</button>
          </div>
        </>
      )}

      {done && (
        <div className="rise mt-8 rounded-2xl border border-rule bg-sheet p-6 text-center">
          <p className="text-2xl font-extrabold">Round finished</p>
          <p className="mt-1 text-muted">{stats.got} got it, {stats.again} sent back for review.</p>
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={start} className="rounded-lg bg-pen px-5 py-2.5 font-bold text-sheet hover:opacity-90">Another round</button>
            <a href="#/arcade" className="rounded-lg border border-rule px-5 py-2.5 font-bold">Back to arcade</a>
          </div>
        </div>
      )}
    </div>
  )
}
