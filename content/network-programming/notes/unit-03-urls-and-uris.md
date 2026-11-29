---
title: URLs and URIs
unit: 3
summary: Web addresses in Java — the URL and URI classes, encoding form data, proxies, sending GET requests and logging in to protected sites.
---

# Unit 3 — URLs and URIs

## What is this chapter about?

Every web page, image and API has an address. This chapter shows how Java reads, splits, builds and fetches those addresses. It also covers how to safely put user text into a link, how to send traffic through a proxy, and how to log in to a password-protected page.

## Core concepts

### URI vs URL vs relative URL

- **URI** (Uniform Resource Identifier) — any string that *names* a thing. Like a person's name.
- **URL** (Uniform Resource Locator) — a URI that also says *where* the thing is and *how* to get it. Like a person's full home address. Every URL is a URI, but not every URI is a URL (for example `urn:isbn:9781449357672` names a book but doesn't say where to download it).
- **Relative URL** — a short address that only makes sense next to a base. Like saying "two doors down" instead of a full address.

```
 https://user@www.tu.edu.np:8080/notices/list.php?page=2#top
 └─┬─┘   └┬─┘ └─────┬──────┘└┬─┘└──────┬────────┘└──┬──┘└┬┘
 scheme  user     host     port      path        query  fragment
        info   └──── authority ────┘
```

| Part | Example | Meaning |
|---|---|---|
| scheme (protocol) | `https` | how to talk |
| user info | `user` | optional login name |
| host | `www.tu.edu.np` | which machine |
| port | `8080` | which program (default 80 for http, 443 for https) |
| path | `/notices/list.php` | which file or resource |
| query | `page=2` | extra data for the server |
| fragment (ref) | `top` | a spot inside the page |

### The `URL` class

**Creating URLs:**

```java
URL a = new URL("https://www.tu.edu.np/notices");          // from a full string
URL b = new URL("https", "www.tu.edu.np", "/notices");      // from parts
URL c = new URL(a, "results.html");                         // relative to a base
```

If the text isn't a valid URL, Java throws `MalformedURLException`. (From Java 20 the recommended style is `URI.create("...").toURL()`, but `new URL(...)` still compiles and is what exam answers use.)

**Retrieving data:**

| Method | What it gives |
|---|---|
| `openStream()` | an `InputStream` of the page's bytes — simplest way to download |
| `openConnection()` | a `URLConnection` so you can read headers too (unit 5) |
| `getContent()` | tries to turn the data into an object (rarely used) |

**Splitting a URL into pieces:** `getProtocol()`, `getHost()`, `getPort()`, `getDefaultPort()`, `getPath()`, `getQuery()`, `getRef()`, `getUserInfo()`, `getAuthority()`, `getFile()` (path + query).

`getPort()` returns **-1** if no port is written in the URL.

**Equality and conversion:** `equals()` compares two URLs, but it may do a DNS lookup (slow!). `sameFile()` compares while ignoring the fragment. `toURI()` converts to a `URI`; `toExternalForm()` gives the string back.

### The `URI` class

`java.net.URI` only *identifies* — it never connects to the network.

> **Think of it like this:** a `URL` is a car that can drive to the address. A `URI` is a map — great for reading and planning routes, but it won't take you anywhere.

- **Constructing:** `new URI("http://x.com/a b")` throws `URISyntaxException` for bad text; `URI.create(...)` is the same but throws an unchecked exception.
- **Parts:** `getScheme()`, `getHost()`, `getPort()`, `getPath()`, `getQuery()`, `getFragment()`, `getAuthority()`, plus `isAbsolute()` and `isOpaque()`.
- **Resolving relative URIs:** `base.resolve("../img/logo.png")` turns a relative link into a full one. `base.relativize(full)` does the reverse.
- **Equality and strings:** `equals()` compares the text parts — no DNS lookup. `toString()` keeps the encoded form; `toASCIIString()` makes it pure ASCII.

