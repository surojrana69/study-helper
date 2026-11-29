---
title: Secure Socket
unit: 8
summary: Encrypting connections with JSSE — secure client sockets, handshake events, sessions, client mode, and secure server sockets.
---

# Unit 8 — Secure Socket

## What is this chapter about?

Ordinary sockets send data as plain text — anyone on the same Wi-Fi could read your password. This chapter uses **SSL/TLS** to lock the connection. Java's tool for this is **JSSE**. You'll write a secure client, learn what happens during the handshake, and set up a secure server.

## Core concepts

### Secure communication — the three promises

SSL/TLS (Secure Sockets Layer / Transport Layer Security; TLS is the modern name) gives a connection three things:

| Promise | Meaning | Everyday comparison |
|---|---|---|
| **Confidentiality** | data is encrypted, so others can't read it | a sealed envelope instead of a postcard |
| **Authentication** | you can check the server really is who it claims, using its **certificate** | checking an ID card at the door |
| **Integrity** | any tampering on the way is detected | a tamper-proof seal on a medicine bottle |

**Key words in plain language:**

- **Encryption** — scrambling data so only someone with the right key can unscramble it.
- **Symmetric key** — the same key locks and unlocks. Fast. Like a house key you copy for a friend.
- **Public/private key (asymmetric)** — anyone can lock with the public key; only the private key unlocks. Like a post box: anyone can drop letters in, only the owner has the key to open it.
- **Certificate** — a digital ID card for a server, signed by a trusted **Certificate Authority (CA)**.
- **Cipher suite** — the named "recipe" both sides agree on: how to swap keys, how to encrypt, how to check integrity. Example: `TLS_AES_128_GCM_SHA256`.

### The SSL/TLS handshake

```
 CLIENT                                           SERVER
   │── 1. Hello: TLS versions + cipher suites I know ──►│
   │◄─ 2. Hello: let's use this one + my certificate ───│
   │   3. check the certificate against trusted CAs     │
   │── 4. key exchange (create a shared secret key) ───►│
   │◄═══════ 5. encrypted data from now on ═══════════►│
```

The slow public-key maths is only used to agree on a secret key; after that, fast symmetric encryption protects the data.

### JSSE — Java Secure Socket Extension

JSSE is Java's API for SSL/TLS, in the package **`javax.net.ssl`**. Main classes:

| Class | Job |
|---|---|
| `SSLSocketFactory` | makes secure **client** sockets |
| `SSLSocket` | a secure socket — used like a normal `Socket` |
| `SSLServerSocketFactory` | makes secure **server** sockets |
| `SSLServerSocket` | a secure server socket |
| `SSLContext` | the set-up box: holds keys and trusted certificates, then gives you factories |
| `SSLSession` | the agreed security settings, which can be reused |
| `HandshakeCompletedListener` | gets told when a handshake finishes |
| `KeyManagerFactory` / `TrustManagerFactory` | load your own keys / the certificates you trust |

### Creating secure client sockets

1. `SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();`
2. `SSLSocket socket = (SSLSocket) factory.createSocket("host", 443);`
3. (Optional) `socket.startHandshake();` — otherwise it happens on the first read/write.
4. Use `getInputStream()` / `getOutputStream()` exactly like a normal socket.

**Choosing cipher suites:** `getSupportedCipherSuites()` lists everything Java *can* use; `getEnabledCipherSuites()` lists what's switched on; `setEnabledCipherSuites(String[])` limits it.

### Event handlers

The handshake runs in the background. To be told when it's done, add a **`HandshakeCompletedListener`**:

```java
socket.addHandshakeCompletedListener(event -> {
    System.out.println("Cipher: " + event.getCipherSuite());
    System.out.println("Session: " + event.getSession());
});
```

The `HandshakeCompletedEvent` has `getCipherSuite()`, `getSession()`, `getPeerCertificates()` and `getSocket()`.

### Session management

A full handshake is slow. An **`SSLSession`** remembers the agreed keys and cipher, so the next connection to the same server can skip most of the work.

> **Think of it like this:** a gym membership card. The first visit needs ID checks and forms (full handshake). After that you just show the card (session resumption).

- `socket.getSession()` — the current session.
- Session methods: `getCipherSuite()`, `getProtocol()`, `getPeerHost()`, `getCreationTime()`, `getLastAccessedTime()`, `invalidate()` (force a fresh handshake next time).
- `setEnableSessionCreation(false)` — only reuse existing sessions; don't create new ones.

### Client mode

Normally the side that *connects* acts as the TLS client and the side that *accepts* acts as the TLS server. `setUseClientMode(boolean)` can flip this.

- `setNeedClientAuth(true)` — on a server: the client **must** show a certificate, or the connection fails. Used for high-security systems (banks talking to banks).
- `setWantClientAuth(true)` — the server **asks** for one but carries on without it.

### Creating a secure server socket

A secure server needs a **certificate and private key**, stored in a **keystore** file.

