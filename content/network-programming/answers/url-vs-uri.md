---
title: URL vs URI classes
questions: b2019-C9a
---
> **Definition:** a **URI** names (identifies) a resource; a **URL** is a URI that also gives its location and the protocol to fetch it. In Java, **`java.net.URI`** only parses and manipulates identifiers, while **`java.net.URL`** can also connect to and retrieve the resource.

| | `URL` | `URI` |
|---|---|---|
| Meaning | locator: where + how to fetch | identifier: names a resource |
| Network access | yes — `openStream()`, `openConnection()` | none |
| Protocols | only those Java has handlers for (http, https, ftp, file, jar) | any scheme (`urn:`, `mailto:`, `isbn:`) |
| `equals()` | may do a DNS lookup (slow) | pure text comparison |
| Relative links | `new URL(base, "x.html")` | `resolve()`, `relativize()`, `normalize()` |
| Errors | `MalformedURLException` | `URISyntaxException` |
| Applications | downloading pages, reading headers | cleaning, comparing and resolving links, storing identifiers |

> **Example:** a web crawler stores and de-duplicates links as `URI`s (fast, resolves `../`), and converts one to a `URL` only when it downloads that page.

```java
import java.io.InputStream;
import java.net.URI;
import java.net.URL;

public class UrlVsUri {
    public static void main(String[] args) throws Exception {
        URI base = new URI("https://example.com/docs/guide/index.html");
        URI img = base.resolve("../img/logo.png");
        System.out.println("Resolved URI: " + img);
        System.out.println("Scheme: " + img.getScheme() + ", host: " + img.getHost());

        URI book = new URI("urn:isbn:9781449357672");
        System.out.println("A URN is a URI but not a URL: " + book.getScheme());

        URL url = base.toURL();
        try (InputStream in = url.openStream()) {
            System.out.println("URL can fetch: first byte = " + in.read());
        }
    }
}
```

> **Line by line:**
> - `new URI("https://...")` — parse an identifier; no network use.
> - `base.resolve("../img/logo.png")` — URI-only feature: builds `https://example.com/docs/img/logo.png`.
> - `getScheme()` / `getHost()` — parts, like URL getters.
> - `new URI("urn:isbn:...")` — valid URI with a scheme Java can't fetch; `new URL` with it would throw `MalformedURLException`.
> - `base.toURL()` — convert when you need to fetch.
> - `url.openStream()` — URL-only feature: connects and reads data.

> **Exam takeaways:**
> - Every URL is a URI; not every URI is a URL.
> - URL = fetch; URI = identify, compare, resolve.
