---
title: URLConnections
unit: 5
summary: Opening a URLConnection, reading data and headers, caching, configuring the request, MIME types and HttpURLConnection with response codes.
---

# Unit 5 — URLConnections

## What is this chapter about?

`URL.openStream()` from unit 3 only gives you the page. A `URLConnection` gives you the whole conversation: the headers the server sends, control over the request you send, caching, timeouts and — with `HttpURLConnection` — the response code and the HTTP method. This unit carries many exam marks, so give it time.

## Core concepts

### Opening a URLConnection — the five steps

```
 1. URL u = new URL("...")            ─ make the address
 2. URLConnection uc = u.openConnection()  ─ get a connection object (not connected yet!)
 3. uc.setXxx(...)                    ─ configure: timeouts, headers, doOutput...
 4. uc.connect()  (or just start reading) ─ actually talk to the server
 5. uc.getInputStream() / getHeaderField(...) ─ read headers and data
```

> **Think of it like this:** `openConnection()` fills in a request form; nothing is posted yet. `connect()` (or reading) is when you drop the form in the box. Once posted, you can't change the form — settings must come first.

### Reading data from the server

`getInputStream()` returns the body as bytes. Wrap it in a `BufferedReader` for text or `BufferedInputStream` for binary files (images, PDFs).

### Reading headers

**Specific headers — six ready-made methods:**

| Method | Header | Example value |
|---|---|---|
| `getContentType()` | `Content-Type` | `text/html; charset=UTF-8` |
| `getContentLength()` | `Content-Length` | `1256` (−1 if unknown) |
| `getContentEncoding()` | `Content-Encoding` | `gzip` (null if none) |
| `getDate()` | `Date` | milliseconds since 1970 |
| `getLastModified()` | `Last-Modified` | milliseconds since 1970 (0 if unknown) |
| `getExpiration()` | `Expires` | milliseconds since 1970 (0 if none) |

**Any header — arbitrary header methods:**

| Method | Returns |
|---|---|
| `getHeaderField("Server")` | value of the named header |
| `getHeaderFieldKey(n)` | the *name* of header number n |
| `getHeaderField(n)` | the *value* of header number n (header 0 is the status line) |
| `getHeaderFieldInt(name, default)` | value as an int |
| `getHeaderFieldDate(name, default)` | value as a date in ms |
| `getHeaderFields()` | every header as a `Map<String, List<String>>` |

### Caches — web cache for Java

A **cache** keeps a copy of a page so the next request can be answered without downloading again.

> **Think of it like this:** photocopying a library book you use daily. Faster than walking to the library, but you must check now and then that the original hasn't changed.

- Servers control caching with headers: `Cache-Control: max-age=3600`, `no-cache`, `no-store`, `Expires`, `Last-Modified`, `ETag`.
- Java has a hook for caches: extend `ResponseCache`, write its `get()` and `put()` methods (returning `CacheResponse` / `CacheRequest`), and install it with `ResponseCache.setDefault(...)`. By default Java has **no** cache installed.
- Turn caching off for one connection with `setUseCaches(false)`.

### Configuring the connection — the protected fields

Each has a getter and setter; they must be set **before connecting**.

| Field | Setter | Meaning | Default |
|---|---|---|---|
| `url` | (read with `getURL()`) | the address this connection is for | — |
| `connected` | (set by `connect()`) | already connected? | false |
| `allowUserInteraction` | `setAllowUserInteraction(b)` | may it pop up a login box? | false |
| `doInput` | `setDoInput(b)` | will we read from it? | true |
| `doOutput` | `setDoOutput(b)` | will we write a body (POST)? | false |
| `ifModifiedSince` | `setIfModifiedSince(ms)` | only send if changed since this time | 0 |
| `useCaches` | `setUseCaches(b)` | allowed to use a cached copy? | true |

