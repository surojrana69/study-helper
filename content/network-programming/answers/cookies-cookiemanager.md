---
title: Cookies, CookieManager and HttpCookie
questions: 2025-C9a
---
> **Definition:** a **cookie** is a small name=value piece of data that a server sends with the `Set-Cookie` header; the client stores it and sends it back with the `Cookie` header on later requests, giving stateless HTTP a memory.

**Uses:** login sessions, shopping carts, preferences. **Attributes:** domain, path, Max-Age/Expires, Secure, HttpOnly.

> **Think of it like this:** a cloakroom token — the server gives you #42, you show #42 next time, and it knows who you are.

**`CookieManager`** — Java's built-in `CookieHandler`. Installed with `CookieHandler.setDefault(manager)`, it saves cookies from every response and adds matching cookies to every request. It holds a **`CookiePolicy`** (`ACCEPT_ALL`, `ACCEPT_NONE`, `ACCEPT_ORIGINAL_SERVER` or custom) and a **`CookieStore`** (`getCookieStore()`).

**`HttpCookie`** — one cookie. Methods: `getName()`, `getValue()`, `getDomain()`, `getPath()`, `getMaxAge()`, `getSecure()`, `hasExpired()`; constructor `new HttpCookie(name, value)`; `HttpCookie.parse(headerText)`.

```java
import java.net.CookieHandler;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.HttpCookie;
import java.net.URI;

public class CookieDemo {
    public static void main(String[] args) throws Exception {
        CookieManager manager = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        CookieHandler.setDefault(manager);

        HttpCookie c = new HttpCookie("lang", "ne");
        c.setDomain("tu.edu.np");
        c.setPath("/");
        c.setMaxAge(3600);
        manager.getCookieStore().add(new URI("https://tu.edu.np/"), c);

        for (HttpCookie each : manager.getCookieStore().getCookies()) {
            System.out.println(each.getName() + "=" + each.getValue() + " domain=" + each.getDomain()
                    + " maxAge=" + each.getMaxAge());
        }
    }
}
```

> **Line by line:**
> - `new CookieManager(null, CookiePolicy.ACCEPT_ALL)` — `null` = use the default in-memory store; accept every cookie.
> - `CookieHandler.setDefault(manager)` — from now on all `URLConnection`s use this manager automatically.
> - `new HttpCookie("lang", "ne")` — one cookie: name `lang`, value `ne`.
> - `setDomain`, `setPath`, `setMaxAge(3600)` — send it to `tu.edu.np`, for every path, for one hour.
> - `getCookieStore().add(uri, c)` — put it in the jar (normally the manager does this when a server sends `Set-Cookie`).
> - The loop prints each cookie's name, value, domain and lifetime.

> **Exam takeaways:**
> - Cookie = `Set-Cookie` from server, `Cookie` back from client.
> - `CookieManager` = handler + policy + store; `HttpCookie` = one cookie with getters.
