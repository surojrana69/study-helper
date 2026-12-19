---
title: URLConnections
unit: 5
summary: Opening a URLConnection, reading data and headers, caching, configuring the request, MIME types and HttpURLConnection with response codes.
---

# Unit 5 — URLConnections

## What is this chapter about?

`URL.openStream()` (unit 3) only gives you the page. A `URLConnection` gives you the whole conversation: the headers the server sends, control over the request you send, caching, timeouts and — with `HttpURLConnection` — the response code and the HTTP method. This unit carries many exam marks.

## Core concepts

### The `URLConnection` class

> **Definition:** `java.net.URLConnection` is an abstract class representing an active connection to the resource a URL points to; it lets a program configure the request, read the response headers and read or write the data.

### Opening a URLConnection — the five steps

```
 1. URL u = new URL("...")                    make the address
 2. URLConnection uc = u.openConnection()     connection object (not connected yet!)
 3. uc.setXxx(...)                            configure: timeouts, headers, doOutput…
 4. uc.connect()  (or just start reading)     actually talk to the server
 5. uc.getInputStream() / getHeaderField(…)   read headers and data
```

> **Think of it like this:** `openConnection()` fills in a request form — nothing is posted yet. `connect()` (or the first read) drops the form in the box. After that you can't change the form, so **settings must come first**.

> **Example:** a Java app that checks whether the TU notices page has changed: open a connection, `setIfModifiedSince(lastVisit)`, connect, and if the server answers 304 it skips the download.

### Reading data from the server

`getInputStream()` returns the response body as bytes. Wrap it in a `BufferedReader` for text or a `BufferedInputStream` for binary files (images, PDFs).

### Reading headers

**Header-specific methods (six ready-made ones):**

| Method | Header | Example value |
|---|---|---|
| `getContentType()` | `Content-Type` | `text/html; charset=UTF-8` |
| `getContentLength()` | `Content-Length` | `1256` (−1 if unknown) |
| `getContentEncoding()` | `Content-Encoding` | `gzip` (null if none) |
| `getDate()` | `Date` | ms since 1 Jan 1970 |
| `getLastModified()` | `Last-Modified` | ms since 1970 (0 if unknown) |
| `getExpiration()` | `Expires` | ms since 1970 (0 if none) |

**Arbitrary header methods (any header):**

| Method | Returns |
|---|---|
| `getHeaderField("Server")` | value of a named header |
| `getHeaderFieldKey(n)` | the **name** of header n |
| `getHeaderField(n)` | the **value** of header n (header 0 is the status line) |
| `getHeaderFieldInt(name, default)` | value as an int |
| `getHeaderFieldDate(name, default)` | value as a date in ms |
| `getHeaderFields()` | all headers as `Map<String, List<String>>` |

### Web cache

> **Definition:** a **web cache** stores copies of previously fetched responses so later requests for the same resource can be answered locally, saving time and bandwidth.

> **Think of it like this:** photocopying a library book you use daily — faster than walking to the library, but now and then you check that the original hasn't changed.

- Servers control caching with headers: `Cache-Control: max-age=3600`, `no-cache`, `no-store`, `Expires`, `Last-Modified`, `ETag`.
- Java hook: extend **`ResponseCache`**, implement `get()` (return a `CacheResponse`) and `put()` (return a `CacheRequest`), install with `ResponseCache.setDefault(...)`. Java has **no** cache installed by default.
- Turn caching off for one connection: `setUseCaches(false)`.

> **Example:** a college proxy caches the TU logo image; the 500th student gets it from the proxy in milliseconds instead of from the TU server.

### Configuring the connection — protected fields

Each field has a getter and setter and must be set **before connecting** (otherwise `IllegalStateException`).

| Field | Setter | Meaning | Default |
|---|---|---|---|
| `url` | (read with `getURL()`) | the address | — |
| `connected` | (set by `connect()`) | already connected? | false |
| `allowUserInteraction` | `setAllowUserInteraction(b)` | may it show a login box? | false |
| `doInput` | `setDoInput(b)` | will we read? | true |
| `doOutput` | `setDoOutput(b)` | will we write a body (POST)? | false |
| `ifModifiedSince` | `setIfModifiedSince(ms)` | only send if changed since | 0 |
| `useCaches` | `setUseCaches(b)` | may use a cached copy? | true |

**Timeouts:** `setConnectTimeout(ms)` (wait for the connection) and `setReadTimeout(ms)` (wait for data). Without them a dead server can freeze your program.

**Request headers:** `setRequestProperty("User-Agent", "StudyHelper/1.0")`, `addRequestProperty(...)`, `getRequestProperty(name)`.

### Writing data to a server (POST)

1. `setDoOutput(true)` — for HTTP this also switches the method to POST.
2. `getOutputStream()` and write the encoded form data.
3. Read the response with `getInputStream()`.

### Security considerations

- Untrusted code (old applets) could only connect back to its own host; `getPermission()` says what permission a connection needs.
- Never put passwords in a URL (they end up in logs); send them in the body over HTTPS.
- Always set timeouts.

