---
title: Secure Socket
unit: 8
summary: Encrypting connections with JSSE — secure client sockets, handshake events, sessions, client mode, and secure server sockets.
---

# Unit 8 — Secure Socket

## What is this chapter about?

Ordinary sockets send data as plain text — anyone on the same Wi-Fi could read your password. This unit uses **SSL/TLS** to lock the connection with Java's **JSSE**. You'll write a secure client, learn what happens in the handshake, and set up a secure server. This topic was asked in **all five** past papers.

## Core concepts

### Secure communication — SSL/TLS

> **Definition:** **secure communication** means exchanging data so that outsiders cannot read it, cannot change it unnoticed, and cannot pretend to be the other side. On the internet this is done with **SSL/TLS** (Secure Sockets Layer / Transport Layer Security; TLS is the modern version), a protocol that runs between TCP and the application.

| Promise | Meaning | Everyday comparison |
|---|---|---|
| **Confidentiality** | data is encrypted, so others can't read it | a sealed envelope, not a postcard |
| **Authentication** | the server proves who it is with a **certificate** | checking an ID card at the door |
| **Integrity** | tampering on the way is detected | a tamper-proof seal on a medicine bottle |

**Key words**

- **Encryption** — scrambling data so only someone with the right key can unscramble it.
- **Symmetric key** — the same key locks and unlocks; fast (a house key you copy for a friend).
- **Asymmetric (public/private) key** — anyone can lock with the public key, only the private key unlocks (a post box: anyone drops letters in, only the owner opens it).
- **Certificate** — a server's digital ID card, signed by a trusted **Certificate Authority (CA)**.
- **Cipher suite** — the named recipe both sides agree on for key exchange, encryption and integrity, e.g. `TLS_AES_128_GCM_SHA256`.

> **Example:** logging in to eSewa or Khalti uses HTTPS (HTTP over TLS, port 443). Someone on the same café Wi-Fi sees only scrambled bytes, and the padlock shows the certificate really belongs to the payment company.

### The SSL/TLS handshake

> **Definition:** the **TLS handshake** is the opening exchange in which client and server agree on a protocol version and cipher suite, the server presents its certificate, and both create a shared secret key for the session.

```
 CLIENT                                           SERVER
   │── 1. Hello: TLS versions + cipher suites I know ──►│
   │◄─ 2. Hello: let's use this one + my certificate ───│
   │   3. check the certificate against trusted CAs     │
   │── 4. key exchange (create a shared secret key) ───►│
   │◄═══════ 5. encrypted data from now on ═══════════►│
```

Slow public-key maths is used only to agree on a secret key; after that, fast symmetric encryption protects the data.

### JSSE — Java Secure Socket Extension

> **Definition:** **JSSE** (Java Secure Socket Extension) is Java's standard API for SSL/TLS, in the package **`javax.net.ssl`**; it provides secure client and server sockets with encryption, server (and optional client) authentication, and message integrity.

| Class | Job |
|---|---|
| `SSLSocketFactory` | makes secure **client** sockets |
| `SSLSocket` | a secure socket — used like a normal `Socket` |
| `SSLServerSocketFactory` | makes secure **server** sockets |
| `SSLServerSocket` | a secure server socket |
| `SSLContext` | holds keys and trusted certificates, gives you factories |
| `SSLSession` | the agreed security settings; can be reused |
| `HandshakeCompletedListener` | told when a handshake finishes |
| `KeyManagerFactory` / `TrustManagerFactory` | load your keys / the certificates you trust |

> **Definition:** a **secure socket** (`SSLSocket`) is a socket whose data is automatically encrypted and integrity-checked with TLS; the program reads and writes it like an ordinary socket.

### Creating secure client sockets

1. `SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();`
2. `SSLSocket socket = (SSLSocket) factory.createSocket("host", 443);`
3. (Optional) `socket.startHandshake();` — otherwise it happens on the first read/write.
4. Use `getInputStream()` / `getOutputStream()` like a normal socket.

