---
title: HTTP (short note)
questions: b2018-B18a
---
> **Definition:** **HTTP** (HyperText Transfer Protocol) is the stateless, text-based, request–response application protocol of the web. It runs over TCP on port **80** (HTTPS, HTTP over TLS, on port **443**).

- **Request:** request line (`GET /index.html HTTP/1.1`), headers (`Host`, `User-Agent`, `Accept`), blank line, optional body.
- **Response:** status line (`HTTP/1.1 200 OK`), headers (`Content-Type`, `Content-Length`, `Set-Cookie`), blank line, body.
- **Methods:** GET, POST, PUT, DELETE, HEAD, OPTIONS, TRACE.
- **Status codes:** 2xx success, 3xx redirect, 4xx client error, 5xx server error.
- **Stateless** — cookies add state; **Keep-Alive** reuses one TCP connection for many requests (HTTP/1.1 default).
- In Java: `URL.openStream()`, `URLConnection`, `HttpURLConnection` (`setRequestMethod`, `getResponseCode`).

> **Example:** opening the TU website sends `GET / HTTP/1.1` with `Host: tu.edu.np`; the server replies `200 OK` with the HTML.

> **Exam takeaways:**
> - Stateless request–response over TCP port 80/443.
> - Request line + headers + body; status line + headers + body.
