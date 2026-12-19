---
title: HTTP
unit: 4
summary: How the web's main protocol works — requests and responses, Keep-Alive, the HTTP methods, request bodies, and cookies in Java.
---

# Unit 4 — HTTP

## What is this chapter about?

HTTP is the language browsers and web servers speak. This short unit explains what a request and a response look like, how one connection can be reused (Keep-Alive), what GET, POST and the other methods do, and how Java stores and sends cookies for you.

## Core concepts

### The HTTP protocol

> **Definition:** **HTTP** (HyperText Transfer Protocol) is a stateless, text-based, request–response application protocol that runs over TCP, normally on port **80** (HTTPS on **443**).

- **Stateless** — the server does not remember earlier requests by itself.
- A **request** = request line (method, path, version) + headers + blank line + optional body.
- A **response** = status line (version, status code, message) + headers + blank line + optional body.

```
 REQUEST (client → server)            RESPONSE (server → client)
 ─────────────────────────            ──────────────────────────
 GET /index.html HTTP/1.1             HTTP/1.1 200 OK
 Host: www.example.com                Content-Type: text/html
 User-Agent: Java/21                  Content-Length: 1256
 Accept: text/html                    Set-Cookie: id=42

 (blank line, then body if any)       <html> ... the page ... </html>
```

> **Think of it like this:** ordering at a counter. You say what you want (request line), add details like "no sugar" (headers), maybe hand over a form (body). The counter replies with a status ("here you go" / "sold out"), some details, and your order.

> **Example:** opening the TU results page sends `GET /result HTTP/1.1` with `Host: tu.edu.np`. If the page exists the server replies `200 OK`; if not, `404 Not Found`.

### Keep-Alive (persistent connections)

> **Definition:** **HTTP Keep-Alive** (a persistent connection) keeps one TCP connection open so several HTTP requests and responses can be sent over it, instead of opening a new connection for each.

- HTTP/1.0 opened a new TCP connection for **every file** (page, each image, each CSS file) — each needs a slow TCP handshake.
- HTTP/1.1 keeps connections alive by default.

> **Think of it like this:** staying on one phone call until all your questions are answered, instead of hanging up and redialling for each question.

**System properties that control Keep-Alive in Java**

| Property | Meaning | Default |
|---|---|---|
| `http.keepAlive` | use persistent connections at all? | `true` |
| `http.maxConnections` | idle connections kept per host | `5` |
| `http.keepAlive.remainingData` | (newer JDKs) leftover data read so a connection can be reused | — |

**Significance:** turning Keep-Alive **off** helps when a server misbehaves with reused connections; raising `maxConnections` speeds up a crawler or client that makes many requests to one host. Fewer handshakes = lower latency and less server load.

```java
System.setProperty("http.keepAlive", "false");
System.setProperty("http.maxConnections", "10");
```

> **Line by line:**
> - `System.setProperty("http.keepAlive", "false")` — every request now gets its own TCP connection (closed after the response).
> - `System.setProperty("http.maxConnections", "10")` — when Keep-Alive is on, keep up to 10 idle connections per host ready for reuse. Set these **before** the first connection is made.

### HTTP methods

> **Definition:** an **HTTP method** (verb) tells the server what action the client wants on the resource named in the request line.

| Method | What it does | Body? | Safe? | Idempotent? |
|---|---|---|---|---|
| **GET** | fetch a resource; data in the URL | no | yes | yes |
| **POST** | send data to be processed (forms, uploads) | yes | no | no |
| **PUT** | upload / replace the resource at this URL | yes | no | yes |
| **DELETE** | remove the resource | no | no | yes |
| **HEAD** | like GET, but only headers come back | no | yes | yes |
| **OPTIONS** | ask which methods the server allows | no | yes | yes |
| **TRACE** | echo the request back (debugging) | no | yes | yes |

- **Safe** = does not change anything on the server (reading a notice board).
- **Idempotent** = doing it twice has the same effect as once (pressing a lift button twice). POST is **not** idempotent — submitting a payment form twice may pay twice.

