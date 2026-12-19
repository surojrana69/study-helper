import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { GENERAL_BADGES, subjectBadgeProgress } from './badges'
import { verifyLedger } from './examReceipt'

/*
  Everything about XP, levels, streaks and badges lives in one localStorage key: "sh:game".
  { xp, log: { 'YYYY-MM-DD': xp }, once: { key: time }, counters: {}, best: {},
    badges: { id: time }, last: { subjectId: {...} }, dailyGoal, examDate: { subjectId: 'YYYY-MM-DD' } }
*/
const KEY = 'sh:game'
const EMPTY = { xp: 0, log: {}, once: {}, counters: {}, best: {}, badges: {}, last: {}, dailyGoal: 60, examDate: {} }

export const LEVEL_TITLES = ['Loopback', 'Ping', 'Packet', 'Datagram', 'Handshake', 'Socket', 'Stream', 'Server', 'Protocol', 'Router', 'Backbone', 'Architect']
const xpForLevel = (n) => 50 * n * (n - 1) // 1:0  2:100  3:300  4:600  5:1000  6:1500 …

export function levelInfo(xp) {
  let level = 1
  while (xp >= xpForLevel(level + 1)) level++
  const floor = xpForLevel(level)
  const next = xpForLevel(level + 1)
  return {
    level,
    title: LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1],
    floor, next, into: xp - floor, span: next - floor,
    progress: (xp - floor) / (next - floor),
  }
}

export const dayKey = (d = new Date()) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
const shift = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export function streakInfo(log) {
  const has = (d) => (log[dayKey(d)] || 0) > 0
  const todayDone = has(new Date())
  let d = todayDone ? new Date() : shift(new Date(), -1)
  let count = 0
  while (has(d)) { count++; d = shift(d, -1) }
  // longest run ever, for badges
  const days = Object.keys(log).filter((k) => log[k] > 0).sort()
  let best = 0, run = 0, prev = null
  for (const k of days) {
    run = prev && dayKey(shift(new Date(`${prev}T12:00:00`), 1)) === k ? run + 1 : 1
    best = Math.max(best, run); prev = k
  }
  return { count, todayDone, best: Math.max(best, count) }
}

export function lastDays(log, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const d = shift(new Date(), i - n + 1)
    return { key: dayKey(d), xp: log[dayKey(d)] || 0, label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), isToday: i === n - 1 }
  })
}

function load() {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...EMPTY } }
}
const readStored = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {} } catch { return {} } }

function reducer(s, a) {
  switch (a.type) {
    case 'award': {
      if (a.key && s.once[a.key]) return s
      const counters = { ...s.counters }
      for (const [k, v] of Object.entries(a.counters || {})) counters[k] = (counters[k] || 0) + v
      const best = { ...s.best }
      for (const [k, { value, lower }] of Object.entries(a.best || {})) {
        if (best[k] == null || (lower ? value < best[k] : value > best[k])) best[k] = value
      }
      const day = dayKey()
      return {
        ...s,
        xp: s.xp + (a.xp || 0),
        log: a.xp ? { ...s.log, [day]: (s.log[day] || 0) + a.xp } : s.log,
        once: a.key ? { ...s.once, [a.key]: Date.now() } : s.once,
        counters, best,
      }
    }
    case 'unset': { const once = { ...s.once }; delete once[a.key]; return { ...s, once } }
    case 'badge': return s.badges[a.id] ? s : { ...s, badges: { ...s.badges, [a.id]: Date.now() } }
    case 'patch': return { ...s, ...a.patch }
    case 'reset': return { ...EMPTY }
    default: return s
  }
}

const GameContext = createContext(null)
export const useGame = () => useContext(GameContext)

