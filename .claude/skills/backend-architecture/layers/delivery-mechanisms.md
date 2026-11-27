# Delivery Mechanisms

## Rule

Delivery mechanisms are the system's entry points from a framework. They translate external input into a DTO, call a usecase, and format the response. They never contain business logic.

## Naming Convention

All delivery mechanism classes follow `{Action}{Module}{Type}` — module name always sits just before the type suffix. When the action already contains the module name, the module word appears twice:

- `CreateUser` + `User` + `Command` → `CreateUserUserCommand`
- `SendWelcomeEmail` + `User` + `Job` → `SendWelcomeEmailUserJob`
- `User` + `Controller` → `UserController` (no action prefix for controllers)

## The Five Types

| Type | Trigger | Example |
|---|---|---|
| Controller | HTTP request | `UserController.create(req, res)` |
| Command | CLI invocation | `CreateUserUserCommand.handle(argv)` |
| Job | Dispatched to a queue; picked up by a worker | `SendWelcomeEmailUserJob.handle(usecase)` |
| Listener | Synchronous domain event | `UserRegisteredListener.handle(event)` |
| Subscriber | Event bus / message broker | `OrderEventsSubscriber.subscribe()` |

## Jobs

A Job is dispatched (by a usecase or service) and picked up asynchronously by a queue worker. Each Job class has exactly one usecase. The job payload carries the data needed to build the DTO.

Dispatching a job from a usecase:

```typescript
// Inside CreateUserUserUseCase.execute(dto)
await queue.dispatch(new SendWelcomeEmailUserJob({ userId: user.id }));
```

The Job class itself (the worker side) is the delivery mechanism. The constructor holds only serializable payload; the worker injects dependencies into `handle`:

```typescript
class SendWelcomeEmailUserJob {
  constructor(public readonly data: { userId: string }) {}

  async handle(sendWelcomeEmailUseCase: SendWelcomeEmailUserUseCase): Promise<void> {
    const dto = new SendWelcomeEmailUserDto(this.data.userId);
    await sendWelcomeEmailUseCase.execute(dto);
  }
}
```

## What Every Delivery Mechanism Does

1. Parse and validate raw input (HTTP body, CLI args, job payload, event data)
2. Build a DTO from validated input
3. Resolve the usecase from DI — constructor injection for controllers and commands, method injection into `handle` for jobs
4. Call `usecase.execute(dto)`
5. Transform the result into the appropriate output format (HTTP response, exit code, ACK)

## What Delivery Mechanisms Must NOT Do

- Call repositories directly
- Call services directly
- Call helpers
- Instantiate models
- Dispatch jobs or events (call a usecase; it dispatches)
- Contain business logic or conditional domain rules

## Skeletons

### Controller

```typescript
class UserController {
  constructor(private readonly createUserUseCase: CreateUserUserUseCase) {}

  async create(req: Request, res: Response): Promise<void> {
    const validated = validateCreateUserBody(req.body); // throws on invalid
    const dto = new CreateUserUserDto(validated.email, validated.name, validated.roleId);
    const user = await this.createUserUseCase.execute(dto);
    res.status(201).json({ id: user.id });
  }
}
```

### Command (CLI)

```typescript
class CreateUserUserCommand {
  constructor(private readonly createUserUseCase: CreateUserUserUseCase) {}

  async handle(argv: ParsedArgs): Promise<void> {
    const dto = new CreateUserUserDto(argv.email, argv.name, argv.roleId);
    await this.createUserUseCase.execute(dto);
    console.log('User created.');
  }
}
```

### Job (Queue Worker)

```typescript
class SendWelcomeEmailUserJob {
  constructor(public readonly data: { userId: string }) {}

  async handle(sendWelcomeEmailUseCase: SendWelcomeEmailUserUseCase): Promise<void> {
    const dto = new SendWelcomeEmailUserDto(this.data.userId);
    await sendWelcomeEmailUseCase.execute(dto);
  }
}
```

### Listener (Sync Event)

See `layers/listeners.md` — the listener receives an event, builds a DTO, and calls a usecase synchronously.

### Subscriber (Event Bus)

See `layers/subscribers.md` — the subscriber registers callbacks on the event bus and calls a usecase; the usecase dispatches a job for deferred work.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Controller calling a repository | Route through a usecase |
| Controller calling a service directly | Route through a usecase |
| Delivery mechanism dispatching a job or event | Move the dispatch into the usecase it calls |
| Controller with `if/else` business logic | Move to usecase or service |
| Controller calling multiple unrelated usecases | Each controller action should call one usecase |
| Job with multiple usecases | One job = one usecase; split into separate jobs |
| Delivery mechanism constructing a model | Build a DTO; the usecase creates models |
| Delivery mechanism calling a handler | Move handler invocation into the usecase |
