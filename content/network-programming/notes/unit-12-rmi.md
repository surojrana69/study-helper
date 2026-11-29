---
title: Remote Method Invocation (RMI)
unit: 12
summary: Calling methods on objects in another JVM as if they were local — the remote interface, server, client, registry and how RMI works inside.
---

# Unit 12 — Remote Method Invocation (RMI)

## What is this chapter about?

With sockets you send bytes and must design your own message format. **RMI** hides all that: a Java program calls a method like `calc.area(10, 5)`, and the method actually runs on another computer. This chapter shows the four pieces you write — interface, server, client, registry — and how RMI works under the hood. RMI has appeared in **every** past paper.

## Core concepts

### What RMI is

**RMI (Remote Method Invocation)** lets an object in one Java Virtual Machine (JVM) call methods on an object in another JVM, possibly on another machine, using normal method-call syntax.

> **Think of it like this:** ordering food through a delivery app. You tap "Order momo" as if the kitchen were in your room. The app (the **stub**) carries your order to the restaurant, the kitchen cooks it, and the food comes back. You never deal with roads or drivers yourself.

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

| Part | Role in plain words |
|---|---|
| **Client application** | the code that wants a job done |
| **Stub** | a stand-in object on the client side that looks exactly like the real one. It **marshals** (packs) the method name and arguments into bytes and sends them. |
| **Skeleton** | the server-side helper that **unmarshals** (unpacks) the call and runs the real method. Since Java 5 this is done by reflection, so no skeleton class is generated. |
| **Remote Reference Layer** | keeps track of which remote object a stub points to and how the call should be made. |
| **Transport Layer** | opens and manages the TCP connections between the two JVMs. |
| **RMI Registry** | a naming service — a phone book. The server registers a name; the client looks it up and receives the stub. Default port **1099**. |
| **Remote object (implementation)** | the real object on the server that does the work. |

**Marshalling** = turning the arguments into a byte stream to send (like packing items into a parcel). **Unmarshalling** = unpacking at the other end. Arguments and return values must be **primitives**, **Serializable** objects, or other remote objects.

### Defining the remote interface

The interface is the **contract** both sides share. Rules:

1. It must `extend java.rmi.Remote` (a marker interface with no methods — it just labels the interface as remote).
2. Every method must declare `throws RemoteException`, because the network can fail during any call.
3. It must be `public`.

### Implementing the service

The implementation class `implements` the remote interface and contains the real logic. To make it reachable it must be **exported**:

- Either extend `UnicastRemoteObject` (its constructor exports automatically, and must declare `throws RemoteException`), **or**
- Call `UnicastRemoteObject.exportObject(obj, 0)` yourself, which returns the stub. (`0` = pick any port.)

### Creating the server and the client

**Server steps:**

1. Create the implementation object.
2. Export it to get a stub.
3. Get or create a registry: `LocateRegistry.createRegistry(1099)` or `LocateRegistry.getRegistry()`.
4. `registry.rebind("Name", stub)` — `rebind` replaces any old entry, `bind` fails if the name exists.

**Client steps:**

1. `Registry r = LocateRegistry.getRegistry("server-host", 1099);`
2. `MyService s = (MyService) r.lookup("Name");` — you get the stub.
3. Call methods on it like any object, catching `RemoteException`.

The older `java.rmi.Naming` class does the same with URLs: `Naming.rebind("rmi://localhost/Name", obj)` and `Naming.lookup("rmi://host/Name")`.

### Running the RMI system

1. **Compile** all files: `javac *.java`. (Old JDKs needed `rmic` to generate stubs — not since Java 5.)
2. **Start the registry.** Either run `rmiregistry 1099` in a terminal from the folder with the class files, or let the server create it with `LocateRegistry.createRegistry(1099)`.
3. **Start the server:** `java TriangleServer`.
4. **Run the client** in another terminal: `java TriangleClient`.

