---
title: JSSE and a secure client socket
questions: set-a/a3, 2024-B5, b2019-B6
---
> **Definition:** **JSSE** (Java Secure Socket Extension) is Java's API for SSL/TLS in the package `javax.net.ssl`. A **secure socket** (`SSLSocket`) is a socket whose data is automatically encrypted and integrity-checked with TLS, while the program reads and writes it like a normal socket.

**What JSSE gives:** confidentiality (encryption), server authentication with certificates (client authentication optional), and message integrity.

**Main classes:** `SSLSocketFactory`, `SSLSocket`, `SSLServerSocketFactory`, `SSLServerSocket`, `SSLContext`, `SSLSession`, `HandshakeCompletedListener`.

> **Example:** HTTPS on port 443 — logging in to eSewa or the TU exam portal sends your password inside a TLS-encrypted socket.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

public class SecureClient {
    public static void main(String[] args) throws Exception {
        String host = "tufohss.edu.np";
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        try (SSLSocket socket = (SSLSocket) factory.createSocket(host, 443)) {
            socket.startHandshake();
            System.out.println("Cipher: " + socket.getSession().getCipherSuite());

            Writer out = new OutputStreamWriter(socket.getOutputStream(), "UTF-8");
            out.write("GET / HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n");
            out.flush();

            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
            System.out.println(in.readLine());
        }
    }
}
```

> **Line by line:**
> - `import javax.net.ssl.*` — JSSE classes live in `javax.net.ssl`.
> - `String host = "tufohss.edu.np"` — the site from the 2024 question; any HTTPS host works.
> - `SSLSocketFactory.getDefault()` — Java's ready-made factory with the trusted CA certificates; cast because it returns `SocketFactory`.
> - `factory.createSocket(host, 443)` — TCP connection to port 443 wrapped in TLS; cast to `SSLSocket`.
> - `socket.startHandshake()` — runs the TLS handshake now: agree a cipher suite, check the server certificate, create session keys.
> - `getSession().getCipherSuite()` — shows which encryption recipe was agreed.
> - `out.write("GET / HTTP/1.1 ...")` + `flush()` — a normal HTTP request; JSSE encrypts it on the way out.
> - `in.readLine()` — the decrypted status line, e.g. `HTTP/1.1 200 OK`.

> **Exam takeaways:**
> - JSSE = `javax.net.ssl`; TLS gives confidentiality, authentication, integrity.
> - Recipe: `getDefault()` → `createSocket(host, 443)` → `startHandshake()` → use streams.
> - An untrusted certificate causes `SSLHandshakeException`.
