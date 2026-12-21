# DTOs (Data Transfer Objects)

## Rule

Input DTOs are plain data containers built by delivery mechanisms and passed as the sole argument to `usecase.execute(dto)`. Usecases **always** accept a DTO (use an empty DTO for zero-input intents).

Output DTOs are plain data containers returned from usecases (or read services) so delivery mechanisms and presenters do not couple to persistence internals.

## What a DTO Is

- Plain data object — fields only, no methods, no business logic
- Carries validated input from delivery layer into the usecase
- Represents the "what the user is asking for" in structured form

## What a DTO Is Not

- Not a model (no domain methods, no `fromDatabase`)
- Not a request/response object (no HTTP concerns)
- Not DI-registered (never in the container)

## Construction

Built inline inside the delivery mechanism after input validation:

```typescript
// In a controller
const dto = new CreateUserUserDto(request.body.email, request.body.name);
await this.createUserUseCase.execute(dto);
```

Delivery mechanism validates raw input BEFORE constructing the DTO. Once constructed, the DTO is trusted by the usecase — no re-validation needed.

## Naming

`{Action}{Module}Dto` — mirrors its usecase name:

| Usecase | DTO |
|---|---|
| `CreateUserUserUseCase` | `CreateUserUserDto` |
| `CancelOrderOrderUseCase` | `CancelOrderOrderDto` |
| `PublishPostPostUseCase` | `PublishPostPostDto` |

## Fields

Primitives and nested plain objects only:

```typescript
class CreateUserUserDto {
  constructor(
    public readonly email: string,
    public readonly name: string,
    public readonly roleId: number,
  ) {}
}
```

Never include: model instances, service references, repository references, or request objects.

## Zero-Input Intents

Still define a paired empty DTO (`ListUsersUserDto {}`) so the `execute(dto)` signature stays uniform and future filters do not break callers.

## Output DTOs

Plain data shape returned by a usecase when returning raw domain entities would leak internal state or require callers to compute display projections:

```typescript
class GetUserUserOutput {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
  ) {}
}
```

Named `{Action/Noun}{Module}Output`. Not DI-registered; contains primitives and nested output DTOs only.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| DTO with domain methods (`dto.validate()`) | Move validation to delivery mechanism before DTO construction |
| DTO containing a model instance | Use the model's fields as primitives in the DTO |
| DTO with a service reference | Never — DTOs are data only |
| Usecase mutating a shared DTO object | DTOs should be treated as immutable after creation |
| Delivery mechanism skipping the DTO (passes raw request to usecase) | Always build a DTO; usecases never receive request objects |