Common errors: `ConnectException` (registry not running), `NotBoundException` (wrong name in `lookup`), `ClassNotFoundException` (the registry can't see the interface class — run it from the right folder).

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
// Triangle.java — the remote interface (shared by client and server)
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface Triangle extends Remote {          // 1. must extend Remote
    double area(double base, double height)         // 2. every method throws RemoteException
            throws RemoteException;
}
```

```java
// TriangleServer.java — implementation + server
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;
import java.rmi.server.UnicastRemoteObject;

public class TriangleServer implements Triangle {

    // The real work, run on the server
    @Override
    public double area(double base, double height) {
        return 0.5 * base * height;
    }

    public static void main(String[] args) throws Exception {
        TriangleServer impl = new TriangleServer();

        // Export the object: makes it reachable and gives us the stub
        Triangle stub = (Triangle) UnicastRemoteObject.exportObject(impl, 0);

        // Start a registry on port 1099 inside this program
        Registry registry = LocateRegistry.createRegistry(1099);

        // Put the stub in the registry under the name "Triangle"
        registry.rebind("Triangle", stub);
        System.out.println("Triangle service is ready");
    }
}
```

```java
// TriangleClient.java
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;

public class TriangleClient {
    public static void main(String[] args) throws Exception {
        // Find the registry on the server machine
        Registry registry = LocateRegistry.getRegistry("localhost", 1099);

        // Look up the name to get the stub, and cast it to the interface
        Triangle t = (Triangle) registry.lookup("Triangle");

        // Looks like a local call, but runs on the server
        double a = t.area(10, 5);
        System.out.println("Area of triangle = " + a);     // 25.0
    }
}
```

### Example 2 — a calculator service using UnicastRemoteObject and Naming

The other common exam style.

```java
// Calculator.java
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface Calculator extends Remote {
    int add(int a, int b) throws RemoteException;
    int multiply(int a, int b) throws RemoteException;
}
```

```java
// CalculatorImpl.java — extending UnicastRemoteObject exports it automatically
import java.rmi.RemoteException;
import java.rmi.server.UnicastRemoteObject;

public class CalculatorImpl extends UnicastRemoteObject implements Calculator {

    public CalculatorImpl() throws RemoteException {   // constructor must declare RemoteException
        super();                                         // exports this object
    }

    @Override public int add(int a, int b) { return a + b; }
    @Override public int multiply(int a, int b) { return a * b; }
}
```

```java
// CalculatorServer.java
import java.rmi.Naming;
import java.rmi.registry.LocateRegistry;

public class CalculatorServer {
    public static void main(String[] args) throws Exception {
        LocateRegistry.createRegistry(1099);                              // start the registry
        Naming.rebind("rmi://localhost/Calculator", new CalculatorImpl()); // register by URL
        System.out.println("Calculator ready");
    }
}
```

```java
// CalculatorClient.java
import java.rmi.Naming;

public class CalculatorClient {
    public static void main(String[] args) throws Exception {
        Calculator c = (Calculator) Naming.lookup("rmi://localhost/Calculator");   // get the stub
        System.out.println("7 + 5 = " + c.add(7, 5));
        System.out.println("7 x 5 = " + c.multiply(7, 5));
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q7** — Explain the RMI architecture with the role of each part. *(5)*
- **2024, Q11a** — Program to calculate the area of a triangle using RMI. *(6)*
- **2019 batch, Q9b** — Any program illustrating RMI. *(5)*
- **2018 batch, Q18b** — Short note on RMI. *(2.5)*
- **2017 batch, Q8c** — Short note on RMI server. *(2.5)*

Asked in **all five papers**. Draw the architecture diagram and write Example 1 from memory — that alone covers every RMI question so far.

### Quick revision cheat sheet

1. RMI = call methods on an object in another JVM with normal syntax. Java-to-Java only.
2. Architecture: client → **stub** → remote reference layer → **transport** → (server) remote reference → **skeleton** → implementation; **registry** on port **1099** maps names to stubs.
3. Remote interface: `extends Remote`, every method `throws RemoteException`.
4. Server: implement → export (`exportObject` or extend `UnicastRemoteObject`) → `createRegistry(1099)` → `rebind(name, stub)`.
5. Client: `getRegistry(host, 1099)` → `lookup(name)` → cast to the interface → call methods. Run: compile, registry, server, client.
