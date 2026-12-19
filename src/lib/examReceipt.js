/*
  Tamper-evident exam receipts.

  Every submitted, graded or aborted attempt appends one entry to a hash-chained ledger
  in localStorage ("sh:exam:ledger"). Each entry stores:

    payloadHash  SHA-256 of the canonical attempt record (answers, timestamps, violation log, grades)
    prevHash     entryHash of the previous ledger entry (so deleting or reordering entries shows)
    entryHash    SHA-256 of the entry itself
    signature    HMAC-SHA-256 of the entry with a per-device key

  The HMAC key is generated with Web Crypto as NON-EXTRACTABLE and kept in IndexedDB, so its
  bytes cannot be read back out with JavaScript. Hand-editing a score in localStorage breaks the
  payload hash; recomputing the hash is not enough because the signature cannot be redone
  without the key.

  Limits, stated plainly: anyone who opens DevTools can still ask the browser to sign with that
  key, or clear storage and start over. This deters casual edits; it is not proof. A server that
  keeps its own key and timer (see buildSubmissionPayload) is the only real verification.
*/

const LEDGER_KEY = 'sh:exam:ledger'
export const attemptKey = (id) => `sh:exam:attempt:${id}`

const readJSON = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v) } catch { return fallback }
}
const writeJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked */ } }

export const readLedger = () => readJSON(LEDGER_KEY, [])
export const readAttempt = (id) => readJSON(attemptKey(id), null)
export const saveAttempt = (attempt) => writeJSON(attemptKey(attempt.id), attempt)

// ---------- canonical JSON + hashing ----------