> **Example:** viewing your exam form = **GET**; submitting the form = **POST**; checking if a PDF notice changed without downloading it = **HEAD** (read `Last-Modified`); an admin removing an old notice through an API = **DELETE**.

### The request body

- GET puts data in the **URL** (`/search?q=java`): visible, cached, length-limited.
- POST puts data in the **body** after the blank line: can be large, not shown in the address bar.
- `Content-Type` says what the body is: `application/x-www-form-urlencoded`, `application/json`, `multipart/form-data`.
- `Content-Length` says how many bytes the body has.

### Cookies

> **Definition:** a **cookie** is a small name=value piece of data that a server sends with `Set-Cookie` and the client stores and returns with `Cookie` on later requests, giving stateless HTTP a memory.

> **Think of it like this:** a cloakroom token. The server hands you token #42 (`Set-Cookie: id=42`); next time you show it (`Cookie: id=42`) and it knows who you are.

- Uses: login sessions, shopping carts, language preference.
- Attributes: **domain** and **path** (where it is sent), **Max-Age/Expires**, **Secure** (HTTPS only), **HttpOnly** (hidden from JavaScript).

**Cookies in Java** — off by default; switch them on with these classes:

| Class | Job |
|---|---|
| `CookieHandler` | abstract cookie handler; `CookieHandler.setDefault()` installs one |
| `CookieManager` | Java's ready-made `CookieHandler` (has a policy and a store) |
| `CookiePolicy` | the rule for which cookies to accept |
| `CookieStore` | the jar that holds accepted cookies |
| `HttpCookie` | one cookie: `getName()`, `getValue()`, `getDomain()`, `getPath()`, `getMaxAge()`, `getSecure()` |

> **Definition:** **`CookieManager`** is the concrete `CookieHandler` that accepts cookies according to a `CookiePolicy` and keeps them in a `CookieStore`; **`HttpCookie`** represents a single cookie with its name, value and attributes.

- Built-in policies: `CookiePolicy.ACCEPT_ALL`, `ACCEPT_NONE`, `ACCEPT_ORIGINAL_SERVER` (default — only cookies from the site you visited).
- Custom policy: implement `shouldAccept(URI uri, HttpCookie cookie)`.
- `CookieStore` methods: `add`, `get(uri)`, `getCookies()`, `getURIs()`, `remove`, `removeAll()`.

## Java code examples

### Example 1 — turn on cookies and read them back

```java
import java.net.CookieHandler;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.CookieStore;
import java.net.HttpCookie;
import java.net.URL;

public class CookieReader {
    public static void main(String[] args) throws Exception {
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(CookiePolicy.ACCEPT_ALL);
        CookieHandler.setDefault(manager);

        new URL("https://www.google.com/").openConnection().getContent();

        CookieStore jar = manager.getCookieStore();
        for (HttpCookie c : jar.getCookies()) {
            System.out.println(c.getName() + " = " + c.getValue()
                    + "  (domain " + c.getDomain() + ", max age " + c.getMaxAge() + " s)");
        }
    }
}
```

