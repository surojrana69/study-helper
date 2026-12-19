---
title: ProxySelector (short note)
questions: 2025-B8a
---
> **Definition:** **`java.net.ProxySelector`** is an abstract class that decides which proxy server (or a direct connection) to use for **each** URI a Java program connects to.

- Java calls `select(URI uri)` before every connection; it returns a `List<Proxy>` to try in order (`Proxy.NO_PROXY` = direct).
- Java calls `connectFailed(URI, SocketAddress, IOException)` when a proxy cannot be reached.
- Install your own with `ProxySelector.setDefault(mySelector)`; `ProxySelector.getDefault()` returns the current one.
- Compared with system properties (`http.proxyHost`) or a single `Proxy` object, it allows **different rules for different URLs**.

> **Example:** a college selector sends internet traffic through `proxy.college.edu.np:8080` but connects directly to internal `*.local` servers.

```java
public List<Proxy> select(URI uri) {
    if (uri.getHost() != null && uri.getHost().endsWith(".local")) return List.of(Proxy.NO_PROXY);
    return List.of(new Proxy(Proxy.Type.HTTP, new InetSocketAddress("proxy.college.edu.np", 8080)));
}
```

> **Line by line:**
> - `select(URI uri)` — overridden method; Java asks it before each connection.
> - `endsWith(".local")` → `Proxy.NO_PROXY` — internal hosts go direct.
> - `new Proxy(Proxy.Type.HTTP, new InetSocketAddress(host, 8080))` — everything else goes through the college HTTP proxy.

> **Exam takeaways:**
> - Abstract class; override `select()` and `connectFailed()`; install with `setDefault()`.
> - Chooses a proxy per URI.