/** JSON with sorted keys and no undefined values, so the same data always hashes the same. */
export function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  return `{${Object.keys(value).filter((k) => value[k] !== undefined).sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
const subtle = () => globalThis.crypto?.subtle

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text)
  if (subtle()) return hex(await subtle().digest('SHA-256', data))
  return sha256Fallback(data)
}

// Plain-JS SHA-256 for insecure contexts (e.g. the dev server opened over a LAN IP), where crypto.subtle is missing.
function sha256Fallback(bytes) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const len = bytes.length
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6)
  padded.set(bytes); padded[len] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 4, len * 8)
  view.setUint32(padded.length - 8, Math.floor(len / 0x20000000))
  const w = new Uint32Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('')
}

// ---------- per-device signing key (IndexedDB) ----------

const DB = 'study-helper', STORE = 'keys', KEY_ID = 'exam-hmac'

function idb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('IndexedDB unavailable'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
const idbGet = (db, k) => new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
const idbPut = (db, k, v) => new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error) })

let keyPromise = null
/** { key: CryptoKey (non-extractable), keyId } or null when Web Crypto / IndexedDB are missing. */
export function deviceKey() {
  if (!keyPromise) {
    keyPromise = (async () => {
      if (!subtle()) return null
      try {
        const db = await idb()
        let rec = await idbGet(db, KEY_ID)
        if (!rec?.key) {
          const key = await subtle().generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
          rec = { key, keyId: (globalThis.crypto.randomUUID?.() || String(Date.now())).slice(0, 8), createdAt: Date.now() }
          await idbPut(db, KEY_ID, rec)
        }
        return rec
      } catch { return null }
    })()
  }
  return keyPromise
}

async function sign(text) {
  const k = await deviceKey()
  if (!k) return { signature: null, keyId: null, alg: 'SHA-256' }
  const sig = await subtle().sign('HMAC', k.key, new TextEncoder().encode(text))
  return { signature: hex(sig), keyId: k.keyId, alg: 'HMAC-SHA-256' }
}

async function verifySig(text, signatureHex, keyId) {
  const k = await deviceKey()
  if (!k || !signatureHex) return 'unsigned'
  if (k.keyId !== keyId) return 'other-key'
  const bytes = new Uint8Array(signatureHex.match(/../g).map((h) => parseInt(h, 16)))
  return (await subtle().verify('HMAC', k.key, bytes, new TextEncoder().encode(text))) ? 'ok' : 'bad'
}

// ---------- attempt payload ----------

/** The part of an attempt record that the receipt covers. */
export function attemptPayload(a) {
  return {
    id: a.id, subjectId: a.subjectId, status: a.status,
    paper: {
      kind: a.paper.kind, sourceId: a.paper.sourceId, seed: a.paper.seed, title: a.paper.title,
      fullMarks: a.paper.fullMarks, passMarks: a.paper.passMarks, durationMinutes: a.paper.durationMinutes,
      questions: a.paper.questions.map((q) => ({ key: q.key, source: q.source, ref: q.ref, group: q.group, max: q.max, optionOrder: q.optionOrder || null })),
    },
    startedAt: a.startedAt, endsAt: a.endsAt, submittedAt: a.submittedAt ?? null, submitReason: a.submitReason ?? null,
    answers: a.answers || {},
    violations: a.violations || [],
    grading: a.grading || null,
  }
}

// ---------- ledger ----------

/**
 * Append a receipt for an attempt. stage: 'submitted' | 'graded' | 'aborted'.
 * `summary` is a small, human-readable copy of the score so the ledger can be listed without the attempt.
 */
export async function appendReceipt(attempt, stage, summary = {}) {
  const ledger = readLedger()
  const prev = ledger[ledger.length - 1]
  const payloadHash = await sha256Hex(canonical(attemptPayload(attempt)))
  const core = {
    v: 1, seq: ledger.length, attemptId: attempt.id, subjectId: attempt.subjectId, stage,
    createdAt: Date.now(), payloadHash, prevHash: prev?.entryHash || null, summary,
  }
  const text = canonical(core)
  const entryHash = await sha256Hex(text)
  const sig = await sign(text)
  const entry = { ...core, entryHash, ...sig }
  writeJSON(LEDGER_KEY, [...ledger, entry])
  window.dispatchEvent(new CustomEvent('exam:ledger'))
  return entry
}

/**
 * Check every entry: entry hash, signature, chain link and the attempt record's payload hash.
 * Returns { entries: [{...entry, status, problems}], stats }.
 *   status: 'verified' | 'unsigned' (no Web Crypto) | 'other-key' (made on another browser or after a reset) | 'tampered' | 'missing'
 */
export async function verifyLedger() {
  const ledger = readLedger()
  const out = []
  const latestByAttempt = new Map()
  for (let i = 0; i < ledger.length; i++) {
    const e = ledger[i]
    const { entryHash, signature, keyId, alg, ...core } = e
    const problems = []
    const text = canonical(core)
    if ((await sha256Hex(text)) !== entryHash) problems.push('entry edited')
    if ((i === 0 ? null : ledger[i - 1].entryHash) !== core.prevHash) problems.push('chain broken')
    const sig = await verifySig(text, signature, keyId)
    if (sig === 'bad') problems.push('bad signature')
    const missing = !readAttempt(core.attemptId)
    // only the newest entry for an attempt must match the current record; older ones describe earlier stages
    latestByAttempt.set(core.attemptId, i)
    out.push({ ...e, problems, sig, missing, alg })
  }
  // payload check against the newest entry of each attempt
  for (const [id, i] of latestByAttempt) {
    const attempt = readAttempt(id)
    if (attempt && (await sha256Hex(canonical(attemptPayload(attempt)))) !== out[i].payloadHash) out[i].problems.push('attempt record edited')
  }
  for (const e of out) {
    e.status = e.problems.length ? 'tampered' : e.missing ? 'missing' : e.sig === 'ok' ? 'verified' : e.sig === 'other-key' ? 'other-key' : 'unsigned'
  }
  return { entries: out, stats: ledgerStats(out) }
}

/** Badge stats from verified graded receipts only (unsigned receipts count when Web Crypto is unavailable). */
export function ledgerStats(entries) {
  const latest = new Map()
  for (const e of entries) latest.set(e.attemptId, e)
  const graded = [...latest.values()].filter((e) => e.stage === 'graded' && (e.status === 'verified' || e.status === 'unsigned'))
  const fullPapers = graded.filter((e) => (e.summary?.fullMarks || 0) >= 40)
  return {
    attempts: latest.size,
    graded: graded.length,
    verifiedPasses: fullPapers.filter((e) => e.summary?.passed).length,
    bestPercent: Math.max(0, ...fullPapers.map((e) => e.summary?.percent || 0)),
    bestMockPercent: Math.max(0, ...fullPapers.filter((e) => e.summary?.kind === 'mock').map((e) => e.summary?.percent || 0)),
    cleanPasses: fullPapers.filter((e) => e.summary?.passed && !e.summary?.strikes).length,
    aborted: [...latest.values()].filter((e) => e.stage === 'aborted').length,
    tampered: entries.filter((e) => e.status === 'tampered').length,
  }
}

// ---------- optional backend ----------

/**
 * A self-describing submission an optional server can verify. The app never needs it offline;
 * "Export receipt" downloads it, and submitToBackend() posts it when an endpoint is configured.
 *
 * A server should not trust any client field. It should:
 *   - issue the attempt id, seed and start time itself (server-side timer) and reject late submits;
 *   - bind the attempt to a device / IP / session cookie (device lock);
 *   - re-grade objective answers from its own key;
 *   - optionally require Safe Exam Browser (check the SEB config-key / browser-exam-key headers)
 *     and webcam proctoring, which a web page cannot enforce on its own.
 */
export function buildSubmissionPayload(attempt, receipt) {
  return {
    schema: 'study-helper.exam-submission/v1',
    generatedAt: new Date().toISOString(),
    attempt: attemptPayload(attempt),
    receipt: receipt ? {
      seq: receipt.seq, stage: receipt.stage, payloadHash: receipt.payloadHash, prevHash: receipt.prevHash,
      entryHash: receipt.entryHash, signature: receipt.signature, keyId: receipt.keyId, alg: receipt.alg, summary: receipt.summary,
    } : null,
    client: {
      userAgent: navigator.userAgent,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screen: { w: screen.width, h: screen.height, dpr: devicePixelRatio },
      fullscreenSupported: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
      sebHint: /\bSEB\//.test(navigator.userAgent), // only a hint: a server must check SEB's request-hash headers
      clockSkewHint: null, // a server fills this by comparing its own clock with startedAt/submittedAt
    },
    serverChecks: { serverTimer: null, deviceLock: null, ipLock: null, webcam: null, safeExamBrowser: null },
  }
}

/** POST the payload when an endpoint is configured (subject.json exam.integrity.submitEndpoint or VITE_EXAM_ENDPOINT). */
export async function submitToBackend(payload, endpoint) {
  const url = endpoint || import.meta.env?.VITE_EXAM_ENDPOINT
  if (!url) return { skipped: true }
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'include' })
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
}