> **Line by line:**
> - `new CookieManager()` — creates Java's built-in cookie handler with an empty in-memory jar.
> - `setCookiePolicy(CookiePolicy.ACCEPT_ALL)` — keep every cookie (the default would keep only the original server's).
> - `CookieHandler.setDefault(manager)` — installs it; from now on every `URLConnection` stores `Set-Cookie` headers here and sends matching `Cookie` headers automatically.
> - `openConnection().getContent()` — visits the site so it can set cookies.
> - `manager.getCookieStore().getCookies()` — every cookie in the jar.
> - `c.getName()`, `getValue()`, `getDomain()`, `getMaxAge()` — the cookie's name, value, which site it belongs to and lifetime in seconds (-1 = until the program ends).

### Example 2 — a cookie policy that blocks .gov cookies

Asked in the 2024 paper.

```java
import java.net.CookieHandler;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.URI;

public class NoGovernmentCookies implements CookiePolicy {

    @Override
    public boolean shouldAccept(URI uri, HttpCookie cookie) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        String domain = cookie.getDomain() == null ? "" : cookie.getDomain().toLowerCase();
        if (host.endsWith(".gov") || domain.endsWith(".gov")) {
            return false;
        }
        return true;
    }

    public static void main(String[] args) {
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(new NoGovernmentCookies());
        CookieHandler.setDefault(manager);
        System.out.println("Cookie policy installed: .gov cookies will be refused.");
    }
}
```

> **Line by line:**
> - `implements CookiePolicy` — our class is a cookie rule; the interface has one method, `shouldAccept`.
> - `shouldAccept(URI uri, HttpCookie cookie)` — Java calls this for **every** cookie a server sends; `uri` is the site, `cookie` is the cookie.
> - `uri.getHost()` / `cookie.getDomain()` — can be `null`, so we replace null with `""` and lower-case both to compare safely.
> - `endsWith(".gov")` — true for `www.usa.gov` or a cookie for `.nasa.gov`.
> - `return false` — reject the cookie; `return true` — accept everything else.
> - `manager.setCookiePolicy(new NoGovernmentCookies())` and `CookieHandler.setDefault(manager)` — plug our rule into the manager and install it for the whole program.

### Example 3 — see the raw HTTP conversation with a socket

This shows that HTTP is just text over TCP.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.Socket;

public class RawHttp {
    public static void main(String[] args) throws Exception {
        try (Socket s = new Socket("example.com", 80)) {
            Writer out = new OutputStreamWriter(s.getOutputStream(), "US-ASCII");
            out.write("HEAD / HTTP/1.1\r\n");
            out.write("Host: example.com\r\n");
            out.write("Connection: close\r\n");
            out.write("\r\n");
            out.flush();

            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()));
            String line;
            while ((line = in.readLine()) != null) System.out.println(line);
        }
    }
}
```

> **Line by line:**
> - `new Socket("example.com", 80)` — a plain TCP connection to the web server's HTTP port.
> - `new OutputStreamWriter(..., "US-ASCII")` — HTTP headers are ASCII text.
> - `"HEAD / HTTP/1.1\r\n"` — the request line: method, path, version. HTTP lines end with `\r\n`.
> - `"Host: example.com\r\n"` — the only header HTTP/1.1 requires.
> - `"Connection: close\r\n"` — turns Keep-Alive off for this request so the server closes the socket after replying (our read loop then ends).
> - `out.write("\r\n")` — the blank line that ends the headers; `flush()` actually sends the bytes.
> - The read loop prints the status line (`HTTP/1.1 200 OK`) and response headers.

## Exam corner

### Most-asked questions from this unit

- **2025, Q9a** — What is a cookie? Explain `CookieManager` and `HttpCookie`. *(5)*
- **2024, Q4** — Significance of the Keep-Alive system properties; cookie policy that blocks `.gov` cookies. *(2 + 3)*
- **2019 batch, Q8a** — Short note on HTTP methods. *(2.5)*
- **2018 batch, Q16** — Define cookies; program to retrieve stored cookie information. *(5)*
- **2018 batch, Q18a** — Short note on HTTP. *(2.5)*
- **2017 batch, Q4** — Explain HTTP methods with examples. *(5)*

### Exam takeaways

> **Exam takeaways:**
> - **HTTP** = stateless request–response protocol over TCP, port **80** (HTTPS **443**).
> - Request = method + path + version, headers, blank line, body. Response = status code, headers, blank line, body.
> - **Keep-Alive** reuses one TCP connection; Java properties **`http.keepAlive`** and **`http.maxConnections`**.
> - Methods: **GET** read, **POST** submit, **PUT** replace, **DELETE** remove, **HEAD** headers only, **OPTIONS**, **TRACE**. GET/HEAD are safe; POST is not idempotent.
> - **Cookie** = name=value sent with `Set-Cookie`, returned with `Cookie`.
> - Java cookies: `CookieHandler.setDefault(new CookieManager())`; custom rule = `CookiePolicy.shouldAccept(URI, HttpCookie)`; read with `getCookieStore().getCookies()`.

**Key terms:** stateless · request line · status line · header · Keep-Alive · safe · idempotent · Content-Type · cookie · CookieManager · CookiePolicy · CookieStore · HttpCookie
