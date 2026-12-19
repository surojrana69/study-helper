---
title: Keep-Alive system properties and a .gov cookie policy
questions: 2024-B4
---
> **Definition:** **HTTP Keep-Alive** (a persistent connection) reuses one TCP connection for several HTTP requests instead of opening a new connection for each.

**Significance of the system properties**

| Property | Meaning | Default |
|---|---|---|
| `http.keepAlive` | turn persistent connections on/off | `true` |
| `http.maxConnections` | idle connections kept open per host | `5` |

Turning Keep-Alive on saves a TCP handshake per request (faster pages, less server load); turning it off helps with servers that misbehave on reused connections; raising `maxConnections` speeds up programs making many requests to one host. Set with `System.setProperty("http.keepAlive", "false")` before the first connection.

**Cookie policy that blocks `.gov` cookies**

```java
import java.net.CookieHandler;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.URI;

public class NoGovCookiePolicy implements CookiePolicy {
    public boolean shouldAccept(URI uri, HttpCookie cookie) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        String domain = cookie.getDomain() == null ? "" : cookie.getDomain().toLowerCase();
        return !(host.endsWith(".gov") || domain.endsWith(".gov"));
    }

    public static void main(String[] args) {
        System.setProperty("http.keepAlive", "true");
        System.setProperty("http.maxConnections", "10");
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(new NoGovCookiePolicy());
        CookieHandler.setDefault(manager);
        System.out.println("Policy installed");
    }
}
```

> **Line by line:**
> - `implements CookiePolicy` — a custom rule with one method, `shouldAccept`.
> - `uri.getHost()` / `cookie.getDomain()` — the site and the cookie's domain (null-safe and lower-cased).
> - `return !(... endsWith(".gov") ...)` — `false` (reject) for `.gov`, `true` (accept) otherwise.
> - `System.setProperty("http.keepAlive", "true")` / `("http.maxConnections", "10")` — the Keep-Alive properties.
> - `manager.setCookiePolicy(...)` + `CookieHandler.setDefault(manager)` — install the policy for the whole program.

> **Exam takeaways:**
> - Keep-Alive = reuse a TCP connection; properties `http.keepAlive`, `http.maxConnections`.
> - Custom cookie rule = `CookiePolicy.shouldAccept(URI, HttpCookie)`.
