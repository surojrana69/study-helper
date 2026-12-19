import { useEffect, useRef, useState } from 'react'
import { useStored } from '../lib/store'
import { useGame } from '../lib/game'
import { getActiveExam } from '../lib/examSession'
import { PauseIcon, PlayIcon, ResetIcon, TimerIcon } from './Icons'

const LENGTH = { focus: 25 * 60_000, break: 5 * 60_000 }
const FOCUS_XP = 25
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// A soft two-note chime made with Web Audio — no sound files needed.
function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[660, 880].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = f; o.type = 'sine'
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.22)
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.22 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.22 + 0.6)
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.22); o.stop(ctx.currentTime + i * 0.22 + 0.7)
    })
  } catch { /* sound is optional */ }
}

/**
 * Pomodoro timer for the top bar. State lives in localStorage with an end
 * timestamp, so it keeps counting across reloads and pages.
 */
export default function FocusTimer() {
  const { award, toast, state } = useGame()
  const [t, setT] = useStored('sh:focus', { mode: 'focus', running: false, endAt: 0, left: LENGTH.focus, sound: true })
  const [now, setNow] = useState(Date.now())
  const [open, setOpen] = useState(false)
  const wrap = useRef(null)

  const remaining = t.running ? t.endAt - now : t.left
  const total = LENGTH[t.mode]

  useEffect(() => {
    if (!t.running) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [t.running])

  // Session finished (never during an exam attempt: the timer is paused and hidden then)
  useEffect(() => {
    if (!t.running || remaining > 0 || getActiveExam()) return
    if (t.sound) chime()
    if (t.mode === 'focus') {
      award({ key: `focus:${t.endAt}`, xp: FOCUS_XP, reason: 'Focus session done', counters: { pomodoros: 1, [`pomodoros:${new Date().toDateString()}`]: 1 } })
      setT({ ...t, mode: 'break', running: true, endAt: Date.now() + LENGTH.break, left: LENGTH.break })
    } else {
      toast({ kind: 'level', text: 'Break over', sub: 'Ready for another round?' })
      setT({ ...t, mode: 'focus', running: false, endAt: 0, left: LENGTH.focus })
    }
  }, [remaining, t, award, toast, setT])

  // "Focus 25" on the Home page starts a session from outside this component.
  useEffect(() => {
    const go = () => {
      setNow(Date.now())
      setT((cur) => (cur.running && cur.mode === 'focus' ? cur : { ...cur, mode: 'focus', running: true, endAt: Date.now() + LENGTH.focus, left: LENGTH.focus }))
      setOpen(true)
    }
    window.addEventListener('focus:start', go)
    return () => window.removeEventListener('focus:start', go)
  }, [setT])

  // Exam mode pauses a running session so it cannot finish (and award XP) during the exam.
  useEffect(() => {
    const pause = () => setT((cur) => (cur.running ? { ...cur, running: false, left: Math.max(0, cur.endAt - Date.now()) } : cur))
    window.addEventListener('focus:pause', pause)
    return () => window.removeEventListener('focus:pause', pause)
  }, [setT])

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const start = () => { setNow(Date.now()); setT({ ...t, running: true, endAt: Date.now() + t.left }) }
  const pause = () => setT({ ...t, running: false, left: Math.max(0, t.endAt - Date.now()) })
  const reset = (mode = t.mode) => setT({ ...t, mode, running: false, endAt: 0, left: LENGTH[mode] })
  const today = state.counters[`pomodoros:${new Date().toDateString()}`] || 0
  const active = t.running || t.left !== LENGTH[t.mode]

  return (
    <div ref={wrap} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Focus timer"
        className={`flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm tabular-nums ${active ? (t.mode === 'focus' ? 'bg-pen-soft font-bold text-pen' : 'bg-green-soft font-bold text-green') : 'text-muted hover:bg-desk hover:text-ink'}`}>
        <TimerIcon width={17} height={17} />
        <span className={active ? '' : 'hidden sm:inline'}>{active ? fmt(remaining) : 'Focus'}</span>
      </button>

      {open && (
        <div className="pop-in absolute right-0 top-11 z-40 w-72 rounded-xl border border-rule bg-sheet p-4 shadow-[0_18px_40px_-12px_rgb(15_23_42/.35)]">
          <div role="radiogroup" aria-label="Timer mode" className="grid grid-cols-2 rounded-lg bg-desk p-1 text-sm">
            {[['focus', 'Focus 25'], ['break', 'Break 5']].map(([m, l]) => (
              <button key={m} role="radio" aria-checked={t.mode === m} onClick={() => reset(m)}
                className={`rounded-md py-1.5 ${t.mode === m ? 'bg-sheet font-bold shadow-sm' : 'text-muted'}`}>{l}</button>
            ))}
          </div>
          <p className="mt-4 text-center text-5xl font-extrabold tabular-nums tracking-tight">{fmt(remaining)}</p>
          <div className="mx-auto mt-3 h-1.5 w-full overflow-hidden rounded-full bg-desk">
            <div className={`h-full rounded-full ${t.mode === 'focus' ? 'bg-pen' : 'bg-green'}`} style={{ width: `${(1 - remaining / total) * 100}%`, transition: 'width .5s linear' }} />
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={t.running ? pause : start}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-pen py-2 font-bold text-sheet hover:opacity-90">
              {t.running ? <><PauseIcon width={16} height={16} /> Pause</> : <><PlayIcon width={16} height={16} /> {active ? 'Resume' : 'Start'}</>}
            </button>
            <button onClick={() => reset()} className="rounded-lg border border-rule px-3 text-muted hover:text-ink" aria-label="Reset timer"><ResetIcon width={17} height={17} /></button>
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            {t.mode === 'focus' ? `Finish a session for +${FOCUS_XP} XP.` : 'Stand up, drink water, look away from the screen.'} Sessions today: {today}
          </p>
          <label className="mt-2 flex items-center justify-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={t.sound} onChange={(e) => setT({ ...t, sound: e.target.checked })} className="accent-[var(--color-pen)]" />
            Chime when time is up
          </label>
        </div>
      )}
    </div>
  )
}
