---
title: The URL class and splitting a URL
questions: set-b/b1, b2018-B14
---
> **Definition:** **`java.net.URL`** is a class that represents a Uniform Resource Locator — the address of a resource on the internet together with the protocol used to fetch it — and can open a connection to that resource.

**Parts of a URL:** `scheme://userInfo@host:port/path?query#fragment`, e.g. `https://user@www.tu.edu.np:8080/notices/list.php?page=2#top`.

> **Example:** a crawler splits each link it finds to see which host it belongs to and whether it uses HTTPS.

```java
import java.net.MalformedURLException;
import java.net.URL;

public class URLSplitter {
    public static void main(String[] args) throws MalformedURLException {
        URL u = new URL("https://user@www.tu.edu.np:8080/notices/list.php?page=2#top");
        System.out.println("Protocol:  " + u.getProtocol());
        System.out.println("User info: " + u.getUserInfo());
        System.out.println("Host:      " + u.getHost());
        System.out.println("Port:      " + u.getPort());
        System.out.println("Default:   " + u.getDefaultPort());
        System.out.println("Path:      " + u.getPath());
        System.out.println("Query:     " + u.getQuery());
        System.out.println("Fragment:  " + u.getRef());
        System.out.println("Authority: " + u.getAuthority());
    }
}
```

> **Line by line:**
> - `new URL("...")` — parses the address; throws `MalformedURLException` if it isn't a valid URL.
> - `getProtocol()` → `https` (the scheme).
> - `getUserInfo()` → `user` (login name before `@`, or null).
> - `getHost()` → `www.tu.edu.np`.
> - `getPort()` → `8080`; it returns **-1** if no port is written.
> - `getDefaultPort()` → `443`, the protocol's usual port.
> - `getPath()` → `/notices/list.php` · `getQuery()` → `page=2` · `getRef()` → `top`.
> - `getAuthority()` → `user@www.tu.edu.np:8080`.

> **Exam takeaways:**
> - URL = location + protocol; it can fetch (`openStream`, `openConnection`).
> - Getter names: protocol, userInfo, host, port, path, query, ref, authority.
> - `getPort()` = -1 when absent.
