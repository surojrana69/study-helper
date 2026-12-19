import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { ExamProctor, SessionLock, enterFullscreen, fullscreenSupported, isFullscreen } from '../lib/examIntegrity'
import { ShieldIcon } from './Icons'

const GuardContext = createContext({ strikes: 0, maxStrikes: 0, fullscreen: true, lock: 'held' })
export const useExamGuard = () => useContext(GuardContext)

const NOTICES = {
  'clipboard-blocked': (d) => `${d?.action ? d.action[0].toUpperCase() + d.action.slice(1) : 'Clipboard'} is turned off during the exam.`,
  'shortcut-blocked': (d) => `${d?.key || 'That shortcut'} is blocked during the exam.`,
  'context-menu-blocked': () => 'Right-click is turned off during the exam.',
  'drop-blocked': () => 'Dropping text into the exam is turned off.',
  'print-attempt': () => 'Printing was noted in the integrity log.',
}

/**
 * Wraps the exam workspace and runs the integrity layer while it is mounted.
 *
 * Props
 *   attemptId, config      integrity config from examPattern(subject).integrity
 *   strikes                strikes so far (the parent keeps the log, so reloads keep the count)
 *   onEvent(e)             every integrity event, for the parent to store
 *   onStrikeLimit()        called once when strikes reach config.maxStrikes
 *   onLockChange(status)   'checking' | 'held' | 'blocked' — only the tab holding the lock may save or submit
 */
export default function ExamGuard({ attemptId, config, strikes, onEvent, onStrikeLimit, onLockChange, children }) {
  const [lock, setLock] = useState(config.singleSession ? 'checking' : 'held')
  const [fs, setFs] = useState({ fullscreen: isFullscreen(), graceEndsAt: null, away: false })
  const [notice, setNotice] = useState(null)
  const [warning, setWarning] = useState(null)
  const [now, setNow] = useState(Date.now())
  const lockRef = useRef(null)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent
  const limitFired = useRef(false)
  const maxStrikes = config.maxStrikes || 0

  // single-session lock
  useEffect(() => {
    if (!config.singleSession) return
    const l = new SessionLock(attemptId, { onChange: setLock })
    lockRef.current = l
    l.acquire()
    return () => { l.release(); lockRef.current = null }
  }, [attemptId, config.singleSession])

  const onLockRef = useRef(onLockChange)
  onLockRef.current = onLockChange
  useEffect(() => { onLockRef.current?.(lock) }, [lock])

  // proctor runs only in the tab that holds the lock
  useEffect(() => {
    if (lock !== 'held') return
    const p = new ExamProctor({
      config,
      onState: setFs,
      onEvent: (e) => {
        onEventRef.current?.(e)
        const n = NOTICES[e.type]
        if (n) {
          setNotice({ text: n(e.detail), id: e.at })
        }
        if (e.type === 'focus-returned') setWarning({ kind: 'focus', awayMs: e.detail?.awayMs || 0, id: e.at })
      },
    })
    p.start()
    setFs(p.state)
    return () => p.stop()
  }, [lock, config])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 2600)
    return () => clearTimeout(t)
  }, [notice])

  useEffect(() => {
    if (!fs.graceEndsAt) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [fs.graceEndsAt])

  // only the tab that holds the attempt may end it
  useEffect(() => {
    if (lock === 'held' && maxStrikes && strikes >= maxStrikes && !limitFired.current) {
      limitFired.current = true
      onStrikeLimit?.()
    }
  }, [lock, strikes, maxStrikes, onStrikeLimit])

  const needFs = config.fullscreen && fullscreenSupported() && lock === 'held' && !fs.fullscreen
  const blocked = lock === 'blocked'
  const covered = needFs || blocked || lock === 'checking'
  const graceLeft = fs.graceEndsAt ? Math.max(0, Math.ceil((fs.graceEndsAt - now) / 1000)) : null
  const strikeText = maxStrikes ? `Strike ${Math.min(strikes, maxStrikes)} of ${maxStrikes}` : `${strikes} strike${strikes === 1 ? '' : 's'}`

  return (
    <GuardContext.Provider value={{ strikes, maxStrikes, fullscreen: fs.fullscreen, lock }}>
      <div inert={covered || undefined} aria-hidden={covered || undefined}
        className={covered ? 'pointer-events-none select-none blur-md' : ''}>
        {children}
      </div>

      {warning && !covered && (
        <div role="alert" className="pop-in fixed inset-x-3 top-16 z-[65] mx-auto flex max-w-xl items-start gap-3 rounded-xl border border-red/40 bg-red-soft px-4 py-3 shadow-lg">
          <ShieldIcon className="mt-0.5 shrink-0 text-red" />
          <div className="flex-1 text-sm">
            <p className="font-bold">You left the exam window{warning.awayMs >= 1000 ? ` for ${Math.round(warning.awayMs / 1000)} s` : ''}.</p>
            <p className="text-muted">This is recorded in the integrity log. {strikeText}{maxStrikes ? '; the exam is submitted automatically at the limit.' : '.'}</p>
          </div>
          <button onClick={() => setWarning(null)} className="rounded-md px-2 py-1 text-sm font-bold text-pen hover:bg-sheet">OK</button>
        </div>
      )}

      {notice && !covered && (
        <div className="toast-in pointer-events-none fixed inset-x-0 bottom-6 z-[65] mx-auto w-fit max-w-[90vw] rounded-full bg-ink px-4 py-2 text-sm text-paper shadow-lg" role="status">
          {notice.text}
        </div>
      )}

      {covered && (
        <div className="fixed inset-0 z-[75] grid place-items-center bg-paper/70 p-4" role="dialog" aria-modal="true" aria-labelledby="guard-title">
          <div className="pop-in w-full max-w-md rounded-2xl border border-rule bg-sheet p-6 text-center shadow-[0_24px_60px_-20px_rgb(15_23_42/.45)]">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-red-soft text-red"><ShieldIcon width={24} height={24} /></span>
            {lock === 'checking' && <p id="guard-title" className="mt-4 font-bold">Checking this exam session…</p>}
            {blocked && (
              <>
                <h2 id="guard-title" className="mt-4 text-xl font-extrabold">This attempt is open in another tab</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">An exam attempt can only be worked on in one tab or window at a time. Close the other one, or move the attempt here. Moving it is recorded as a strike.</p>
                <button onClick={() => { onEventRef.current?.({ type: 'session-takeover', at: Date.now(), strike: true }); lockRef.current?.takeover() }}
                  className="mt-5 w-full rounded-lg bg-pen py-2.5 font-bold text-sheet hover:opacity-90">Continue in this tab</button>
              </>
            )}
            {needFs && !blocked && (
              <>
                <h2 id="guard-title" className="mt-4 text-xl font-extrabold">Return to fullscreen</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">The exam runs in fullscreen. The questions stay hidden and the clock keeps running until you return.</p>
                {graceLeft != null && (
                  <p className="mt-3 text-sm"><span className="text-2xl font-extrabold tabular-nums text-red">{graceLeft}s</span><br />until another strike is added. {strikeText}.</p>
                )}
                <button autoFocus onClick={() => enterFullscreen()} className="mt-5 w-full rounded-lg bg-pen py-2.5 font-bold text-sheet hover:opacity-90">Return to fullscreen</button>
              </>
            )}
          </div>
        </div>
      )}
    </GuardContext.Provider>
  )
}
