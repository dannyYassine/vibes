# Events

## Rule

Events capture something that already happened. Only usecases and services may dispatch an event, at the source of truth — the exact point where the logic occurred. Events are picked up by [listeners](listeners.md) or [subscribers](subscribers.md), both synchronous.

## Naming

`ModuleVerbPastTenseEvent`:

- Ends with `Event`
- Starts with the module/domain name
- Verb in past tense

| Good | Bad |
|---|---|
| `UserRegisteredEvent` | `UserRegisterEvent` |
| `OrderPlacedEvent` | `PlaceOrderEvent` |
| `PaymentFailedEvent` | `PaymentFailEvent` |
| `PostPublishedEvent` | `PublishPostEvent` |
| `SubscriptionCancelledEvent` | `CancelSubscriptionEvent` |

## Dispatch Syntax

Inject an `EventBus` port into the usecase or service and emit the event after the transaction commits (see `layers/transactions.md`):

```typescript
await this.eventBus.emit(new UserRegisteredEvent(user.id, user.email));
await this.eventBus.emit(new OrderPlacedEvent(order.id, order.totalAmount));
await this.eventBus.emit(new PaymentFailedEvent(payment.id, reason));
```

## Event Class Structure

Carry immutable primitives/IDs — never mutable domain entities, services, or repositories:

```typescript
class UserRegisteredEvent {
  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly occurredAt: Date = new Date(),
  ) {}
}
```

## Where to Dispatch

Dispatch at the source of truth — the layer where the action definitively occurred:

| Scenario | Dispatch from |
|---|---|
| User registered via a usecase | End of `CreateUserUserUseCase.execute(dto)` |
| Order status changed via a domain method | End of the service that called `order.place()` |
| Payment processed via a service | End of `PaymentService.charge(...)` |

**Do not dispatch** from a delivery mechanism. The delivery mechanism does not own the logic — the usecase or service does.

## Consumers: [Listeners](listeners.md) vs [Subscribers](subscribers.md)

| Consumer | Execution | Use when |
|---|---|---|
| Listener | Synchronous — one event, one usecase | A single side-effect must complete before the caller continues |
| Subscriber | Synchronous — one or more events, one usecase per handler | Multiple events share one subscription class |

Both are delivery mechanisms: they parse the event, build a DTO, and call a usecase. If the work is slow or non-critical, the usecase they call dispatches a job. The subscriber never touches the queue:

```typescript
class UserRegisteredSubscriber {
  constructor(
    private readonly eventBus: EventBus,
    private readonly auditUserRegistrationUseCase: RecordAuditUserUseCase,
  ) {}

  subscribe(): void {
    this.eventBus.on(UserRegisteredEvent, this.onUserRegistered);
  }

  private onUserRegistered = async (event: UserRegisteredEvent): Promise<void> => {
    // Sync side-effect; this usecase dispatches a job for deferred work if needed
    const dto = new RecordAuditUserDto(event.userId);
    await this.auditUserRegistrationUseCase.execute(dto);
  };
}
```

## Key Constraints

- **Dispatch at the source of truth** — not in a delivery mechanism, not speculatively
- **Events are immutable** — data is set at construction; no mutation after dispatch
- **One event per logical occurrence** — do not dispatch the same event from multiple places for the same action
- **Listeners and subscribers do not return values** — they are fire-and-observe, not request-response
- **Event class carries only the data needed** — no services, no repositories as fields

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Dispatching from a controller | Move dispatch into the usecase or service |
| Event verb in present/future tense (`UserRegisterEvent`) | Use past tense: `UserRegisteredEvent` |
| Event that does not start with the module name | Prefix with module: `UserRegisteredEvent`, not `RegisteredEvent` |
| Listener doing heavy work synchronously | Use a subscriber that calls a usecase; that usecase dispatches a job |
| Event carrying a service or repository reference | Carry only data (model fields or primitives) |
| Same event dispatched from both a usecase and a service for the same action | Pick one source of truth; remove the duplicate dispatch |
