# Container (Dependency Injection Registry)

## Rule

The container is the single registry of all long-lived, injectable classes. Every layer participates in DI — **except handlers**, which are always instantiated with `new Handler(plainVars)` at the call site.

## DI Participation by Layer

| Layer | DI Role | Notes |
|---|---|---|
| Usecases | Registered + injected | Transient by default |
| Core services | Registered + injected | Singleton |
| Domain services | Registered + injected | Singleton |
| Service-helpers | Registered + injected | Singleton; receives its paired [Helper](helpers.md) (and read-only config) only |
| Repositories | Registered + injected | Singleton |
| Factories | Registered + injected | Singleton |
| Delivery mechanisms | Receives injections | Framework-managed; usecases injected into constructor |
| Helpers | Registered + injected | Singleton; SDK client/config injected; only its paired service-helper may call it |
| Models | Not registered | Domain objects; instantiated with `new` or `fromDatabase` |
| DTOs (input & output) | Not registered | Plain data; constructed inline |
| Events | Not registered | Immutable payloads; emitted via injected `EventBus` |
| **Handlers** | **Never uses DI** | Always `new Handler(plainVars)` — no injection, ever |

Optional server-side HTML MVP objects (`Views`, `Presenters`, `ViewModels`, `Components`) follow `frameworks/django.md`.

## Lifetimes

| Type | Lifetime | Reason |
|---|---|---|
| Repositories | Singleton | Shared, stateless DB adapter |
| Services (all sub-types) | Singleton | Shared, stateless collaborators |
| Factories | Singleton | Shared, stateless builders |
| Usecases | Transient (or singleton if stateless) | Per-request safety; use singleton only if confirmed stateless |

## Binding Pattern

Bind interface to concrete implementation:

```typescript
// Repository — interface to implementation
container.bind<UserRepository>('UserRepository')
  .to(OrmUserRepository)
  .inSingletonScope();

// Service
container.bind(NotificationService)
  .toSelf()
  .inSingletonScope();

// Helper + its paired service-helper — both registered
container.bind(GithubReadHelper)
  .toSelf()
  .inSingletonScope();

container.bind(GithubReadService)
  .toSelf()
  .inSingletonScope();

// Factory
container.bind(OrderFactory)
  .toSelf()
  .inSingletonScope();

// Usecase — transient by default
container.bind(CreateUserUserUseCase)
  .toSelf()
  .inTransientScope();
```

## Resolution in Delivery Mechanisms

Delivery mechanisms receive usecases via constructor injection (the framework or container resolves them):

```typescript
class UserController {
  constructor(
    @inject(CreateUserUserUseCase) private readonly createUser: CreateUserUserUseCase,
    @inject(GetUserUserUseCase) private readonly getUser: GetUserUserUseCase,
  ) {}
}
```

## Circular Dependencies

Circular deps indicate a design flaw. Break them by:
1. Extracting shared logic into a domain service
2. Introducing an event (usecase emits, listener handles)
3. Inverting the dependency via an interface

Never solve circular deps by using lazy injection or property injection as a workaround without fixing the root design issue.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Registering a handler | Construct with `new Handler(plainVars)` at call site |
| Helper injected with a repository/service/usecase | Helpers take SDK clients/config only |
| Registering a model | Models are domain objects, not services |
| Delivery mechanism using container as service locator (`container.get(Repo)`) | Inject dependencies via constructor |
| Using property injection instead of constructor injection | Fix the circular dependency; use constructor injection |
| Registering everything as singleton without checking for state | Verify statelessness; use transient for stateful objects |