**Timeouts:** `setConnectTimeout(ms)` — how long to wait for the connection; `setReadTimeout(ms)` — how long to wait for data. Without them a dead server can freeze your program forever.

### Configuring the request header

`setRequestProperty("User-Agent", "StudyHelper/1.0")` sets a header you send. `addRequestProperty(...)` adds another value for the same name. `getRequestProperty(name)` reads it back.

### Writing data to a server (POST)

1. `setDoOutput(true)` — this also changes the method to POST for HTTP.
2. `getOutputStream()` and write your encoded form data.
3. Then read the response with `getInputStream()`.

### Security considerations

- An untrusted program (old applets) could only connect back to the host it came from.
- `getPermission()` tells you what permission a connection needs.
- Never put passwords in the URL (they end up in logs); send them in the body over HTTPS.
- Set timeouts so a slow server can't lock up your program.

### Guessing MIME media types

A **MIME type** labels what kind of data it is: `text/html`, `image/png`, `application/pdf`.

> **Think of it like this:** the label on a parcel — "fragile glass" or "books" — so the receiver knows how to open it.

- `URLConnection.guessContentTypeFromName("notes.pdf")` → guesses from the file extension.
- `URLConnection.guessContentTypeFromStream(in)` → guesses by peeking at the first bytes (e.g. PNG files start with `‰PNG`).

### HttpURLConnection

The subclass you get for `http:` and `https:` URLs. Cast to it: `(HttpURLConnection) url.openConnection()`.

**Request methods:** `setRequestMethod("GET" | "POST" | "HEAD" | "PUT" | "DELETE" | "OPTIONS" | "TRACE")`.

**Disconnecting:** `disconnect()` closes the underlying socket when you are done (Keep-Alive may otherwise keep it open).

**Handling server responses:**

| Method | Gives |
|---|---|
| `getResponseCode()` | the number, e.g. `200` |
| `getResponseMessage()` | the text, e.g. `"OK"` |
| `getErrorStream()` | the error page body when the code is 4xx/5xx |
| `setInstanceFollowRedirects(b)` | follow 3xx redirects automatically? (default true) |

**Response codes — five families:**

| Code | Family | Common examples |
|---|---|---|
| 1xx | information | 100 Continue |
| 2xx | success | **200 OK**, 201 Created, 204 No Content |
| 3xx | redirection | **301 Moved Permanently**, 302 Found, **304 Not Modified** |
| 4xx | client error | 400 Bad Request, **401 Unauthorized**, 403 Forbidden, **404 Not Found** |
| 5xx | server error | **500 Internal Server Error**, 503 Service Unavailable |

`HttpURLConnection` has constants for these: `HTTP_OK` (200), `HTTP_NOT_FOUND` (404) and so on.

**Proxies:** `url.openConnection(proxy)` sends this one connection through a `Proxy` (unit 3). `usingProxy()` tells you if one was used.

