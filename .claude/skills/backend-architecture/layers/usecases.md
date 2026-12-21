# Usecases

## Rule

One usecase = one user intent. **Always** receives a DTO (use an empty DTO for zero-input intents), owns multi-write transaction boundaries, orchestrates services and repositories, dispatches events/jobs **after commit**, and returns a result (or Output DTO).

## What a Usecase Does

- Represents a single, named user action
- Coordinates services, repositories, factories, and handlers to fulfil that action
- Dispatches events and jobs at the source of truth
- Translates domain results into return values for the delivery layer

## What a Usecase Does Not Do

- Does not contain raw SQL or database queries
- Does not call other usecases
- Does not call helpers directly (call a service that internally uses a service-helper)
- Does not interact with delivery-layer concerns (HTTP, CLI, parsing)
- Does not hold state between calls

## Signature

Single `execute(dto)` method:

```typescript
class CreateUserUserUseCase {
  constructor(
    private readonly userService: UserService,
    private readonly userRepository: UserRepository,
    private readonly userFactory: UserFactory,
  ) {}

  async execute(dto: CreateUserUserDto): Promise<User> {
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) throw new UserAlreadyExistsError(dto.email);

    const user = this.userFactory.create(dto.email, dto.name, dto.roleId);
    await this.userRepository.save(user);

    await this.userService.sendWelcomeNotification(user);
    return user;
  }
}
```

## Naming

`{Action}{Module}UseCase` — module sits just before `UseCase`. When the action already contains the module name, the module word appears twice (e.g. `CreateUserUserUseCase`). Paired DTO follows the same pattern:

| Usecase | DTO |
|---|---|
| `GetUserUserUseCase` | `GetUserUserDto` |
| `CreateUserUserUseCase` | `CreateUserUserDto` |
| `CancelOrderOrderUseCase` | `CancelOrderOrderDto` |
| `PublishPostPostUseCase` | `PublishPostPostDto` |

## May Call

- Services (core, domain, service-helpers) — via DI
- Repositories — via DI
- Factories — via DI
- Handlers — via `new {Module}{Action}Handler(plainVar)`
- Events and jobs — dispatch via injected bus/queue (the usecase is the source of truth)

## DI Registration

Always registered in the DI container. Injected into delivery mechanisms (controllers, commands, etc.):

```typescript
container.bind(CreateUserUserUseCase).toSelf().inTransientScope();
```

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Usecase calling another usecase | Extract shared logic into a service |
| Usecase with multiple unrelated operations | Split into two usecases |
| Usecase containing raw SQL | Move to repository |
| Usecase calling a helper directly | Call a service that uses a service-helper internally |
| Usecase accepting a raw request object | Build a DTO in the delivery mechanism first |
| Usecase holding instance state | Make it stateless; pass everything via `execute(dto)` |
