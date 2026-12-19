---
title: Web cache (short note)
questions: 2025-B8c
---
> **Definition:** a **web cache** stores copies of previously downloaded web responses so later requests for the same resource can be served locally, saving time and bandwidth.

- **Where:** in the browser, in a proxy server (college/ISP), or in your own Java program.
- **Controlled by headers:** `Cache-Control: max-age=3600`, `no-cache`, `no-store`, `Expires`, `Last-Modified`, `ETag`. A conditional request (`If-Modified-Since`) gets **304 Not Modified** when the cached copy is still valid.
- **In Java:** extend `java.net.ResponseCache`, implement `get(URI, …)` (return a `CacheResponse`) and `put(URI, URLConnection)` (return a `CacheRequest`), install with `ResponseCache.setDefault(...)`. No cache is installed by default. `URLConnection.setUseCaches(false)` bypasses it for one connection.
- **Benefits:** faster pages, less network traffic, lower server load. **Risk:** stale (old) content.

> **Example:** a college proxy caches the TU logo; the 500th student gets it in milliseconds from the proxy instead of from the TU server.

> **Exam takeaways:**
> - Cache = stored copy for reuse; controlled by `Cache-Control`/`Expires`/`Last-Modified`.
> - Java: `ResponseCache` with `get`, `put`, `setDefault`.
