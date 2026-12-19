---
title: Remote Method Invocation (RMI)
unit: 12
summary: Calling methods on objects in another JVM as if they were local — the remote interface, server, client, registry and how RMI works inside.
---

# Unit 12 — Remote Method Invocation (RMI)

## What is this chapter about?

With sockets you send bytes and must design your own message format. **RMI** hides all that: a program calls `calc.area(10, 5)` and the method actually runs on another computer. This unit covers the four pieces you write — interface, server, client, registry — and how RMI works inside. RMI has appeared in **every** past paper.

## Core concepts

### What RMI is

> **Definition:** **RMI** (Remote Method Invocation) is a Java API that lets an object in one Java Virtual Machine call methods on an object in another JVM — possibly on another computer — using ordinary method-call syntax.

> **Think of it like this:** ordering through a food-delivery app. You tap "Order momo" as if the kitchen were in your room. The app (the **stub**) carries the order to the restaurant, the kitchen (the **remote object**) cooks it, and the food comes back. You never deal with roads or drivers.

> **Example:** a college's result-processing server exposes `getGPA(symbolNo)` over RMI. A Java desktop app in the exam section calls `results.getGPA("7820123")` and gets `3.45` back, with no socket code at all.

### RMI architecture

```
      CLIENT JVM                                     SERVER JVM
 ┌───────────────────┐                        ┌───────────────────────┐
 │  Client program   │                        │  Remote object (impl) │
 │  calc.area(10,5)  │                        │  area() runs here     │
 ├───────────────────┤                        ├───────────────────────┤
 │      Stub         │                        │  Skeleton / dispatcher│
 │ (packs arguments) │                        │ (unpacks, calls impl) │
 ├───────────────────┤                        ├───────────────────────┤
 │ Remote Reference  │                        │  Remote Reference     │
 │      Layer        │                        │       Layer           │
 ├───────────────────┤      TCP/IP network    ├───────────────────────┤
 │ Transport Layer   │ ◄════════════════════► │   Transport Layer     │
 └───────────────────┘                        └───────────────────────┘
            │   1. lookup("Triangle")               ▲ 0. rebind("Triangle", stub)
            └──────────────►  RMI REGISTRY  ◄───────┘
                              (port 1099)
```

| Part | Role |
|---|---|
| **Client application** | the code that wants a job done |
| **Stub** | client-side proxy that looks exactly like the remote object; **marshals** the method name and arguments into bytes and sends them |
| **Skeleton** | server-side helper that **unmarshals** the call and invokes the real method (done by reflection since Java 5, so no class is generated) |
| **Remote Reference Layer** | knows which remote object a stub refers to and how to invoke it |
| **Transport Layer** | sets up and manages the TCP connections between the JVMs |
| **RMI Registry** | naming service (phone book) on port **1099**: the server binds a name; the client looks it up and gets the stub |
| **Remote object (implementation)** | the real object on the server that does the work |

> **Definition:** **marshalling** is converting method arguments (or a return value) into a byte stream to send over the network; **unmarshalling** converts it back. Arguments must be primitives, `Serializable` objects or remote objects.

**How one call flows:** client calls a method on the stub → stub marshals and sends → server side unmarshals and calls the implementation → result is marshalled back → stub unmarshals and returns it to the client.

### Defining the remote interface

> **Definition:** a **remote interface** is a public Java interface that extends `java.rmi.Remote` and declares the methods clients may call remotely; each method must declare `throws RemoteException`.

1. `extends java.rmi.Remote` — a marker interface (no methods) that labels it as remote.
2. Every method `throws RemoteException` — the network can fail during any call.
3. `public`.

### Implementing the service

The implementation class `implements` the interface and holds the real logic. It must be **exported** so it can receive calls:

- extend `UnicastRemoteObject` (its constructor exports automatically and must declare `throws RemoteException`), **or**
- call `UnicastRemoteObject.exportObject(obj, 0)`, which returns the stub (`0` = any port).

### Creating the server and the client

> **Definition:** an **RMI server** is the program that creates the remote object, exports it, and registers its stub in the RMI registry under a name so clients can find it.

**Server steps:** create the implementation → export it → `LocateRegistry.createRegistry(1099)` (or `getRegistry()`) → `registry.rebind("Name", stub)` (`rebind` replaces, `bind` fails if the name exists).

**Client steps:** `LocateRegistry.getRegistry("server-host", 1099)` → `(MyService) registry.lookup("Name")` → call methods, catching `RemoteException`.

The older `java.rmi.Naming` class uses URLs: `Naming.rebind("rmi://localhost/Name", obj)`, `Naming.lookup("rmi://host/Name")`.

### Running the RMI system

1. **Compile:** `javac *.java` (old JDKs also needed `rmic`; not since Java 5).
2. **Registry:** `rmiregistry 1099` from the class folder, or `LocateRegistry.createRegistry(1099)` inside the server.
3. **Server:** `java TriangleServer`.
4. **Client:** `java TriangleClient` in another terminal.

