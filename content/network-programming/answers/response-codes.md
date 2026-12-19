---
title: HTTP response codes
questions: set-b/b5, 2025-C9b
---
> **Definition:** an **HTTP response code** is the three-digit number on the first line of a server's response that tells the client the result of its request; the first digit gives its class.

**Purpose in URL connections:** a program checks the code to decide what to do next — read the body (2xx), follow the new location or use its cached copy (3xx), fix the request or log in (4xx), or retry later (5xx).

| Class | Meaning | Common codes |
|---|---|---|
| 1xx | informational | 100 Continue |
| 2xx | success | **200 OK**, 201 Created, 204 No Content |
| 3xx | redirection | **301 Moved Permanently**, 302 Found, **304 Not Modified** |
| 4xx | client error | 400 Bad Request, **401 Unauthorized**, 403 Forbidden, **404 Not Found** |
| 5xx | server error | **500 Internal Server Error**, 503 Service Unavailable |

> **Example:** on result day the TU site may answer **503**; a good client shows "busy, retrying" instead of crashing. A mistyped notice link gives **404**.

```java
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class ResponseCodeDemo {
    public static void main(String[] args) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("https://example.com/missing").openConnection();
        int code = c.getResponseCode();
        System.out.println(code + " " + c.getResponseMessage());
        if (code == HttpURLConnection.HTTP_OK) System.out.println("Success");
        else if (code == HttpURLConnection.HTTP_NOT_FOUND) System.out.println("Page not found");
        InputStream body = (code >= 400) ? c.getErrorStream() : c.getInputStream();
        System.out.println("Body stream: " + (body != null));
        c.disconnect();
    }
}
```

> **Line by line:**
> - `(HttpURLConnection) ...openConnection()` — the cast gives access to response-code methods.
> - `c.getResponseCode()` — connects, sends the request and returns the number (e.g. `404`).
> - `c.getResponseMessage()` — the text after it (e.g. `Not Found`).
> - `HttpURLConnection.HTTP_OK` / `HTTP_NOT_FOUND` — named constants for 200 and 404.
> - `code >= 400 ? getErrorStream() : getInputStream()` — error pages come from `getErrorStream()`; `getInputStream()` would throw for 4xx/5xx.

> **Exam takeaways:**
> - 1xx info · 2xx success · 3xx redirect · 4xx client error · 5xx server error.
> - Memorise 200, 301, 304, 401, 403, 404, 500, 503.
> - `getResponseCode()`, `getResponseMessage()`, `getErrorStream()`.
