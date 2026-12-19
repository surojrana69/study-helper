---
title: CookieManager, CookieStore and a .gov-blocking policy
questions: set-b/b3
---
> **Definition:** **`CookieManager`** is Java's built-in `CookieHandler`: once installed, it automatically stores cookies from responses and sends them with later requests, using a **`CookiePolicy`** to decide which to accept and a **`CookieStore`** to keep them.

- Install: `CookieHandler.setDefault(new CookieManager())`.
- Policies: `ACCEPT_ALL`, `ACCEPT_NONE`, `ACCEPT_ORIGINAL_SERVER` (default), or your own.
- **`CookieStore`** methods: `add(uri, cookie)`, `get(uri)`, `getCookies()`, `getURIs()`, `remove(uri, cookie)`, `removeAll()`.

> **Example:** a Java app that logs in to a site keeps the session cookie in the `CookieStore`, so the next request is already logged in.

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
        return !(host.endsWith(".gov") || domain.endsWith(".gov"));
    }

    public static void main(String[] args) {
        CookieManager m = new CookieManager();
        m.setCookiePolicy(new NoGovernmentCookies());
        CookieHandler.setDefault(m);
        System.out.println("Installed: .gov cookies blocked, others accepted");
    }
}
```

> **Line by line:**
> - `implements CookiePolicy` — our class is a cookie rule.
> - `shouldAccept(URI uri, HttpCookie cookie)` — called for every cookie; `true` = keep, `false` = reject.
> - `uri.getHost()` / `cookie.getDomain()` — the site and the cookie's domain; null is replaced with `""` to avoid a `NullPointerException`.
> - `!(host.endsWith(".gov") || domain.endsWith(".gov"))` — reject if either ends with `.gov`, accept everything else.
> - `m.setCookiePolicy(new NoGovernmentCookies())` — plug our rule into the manager.
> - `CookieHandler.setDefault(m)` — install it for every `URLConnection` in the program.

> **Exam takeaways:**
> - Manager = handler; policy = rule; store = jar; `HttpCookie` = one cookie.
> - Custom rule = implement `shouldAccept(URI, HttpCookie)`.
