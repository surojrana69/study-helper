---
title: RMI server (short note)
questions: b2017-B8c
---
> **Definition:** an **RMI server** is the program that creates a remote object, **exports** it so it can receive remote calls, and **registers** its stub in the RMI registry under a name so clients can look it up.

**Steps of an RMI server**

1. Define the remote interface (`extends Remote`, methods `throws RemoteException`).
2. Write the implementation class that implements it.
3. Create the object and export it — `UnicastRemoteObject.exportObject(obj, 0)` or extend `UnicastRemoteObject`.
4. Get/create the registry — `LocateRegistry.createRegistry(1099)` (or run `rmiregistry`).
5. Bind the stub to a name — `registry.rebind("Name", stub)`.
6. Keep running, waiting for client calls.

```java
Triangle stub = (Triangle) UnicastRemoteObject.exportObject(new TriangleServer(), 0);
Registry reg = LocateRegistry.createRegistry(1099);
reg.rebind("Triangle", stub);
```

> **Line by line:**
> - `exportObject(new TriangleServer(), 0)` — make the implementation reachable on any port and get its stub.
> - `createRegistry(1099)` — start the naming service on the default port.
> - `rebind("Triangle", stub)` — publish the stub under the name clients will look up.

> **Exam takeaways:**
> - Server = implement → export → registry → rebind.
