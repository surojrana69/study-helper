---
title: RMI architecture and a triangle-area RMI program
questions: set-a/a7, 2024-C11a, b2019-C9b
---
> **Definition:** **RMI** (Remote Method Invocation) lets a Java program call methods on an object in another JVM, possibly on another computer, using ordinary method-call syntax.

**Architecture (layers)**

1. **Application layer** — client and server programs.
2. **Stub** (client side) — proxy that looks like the remote object; **marshals** method name and arguments and sends them.
3. **Skeleton** (server side) — **unmarshals** the call and invokes the real object (done by reflection since Java 5).
4. **Remote Reference Layer** — manages references to remote objects and how calls are made.
5. **Transport Layer** — TCP connections between the JVMs.
6. **RMI Registry** — naming service on port **1099**: server `rebind`s a name, client `lookup`s it and gets the stub.

> **Think of it like this:** a food-delivery app — you press "order" as if the kitchen were local; the app (stub) carries the order to the restaurant (remote object) and brings the result back.

```java
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface Triangle extends Remote {
    double area(double base, double height) throws RemoteException;
}
```

```java
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;
import java.rmi.server.UnicastRemoteObject;

public class TriangleServer implements Triangle {
    public double area(double b, double h) {
        return 0.5 * b * h;
    }

    public static void main(String[] args) throws Exception {
        Triangle stub = (Triangle) UnicastRemoteObject.exportObject(new TriangleServer(), 0);
        Registry reg = LocateRegistry.createRegistry(1099);
        reg.rebind("Triangle", stub);
        System.out.println("Triangle service ready");
    }
}
```

```java
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;

public class TriangleClient {
    public static void main(String[] args) throws Exception {
        Registry reg = LocateRegistry.getRegistry("localhost", 1099);
        Triangle t = (Triangle) reg.lookup("Triangle");
        System.out.println("Area = " + t.area(10, 5));
    }
}
```

> **Line by line:**
> - `interface Triangle extends Remote` — the remote interface shared by both sides; `Remote` marks it callable from another JVM.
> - `throws RemoteException` — every remote method must declare it because the network may fail.
> - `class TriangleServer implements Triangle` + `return 0.5 * b * h;` — the real object; the area formula runs on the server.
> - `UnicastRemoteObject.exportObject(new TriangleServer(), 0)` — makes the object reachable on any free port and returns its **stub**.
> - `LocateRegistry.createRegistry(1099)` — starts the RMI registry inside the server program.
> - `reg.rebind("Triangle", stub)` — publishes the stub under the name `Triangle`.
> - `LocateRegistry.getRegistry("localhost", 1099)` — the client finds the server's registry.
> - `reg.lookup("Triangle")` + cast — gets the stub and treats it as a `Triangle`.
> - `t.area(10, 5)` — a remote call that looks local; prints `Area = 25.0`.

**Run:** `javac *.java` → `java TriangleServer` → (new terminal) `java TriangleClient`.

> **Exam takeaways:**
> - Draw the layers: client → stub → remote reference → transport ↔ transport → remote reference → skeleton → object, with the registry on 1099.
> - Interface `extends Remote`; methods `throws RemoteException`.
> - Server: export → registry → rebind. Client: getRegistry → lookup → call.
