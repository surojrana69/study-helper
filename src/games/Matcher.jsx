import { useEffect, useRef, useState } from 'react'
import { useGame } from '../lib/game'
import { matcherRound, shuffle } from '../lib/gameData'
import { GameHeader, UnitSelect } from '../pages/Arcade'

const PENALTY = 3

export default function Matcher({ subject }) {
  const sid = subject.id
  const { award, state } = useGame()
  const termUnits = [...new Set(subject.terms.map((t) => t.unit))].sort((a, b) => a - b)
    .filter((u) => subject.terms.filter((t) => t.unit === u).length >= 4)
  const [unit, setUnit] = useState('all')
  const [round, setRound] = useState(null) // { terms, defs, matched:Set, startedAt }
  const [selected, setSelected] = useState(null)
  const [wrong, setWrong] = useState(null)
  const [penalty, setPenalty] = useState(0)
  const [now, setNow] = useState(0)
  const [finish, setFinish] = useState(null)
  const [ghost, setGhost] = useState(null) // { id, label, x, y }
  const dragFrom = useRef(null)

  const bestKey = `matcher:${sid}:${unit}`
  const best = state.best[bestKey]

  const start = () => {
    const terms = matcherRound(subject, unit, 6)
    setRound({ terms: shuffle(terms), defs: shuffle(terms), matched: new Set(), startedAt: performance.now() })
    setSelected(null); setPenalty(0); setFinish(null); setNow(performance.now())
  }

  useEffect(() => {
    if (!round || finish) return
    const id = setInterval(() => setNow(performance.now()), 100)
    return () => clearInterval(id)
  }, [round, finish])

  const elapsed = round ? ((finish ?? now) - round.startedAt) / 1000 + penalty : 0

  const tryMatch = (termId, defId) => {
    if (!round || round.matched.has(termId)) return
    if (termId === defId) {
      const matched = new Set(round.matched).add(termId)
      setRound({ ...round, matched })
      setSelected(null)
      if (matched.size === round.terms.length) {
        const end = performance.now()
        const time = (end - round.startedAt) / 1000 + penalty
        setFinish(end)
        const xp = Math.min(50, 20 + Math.max(0, Math.round((60 - time) / 2)))
        award({ xp, reason: `Matched in ${time.toFixed(1)} s`, counters: { 'games-played': 1, 'matcher-played': 1 }, best: { [bestKey]: { value: Number(time.toFixed(1)), lower: true } } })
      }
    } else {
      setPenalty((p) => p + PENALTY)
      setWrong({ termId, defId, at: Date.now() })
      setSelected(null)
      setTimeout(() => setWrong((w) => (w && Date.now() - w.at >= 380 ? null : w)), 400)
    }
  }

  // Drag a term onto a definition (works with mouse and touch through pointer events)
  const onPointerDown = (e, t) => {
    if (round.matched.has(t.id)) return
    dragFrom.current = { id: t.id, label: t.term, x: e.clientX, y: e.clientY, moved: false }
  }
  useEffect(() => {
    const move = (e) => {
      const d = dragFrom.current
      if (!d) return
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
      d.moved = true
      setGhost({ id: d.id, label: d.label, x: e.clientX, y: e.clientY })
    }
    const up = (e) => {
      const d = dragFrom.current
      dragFrom.current = null
      if (!d) return
      setGhost(null)
      if (!d.moved) { setSelected((s) => (s === d.id ? null : d.id)); return }
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-def]')
      if (el) tryMatch(d.id, el.dataset.def)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  })

  const isNewBest = finish && best != null && Math.abs(best - elapsed) < 0.05

  return (
    <div className="mx-auto max-w-4xl">
      <GameHeader title="Term Matcher">
        <UnitSelect subject={subject} value={unit} onChange={(u) => { setUnit(u); setRound(null) }} units={termUnits} />
      </GameHeader>

      {!round && (
        <div className="mt-8 rounded-2xl border border-rule bg-sheet p-6 text-center">
          <p className="text-lg">Match six terms with what they do.</p>
          <p className="mt-1 text-muted">Drag a term onto its meaning, or tap one and then the other. Wrong pairs add {PENALTY} seconds.</p>
          <p className="mt-4 text-sm text-muted">{best != null ? `Your best here: ${best.toFixed(1)} s` : 'No best time yet for this selection.'}</p>
          <button onClick={start} className="mt-5 rounded-lg bg-pen px-6 py-2.5 font-bold text-sheet hover:opacity-90">Start round</button>
        </div>
      )}

      {round && (
        <>
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-muted">{round.matched.size} of {round.terms.length} matched</p>
            <p className="text-2xl font-extrabold tabular-nums">
              {elapsed.toFixed(1)} s{penalty > 0 && <span className="ml-2 text-sm font-bold text-red">incl. +{penalty} s</span>}
            </p>
          </div>
          <div className="mt-4 grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3 sm:gap-5">
            <ul className="space-y-2.5">
              {round.terms.map((t) => {
                const done = round.matched.has(t.id)
                const bad = wrong?.termId === t.id
                return (
                  <li key={t.id}>
                    <button onPointerDown={(e) => onPointerDown(e, t)} disabled={done || !!finish}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(t.id) } }}
                      className={`flex min-h-14 w-full touch-none items-center rounded-xl border-2 px-3 py-2 text-left font-mono text-[13px] font-semibold leading-snug transition-colors sm:text-sm ${done ? 'border-green/40 bg-green-soft text-green opacity-70' : bad ? 'shake border-red bg-red-soft' : selected === t.id ? 'border-pen bg-pen-soft' : 'border-rule bg-sheet hover:border-faint'} ${ghost?.id === t.id ? 'opacity-40' : ''}`}>
                      {t.term}
                    </button>
                  </li>
                )
              })}
            </ul>
            <ul className="space-y-2.5">
              {round.defs.map((t) => {
                const done = round.matched.has(t.id)
                const bad = wrong?.defId === t.id
                return (
                  <li key={t.id}>
                    <button data-def={t.id} disabled={done || !!finish} onClick={() => selected && tryMatch(selected, t.id)}
                      className={`flex min-h-14 w-full items-center rounded-xl border-2 px-3 py-2 text-left text-[13px] leading-snug transition-colors sm:text-[15px] ${done ? 'border-green/40 bg-green-soft text-green opacity-70' : bad ? 'shake border-red bg-red-soft' : selected ? 'border-dashed border-pen/50 bg-sheet hover:border-pen hover:bg-pen-soft' : 'border-rule bg-sheet'}`}>
                      {t.definition}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
          {!finish && <p className="mt-4 text-center text-sm text-faint">{selected ? 'Now pick its meaning on the right.' : 'Pick a term, or drag it across.'}</p>}
        </>
      )}

      {finish && (
        <div className="rise mt-6 rounded-2xl border border-rule bg-sheet p-6 text-center">
          <p className="text-sm text-muted">{isNewBest ? 'New personal best' : 'Round cleared'}</p>
          <p className="text-4xl font-extrabold tabular-nums">{elapsed.toFixed(1)} s</p>
          {best != null && !isNewBest && <p className="mt-1 text-muted">Best: {best.toFixed(1)} s</p>}
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={start} className="rounded-lg bg-pen px-5 py-2.5 font-bold text-sheet hover:opacity-90">Play again</button>
            <a href="#/arcade" className="rounded-lg border border-rule px-5 py-2.5 font-bold">Back to arcade</a>
          </div>
        </div>
      )}

      {ghost && (
        <div className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-pen bg-sheet px-3 py-2 font-mono text-sm font-semibold shadow-xl"
          style={{ left: ghost.x, top: ghost.y }}>{ghost.label}</div>
      )}
    </div>
  )
}

