---
title: Opening a URLConnection and reading data
questions: 2025-B4
---
> **Definition:** a **`URLConnection`** represents a connection to the resource a URL points to; it lets a program set request options, read the response headers and read the data the server sends.

**Process**

1. **Create a URL:** `URL url = new URL("https://...")`.
2. **Open the connection object:** `URLConnection uc = url.openConnection()` — nothing is sent yet.
3. **Configure** (before connecting): timeouts, request headers, `setDoOutput`, `setUseCaches`.
4. **Connect:** `uc.connect()` — or simply ask for the input stream / a header, which connects automatically.
5. **Read** the body from `uc.getInputStream()` (wrap it in a `BufferedReader`), and headers if needed.
6. **Close** the stream.

> **Think of it like this:** steps 2–3 fill in a form; step 4 posts it; step 5 reads the reply. You can't change the form after posting.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.URL;
import java.net.URLConnection;

public class ReadFromServer {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/");
        URLConnection uc = url.openConnection();
        uc.setConnectTimeout(5000);
        uc.setReadTimeout(5000);
        uc.connect();
        System.out.println("Type: " + uc.getContentType());
        try (BufferedReader in = new BufferedReader(new InputStreamReader(uc.getInputStream(), "UTF-8"))) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

> **Line by line:**
> - `new URL("https://example.com/")` — step 1, the address.
> - `url.openConnection()` — step 2, a `URLConnection` object (not connected).
> - `setConnectTimeout(5000)` / `setReadTimeout(5000)` — step 3, configure first; give up after 5 s.
> - `uc.connect()` — step 4, opens the network connection and sends the request.
> - `uc.getContentType()` — a response header, e.g. `text/html; charset=UTF-8`.
> - `uc.getInputStream()` wrapped in `InputStreamReader` + `BufferedReader` — step 5, read the body as text lines.
> - `while ((line = in.readLine()) != null)` — print until the end of the data; try-with-resources closes it (step 6).

> **Exam takeaways:**
> - URL → `openConnection()` → configure → `connect()` → `getInputStream()` → read → close.
> - Settings must be made before connecting.