| | `URL` | `URI` |
|---|---|---|
| Purpose | locate **and fetch** | identify and parse only |
| Network access | yes (`openStream`, `openConnection`) | no |
| `equals()` | may do a DNS lookup | pure string compare |
| Relative links | `new URL(base, "x")` | `resolve()` and `relativize()` |
| Use it for | downloading | cleaning up and comparing links |

### x-www-form-urlencoded — `URLEncoder` and `URLDecoder`

URLs can only safely contain letters, digits and a few symbols. Spaces, `&`, `=`, Nepali text, etc. must be **encoded**.

> **Think of it like this:** sending a parcel through a machine that only accepts certain shapes. Encoding packs the odd-shaped items into standard boxes (`%XX`) and decoding unpacks them.

Rules of x-www-form-urlencoded:

- `a–z`, `A–Z`, `0–9` and `. - * _` stay the same.
- A space becomes `+`.
- Everything else becomes `%` followed by two hex digits for each UTF-8 byte (`&` → `%26`, `=` → `%3D`).

`URLEncoder.encode(text, "UTF-8")` encodes. `URLDecoder.decode(text, "UTF-8")` decodes.

Encode **each name and value separately**, then join them with `&` and `=`. Encoding the whole query would also scramble the separators.

### Proxies

A **proxy** is a middle-man server that forwards your requests — like asking a friend to post your letter. Offices and colleges use them for filtering and caching.

1. **System properties** — set for the whole program:
   `http.proxyHost`, `http.proxyPort`, `https.proxyHost`, `http.nonProxyHosts` (hosts to reach directly).
2. **The `Proxy` class** — choose a proxy for one connection:
   `new Proxy(Proxy.Type.HTTP, new InetSocketAddress("proxy.tu.edu.np", 8080))`, then `url.openConnection(proxy)`. Types: `DIRECT`, `HTTP`, `SOCKS`.
3. **The `ProxySelector` class** — a rule book that picks a proxy for *each* URL. Extend it, override `select(URI)` (return a list of proxies) and `connectFailed(...)` (called when a proxy fails), then install it with `ProxySelector.setDefault(...)`.

### Talking to server programs with GET

A **GET** request sends data in the query string: `search?q=java+socket&page=2`. To call a server-side program (like a search form) you:

1. Encode each value with `URLEncoder`.
2. Build the query string `name=value&name2=value2`.
3. Add it after `?` in the URL and open it.

### Password-protected sites

- **`Authenticator`** — a class you extend. When a site says "login required", Java calls your `getPasswordAuthentication()` method. Install it with `Authenticator.setDefault(...)`.
- **`PasswordAuthentication`** — a simple holder for a username and a password (`char[]`).
- **`JPasswordField`** — a Swing text box that shows dots instead of letters, used to ask the user for the password. `getPassword()` returns a `char[]`, which you can wipe after use (safer than a `String`).

## Java code examples

### Example 1 — split a URL into its parts

```java
import java.net.URL;

public class URLSplitter {
    public static void main(String[] args) throws Exception {
        // A URL with every part filled in
        URL u = new URL("https://user@www.tu.edu.np:8080/notices/list.php?page=2#top");

        System.out.println("Protocol:  " + u.getProtocol());   // https
        System.out.println("User info: " + u.getUserInfo());   // user
        System.out.println("Host:      " + u.getHost());       // www.tu.edu.np
        System.out.println("Port:      " + u.getPort());       // 8080 (-1 if missing)
        System.out.println("Path:      " + u.getPath());       // /notices/list.php
        System.out.println("Query:     " + u.getQuery());      // page=2
        System.out.println("Fragment:  " + u.getRef());        // top
        System.out.println("Authority: " + u.getAuthority());  // user@www.tu.edu.np:8080
    }
}
```

### Example 2 — download a web page

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URL;

public class PageDownloader {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/");

        // openStream() connects and gives us the page as a stream of bytes.
        // The reader turns bytes into text we can read line by line.
        try (BufferedReader in = new BufferedReader(
                new InputStreamReader(url.openStream(), "UTF-8"))) {

            String line;
            while ((line = in.readLine()) != null) {   // null means end of page
                System.out.println(line);
            }
        }
    }
}
```

### Example 3 — URLEncoder and URLDecoder

```java
import java.net.URLDecoder;
import java.net.URLEncoder;

