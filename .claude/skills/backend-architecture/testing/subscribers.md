# Testing Subscribers

**Test type: Integration (wiring)**

See `testing/types/integration.md` for the full philosophy.

## Rule

Subscribers are delivery mechanisms — they receive an event, parse data, and calls a usecase. The test must only verify the usecase was called with the correct data. No DB assertions, no event assertions, no business logic checks. Those belong in the usecase's integration tests.

Test that the real event dispatch reaches the subscriber and the subscriber's handler calls its usecase with the correct data. Bootstrap the full app so EventServiceProvider wiring is real. Swap the usecase with a mock/stub — everything else runs live.

This verifies the chain: `EventServiceProvider.$subscribe` → subscriber registered → event fires → handler runs → `usecase.execute(dto)`.

## Mock Library

Use the project's mock/stub library — Mockery (PHP), jest.mock (TypeScript), unittest.mock (Python), etc. The language and framework determine the tool. The pattern is always the same: swap the usecase, assert `execute` was called with the correct DTO, assert nothing else. Subscribers never touch the queue, so never assert job dispatch here.

## Pattern

### Subscriber calls a usecase

```php
describe('OrderEventSubscriber calls CancelOrderOrderUseCase', function () {
    beforeAll(function () {
        $this->app = Bootstrap::app();
    });

    beforeEach(function () {
        $this->cancelOrderUseCase = Mockery::mock(CancelOrderOrderUseCase::class);
        $this->app->instance(CancelOrderOrderUseCase::class, $this->cancelOrderUseCase);
    });

    test('calls CancelOrderOrderUseCase when OrderCancelledEvent fires', function () {
        $order = Order::factory()->create();

        $this->cancelOrderUseCase
            ->shouldReceive('execute')
            ->once()
            ->with(Mockery::on(function (CancelOrderOrderDto $dto) use ($order) {
                return $dto->orderId === $order->id;
            }));

        event(new OrderCancelledEvent($order));
    });
});
```

### Subscriber triggers deferred work

If the usecase dispatches a job, the subscriber test still asserts only the usecase call. The job dispatch belongs in the usecase integration test (fake `Bus` there and assert the job with its payload). Do not assert the queue from the subscriber test — the subscriber has no queue dependency.

## When to Use This

| Test approach | When | Docs |
|---|---|---|
| **Functional** — call subscriber handler directly with mocked usecase | Testing the handler method in isolation (parsing, routing) | `testing/delivery-mechanisms.md` |
| **Integration (wiring)** — fire real event, verify subscriber fires | Testing `EventServiceProvider` subscription and full dispatch pipeline | This file |

Write functional tests for subscriber handler logic. Add integration wiring tests at the module or app level to catch missing `$subscribe` entries and incorrect event-to-handler mapping.

## What to Cover

- Every subscriber registered in `EventServiceProvider.$subscribe` is loaded
- Each event triggers the correct handler method
- Handler passes the correct data to the usecase

## Setup

- Use `Bootstrap::app()` — all providers registered, event maps live
- Swap usecases with mocks/spies to verify they are called
- Use real events — `event(new OrderPlacedEvent(...))` goes through the real bus

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Calling `Event::fake()` in a wiring test | Use a real event + a spy on the usecase — fakes prevent real dispatch to the subscriber |
| Testing every handler method through wiring integration | Functional tests cover parsing; wiring tests cover routing |
| Not resetting mocked instances between tests | `Mockery::close()` or fresh `$this->app->instance()` per test |
| Asserting job dispatch in a subscriber test | Assert the usecase call; job dispatch belongs in the usecase test |