1. Create a keystore (once, with the JDK's `keytool`):
   `keytool -genkeypair -alias server -keyalg RSA -keystore server.jks -storepass changeit`
2. Load it into a `KeyStore`.
3. Make a `KeyManagerFactory` from it.
4. Make an `SSLContext` ("TLS") and `init()` it with the key managers.
5. Get the `SSLServerSocketFactory` from the context and create the `SSLServerSocket`.
6. `accept()` clients just like a normal `ServerSocket`.

### Configuring SSLServerSockets

| Setting | Methods |
|---|---|
| **Choosing cipher suites** | `getSupportedCipherSuites()`, `getEnabledCipherSuites()`, `setEnabledCipherSuites(String[])` |
| **Session management** | `setEnableSessionCreation(boolean)`, `getEnableSessionCreation()` |
| **Client mode** | `setUseClientMode(boolean)`, `setNeedClientAuth(boolean)`, `setWantClientAuth(boolean)` |
| Protocols | `setEnabledProtocols(new String[]{"TLSv1.3", "TLSv1.2"})` |

## Java code examples

### Example 1 — secure client socket (HTTPS by hand)

Asked in 2024 and the 2019 batch.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

public class SecureClient {
    public static void main(String[] args) throws Exception {
        String host = "www.tu.edu.np";   // any HTTPS site works

        // 1. Get Java's default factory for secure sockets
        SSLSocketFactory factory = (SSLSocketFactory) SSLSocketFactory.getDefault();

        // 2. Create an encrypted socket to port 443 (HTTPS)
        try (SSLSocket socket = (SSLSocket) factory.createSocket(host, 443)) {

            // 3. Tell us when the handshake is finished, and which cipher was chosen
            socket.addHandshakeCompletedListener(e ->
                    System.out.println("Handshake done using " + e.getCipherSuite()));
            socket.startHandshake();

            // 4. From here it is used exactly like a normal socket
            Writer out = new OutputStreamWriter(socket.getOutputStream(), "US-ASCII");
            out.write("GET / HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n");
            out.flush();

            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
            System.out.println(in.readLine());   // e.g. "HTTP/1.1 200 OK"

            // 5. Look at the session that was agreed
            System.out.println("Protocol: " + socket.getSession().getProtocol());
        }
    }
}
```

### Example 2 — list the cipher suites Java supports

```java
import javax.net.ssl.SSLSocketFactory;

public class ListCiphers {
    public static void main(String[] args) {
        SSLSocketFactory f = (SSLSocketFactory) SSLSocketFactory.getDefault();

        System.out.println("Enabled by default:");
        for (String suite : f.getDefaultCipherSuites()) {   // the ones switched on
            System.out.println("  " + suite);
        }
        System.out.println("Supported in total: " + f.getSupportedCipherSuites().length);
    }
}
```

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

        // 1. Load the keystore that holds our certificate and private key
        KeyStore ks = KeyStore.getInstance("JKS");
        try (FileInputStream in = new FileInputStream("server.jks")) {
            ks.load(in, password);
        }

        // 2. Key managers hand our certificate to clients during the handshake
        KeyManagerFactory kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, password);

        // 3. Build a TLS context with those keys
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(kmf.getKeyManagers(), null, null);   // null = default trust and randomness

        // 4. Create the secure server socket
        SSLServerSocketFactory factory = context.getServerSocketFactory();
        try (SSLServerSocket server = (SSLServerSocket) factory.createServerSocket(8443)) {
            server.setEnabledProtocols(new String[] {"TLSv1.3", "TLSv1.2"});   // modern TLS only
            server.setWantClientAuth(false);                                   // no client certificate needed
            System.out.println("Secure echo server on 8443");

            while (true) {
                try (Socket client = server.accept();   // handshake happens on first read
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

## Exam corner

### Most-asked questions from this unit

- **2025, Q8b** — Short note on JSSE. *(2.5)*
- **2024, Q5** — What is JSSE? Program to create a secure socket with tufohss.edu.np. *(2 + 3)*
- **2019 batch, Q6** — Define a secure socket; program to create a secure client socket. *(5)*
- **2018 batch, Q18c** — Short note on secure socket. *(2.5)*
- **2017 batch, Q8a** — Short note on secure communication. *(2.5)*

This topic is in **every one of the five papers**. Learn Example 1 and the three promises of TLS — that covers most of the marks.

### Quick revision cheat sheet

1. TLS gives **confidentiality, authentication, integrity**. JSSE = Java's TLS API in `javax.net.ssl`.
2. Client: `SSLSocketFactory.getDefault()` → `createSocket(host, 443)` → `startHandshake()` → use like a normal socket.
3. Handshake: hello, certificate, key exchange, then encrypted data. Listen with `HandshakeCompletedListener`.
4. `SSLSession` lets later connections skip the full handshake. `setEnableSessionCreation`, `invalidate()`.
5. Server: keystore → `KeyManagerFactory` → `SSLContext("TLS")` → `getServerSocketFactory()` → `SSLServerSocket`. Configure cipher suites, sessions, and client auth (`setNeedClientAuth` / `setWantClientAuth`).