public class EncodeDemo {
    public static void main(String[] args) throws Exception {
        String raw = "network programming & java=fun";

        // Encode: spaces -> +, & -> %26, = -> %3D
        String encoded = URLEncoder.encode(raw, "UTF-8");
        System.out.println(encoded);   // network+programming+%26+java%3Dfun

        // Decode it back to the original
        System.out.println(URLDecoder.decode(encoded, "UTF-8"));

        // Build a GET query safely: encode each value on its own
        String query = "q=" + URLEncoder.encode("java socket", "UTF-8")
                     + "&lang=" + URLEncoder.encode("en", "UTF-8");
        System.out.println("https://www.google.com/search?" + query);
    }
}
```

### Example 4 — resolve a relative link with URI

```java
import java.net.URI;

public class ResolveDemo {
    public static void main(String[] args) {
        URI base = URI.create("https://www.tu.edu.np/notices/2024/list.html");

        // "../img/logo.png" means: go up one folder, then into img/
        URI full = base.resolve("../img/logo.png");
        System.out.println(full);                         // https://www.tu.edu.np/notices/img/logo.png

        System.out.println("Host: " + full.getHost());   // parts work just like URL
        System.out.println("Absolute? " + full.isAbsolute());
    }
}
```

### Example 5 — a ProxySelector that skips the proxy for local sites

```java
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.ProxySelector;
import java.net.SocketAddress;
import java.net.URI;
import java.util.List;

public class CollegeProxySelector extends ProxySelector {
    // The college proxy everybody else should use
    private final Proxy college = new Proxy(Proxy.Type.HTTP, new InetSocketAddress("proxy.college.edu.np", 8080));

    @Override
    public List<Proxy> select(URI uri) {
        // Local sites go direct; everything else goes through the proxy
        if (uri.getHost() != null && uri.getHost().endsWith(".local")) {
            return List.of(Proxy.NO_PROXY);
        }
        return List.of(college);
    }

    @Override
    public void connectFailed(URI uri, SocketAddress proxy, IOException e) {
        // Called when the proxy can't be reached — just report it
        System.err.println("Proxy failed for " + uri + ": " + e.getMessage());
    }

    public static void main(String[] args) {
        ProxySelector.setDefault(new CollegeProxySelector());   // install for the whole program
    }
}
```

### Example 6 — log in to a protected site with Authenticator

```java
import java.net.Authenticator;
import java.net.PasswordAuthentication;

public class SimpleLogin extends Authenticator {
    @Override
    protected PasswordAuthentication getPasswordAuthentication() {
        // Java calls this only when a site asks for a login.
        // getRequestingHost() tells you which site is asking.
        System.out.println("Login requested by " + getRequestingHost());
        return new PasswordAuthentication("student", "secret".toCharArray());
    }

    public static void main(String[] args) {
        Authenticator.setDefault(new SimpleLogin());   // every URL connection will use it
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q8a** — Short note on `ProxySelector`. *(2.5)*
- **2024, Q3** — x-www-form-urlencoded `URLEncoder` and `URLDecoder` with examples. *(2.5 + 2.5)*
- **2024, Q9** — Write a program to download a web page. *(5)*
- **2019 batch, Q9a** — Differentiate the `URL` and `URI` classes with applications. *(5)*
- **2018 batch, Q14** — Define the `URL` class; program to split a URL. *(5)*

### Quick revision cheat sheet

1. **URL = locate and fetch; URI = identify and parse only.** URI never touches the network.
2. Split a URL with `getProtocol`, `getHost`, `getPort` (-1 if absent), `getPath`, `getQuery`, `getRef`.
3. Download with `url.openStream()` wrapped in a `BufferedReader`.
4. Encoding: space → `+`, symbols → `%XX`. Encode each value separately, always with `"UTF-8"`.
5. Proxies: system properties, `Proxy` per connection, `ProxySelector` per URL (`select` + `connectFailed`). Logins: `Authenticator` + `PasswordAuthentication`.