### Guessing MIME media types

> **Definition:** a **MIME type** (media type) is a label such as `text/html`, `image/png` or `application/pdf` that tells the receiver what kind of data a body contains.

- `URLConnection.guessContentTypeFromName("notes.pdf")` → guesses from the extension (`application/pdf`).
- `URLConnection.guessContentTypeFromStream(in)` → peeks at the first bytes (PNG files start with `‰PNG`).

### HttpURLConnection

> **Definition:** `java.net.HttpURLConnection` is the subclass of `URLConnection` for `http:`/`https:` URLs; it adds the request method, response codes, redirects and `disconnect()`.

Get it by casting: `(HttpURLConnection) url.openConnection()`.

- **Request method:** `setRequestMethod("GET" | "POST" | "HEAD" | "PUT" | "DELETE" | "OPTIONS" | "TRACE")`.
- **Disconnecting:** `disconnect()` closes the underlying socket.
- **Responses:** `getResponseCode()` (200), `getResponseMessage()` ("OK"), `getErrorStream()` (error page for 4xx/5xx), `setInstanceFollowRedirects(b)`.
- **Proxies:** `url.openConnection(proxy)`; `usingProxy()`.
- **Streaming mode:** for big uploads, `setFixedLengthStreamingMode(bytes)` or `setChunkedStreamingMode(chunk)` so Java doesn't buffer the whole body in memory.

### HTTP response codes

> **Definition:** an **HTTP response code** is the three-digit number in the status line that tells the client the result of its request; the first digit gives the family.

| Code | Family | Common examples |
|---|---|---|
| 1xx | information | 100 Continue |
| 2xx | success | **200 OK**, 201 Created, 204 No Content |
| 3xx | redirection | **301 Moved Permanently**, 302 Found, **304 Not Modified** |
| 4xx | client error | 400 Bad Request, **401 Unauthorized**, 403 Forbidden, **404 Not Found** |
| 5xx | server error | **500 Internal Server Error**, 503 Service Unavailable |

**Purpose in URL connections:** the program checks the code to decide what to do — read the body (2xx), follow the new address or use the cache (3xx), fix the request or log in (4xx), retry later (5xx). Constants: `HttpURLConnection.HTTP_OK` (200), `HTTP_NOT_FOUND` (404), `HTTP_INTERNAL_ERROR` (500).

> **Example:** on result day the TU site may return **503** (overloaded); a well-written client waits and retries instead of crashing.

## Java code examples

### Example 1 — open a connection and read the data

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URL;
import java.net.URLConnection;

