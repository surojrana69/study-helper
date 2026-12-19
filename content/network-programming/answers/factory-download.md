---
title: Factory methods, and a program to download a web page
questions: 2024-C9
---
**(a) Factory methods**

> **Definition:** a **factory method** is a static method that creates and returns an object, used instead of a public constructor.

`InetAddress` has no public constructor; it is created with factory methods: `getByName(host)`, `getAllByName(host)`, `getLocalHost()`, `getByAddress(byte[])`. Advantages: results can be **cached**, the right **subclass** (`Inet4Address` / `Inet6Address`) is returned, and the slow **DNS lookup** happens before the object exists. (Other examples: `NetworkInterface.getByName()`, `URI.create()`, `Executors.newFixedThreadPool()`.)

```java
import java.net.InetAddress;

public class FactoryExample {
    public static void main(String[] args) throws Exception {
        InetAddress tu = InetAddress.getByName("www.tu.edu.np");
        InetAddress local = InetAddress.getLocalHost();
        System.out.println(tu.getHostName() + " -> " + tu.getHostAddress());
        System.out.println("This PC: " + local.getHostAddress());
    }
}
```

> **Line by line:**
> - `InetAddress.getByName("www.tu.edu.np")` — factory method: does a DNS lookup and returns an `InetAddress`.
> - `InetAddress.getLocalHost()` — factory method: this computer's address.
> - `getHostName()` / `getHostAddress()` — print the name and the IP text.

**(b) Download a web page**

> **Definition:** downloading a web page means sending an HTTP GET request for a URL and reading the response body; `URL.openStream()` does both.

```java
import java.io.BufferedReader;
import java.io.FileWriter;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.URL;

public class PageDownloader {
    public static void main(String[] args) throws Exception {
        URL url = new URL("https://example.com/");
        try (BufferedReader in = new BufferedReader(new InputStreamReader(url.openStream(), "UTF-8"));
             PrintWriter file = new PrintWriter(new FileWriter("page.html"))) {
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
                file.println(line);
            }
        }
        System.out.println("Saved to page.html");
    }
}
```

> **Line by line:**
> - `new URL("https://example.com/")` — the page to download.
> - `url.openStream()` — connects, sends GET, returns the body as an `InputStream`.
> - `InputStreamReader(..., "UTF-8")` + `BufferedReader` — read it as text lines.
> - `new PrintWriter(new FileWriter("page.html"))` — also save a copy to a file.
> - `while ((line = in.readLine()) != null)` — loop until the end of the page; print and save each line.
> - try-with-resources closes both the network stream and the file.

> **Exam takeaways:**
> - Factory method = static creator; InetAddress has four.
> - Download = `openStream()` → `BufferedReader` → `readLine()` loop.
