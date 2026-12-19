---
title: URLs and URIs
unit: 3
summary: Web addresses in Java — the URL and URI classes, encoding form data, proxies, sending GET requests and logging in to protected sites.
---

# Unit 3 — URLs and URIs

## What is this chapter about?

Every web page, image and API has an address. This unit shows how Java reads, splits, builds and fetches those addresses, how to safely put user text into a link, how to send traffic through a proxy, and how to log in to a password-protected page.

## Core concepts

### URI, URL and relative URL

> **Definition:** a **URI** (Uniform Resource Identifier) is a string that names a resource; a **URL** (Uniform Resource Locator) is a URI that also says where the resource is and which protocol fetches it. Every URL is a URI, but not every URI is a URL.

- `urn:isbn:9781449357672` is a URI (it names a book) but not a URL (it doesn't say where to download it).
- A **relative URL** (`../img/logo.png`) only makes sense next to a base URL, like saying "two doors down".

> **Think of it like this:** a URI is a person's name; a URL is their full home address with directions.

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

> **Definition:** `java.net.URL` represents a URL and can **open a connection** to the resource it points to.

**Creating URLs**

```java
URL a = new URL("https://www.tu.edu.np/notices");          // from a full string
URL b = new URL("https", "www.tu.edu.np", "/notices");      // from parts
URL c = new URL(a, "results.html");                         // relative to a base
```

> **Line by line:**
> - `new URL("https://...")` — parses a full address; throws `MalformedURLException` if the text is not a valid URL or the protocol is unknown.
> - `new URL("https", host, file)` — builds the same thing from separate parts.
> - `new URL(a, "results.html")` — resolves a relative link against base `a`, giving `https://www.tu.edu.np/results.html`.

(From Java 20 the preferred style is `URI.create("...").toURL()`, but `new URL(...)` still compiles and is what exam answers use.)

**Retrieving data:** `openStream()` (bytes of the page — simplest download), `openConnection()` (a `URLConnection` to read headers too, unit 5), `getContent()` (tries to turn data into an object).

**Splitting a URL:** `getProtocol()`, `getHost()`, `getPort()` (**-1** if none written), `getDefaultPort()`, `getPath()`, `getQuery()`, `getRef()`, `getUserInfo()`, `getAuthority()`, `getFile()` (path + query).

**Comparing:** `equals()` may do a DNS lookup (slow); `sameFile()` ignores the fragment; `toURI()` converts; `toExternalForm()` gives the string.

### The `URI` class

> **Definition:** `java.net.URI` represents a URI as text only — it parses, compares and resolves addresses but **never connects** to the network.

> **Think of it like this:** a `URL` is a car that can drive to the address; a `URI` is a map — great for reading and planning routes, but it won't take you anywhere.

- **Create:** `new URI("...")` throws `URISyntaxException` for bad text; `URI.create("...")` throws an unchecked exception.
- **Parts:** `getScheme()`, `getHost()`, `getPort()`, `getPath()`, `getQuery()`, `getFragment()`, `isAbsolute()`, `isOpaque()`.
- **Resolve:** `base.resolve("../img/logo.png")` turns a relative link into a full one; `base.relativize(full)` does the reverse.
- **Equality:** pure text comparison, no DNS.

| | `URL` | `URI` |
|---|---|---|
| Purpose | locate **and fetch** | identify and parse only |
| Network access | yes (`openStream`, `openConnection`) | no |
| `equals()` | may do a DNS lookup | pure string compare |
| Relative links | `new URL(base, "x")` | `resolve()` and `relativize()` |
| Use it for | downloading | cleaning up and comparing links |

> **Example:** a web crawler stores every link as a `URI` (fast to compare, removes duplicates, resolves `../` links), and turns one into a `URL` only when it is time to download that page.

### x-www-form-urlencoded — `URLEncoder` and `URLDecoder`

> **Definition:** **x-www-form-urlencoded** is the encoding that makes text safe to put in a URL query or form body: letters, digits and `. - * _` stay, a space becomes `+`, and every other byte becomes `%XX` (hex). `URLEncoder.encode()` applies it; `URLDecoder.decode()` reverses it.

> **Think of it like this:** a parcel machine that only accepts standard boxes. Encoding packs odd-shaped items (spaces, `&`, Nepali text) into standard `%XX` boxes; decoding unpacks them.

- `&` → `%26`, `=` → `%3D`, space → `+`, `नेपाल` → several `%XX` (one per UTF-8 byte).
- Encode **each name and value separately**, then join with `=` and `&`. Encoding the whole query would also scramble the separators.
- Always pass `"UTF-8"`.

> **Example:** a search box sends `q=java socket & rmi`. Unencoded, the `&` would start a new parameter. Encoded: `q=java+socket+%26+rmi`.

### Proxies

> **Definition:** a **proxy server** is an intermediate server that forwards a client's requests to other servers, used for filtering, caching and access control.

> **Think of it like this:** asking a friend to post your letter — the post office sees your friend, not you.

1. **System properties** (whole program): `http.proxyHost`, `http.proxyPort`, `https.proxyHost`, `http.nonProxyHosts`.
2. **`Proxy` class** (one connection): `new Proxy(Proxy.Type.HTTP, new InetSocketAddress("proxy.tu.edu.np", 8080))`, then `url.openConnection(proxy)`. Types: `DIRECT`, `HTTP`, `SOCKS`.
3. **`ProxySelector`** (a rule per URL): extend it, override `select(URI)` (return a list of proxies) and `connectFailed(URI, SocketAddress, IOException)` (called when a proxy fails), install with `ProxySelector.setDefault(...)`.

> **Definition:** **`ProxySelector`** is an abstract class that chooses which proxy (or none) to use for each URI a program connects to.

### Talking to server programs with GET

> **Definition:** a **GET** request sends its data in the URL's query string, e.g. `search?q=java+socket&page=2`.

Steps: (1) encode each value with `URLEncoder`, (2) build `name=value&name2=value2`, (3) append after `?` and open the URL.

### Password-protected sites

- **`Authenticator`** — extend it; when a site replies "login required", Java calls your `getPasswordAuthentication()`. Install with `Authenticator.setDefault(...)`.
- **`PasswordAuthentication`** — holds a username and a password (`char[]`).
- **`JPasswordField`** — a Swing box showing dots; `getPassword()` returns a `char[]` you can wipe after use (safer than a `String`).

## Java code examples

### Example 1 — split a URL into its parts

```java
import java.net.URL;

public class URLSplitter {
    public static void main(String[] args) throws Exception {
        URL u = new URL("https://user@www.tu.edu.np:8080/notices/list.php?page=2#top");
        System.out.println("Protocol:  " + u.getProtocol());
        System.out.println("User info: " + u.getUserInfo());
        System.out.println("Host:      " + u.getHost());
        System.out.println("Port:      " + u.getPort());
        System.out.println("Path:      " + u.getPath());
        System.out.println("Query:     " + u.getQuery());
        System.out.println("Fragment:  " + u.getRef());
        System.out.println("Authority: " + u.getAuthority());
    }
}
```

> **Line by line:**
> - `new URL("...")` — parses the string once; every getter then just returns a piece of it (no network access).
> - `getProtocol()` → `https` · `getUserInfo()` → `user` · `getHost()` → `www.tu.edu.np`.
> - `getPort()` → `8080`; it would be **-1** if no port were written (use `getDefaultPort()` to get 443).
> - `getPath()` → `/notices/list.php` · `getQuery()` → `page=2` · `getRef()` → `top` (the fragment).
> - `getAuthority()` → `user@www.tu.edu.np:8080` (user info + host + port).

### Example 2 — download a web page

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URL;

public class PageDownloader {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/");
        try (BufferedReader in = new BufferedReader(
                new InputStreamReader(url.openStream(), "UTF-8"))) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

> **Line by line:**
> - `new URL("https://example.com/")` — the page to download.
> - `url.openStream()` — connects to the server, sends a GET request and returns the response body as an `InputStream`.
> - `new InputStreamReader(..., "UTF-8")` — decodes the bytes as UTF-8 text.
> - `new BufferedReader(...)` — lets us read whole lines; `try (...)` closes the stream automatically.
> - `while ((line = in.readLine()) != null)` — reads until `readLine()` returns `null`, which means the page has ended.
> - `System.out.println(line)` — prints the HTML; to save it, write each line to a `FileWriter` instead.

### Example 3 — URLEncoder and URLDecoder

```java
import java.net.URLDecoder;
import java.net.URLEncoder;

public class EncodeDemo {
    public static void main(String[] args) throws Exception {
        String raw = "network programming & java=fun";
        String encoded = URLEncoder.encode(raw, "UTF-8");
        System.out.println(encoded);
        System.out.println(URLDecoder.decode(encoded, "UTF-8"));

        String query = "q=" + URLEncoder.encode("java socket", "UTF-8")
                     + "&lang=" + URLEncoder.encode("en", "UTF-8");
        System.out.println("https://www.google.com/search?" + query);
    }
}
```

> **Line by line:**
> - `URLEncoder.encode(raw, "UTF-8")` — prints `network+programming+%26+java%3Dfun`: spaces → `+`, `&` → `%26`, `=` → `%3D`.
> - `URLDecoder.decode(encoded, "UTF-8")` — reverses it and prints the original text.
> - `"q=" + URLEncoder.encode("java socket", ...)` — encodes **only the value**, so the `=` and `&` we add ourselves stay as separators.
> - The last line prints a ready GET URL: `https://www.google.com/search?q=java+socket&lang=en`.

### Example 4 — resolve a relative link with URI

```java
import java.net.URI;

public class ResolveDemo {
    public static void main(String[] args) {
        URI base = URI.create("https://www.tu.edu.np/notices/2024/list.html");
        URI full = base.resolve("../img/logo.png");
        System.out.println(full);
        System.out.println("Host: " + full.getHost());
        System.out.println("Absolute? " + full.isAbsolute());
    }
}
```

> **Line by line:**
> - `URI.create(...)` — builds a URI without a checked exception (good for constant strings).
> - `base.resolve("../img/logo.png")` — `..` goes up one folder from `/notices/2024/`, giving `https://www.tu.edu.np/notices/img/logo.png`. Nothing is downloaded.
> - `full.getHost()` — URI getters work like URL getters.
> - `full.isAbsolute()` — `true` because the result has a scheme (`https`).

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
    private final Proxy college = new Proxy(Proxy.Type.HTTP, new InetSocketAddress("proxy.college.edu.np", 8080));

    @Override
    public List<Proxy> select(URI uri) {
        if (uri.getHost() != null && uri.getHost().endsWith(".local")) {
            return List.of(Proxy.NO_PROXY);
        }
        return List.of(college);
    }

    @Override
    public void connectFailed(URI uri, SocketAddress proxy, IOException e) {
        System.err.println("Proxy failed for " + uri + ": " + e.getMessage());
    }

    public static void main(String[] args) {
        ProxySelector.setDefault(new CollegeProxySelector());
    }
}
```

> **Line by line:**
> - `extends ProxySelector` — we write our own rule book for choosing proxies.
> - `new Proxy(Proxy.Type.HTTP, new InetSocketAddress(host, 8080))` — describes the college's HTTP proxy at port 8080.
> - `select(URI uri)` — Java calls this before **every** connection and uses the returned list in order.
> - `Proxy.NO_PROXY` — connect directly; used here for `.local` hosts inside the campus.
> - `connectFailed(...)` — Java calls this when a proxy from our list can't be reached, so we can log it or mark it down.
> - `ProxySelector.setDefault(...)` — installs the selector for every `URLConnection` in the program.

### Example 6 — log in to a protected site with Authenticator

```java
import java.net.Authenticator;
import java.net.PasswordAuthentication;

public class SimpleLogin extends Authenticator {
    @Override
    protected PasswordAuthentication getPasswordAuthentication() {
        System.out.println("Login requested by " + getRequestingHost());
        return new PasswordAuthentication("student", "secret".toCharArray());
    }

    public static void main(String[] args) {
        Authenticator.setDefault(new SimpleLogin());
    }
}
```

> **Line by line:**
> - `extends Authenticator` — our class answers login requests.
> - `getPasswordAuthentication()` — called by Java **only** when a server replies 401 (login required).
> - `getRequestingHost()` — tells us which site is asking, so we could choose different accounts.
> - `new PasswordAuthentication("student", "secret".toCharArray())` — the username and password; the password is a `char[]` so it can be wiped later.
> - `Authenticator.setDefault(...)` — every URL connection in the program now uses this login.

## Exam corner

### Most-asked questions from this unit

- **2025, Q8a** — Short note on `ProxySelector`. *(2.5)*
- **2024, Q3** — x-www-form-urlencoded `URLEncoder` and `URLDecoder` with examples. *(2.5 + 2.5)*
- **2024, Q9** — Program to download a web page. *(5)*
- **2019 batch, Q9a** — Differentiate the `URL` and `URI` classes with applications. *(5)*
- **2018 batch, Q14** — Define the `URL` class; program to split a URL. *(5)*

### Exam takeaways

> **Exam takeaways:**
> - **URL = locate and fetch; URI = identify and parse only** (never touches the network).
> - URL parts: scheme, user info, host, port, path, query, fragment. `getPort()` = **-1** when absent.
> - Download: `url.openStream()` → `InputStreamReader` → `BufferedReader` → loop `readLine()` until `null`.
> - Form encoding: space → `+`, other symbols → `%XX`; encode **each value**, always `"UTF-8"`.
> - Proxies: system properties, `Proxy` per connection, `ProxySelector` per URL (`select` + `connectFailed` + `setDefault`).
> - Logins: `Authenticator.getPasswordAuthentication()` returns a `PasswordAuthentication`.

**Key terms:** URI · URL · relative URL · scheme · authority · fragment · MalformedURLException · resolve · URLEncoder · URLDecoder · proxy · ProxySelector · Authenticator