public class ReadWithConnection {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/");
        URLConnection uc = url.openConnection();
        uc.setConnectTimeout(5000);
        uc.setReadTimeout(5000);
        try (BufferedReader in = new BufferedReader(new InputStreamReader(uc.getInputStream(), "UTF-8"))) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

> **Line by line:**
> - `url.openConnection()` — step 2: creates the connection object; **no network traffic yet**.
> - `setConnectTimeout(5000)` / `setReadTimeout(5000)` — step 3: configure before connecting; give up after 5 s instead of hanging.
> - `uc.getInputStream()` — steps 4–5: connects automatically (no need to call `connect()`), sends the request and returns the body.
> - `InputStreamReader(..., "UTF-8")` + `BufferedReader` — turn bytes into lines of text.
> - `while ((line = in.readLine()) != null)` — print each line until the end of the body.

### Example 2 — read headers with the header-specific methods

```java
import java.net.URL;
import java.net.URLConnection;
import java.util.Date;

public class HeaderViewer {
    public static void main(String[] args) throws Exception {
        URLConnection uc = new URL("https://example.com/").openConnection();
        System.out.println("Content-type:     " + uc.getContentType());
        System.out.println("Content-length:   " + uc.getContentLength());
        System.out.println("Content-encoding: " + uc.getContentEncoding());
        System.out.println("Date:             " + new Date(uc.getDate()));
        System.out.println("Last modified:    " + new Date(uc.getLastModified()));
        System.out.println("Expires:          " + new Date(uc.getExpiration()));
    }
}
```

> **Line by line:**
> - `new URL(...).openConnection()` — make the connection object; the first header method call connects.
> - `getContentType()` — e.g. `text/html; charset=UTF-8`: what kind of data and which character set.
> - `getContentLength()` — body size in bytes, or **-1** if the server didn't send it.
> - `getContentEncoding()` — e.g. `gzip` if compressed, **null** if not.
> - `new Date(uc.getDate())` — `getDate()` returns milliseconds since 1970; wrapping in `Date` prints a readable time.
> - `getLastModified()` / `getExpiration()` — when the page last changed / when a cached copy expires (0 if not sent, which prints as 1970).

### Example 3 — print every header

```java
import java.net.URL;
import java.net.URLConnection;

public class AllHeaders {
    public static void main(String[] args) throws Exception {
        URLConnection uc = new URL("https://example.com/").openConnection();
        for (int i = 0; ; i++) {
            String value = uc.getHeaderField(i);
            if (value == null) break;
            String key = uc.getHeaderFieldKey(i);
            System.out.println((key == null ? "" : key + ": ") + value);
        }
    }
}
```

> **Line by line:**
> - `for (int i = 0; ; i++)` — loop with no fixed end; we stop when the headers run out.
> - `uc.getHeaderField(i)` — value of header number `i`; header 0 is the status line (`HTTP/1.1 200 OK`).
> - `if (value == null) break;` — `null` means there is no header `i`, so we're done.
> - `uc.getHeaderFieldKey(i)` — the header's name (`Content-Type`); `null` for the status line, so we print the value alone.

### Example 4 — HttpURLConnection with response codes

```java
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class StatusCheck {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/no-such-page");
        HttpURLConnection http = (HttpURLConnection) url.openConnection();
        http.setRequestMethod("GET");

        int code = http.getResponseCode();
        String message = http.getResponseMessage();
        System.out.println(code + " " + message);

        InputStream body = (code >= 400) ? http.getErrorStream() : http.getInputStream();
        System.out.println("Body available: " + (body != null));
        http.disconnect();
    }
}
```

> **Line by line:**
> - `(HttpURLConnection) url.openConnection()` — for an `https:` URL the object really is an `HttpURLConnection`; the cast unlocks HTTP-only methods.
> - `setRequestMethod("GET")` — choose the HTTP method (GET is the default).
> - `getResponseCode()` — connects and returns the number from the status line, e.g. **404**.
> - `getResponseMessage()` — the text after it, e.g. `Not Found`.
> - `code >= 400 ? getErrorStream() : getInputStream()` — for errors, `getInputStream()` would throw an exception; the error page body is in `getErrorStream()`.
> - `http.disconnect()` — releases the socket when we're finished.

### Example 5 — POST form data

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

public class FormPoster {
    public static void main(String[] args) throws Exception {
        String body = "name=" + URLEncoder.encode("Sita Sharma", "UTF-8")
                    + "&course=" + URLEncoder.encode("CACS 355", "UTF-8");

        HttpURLConnection http = (HttpURLConnection) new URL("https://httpbin.org/post").openConnection();
        http.setDoOutput(true);
        http.setRequestMethod("POST");
        http.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");

        try (Writer out = new OutputStreamWriter(http.getOutputStream(), "UTF-8")) {
            out.write(body);
        }

        System.out.println("Status: " + http.getResponseCode());
        try (BufferedReader in = new BufferedReader(new InputStreamReader(http.getInputStream()))) {
            in.lines().forEach(System.out::println);
        }
    }
}
```

> **Line by line:**
> - `URLEncoder.encode("Sita Sharma", "UTF-8")` — encode each value so the space becomes `+`; then join `name=…&course=…`.
> - `setDoOutput(true)` — we will send a body; required before `getOutputStream()`.
> - `setRequestMethod("POST")` and `setRequestProperty("Content-Type", ...)` — tell the server it is form data.
> - `http.getOutputStream()` + `out.write(body)` — send the body; closing the writer finishes the request body.
> - `getResponseCode()` — waits for the server's answer (200 on success).
> - `in.lines().forEach(System.out::println)` — print the reply body line by line.

## Exam corner

### Most-asked questions from this unit

- **2025, Q4** — Process of opening a URL connection and reading data from the server. *(5)*
- **2025, Q8c** — Short note on web cache. *(2.5)*
- **2025, Q9b** — Purpose and use of HTTP response codes, with common examples. *(1 + 4)*
- **2024, Q2** — Process of reading the header using URLConnection. *(5)*
- **2019 batch, Q4** — Define `URLConnection`; read headers with header-specific methods. *(5)*

### Exam takeaways

> **Exam takeaways:**
> - Steps: `URL` → `openConnection()` → **configure** → `connect()`/read → headers and body. Configure **before** connecting.
> - Six header methods: `getContentType`, `getContentLength`, `getContentEncoding`, `getDate`, `getLastModified`, `getExpiration`.
> - Any header: loop `getHeaderFieldKey(n)` + `getHeaderField(n)` until `null`.
> - Fields: `doInput` (true), `doOutput` (false → true for POST), `useCaches`, `ifModifiedSince`, `allowUserInteraction`; plus `setConnectTimeout` / `setReadTimeout`.
> - Web cache: `ResponseCache` (`get` / `put` / `setDefault`); `setUseCaches(false)` to skip it.
> - `HttpURLConnection`: `setRequestMethod`, `getResponseCode`, `getResponseMessage`, `getErrorStream`, `disconnect`.
> - Codes: **2xx success, 3xx redirect (304 = use cache), 4xx client error (404), 5xx server error (500)**.

**Key terms:** URLConnection · openConnection · header field · doOutput · ifModifiedSince · timeout · ResponseCache · MIME type · HttpURLConnection · response code · getErrorStream · streaming mode
