import { lockKey } from './examSession'

/*
  Exam integrity layer ("proctor"). Active only while an exam attempt is running.

  What it does, all inside the browser:
    - fullscreen: asks for fullscreen and reports every exit; a grace timer adds a strike if the
      student does not come back in time
    - focus: reports switching tabs (visibilitychange) or windows (blur) as one "focus lost" strike
      per time away, with the time spent away
    - input: blocks the context menu, copy / cut / paste, drag-and-drop, and the common DevTools,
      view-source, save and print shortcuts (F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U, Ctrl/Cmd+S, Ctrl/Cmd+P)
    - single session: a localStorage heartbeat plus a BroadcastChannel make sure only one tab works
      on an attempt at a time

  What it cannot do: browsers do not let a page stop someone using a second device, another
  browser profile, a phone camera, OS-level screenshots, or DevTools opened from the menu.
  Some shortcuts (F12 in a few browsers, Cmd+Option+I on some macOS builds) never reach the page.
  Everything here deters casual cheating and leaves an honest log; strict proctoring needs a server
  (see examReceipt.js → buildSubmissionPayload).

  Events passed to onEvent: { type, at, strike, detail }
    strike: true   fullscreen-exit, fullscreen-timeout, focus-lost, session-takeover
    strike: false  focus-returned, fullscreen-restored, clipboard-blocked, shortcut-blocked,
                   context-menu-blocked, drop-blocked, print-attempt, fullscreen-unsupported, resumed
*/

const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null
export const fullscreenSupported = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)
export const isFullscreen = () => !!fsElement()

/** Must be called from a click or key handler (browsers require a user gesture). */
export async function enterFullscreen() {
  const el = document.documentElement
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' })
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
    return true
  } catch { return false }
}
export async function exitFullscreen() {
  try {
    if (!fsElement()) return
    if (document.exitFullscreen) await document.exitFullscreen()
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen()
  } catch { /* already out */ }
}

/** Describe a keyboard event as a blocked shortcut name, or null to let it through. */
function blockedShortcut(e) {
  const k = (e.key || '').toLowerCase()
  const mod = e.ctrlKey || e.metaKey
  if (k === 'f12') return 'F12 (DevTools)'
  if (mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) return `${e.metaKey ? 'Cmd' : 'Ctrl'}+Shift+${k.toUpperCase()} (DevTools)`
  if (e.metaKey && e.altKey && ['i', 'j', 'c'].includes(k)) return `Cmd+Option+${k.toUpperCase()} (DevTools)`
  if (mod && k === 'u') return 'View source'
  if (mod && k === 'p') return 'Print'
  if (mod && k === 's') return 'Save page'
  return null
}

export class ExamProctor {
  /**
   * @param {object} o
   * @param {object} o.config      integrity config (examPattern(subject).integrity)
   * @param {(e: object) => void} o.onEvent
   * @param {(s: object) => void} [o.onState]   { fullscreen, graceEndsAt, away }
   */
  constructor({ config, onEvent, onState }) {
    this.config = config
    this.onEvent = onEvent
    this.onState = onState || (() => {})
    this.state = { fullscreen: isFullscreen(), graceEndsAt: null, away: false }
    this.awaySince = null
    this.graceTimer = null
    this.listeners = []
    this.started = false
    this.unloading = false
  }

  emit(type, strike = false, detail) {
    // a reload or closing the tab also exits fullscreen and hides the page: that is not a strike
    // (the next page load logs "resumed" instead)
    if (this.unloading && strike) return
    this.onEvent({ type, at: Date.now(), strike, ...(detail ? { detail } : {}) })
  }
  setState(patch) { this.state = { ...this.state, ...patch }; this.onState(this.state) }
  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push(() => target.removeEventListener(type, fn, opts)) }

  start() {
    if (this.started) return
    this.started = true
    const c = this.config
    const capture = { capture: true }

    if (c.fullscreen) {
      if (!fullscreenSupported()) this.emit('fullscreen-unsupported')
      else {
        const onFs = () => {
          if (this.unloading) return
          const fs = isFullscreen()
          this.setState({ fullscreen: fs })
          if (!fs) { this.emit('fullscreen-exit', true); this.startGrace() } else { this.clearGrace(); this.emit('fullscreen-restored') }
        }
        this.on(document, 'fullscreenchange', onFs)
        this.on(document, 'webkitfullscreenchange', onFs)
        if (!isFullscreen()) this.startGrace()
      }
    }

    // One strike per time away, whether it began with blur (other window) or hidden (other tab).
    const leave = (via) => {
      if (this.awaySince) return
      this.awaySince = Date.now()
      this.setState({ away: true })
      this.emit('focus-lost', true, { via })
    }
    const back = () => {
      if (!this.awaySince) return
      const awayMs = Date.now() - this.awaySince
      this.awaySince = null
      this.setState({ away: false })
      this.emit('focus-returned', false, { awayMs })
    }
    this.on(document, 'visibilitychange', () => (document.hidden ? leave('tab') : back()))
    this.on(window, 'blur', () => leave('window'))
    this.on(window, 'focus', () => { if (!document.hidden) back() })

    if (c.blockClipboard) {
      for (const type of ['copy', 'cut', 'paste']) {
        this.on(document, type, (e) => { e.preventDefault(); this.emit('clipboard-blocked', false, { action: type }) }, capture)
      }
      this.on(document, 'dragstart', (e) => e.preventDefault(), capture)
      this.on(document, 'dragover', (e) => e.preventDefault(), capture)
      this.on(document, 'drop', (e) => { e.preventDefault(); this.emit('drop-blocked') }, capture)
    }
    this.on(document, 'contextmenu', (e) => { e.preventDefault(); this.emit('context-menu-blocked') }, capture)
    if (c.blockShortcuts) {
      this.on(window, 'keydown', (e) => {
        const name = blockedShortcut(e)
        if (!name) return
        e.preventDefault(); e.stopPropagation()
        this.emit('shortcut-blocked', false, { key: name })
      }, capture)
    }
    this.on(window, 'beforeprint', () => this.emit('print-attempt'))
    this.on(window, 'beforeunload', (e) => {
      e.preventDefault(); e.returnValue = ''
      // if the person cancels the "leave site?" prompt the page stays: watch again shortly after
      this.unloading = true
      clearTimeout(this.unloadTimer)
      this.unloadTimer = setTimeout(() => { this.unloading = false }, 1500)
    })
    this.on(window, 'pagehide', () => { this.unloading = true; clearTimeout(this.unloadTimer) })
    this.on(window, 'pageshow', (e) => { if (e.persisted) this.unloading = false })
  }

  startGrace() {
    if (!this.config.fullscreen || !fullscreenSupported()) return
    this.clearGrace()
    const secs = Math.max(3, this.config.graceSeconds ?? 15)
    this.setState({ graceEndsAt: Date.now() + secs * 1000 })
    this.graceTimer = setTimeout(() => {
      if (isFullscreen()) return this.clearGrace()
      this.emit('fullscreen-timeout', true, { graceSeconds: secs })
      this.startGrace() // keep counting until they return or strikes run out
    }, secs * 1000)
  }
  clearGrace() {
    clearTimeout(this.graceTimer)
    this.graceTimer = null
    if (this.state.graceEndsAt) this.setState({ graceEndsAt: null })
  }

  stop() {
    this.clearGrace()
    clearTimeout(this.unloadTimer)
    this.listeners.forEach((off) => off())
    this.listeners = []
    this.started = false
  }
}