Common errors: `ConnectException` (registry not running), `NotBoundException` (wrong name in `lookup`), `ClassNotFoundException` (registry can't see the interface class).

### RMI vs sockets

| | Sockets | RMI |
|---|---|---|
| You send | raw bytes or text | method calls with Java objects |
| Message format | you design it | handled for you (serialization) |
| Languages | any | Java to Java only |
| Effort | more code, more control | less code, less control |

## Java code examples

### Example 1 — area of a triangle using RMI (2024, 6 marks)

```java
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface Triangle extends Remote {
    double area(double base, double height) throws RemoteException;
}
```

> **Line by line (interface):**
> - `public interface Triangle extends Remote` — the shared contract; `extends Remote` marks it as callable from another JVM.
> - `double area(double base, double height) throws RemoteException` — the one remote method; `throws RemoteException` is compulsory because the call crosses the network.

```java
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;
import java.rmi.server.UnicastRemoteObject;

public class TriangleServer implements Triangle {

    @Override
    public double area(double base, double height) {
        return 0.5 * base * height;
    }

    public static void main(String[] args) throws Exception {
        TriangleServer impl = new TriangleServer();
        Triangle stub = (Triangle) UnicastRemoteObject.exportObject(impl, 0);
        Registry registry = LocateRegistry.createRegistry(1099);
        registry.rebind("Triangle", stub);
        System.out.println("Triangle service is ready");
    }
}
```

> **Line by line (server):**
> - `implements Triangle` — this class is the real remote object.
> - `return 0.5 * base * height;` — the actual work (area = ½ × base × height), run **on the server**.
> - `new TriangleServer()` — create the implementation object.
> - `UnicastRemoteObject.exportObject(impl, 0)` — makes the object able to receive remote calls on any free port and returns its **stub**.
> - `LocateRegistry.createRegistry(1099)` — starts the RMI registry inside this program on the default port (no separate `rmiregistry` needed).
> - `registry.rebind("Triangle", stub)` — publishes the stub under the name `"Triangle"`.
> - The program keeps running because the exported object keeps the JVM alive, waiting for calls.

```java
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;

public class TriangleClient {
    public static void main(String[] args) throws Exception {
        Registry registry = LocateRegistry.getRegistry("localhost", 1099);
        Triangle t = (Triangle) registry.lookup("Triangle");
        double a = t.area(10, 5);
        System.out.println("Area of triangle = " + a);
    }
}
```

> **Line by line (client):**
> - `LocateRegistry.getRegistry("localhost", 1099)` — finds the registry on the server machine (use the server's IP on another computer).
> - `registry.lookup("Triangle")` — asks the registry for the stub registered under that name.
> - `(Triangle)` — cast to the interface; the client only knows the interface, never the server class.
> - `t.area(10, 5)` — looks like a local call, but the stub sends it to the server and waits for the result.
> - Prints `Area of triangle = 25.0`.

### Example 2 — a calculator service with UnicastRemoteObject and Naming

```java
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface Calculator extends Remote {
    int add(int a, int b) throws RemoteException;
    int multiply(int a, int b) throws RemoteException;
}
```

```java
import java.rmi.RemoteException;
import java.rmi.server.UnicastRemoteObject;

public class CalculatorImpl extends UnicastRemoteObject implements Calculator {
    public CalculatorImpl() throws RemoteException {
        super();
    }
    @Override public int add(int a, int b) { return a + b; }
    @Override public int multiply(int a, int b) { return a * b; }
}
```

```java
import java.rmi.Naming;
import java.rmi.registry.LocateRegistry;

public class CalculatorServer {
    public static void main(String[] args) throws Exception {
        LocateRegistry.createRegistry(1099);
        Naming.rebind("rmi://localhost/Calculator", new CalculatorImpl());
        System.out.println("Calculator ready");
    }
}
```

```java
import java.rmi.Naming;

public class CalculatorClient {
    public static void main(String[] args) throws Exception {
        Calculator c = (Calculator) Naming.lookup("rmi://localhost/Calculator");
        System.out.println("7 + 5 = " + c.add(7, 5));
        System.out.println("7 x 5 = " + c.multiply(7, 5));
    }
}
```

> **Line by line:**
> - `interface Calculator extends Remote` — two remote methods, each `throws RemoteException`.
> - `class CalculatorImpl extends UnicastRemoteObject implements Calculator` — the second way to export: inheriting from `UnicastRemoteObject`.
> - `public CalculatorImpl() throws RemoteException { super(); }` — `super()` exports the object; the constructor must declare `RemoteException`.
> - `LocateRegistry.createRegistry(1099)` — start the registry.
> - `Naming.rebind("rmi://localhost/Calculator", new CalculatorImpl())` — register using an RMI URL (host + name).
> - `Naming.lookup("rmi://localhost/Calculator")` — the client gets the stub by URL and casts it to `Calculator`.
> - `c.add(7, 5)` / `c.multiply(7, 5)` — remote calls that print 12 and 35.

## Exam corner

### Most-asked questions from this unit

- **2025, Q7** — Explain the RMI architecture with the role of each part. *(5)*
- **2024, Q11a** — Program to calculate the area of a triangle using RMI. *(6)*
- **2019 batch, Q9b** — Any program illustrating RMI. *(5)*
- **2018 batch, Q18b** — Short note on RMI. *(2.5)*
- **2017 batch, Q8c** — Short note on RMI server. *(2.5)*

### Exam takeaways

> **Exam takeaways:**
> - **RMI** = call methods on an object in another JVM with normal syntax; Java-to-Java only.
> - Architecture: client → **stub** → remote reference layer → **transport** → remote reference layer → **skeleton** → implementation; **registry** on port **1099** maps names to stubs.
> - **Marshalling** packs arguments into bytes; **unmarshalling** unpacks them.
> - Remote interface: `extends Remote`, every method `throws RemoteException`.
> - Server: implement → export (`exportObject` or extend `UnicastRemoteObject`) → `createRegistry(1099)` → `rebind(name, stub)`.
> - Client: `getRegistry(host, 1099)` → `lookup(name)` → cast to the interface → call methods. Run order: compile → registry → server → client.

**Key terms:** RMI · JVM · remote interface · Remote · RemoteException · stub · skeleton · remote reference layer · transport layer · registry · marshalling · UnicastRemoteObject · LocateRegistry · Naming
