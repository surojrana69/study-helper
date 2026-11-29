---
title: HTTP
unit: 4
summary: How the web's main protocol works — requests and responses, Keep-Alive, the HTTP methods, request bodies, and cookies in Java.
---

# Unit 4 — HTTP

## What is this chapter about?

HTTP is the language browsers and web servers speak. This short chapter explains what a request and a response look like, how one connection can be reused, what GET, POST and the other methods do, and how Java stores and sends cookies for you.

## Core concepts

### How an HTTP conversation looks

HTTP (HyperText Transfer Protocol) runs on top of TCP, normally on port **80** (or **443** for HTTPS). The client sends a **request**; the server sends a **response**. Both are plain text headers, a blank line, then an optional body.

```
 REQUEST (client → server)            RESPONSE (server → client)
 ─────────────────────────            ──────────────────────────
 GET /index.html HTTP/1.1             HTTP/1.1 200 OK
 Host: www.example.com                Content-Type: text/html
 User-Agent: Java/21                  Content-Length: 1256
 Accept: text/html                    Set-Cookie: id=42
                                      
 (blank line, then body if any)       <html> ... the page ... </html>
```

> **Think of it like this:** ordering at a counter. You say what you want (request line), add details like "no sugar" (headers), and maybe hand over a form (body). The counter replies with a status ("here you go" or "sold out"), some details, and your order.

### Keep-Alive (persistent connections)

- Old HTTP/1.0 opened a **new TCP connection for every file** — the page, then each image, each CSS file. Setting up a TCP connection takes a "handshake" every time, which is slow.
- **Keep-Alive** keeps one connection open and sends many requests through it. HTTP/1.1 does this by default.

> **Think of it like this:** instead of hanging up and redialling for every question, you stay on the same phone call until you're done.

Java controls Keep-Alive with **system properties**:

| Property | Meaning | Default |
|---|---|---|
| `http.keepAlive` | use persistent connections at all? | `true` |
| `http.maxConnections` | how many idle connections to keep per host | `5` |
| `http.keepAlive.remainingData` | (newer JDKs) how much leftover data to read so the connection can be reused | — |

Why control them? Turning Keep-Alive **off** helps when a server misbehaves with reused connections. Raising `maxConnections` helps a crawler that talks to one host many times.

```java
System.setProperty("http.keepAlive", "false");      // one connection per request
System.setProperty("http.maxConnections", "10");    // or keep more idle ones ready
```

### HTTP methods

| Method | What it does | Body? | Safe? | Idempotent? |
|---|---|---|---|---|
| **GET** | fetch a resource; data goes in the URL | no | yes | yes |
| **POST** | send data to be processed (forms, uploads) | yes | no | no |
| **PUT** | upload / replace the resource at this URL | yes | no | yes |
| **DELETE** | remove the resource | no | no | yes |
| **HEAD** | like GET but only the headers come back | no | yes | yes |
| **OPTIONS** | ask which methods the server allows | no | yes | yes |
| **TRACE** | echo the request back, for debugging | no | yes | yes |

- **Safe** = doesn't change anything on the server, like *reading* a notice board.
- **Idempotent** = doing it twice has the same effect as once, like pressing a lift button twice. POST is not idempotent — submitting a payment form twice may pay twice.

### The request body

- GET puts data in the **URL**: `/search?q=java`. Everyone can see it, and it has a length limit.
- POST puts data in the **body**, after the blank line. It can be large and isn't shown in the address bar.
- The `Content-Type` header says what the body is: `application/x-www-form-urlencoded` (form data), `application/json`, `multipart/form-data` (file uploads).
- The `Content-Length` header says how many bytes the body has.

### Cookies

HTTP itself has **no memory** — each request is a stranger. A **cookie** is a small name=value note the server asks the browser to keep and send back next time.

> **Think of it like this:** a cloakroom token. The server hands you token #42 (`Set-Cookie: id=42`). Next time you show it (`Cookie: id=42`), and it knows who you are.

Cookies are used for logins, shopping carts and preferences. Each cookie has a **domain** and **path** (where it is sent), an expiry (`Max-Age`), and flags like `Secure` (HTTPS only) and `HttpOnly` (hidden from JavaScript).

