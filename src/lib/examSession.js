import { useSyncExternalStore } from 'react'

/*
  The active exam attempt, shared by every component (and every tab) through localStorage.

    sh:exam:active          { id, subjectId, paper, startedAt, endsAt, config, status: 'running' }
    sh:exam:draft:<id>      { answers, flagged, visited, current, warned, savedAt }   autosaved
    sh:exam:log:<id>        [ { type, at, strike, detail } ]                           integrity log
    sh:exam:lock:<id>       { tabId, at }                                              single-tab heartbeat

  While an attempt is active the App hides study aids and keeps every route on #/exam.
*/

const ACTIVE = 'sh:exam:active'
export const draftKey = (id) => `sh:exam:draft:${id}`
export const logKey = (id) => `sh:exam:log:${id}`
export const lockKey = (id) => `sh:exam:lock:${id}`

const read = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v) } catch { return fallback }
}
const write = (key, value) => {
  try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
}

let current = read(ACTIVE, null)
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === ACTIVE || e.key === null) { current = read(ACTIVE, null); emit() }
  })
}

export const getActiveExam = () => current
export function setActiveExam(value) {
  current = value
  write(ACTIVE, value)
  emit()
}
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

/** The running attempt, or null. Re-renders on changes from this tab or another one. */
export const useActiveExam = () => useSyncExternalStore(subscribe, getActiveExam, () => null)

export const readDraft = (id) => read(draftKey(id), null)
export const saveDraft = (id, draft) => write(draftKey(id), { ...draft, savedAt: Date.now() })
export const readLog = (id) => read(logKey(id), [])
export function appendLog(id, event) {
  const log = [...readLog(id), event]
  write(logKey(id), log)
  return log
}

/** Remove the working keys of an attempt once it is stored as a finished attempt record. */
export function clearWorkingState(id) {
  write(draftKey(id), null)
  write(logKey(id), null)
  write(lockKey(id), null)
}

/** Attempts started in this page load. An attempt that is running but not in here was resumed after a reload. */
export const startedHere = new Set()
