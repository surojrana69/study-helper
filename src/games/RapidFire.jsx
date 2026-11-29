import { useCallback, useEffect, useRef, useState } from 'react'
import { useGame } from '../lib/game'
import { rapidPool } from '../lib/gameData'
import { GameHeader, UnitSelect } from '../pages/Arcade'
import { BoltIcon, FlameIcon } from '../components/Icons'

const DURATION = 60_000
const BASE = 100
const multiplierFor = (streak) => Math.min(4, 1 + Math.floor(streak / 3)) // ×2 after 3 in a row, ×3 after 6, ×4 after 9

export default function RapidFire({ subject }) {
  const sid = subject.id
  const { award, state } = useGame()
  const [unit, setUnit] = useState('all')
  const [phase, setPhase] = useState('intro') // intro | countdown | play | over
  const [count, setCount] = useState(3)
  const [pool, setPool] = useState([])
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [log, setLog] = useState([])
  const [flash, setFlash] = useState(null) // { picked, right, gain }
  const [left, setLeft] = useState(DURATION)
  const endAt = useRef(0)
  const prevBest = useRef(0)
  const bestKey = `rapid:${sid}`
  const best = state.best[bestKey] || 0

  const begin = () => {
    setPool(rapidPool(subject, unit)); setI(0); setScore(0); setStreak(0); setBestCombo(0); setLog([]); setFlash(null)
    prevBest.current = best
    setCount(3); setPhase('countdown')
  }

  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) { endAt.current = performance.now() + DURATION; setLeft(DURATION); setPhase('play'); return }
    const t = setTimeout(() => setCount((c) => c - 1), 650)
    return () => clearTimeout(t)
  }, [phase, count])

  useEffect(() => {
    if (phase !== 'play') return
    let raf
    const tick = () => {
      const l = endAt.current - performance.now()
      setLeft(Math.max(0, l))
      if (l <= 0) setPhase('over'); else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  // game over: save score and award XP once
  useEffect(() => {
    if (phase !== 'over') return
    const xp = Math.max(5, Math.min(60, Math.round(score / 50)))
    award({ xp, reason: `Rapid Fire: ${score.toLocaleString()} points`, counters: { 'games-played': 1 }, best: { [bestKey]: { value: score } } })
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const q = pool.length ? pool[i % pool.length] : null
  const pick = useCallback((n) => {
    if (phase !== 'play' || flash || !q) return
    const right = n === q.answer
    const nextStreak = right ? streak + 1 : 0
    const gain = right ? BASE * multiplierFor(streak) : 0
    setFlash({ picked: n, right, gain })
    setScore((s) => s + gain)
    setStreak(nextStreak)
    setBestCombo((b) => Math.max(b, nextStreak))
    setLog((l) => [...l, { q, picked: n, right }])
    if (right) award({ xp: 0, quiet: true, counters: { 'rapid-correct': 1 } })
    setTimeout(() => { setFlash(null); setI((x) => x + 1) }, right ? 280 : 650)
  }, [phase, flash, q, streak, award])

  useEffect(() => {
    if (phase !== 'play') return
    const onKey = (e) => { const n = Number(e.key) - 1; if (n >= 0 && n < 4) pick(n) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, pick])

  const mult = multiplierFor(streak)
  const answered = log.length
  const correct = log.filter((x) => x.right).length
  const newBest = phase === 'over' && score > prevBest.current && score > 0

  return (
    <div className="mx-auto max-w-2xl">
      <GameHeader title="60-Second Rapid Fire">
        {phase === 'intro' && <UnitSelect subject={subject} value={unit} onChange={setUnit} />}
      </GameHeader>

      {phase === 'intro' && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-rule bg-sheet">
          <div className="flex items-center gap-4 bg-gold px-6 py-5 text-[#1b2330]">
            <BoltIcon width={40} height={40} />
            <div>
              <p className="text-sm font-bold opacity-75">High score</p>
              <p className="text-3xl font-extrabold tabular-nums">{best.toLocaleString()}</p>
            </div>
          </div>
          <ul className="space-y-2 p-6 leading-relaxed">
            <li>Each right answer is worth <strong>100 points</strong> times your multiplier.</li>
            <li>Three right in a row moves you to <strong>×2</strong>, then ×3, then ×4.</li>
            <li>A wrong answer resets the combo. Keys 1–4 answer fastest.</li>
          </ul>
          <div className="px-6 pb-6">
            <button onClick={begin} className="w-full rounded-xl bg-pen py-3 text-lg font-extrabold text-sheet hover:opacity-90">Start the clock</button>
          </div>
        </div>
      )}

      {phase === 'countdown' && (
        <div className="grid h-72 place-items-center">
          <span key={count} className="pulse-ok text-8xl font-extrabold tabular-nums text-pen">{count || 'Go'}</span>
        </div>
      )}

      {phase === 'play' && q && (
        <div className="mt-6">
          <div className="h-2.5 overflow-hidden rounded-full bg-desk">
            <div className={`h-full rounded-full ${left < 10_000 ? 'bg-red' : 'bg-pen'}`} style={{ width: `${(left / DURATION) * 100}%` }} />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-3xl font-extrabold tabular-nums">{Math.ceil(left / 1000)}<span className="text-base text-muted"> s</span></p>
            <p className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${mult > 1 ? 'bg-flame-soft text-flame' : 'bg-desk text-muted'}`}>
              <FlameIcon width={16} height={16} /> ×{mult} <span className="font-bold opacity-70">combo {streak}</span>
            </p>
            <p className="relative text-3xl font-extrabold tabular-nums">
              {score.toLocaleString()}
              {flash?.gain ? <span key={answered} className="float-up absolute -top-5 right-0 text-base text-green">+{flash.gain}</span> : null}
            </p>
          </div>

          <div key={i} className="rise mt-6 min-h-[5.5rem]">
            <p className="text-sm text-faint">{q.source}</p>
            <p className="mt-1 text-xl font-bold leading-snug">{q.prompt}</p>
          </div>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {q.options.map((opt, n) => {
              let cls = 'border-rule bg-sheet hover:border-pen'
              if (flash) cls = n === q.answer ? 'border-green bg-green-soft' : n === flash.picked ? 'shake border-red bg-red-soft' : 'border-rule bg-sheet opacity-50'
              return (
                <li key={n}>
                  <button onClick={() => pick(n)} disabled={!!flash}
                    className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left font-semibold leading-snug transition-colors ${cls}`}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-desk text-xs font-bold text-muted">{n + 1}</span>
                    {opt}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {phase === 'over' && (
        <div className="rise mt-8">
          <div className="rounded-2xl border border-rule bg-sheet p-6 text-center">
            <p className="text-sm font-bold text-muted">{newBest ? 'New high score' : 'Time!'}</p>
            <p className={`mt-1 text-6xl font-extrabold tabular-nums ${newBest ? 'text-pen' : ''}`}>{score.toLocaleString()}</p>
            <dl className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-2 text-sm">
              <div><dt className="text-muted">Right</dt><dd className="text-xl font-extrabold tabular-nums">{correct}/{answered}</dd></div>
              <div><dt className="text-muted">Best combo</dt><dd className="text-xl font-extrabold tabular-nums">{bestCombo}</dd></div>
              <div><dt className="text-muted">High score</dt><dd className="text-xl font-extrabold tabular-nums">{Math.max(best, score).toLocaleString()}</dd></div>
            </dl>
            <div className="mt-6 flex justify-center gap-3">
              <button onClick={begin} className="rounded-lg bg-pen px-5 py-2.5 font-bold text-sheet hover:opacity-90">Play again</button>
              <a href="#/arcade" className="rounded-lg border border-rule px-5 py-2.5 font-bold">Back to arcade</a>
            </div>
          </div>
          {log.some((x) => !x.right) && (
            <section className="mt-8">
              <h2 className="text-lg font-extrabold">Worth another look</h2>
              <ul className="mt-3 divide-y divide-rule border-y border-rule">
                {log.filter((x) => !x.right).slice(0, 8).map(({ q: m, picked }, k) => (
                  <li key={k} className="py-3">
                    <p className="font-bold leading-snug">{m.prompt}</p>
                    <p className="mt-1 text-sm"><span className="text-red line-through">{m.options[picked]}</span><span className="ml-3 text-green">{m.options[m.answer]}</span></p>
                    {m.explain && <p className="mt-1 text-sm text-muted">{m.explain}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