export function GameProvider({ subjects, children }) {
  const [state, dispatch] = useReducer(reducer, null, load)
  const [toasts, setToasts] = useState([])
  const [burst, setBurst] = useState(0)
  const ref = useRef(state)
  ref.current = state
  // Exam stats come from the signed exam ledger, not from "sh:game", so editing XP by hand cannot fake exam badges.
  const [examStats, setExamStats] = useState({})
  useEffect(() => {
    let alive = true
    const load = () => verifyLedger().then((v) => { if (alive) setExamStats(v.stats) }).catch(() => {})
    load()
    window.addEventListener('exam:ledger', load)
    return () => { alive = false; window.removeEventListener('exam:ledger', load) }
  }, [])

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])

  const toast = useCallback((t) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((list) => [...list.slice(-3), { ...t, id }])
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), t.kind === 'xp' ? 2600 : 4200)
  }, [])

  /** Give XP. `key` makes it a one-time reward. Returns false if it was already given. */
  const award = useCallback(({ key, xp = 0, reason = '', counters, best, quiet }) => {
    const s = ref.current
    if (key && s.once[key]) return false
    const before = levelInfo(s.xp).level
    const after = levelInfo(s.xp + xp)
    dispatch({ type: 'award', key, xp, counters, best })
    ref.current = { ...s, xp: s.xp + xp, once: key ? { ...s.once, [key]: Date.now() } : s.once }
    if (xp && !quiet) toast({ kind: 'xp', xp, text: reason })
    if (after.level > before) {
      toast({ kind: 'level', text: `Level ${after.level}: ${after.title}`, sub: 'Level up! Keep going.' })
      setBurst((b) => b + 1)
    }
    return true
  }, [toast])

  const patch = useCallback((p) => dispatch({ type: 'patch', patch: p }), [])
  const setLast = useCallback((subjectId, entry) =>
    dispatch({ type: 'patch', patch: { last: { ...ref.current.last, [subjectId]: { ...entry, at: Date.now() } } } }), [])
  const resetAll = useCallback(() => dispatch({ type: 'reset' }), [])

  const streak = useMemo(() => streakInfo(state.log), [state.log])
  const level = useMemo(() => levelInfo(state.xp), [state.xp])

  /** Badge list with progress for one subject (general + that subject's own). */
  const badgesFor = useCallback((subject) => {
    const g = {
      ...state,
      bestStreak: streak.best,
      exam: examStats,
      bestOf: (k) => Math.max(0, ...Object.entries(state.best).filter(([x]) => x.startsWith(`${k}:`)).map(([, v]) => v)),
      lowestOf: (k) => Math.min(Infinity, ...Object.entries(state.best).filter(([x]) => x.startsWith(`${k}:`)).map(([, v]) => v)),
    }
    const ctx = subject && {
      subject, game: state,
      checked: readStored(`sh:${subject.id}:syllabus`),
      practised: readStored(`sh:${subject.id}:practised`),
    }
    const general = GENERAL_BADGES.map((b) => ({ ...b, progress: b.test(g) }))
    const own = (subject?.badges || []).map((b) => ({ ...b, id: `${subject.id}:${b.id}`, progress: subjectBadgeProgress(b.rule || {}, ctx) }))
    return [...own, ...general].map((b) => ({ ...b, earnedAt: state.badges[b.id] || null }))
  }, [state, streak.best, examStats])

  // Unlock badges whenever progress changes.
  useEffect(() => {
    const seen = new Set()
    for (const subject of subjects) {
      for (const b of badgesFor(subject)) {
        if (seen.has(b.id)) continue
        seen.add(b.id)
        if (!b.earnedAt && b.progress >= 1) {
          dispatch({ type: 'badge', id: b.id })
          toast({ kind: 'badge', text: b.title, sub: 'Badge unlocked', icon: b.icon })
          setBurst((x) => x + 1)
        }
      }
    }
  }, [badgesFor, subjects, toast])

  const value = useMemo(() => ({
    state, award, patch, setLast, resetAll, toast, toasts, burst, streak, level, badgesFor, examStats,
    unset: (key) => dispatch({ type: 'unset', key }),
  }), [state, award, patch, setLast, resetAll, toast, toasts, burst, streak, level, badgesFor, examStats])

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}
