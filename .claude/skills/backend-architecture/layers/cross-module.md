# Cross-Module Boundaries

## Rule

Modules stay decoupled. **Module A may never reach into Module B's repositories, helpers, service-helpers' paired helpers, or DI registrations.** Coordinate across modules through events or Module B's public domain/core service contract.

## Allowed Cross-Module Calls

| From Module A | To Module B | Allowed? |
|---|---|---|
| Delivery / Usecase / Service | Module B's **Event** (subscribe via listener/subscriber) | Yes — preferred for decoupled reactions |
| Usecase / Core or Domain Service | Module B's **Domain Service / Core Service** (public interface) | Yes — when synchronous data or logic is required |
| Usecase / Service | Module B's **Repository** | No — ask Module B's service or move ownership |
| Anything | Module B's **Helper** | No — strictly private to Module B's paired service-helper |
| Anything | Module B's **Usecase** | No — Rule 7 (no usecase calls another usecase) |
| Module A's Service Provider | Module B's **Bindings** | No — each module registers only its own bindings |
| Listener / Subscriber | Owning module's **Usecase** | Yes — delivery mechanism triggers one usecase in its own module |

## Service-Helper Isolation

Because a service-helper wraps only its paired helper, cross-module composition **never** happens inside a service-helper. Compose Module B's service + Module A's service-helper inside a core service or usecase.

## Shared Contracts

- Expose only minimal read/command service interfaces or immutable event payloads across modules.
- Do not share ORM/table entities across modules; translate to primitives, IDs, or output DTOs at the boundary.
- If two modules need the same domain logic repeatedly, extract a shared domain service or kernel module.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| `OrderUseCase` injecting `UserRepository` directly | Inject `UserService` or react to `User*Event` |
| `OrderProvider` rebinding `UserService` | Bind `UserService` only in `UserProvider` |
| Circular dependency between Module A service and Module B service | Break with an event or extract shared logic to a domain service |
| Module A calling `ModuleB.CreateXUseCase` | Call Module B's service or dispatch an event |
