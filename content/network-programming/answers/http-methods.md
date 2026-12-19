---
title: HTTP methods
questions: set-b/b4, b2017-B4, b2019-B8a
---
> **Definition:** an **HTTP method** is the verb in an HTTP request line that tells the server what action to perform on the resource, e.g. `GET /notices HTTP/1.1`.

| Method | Purpose | Example |
|---|---|---|
| **GET** | retrieve a resource; parameters in the URL | `GET /notices?page=2` — open the notices page |
| **POST** | send data in the body to be processed | submitting the exam form or a login |
| **PUT** | upload / replace the resource at the URL | `PUT /files/notes.pdf` |
| **DELETE** | remove the resource | `DELETE /files/notes.pdf` |
| **HEAD** | like GET but headers only | checking a PDF's `Last-Modified` before downloading |
| **OPTIONS** | ask which methods the server allows | browser pre-flight check |
| **TRACE** | echo the request back for debugging | rarely enabled |

- **Safe** (don't change the server): GET, HEAD, OPTIONS, TRACE.
- **Idempotent** (repeating gives the same result): GET, HEAD, PUT, DELETE (and OPTIONS, TRACE). **POST is not** — submitting a payment twice may pay twice.

```java
import java.net.HttpURLConnection;
import java.net.URL;

public class HeadRequest {
    public static void main(String[] args) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("https://example.com/").openConnection();
        c.setRequestMethod("HEAD");
        System.out.println(c.getResponseCode() + " " + c.getResponseMessage());
        System.out.println("Last-Modified: " + c.getHeaderField("Last-Modified"));
        c.disconnect();
    }
}
```

> **Line by line:**
> - `(HttpURLConnection) new URL(...).openConnection()` — an HTTP connection object.
> - `setRequestMethod("HEAD")` — choose the method; works the same for `"GET"`, `"POST"`, `"PUT"`, `"DELETE"`, `"OPTIONS"`, `"TRACE"`.
> - `getResponseCode()` — sends the request; prints e.g. `200 OK`.
> - `getHeaderField("Last-Modified")` — HEAD returns only headers, so this is cheap.
> - `disconnect()` — releases the connection.

> **Exam takeaways:**
> - GET read · POST submit · PUT replace · DELETE remove · HEAD headers · OPTIONS allowed methods · TRACE echo.
> - Know which are safe and which are idempotent.