/**
 * Single-active-session lock. One tab holds the lock for an attempt and refreshes a heartbeat
 * every 2 s; another tab that opens the same attempt sees a fresh heartbeat and is locked out
 * until it explicitly takes over (which is logged as a strike).
 */
export class SessionLock {
  constructor(attemptId, { onChange }) {
    this.id = attemptId
    this.key = lockKey(attemptId)
    this.tabId = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
    this.onChange = onChange
    this.status = 'idle' // 'held' | 'blocked'
    this.timer = null
    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(`sh-exam-${attemptId}`) : null
    if (this.channel) this.channel.onmessage = (m) => this.onMessage(m.data)
    this.onStorage = (e) => { if (e.key === this.key) this.check() }
    window.addEventListener('storage', this.onStorage)
    // a reload must not lock the reloaded page out of its own attempt
    this.onPageHide = () => this.drop()
    window.addEventListener('pagehide', this.onPageHide)
  }

  read() { try { return JSON.parse(localStorage.getItem(this.key) || 'null') } catch { return null } }
  write() { try { localStorage.setItem(this.key, JSON.stringify({ tabId: this.tabId, at: Date.now() })) } catch { /* ignore */ } }
  fresh(lock) { return lock && Date.now() - lock.at < 6000 }
  set(status) { if (status !== this.status) { this.status = status; this.onChange(status) } }

  acquire() {
    const lock = this.read()
    if (lock && lock.tabId !== this.tabId && this.fresh(lock)) { this.set('blocked'); this.poll(); return false }
    this.hold()
    this.channel?.postMessage({ type: 'claim', tabId: this.tabId })
    return true
  }
  hold() {
    this.write()
    this.set('held')
    clearInterval(this.timer)
    this.timer = setInterval(() => this.check(), 2000)
  }
  poll() {
    clearInterval(this.timer)
    this.timer = setInterval(() => this.check(), 2000)
  }
  check() {
    const lock = this.read()
    if (this.status === 'held') {
      if (lock && lock.tabId !== this.tabId && this.fresh(lock)) { this.set('blocked'); return }
      this.write()
    } else if (this.status === 'blocked' && (!lock || !this.fresh(lock))) {
      // the other tab closed: this one may continue
      this.hold()
    }
  }
  takeover() {
    this.hold()
    this.channel?.postMessage({ type: 'takeover', tabId: this.tabId })
  }
  onMessage(msg) {
    if (!msg || msg.tabId === this.tabId) return
    if (msg.type === 'takeover' && this.status === 'held') this.set('blocked')
    if (msg.type === 'claim' && this.status === 'held') { this.write(); this.channel?.postMessage({ type: 'busy', tabId: this.tabId }) }
    if (msg.type === 'busy' && this.status !== 'blocked') {
      // a tab that already held the lock answered our claim: if its heartbeat is newer, step back
      const lock = this.read()
      if (lock && lock.tabId === msg.tabId) this.set('blocked')
    }
  }
  drop() {
    clearInterval(this.timer)
    const lock = this.read()
    if (lock?.tabId === this.tabId) { try { localStorage.removeItem(this.key) } catch { /* ignore */ } }
  }
  release() {
    this.drop()
    window.removeEventListener('storage', this.onStorage)
    window.removeEventListener('pagehide', this.onPageHide)
    this.channel?.close()
    this.status = 'idle'
  }
}
