---
title: Reading headers with URLConnection
questions: set-a/a2, 2024-B2, b2019-B4
---
> **Definition:** **`URLConnection`** is an abstract class that represents an active connection to the resource a URL points to; it lets a program configure the request, read the response headers and read or write the body.

**Process of reading headers**

1. Create a `URL` object.
2. Call `openConnection()` to get a `URLConnection` (not connected yet).
3. Call a header method — the first call connects and fetches the headers.
4. Use the **six header-specific methods**, or loop over all headers with `getHeaderFieldKey(n)` / `getHeaderField(n)` until `null`.

| Header-specific method | Header it reads |
|---|---|
| `getContentType()` | Content-Type (e.g. `text/html; charset=UTF-8`) |
| `getContentLength()` | Content-Length (−1 if unknown) |
| `getContentEncoding()` | Content-Encoding (e.g. `gzip`, null if none) |
| `getDate()` | Date (ms since 1970) |
| `getLastModified()` | Last-Modified (0 if unknown) |
| `getExpiration()` | Expires (0 if none) |

> **Example:** a notice-checker app reads `getLastModified()` of the TU notices page and downloads it again only if the date is newer than the last visit.

```java
import java.net.URL;
import java.net.URLConnection;
import java.util.Date;

public class HeaderViewer {
    public static void main(String[] args) throws Exception {
        URL u = new URL("https://www.example.com");
        URLConnection uc = u.openConnection();
        System.out.println("Content-type:     " + uc.getContentType());
        System.out.println("Content-length:   " + uc.getContentLength());
        System.out.println("Content-encoding: " + uc.getContentEncoding());
        System.out.println("Date:             " + new Date(uc.getDate()));
        System.out.println("Last modified:    " + new Date(uc.getLastModified()));
        System.out.println("Expires:          " + new Date(uc.getExpiration()));

        for (int i = 1; uc.getHeaderField(i) != null; i++) {
            System.out.println(uc.getHeaderFieldKey(i) + ": " + uc.getHeaderField(i));
        }
    }
}
```

> **Line by line:**
> - `new URL("https://www.example.com")` — the page whose headers we want.
> - `u.openConnection()` — returns a `URLConnection` object; nothing is sent yet.
> - `uc.getContentType()` — first header call: connects, sends the request, reads the response headers.
> - `getContentLength()` / `getContentEncoding()` — body size and compression.
> - `new Date(uc.getDate())` — the date methods return milliseconds, so wrap them in `Date` to print them readably.
> - `getLastModified()` / `getExpiration()` — when the page last changed / when a cached copy expires.
> - The `for` loop — the "arbitrary header" methods: `getHeaderFieldKey(i)` is the name, `getHeaderField(i)` the value; stop at `null`. (Index 0 is the status line, so we start at 1.)

> **Exam takeaways:**
> - Steps: `URL` → `openConnection()` → header method (connects) → read.
> - Learn the six method names in order: **type, length, encoding, date, last-modified, expiration**.
> - Any header: `getHeaderFieldKey(n)` + `getHeaderField(n)` until null.
