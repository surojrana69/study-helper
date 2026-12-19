---
title: JSSE / secure socket / secure communication (short note)
questions: 2025-B8b, b2018-B18c, b2017-B8a
---
> **Definition:** **secure communication** protects data in transit so it cannot be read, changed or faked. On the internet it uses **SSL/TLS**. **JSSE** (Java Secure Socket Extension, package `javax.net.ssl`) is Java's TLS API, and a **secure socket** (`SSLSocket`) is a socket whose data JSSE encrypts automatically.

- **Three guarantees:** confidentiality (encryption), authentication (server certificate signed by a CA), integrity (tampering detected).
- **Handshake:** client hello → server hello + certificate → certificate check → key exchange → encrypted data.
- **Classes:** `SSLSocketFactory`, `SSLSocket`, `SSLServerSocketFactory`, `SSLServerSocket`, `SSLContext`, `SSLSession`, `HandshakeCompletedListener`.
- **Client recipe:** `SSLSocketFactory.getDefault()` → `createSocket(host, 443)` → `startHandshake()` → use streams normally.
- Extras: choose cipher suites, reuse sessions (`SSLSession`), require client certificates (`setNeedClientAuth`).

> **Example:** HTTPS (port 443) for eSewa or internet banking — the padlock means a TLS secure socket is in use.

> **Exam takeaways:**
> - TLS = confidentiality + authentication + integrity.
> - JSSE = `javax.net.ssl`; `SSLSocketFactory` → `SSLSocket`.