**Cookies in Java** — by default Java ignores cookies. You switch them on:

| Class | Job |
|---|---|
| `CookieHandler` | the abstract "cookie department"; `setDefault()` installs one |
| `CookieManager` | Java's ready-made cookie handler |
| `CookiePolicy` | the rule for which cookies to accept |
| `CookieStore` | the jar that holds the cookies |
| `HttpCookie` | one cookie: `getName()`, `getValue()`, `getDomain()`, `getPath()`, `getMaxAge()` |

Built-in policies: `CookiePolicy.ACCEPT_ALL`, `ACCEPT_NONE`, `ACCEPT_ORIGINAL_SERVER` (default — only cookies from the site you actually visited). You can also write your own by implementing `shouldAccept(URI, HttpCookie)`.

`CookieStore` methods: `add(uri, cookie)`, `get(uri)`, `getCookies()`, `getURIs()`, `remove(uri, cookie)`, `removeAll()`.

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
        // 1. Create Java's cookie manager and accept every cookie
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(CookiePolicy.ACCEPT_ALL);

        // 2. Install it — from now on every URLConnection stores cookies here
        CookieHandler.setDefault(manager);

        // 3. Visit a site that sets cookies
        new URL("https://www.google.com/").openConnection().getContent();

        // 4. Look inside the cookie jar
        CookieStore jar = manager.getCookieStore();
        for (HttpCookie c : jar.getCookies()) {
            System.out.println(c.getName() + " = " + c.getValue()
                    + "  (domain " + c.getDomain() + ", max age " + c.getMaxAge() + " s)");
        }
    }
}
```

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
        // Java asks us about every cookie: return true to keep it, false to drop it
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        String domain = cookie.getDomain() == null ? "" : cookie.getDomain().toLowerCase();

        // Refuse if the site or the cookie's domain ends in .gov
        if (host.endsWith(".gov") || domain.endsWith(".gov")) {
            return false;
        }
        return true;   // everything else is fine
    }

    public static void main(String[] args) {
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(new NoGovernmentCookies());   // use our rule
        CookieHandler.setDefault(manager);                    // install it
        System.out.println("Cookie policy installed: .gov cookies will be refused.");
    }
}
```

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
            // Write the request by hand. Lines end with \r\n; a blank line ends the headers.
            Writer out = new OutputStreamWriter(s.getOutputStream(), "US-ASCII");
            out.write("HEAD / HTTP/1.1\r\n");
            out.write("Host: example.com\r\n");
            out.write("Connection: close\r\n");   // ask the server to close after replying
            out.write("\r\n");
            out.flush();                          // actually send it

            // Print whatever the server replies (status line + headers)
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()));
            String line;
            while ((line = in.readLine()) != null) System.out.println(line);
        }
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q9a** — What is a cookie? Explain `CookieManager` and `HttpCookie`. *(5)*
- **2024, Q4** — Significance of the Keep-Alive system properties; cookie policy that blocks `.gov` cookies. *(2 + 3)*
- **2019 batch, Q8a** — Short note on HTTP methods. *(2.5)*
- **2018 batch, Q16** — Define cookies; program to retrieve stored cookie information. *(5)*
- **2018 batch, Q18a** — Short note on HTTP. *(2.5)*
- **2017 batch, Q4** — Explain HTTP methods with examples. *(5)*

Cookies and HTTP methods have each been asked in three papers.

### Quick revision cheat sheet

1. HTTP = request (method, path, headers, body) and response (status, headers, body) over TCP port 80/443.
2. **Keep-Alive** reuses one TCP connection; control with `http.keepAlive` and `http.maxConnections`.
3. **GET** reads (data in URL), **POST** sends a body, **PUT** replaces, **DELETE** removes, **HEAD** gets headers only. Know which are safe and idempotent.
4. Cookies give HTTP a memory. Turn them on with `CookieHandler.setDefault(new CookieManager())`.
5. Custom rules: implement `CookiePolicy.shouldAccept(URI, HttpCookie)`; read cookies with `getCookieStore().getCookies()`.