**Choosing cipher suites:** `getSupportedCipherSuites()` (everything Java can use), `getEnabledCipherSuites()` (what's switched on), `setEnabledCipherSuites(String[])` (limit it).

### Event handlers

Add a **`HandshakeCompletedListener`** to be told when the background handshake is done:

```java
socket.addHandshakeCompletedListener(event -> {
    System.out.println("Cipher: " + event.getCipherSuite());
    System.out.println("Session: " + event.getSession());
});
```

> **Line by line:**
> - `addHandshakeCompletedListener(event -> {...})` — registers a callback (here a lambda) that JSSE calls once the handshake succeeds.
> - `event.getCipherSuite()` — the cipher suite both sides agreed on.
> - `event.getSession()` — the new `SSLSession` (protocol, peer host, times). The event also has `getPeerCertificates()` and `getSocket()`.

### Session management

> **Definition:** an **`SSLSession`** stores the security parameters agreed in a handshake (keys, cipher suite, protocol) so later connections to the same server can resume without a full handshake.

> **Think of it like this:** a gym membership card. The first visit needs ID checks and forms (full handshake); afterwards you just show the card (session resumption).

- `socket.getSession()`; session methods `getCipherSuite()`, `getProtocol()`, `getPeerHost()`, `getCreationTime()`, `getLastAccessedTime()`, `invalidate()`.
- `setEnableSessionCreation(false)` — only reuse existing sessions.

### Client mode and client authentication

- Normally the side that connects is the TLS client; `setUseClientMode(boolean)` can flip this.
- `setNeedClientAuth(true)` — the client **must** present a certificate (bank-to-bank systems).
- `setWantClientAuth(true)` — the server **asks** for one but continues without it.

### Creating a secure server socket

A secure server needs a **certificate and private key** in a **keystore** file.

1. Create a keystore once with `keytool -genkeypair -alias server -keyalg RSA -keystore server.jks -storepass changeit`.
2. Load it into a `KeyStore`.
3. Make a `KeyManagerFactory` from it.
4. Make an `SSLContext.getInstance("TLS")` and `init()` it with the key managers.
5. `context.getServerSocketFactory().createServerSocket(port)`.
6. `accept()` clients like a normal `ServerSocket`.

**Configuring `SSLServerSocket`:** cipher suites (`setEnabledCipherSuites`), sessions (`setEnableSessionCreation`), client mode (`setUseClientMode`, `setNeedClientAuth`, `setWantClientAuth`), protocols (`setEnabledProtocols(new String[]{"TLSv1.3", "TLSv1.2"})`).

## Java code examples

### Example 1 — secure client socket (HTTPS by hand)

Asked in 2024 (with tufohss.edu.np) and the 2019 batch.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

public class SecureClient {
    public static void main(String[] args) throws Exception {
        String host = "www.tu.edu.np";
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();
        try (SSLSocket socket = (SSLSocket) factory.createSocket(host, 443)) {
            socket.addHandshakeCompletedListener(e ->
                    System.out.println("Handshake done using " + e.getCipherSuite()));
            socket.startHandshake();

            Writer out = new OutputStreamWriter(socket.getOutputStream(), "US-ASCII");
            out.write("GET / HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n");
            out.flush();

            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
            System.out.println(in.readLine());
            System.out.println("Protocol: " + socket.getSession().getProtocol());
        }
    }
}
```

> **Line by line:**
> - `import javax.net.ssl.*` classes — JSSE lives in `javax.net.ssl`, not `java.net`.
> - `String host = "www.tu.edu.np"` — change this to `tufohss.edu.np` (or any HTTPS site) for the 2024 question.
> - `SSLSocketFactory.getDefault()` — Java's default secure socket factory, already loaded with the trusted CA certificates; the cast is needed because it returns `SocketFactory`.
> - `factory.createSocket(host, 443)` — opens a TCP connection to the HTTPS port and wraps it in TLS; cast to `SSLSocket`.
> - `addHandshakeCompletedListener(...)` — prints the chosen cipher suite when the handshake finishes.
> - `socket.startHandshake()` — performs the handshake now (certificate check + key exchange); throws `SSLHandshakeException` if the certificate is not trusted.
> - `out.write("GET / HTTP/1.1 ...")` + `flush()` — an ordinary HTTP request; JSSE encrypts it automatically.
> - `in.readLine()` — the decrypted status line, e.g. `HTTP/1.1 200 OK`.
> - `socket.getSession().getProtocol()` — which TLS version was agreed (e.g. `TLSv1.3`).

### Example 2 — list the cipher suites Java supports

```java
import javax.net.ssl.SSLSocketFactory;

public class ListCiphers {
    public static void main(String[] args) {
        SSLSocketFactory f = (SSLSocketFactory) SSLSocketFactory.getDefault();
        System.out.println("Enabled by default:");
        for (String suite : f.getDefaultCipherSuites()) {
            System.out.println("  " + suite);
        }
        System.out.println("Supported in total: " + f.getSupportedCipherSuites().length);
    }
}
```

> **Line by line:**
> - `SSLSocketFactory.getDefault()` — the same default factory as above.
> - `getDefaultCipherSuites()` — the suites switched on for new sockets.
> - `getSupportedCipherSuites().length` — how many suites Java *could* use (a larger list, including weaker ones).

### Example 3 — secure echo server

```java
import java.io.BufferedReader;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Socket;
import java.security.KeyStore;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLServerSocket;
import javax.net.ssl.SSLServerSocketFactory;

public class SecureEchoServer {
    public static void main(String[] args) throws Exception {
        char[] password = "changeit".toCharArray();
        KeyStore ks = KeyStore.getInstance("JKS");
        try (FileInputStream in = new FileInputStream("server.jks")) {
            ks.load(in, password);
        }

        KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, password);
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(kmf.getKeyManagers(), null, null);

        SSLServerSocketFactory factory = context.getServerSocketFactory();
        try (SSLServerSocket server = (SSLServerSocket) factory.createServerSocket(8443)) {
            server.setEnabledProtocols(new String[] {"TLSv1.3", "TLSv1.2"});
            server.setWantClientAuth(false);
            System.out.println("Secure echo server on 8443");
            while (true) {
                try (Socket client = server.accept();
                     BufferedReader r = new BufferedReader(new InputStreamReader(client.getInputStream()));
                     PrintWriter w = new PrintWriter(client.getOutputStream(), true)) {
                    String line;
                    while ((line = r.readLine()) != null) w.println("Secure echo: " + line);
                }
            }
        }
    }
}
```

> **Line by line:**
> - `KeyStore.getInstance("JKS")` + `ks.load(in, password)` — load the keystore file made with `keytool`; it holds the server's certificate and private key.
> - `KeyManagerFactory.getInstance(...)` + `kmf.init(ks, password)` — key managers present our certificate to clients during the handshake.
> - `SSLContext.getInstance("TLS")` — a TLS "settings box".
> - `context.init(kmf.getKeyManagers(), null, null)` — our keys; `null` = default trusted CAs and default random numbers.
> - `context.getServerSocketFactory().createServerSocket(8443)` — a secure server socket on 8443 (the usual alternative HTTPS port).
> - `setEnabledProtocols(new String[] {"TLSv1.3", "TLSv1.2"})` — allow only modern TLS versions.
> - `setWantClientAuth(false)` — clients don't need certificates.
> - `server.accept()` — same as a normal server; the handshake happens on the first read.
> - The inner loop echoes each decrypted line back, encrypted again by JSSE.

## Exam corner

### Most-asked questions from this unit

- **2025, Q8b** — Short note on JSSE. *(2.5)*
- **2024, Q5** — What is JSSE? Program to create a secure socket with tufohss.edu.np. *(2 + 3)*
- **2019 batch, Q6** — Define a secure socket; program to create a secure client socket. *(5)*
- **2018 batch, Q18c** — Short note on secure socket. *(2.5)*
- **2017 batch, Q8a** — Short note on secure communication. *(2.5)*

### Exam takeaways

> **Exam takeaways:**
> - **TLS/SSL** gives **confidentiality, authentication, integrity**; HTTPS = HTTP over TLS on port **443**.
> - **JSSE** = Java's TLS API in **`javax.net.ssl`**: `SSLSocketFactory`, `SSLSocket`, `SSLServerSocketFactory`, `SSLServerSocket`, `SSLContext`, `SSLSession`.
> - Client: `SSLSocketFactory.getDefault()` → `createSocket(host, 443)` → `startHandshake()` → use like a normal socket.
> - Handshake: hello → certificate → key exchange → encrypted data. Notification: `HandshakeCompletedListener`.
> - `SSLSession` lets later connections skip the full handshake.
> - Server: keystore → `KeyManagerFactory` → `SSLContext("TLS")` → `getServerSocketFactory()` → `SSLServerSocket`; `setNeedClientAuth` (must) vs `setWantClientAuth` (asks).

**Key terms:** SSL · TLS · JSSE · certificate · CA · cipher suite · handshake · symmetric key · public key · SSLSocketFactory · SSLSession · keystore · keytool · client authentication