**Streaming mode:** normally Java stores your whole POST body in memory to count its length. For big uploads use `setFixedLengthStreamingMode(bytes)` (when you know the size) or `setChunkedStreamingMode(chunkSize)` (when you don't).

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

        // Step 2: get a connection object (nothing sent yet)
        URLConnection uc = url.openConnection();

        // Step 3: configure before connecting
        uc.setConnectTimeout(5000);   // wait at most 5 s to connect
        uc.setReadTimeout(5000);      // and 5 s for each read

        // Steps 4–5: getInputStream() connects and gives us the body
        try (BufferedReader in = new BufferedReader(new InputStreamReader(uc.getInputStream(), "UTF-8"))) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

### Example 2 — read headers with the header-specific methods

```java
import java.net.URL;
import java.net.URLConnection;
import java.util.Date;

public class HeaderViewer {
    public static void main(String[] args) throws Exception {
        URLConnection uc = new URL("https://example.com/").openConnection();

        // The six ready-made header methods
        System.out.println("Content-type:     " + uc.getContentType());
        System.out.println("Content-length:   " + uc.getContentLength());     // -1 if not sent
        System.out.println("Content-encoding: " + uc.getContentEncoding());   // null if not sent
        System.out.println("Date:             " + new Date(uc.getDate()));
        System.out.println("Last modified:    " + new Date(uc.getLastModified()));
        System.out.println("Expires:          " + new Date(uc.getExpiration()));
    }
}
```

### Example 3 — print every header

```java
import java.net.URL;
import java.net.URLConnection;

public class AllHeaders {
    public static void main(String[] args) throws Exception {
        URLConnection uc = new URL("https://example.com/").openConnection();

        // Header 0 is the status line, which has no key. Then 1, 2, 3... until null.
        for (int i = 0; ; i++) {
            String value = uc.getHeaderField(i);
            if (value == null) break;                 // no more headers
            String key = uc.getHeaderFieldKey(i);     // null for the status line
            System.out.println((key == null ? "" : key + ": ") + value);
        }
    }
}
```

### Example 4 — HttpURLConnection with response codes

```java
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class StatusCheck {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/no-such-page");

        // Cast to the HTTP subclass to get HTTP-only methods
        HttpURLConnection http = (HttpURLConnection) url.openConnection();
        http.setRequestMethod("GET");      // HEAD, POST, PUT, DELETE... also allowed

        int code = http.getResponseCode();           // e.g. 404
        String message = http.getResponseMessage();  // e.g. "Not Found"
        System.out.println(code + " " + message);

        // Success codes come with getInputStream(); errors come with getErrorStream()
        InputStream body = (code >= 400) ? http.getErrorStream() : http.getInputStream();
        System.out.println("Body available: " + (body != null));

        http.disconnect();   // free the socket
    }
}
```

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
        // Encode each value, then join with & and =
        String body = "name=" + URLEncoder.encode("Sita Sharma", "UTF-8")
                    + "&course=" + URLEncoder.encode("CACS 355", "UTF-8");

        HttpURLConnection http = (HttpURLConnection) new URL("https://httpbin.org/post").openConnection();
        http.setDoOutput(true);                       // we will send a body → POST
        http.setRequestMethod("POST");
        http.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");

        // Write the body
        try (Writer out = new OutputStreamWriter(http.getOutputStream(), "UTF-8")) {
            out.write(body);
        }

        // Read the reply
        System.out.println("Status: " + http.getResponseCode());
        try (BufferedReader in = new BufferedReader(new InputStreamReader(http.getInputStream()))) {
            in.lines().forEach(System.out::println);
        }
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q4** — Process of opening a URL connection and reading data from the server. *(5)*
- **2025, Q8c** — Short note on web cache. *(2.5)*
- **2025, Q9b** — Purpose and use of HTTP response codes, with common examples. *(1 + 4)*
- **2024, Q2** — Process of reading the header using URLConnection. *(5)*
- **2019 batch, Q4** — Define `URLConnection`; read headers with header-specific methods. *(5)*

Reading headers has been asked twice — learn Example 2 and Example 3 together.

### Quick revision cheat sheet

1. Steps: `URL` → `openConnection()` → configure → `connect()`/read → read headers and body. **Configure before connecting.**
2. Six header methods: `getContentType`, `getContentLength`, `getContentEncoding`, `getDate`, `getLastModified`, `getExpiration`. Any header: `getHeaderFieldKey(n)` + `getHeaderField(n)` until null.
3. Fields: `doInput` (true), `doOutput` (false → set true for POST), `useCaches`, `ifModifiedSince`, `allowUserInteraction`; plus `setConnectTimeout` / `setReadTimeout`.
4. `HttpURLConnection`: `setRequestMethod`, `getResponseCode`, `getResponseMessage`, `getErrorStream`, `disconnect`, streaming modes.
5. Codes: 2xx success, 3xx redirect (304 = use cache), 4xx your mistake (404), 5xx server's mistake (500).
