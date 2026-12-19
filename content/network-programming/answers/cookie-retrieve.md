---
title: Cookies, and retrieving stored cookie information
questions: b2018-B16
---
> **Definition:** a **cookie** is a small name=value item a web server sends (`Set-Cookie`) for the client to store and send back (`Cookie`) on later requests, so the server can recognise the client (sessions, carts, preferences).

In Java, cookies are stored only after installing a `CookieManager`; the stored cookies are read from its `CookieStore`.

```java
import java.net.CookieHandler;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.CookieStore;
import java.net.HttpCookie;
import java.net.URI;
import java.net.URL;

public class RetrieveCookies {
    public static void main(String[] args) throws Exception {
        CookieManager manager = new CookieManager();
        manager.setCookiePolicy(CookiePolicy.ACCEPT_ALL);
        CookieHandler.setDefault(manager);

        new URL("https://www.google.com/").openConnection().getContent();

        CookieStore store = manager.getCookieStore();
        for (URI uri : store.getURIs()) {
            System.out.println("Site: " + uri);
            for (HttpCookie c : store.get(uri)) {
                System.out.println("  " + c.getName() + " = " + c.getValue()
                        + " | domain " + c.getDomain() + " | path " + c.getPath()
                        + " | max-age " + c.getMaxAge() + " | secure " + c.getSecure());
            }
        }
    }
}
```

> **Line by line:**
> - `new CookieManager()` + `setCookiePolicy(ACCEPT_ALL)` — create the cookie jar manager and keep every cookie.
> - `CookieHandler.setDefault(manager)` — install it so URL connections store cookies automatically.
> - `openConnection().getContent()` — visit a site that sets cookies.
> - `manager.getCookieStore()` — the stored cookies.
> - `store.getURIs()` — every site that has cookies; `store.get(uri)` — that site's cookies.
> - `getName()`, `getValue()`, `getDomain()`, `getPath()`, `getMaxAge()`, `getSecure()` — the cookie's information.

> **Exam takeaways:**
> - Install `CookieManager` → visit a site → `getCookieStore().getCookies()` / `get(uri)`.
> - `HttpCookie` getters give the details.
