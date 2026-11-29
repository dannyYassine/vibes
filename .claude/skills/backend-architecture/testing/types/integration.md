# Integration Testing

## Location

Place the test next to the module that owns the usecase: `<module>/tests/`. Shared test support lives in the test-support package, not in a project-level `tests/` tree.

## Philosophy

The usecase is the entry point. Integration tests verify that a complete intent — from DTO input to DB state and side effects — works correctly with real dependencies.

Test the **intent**, not the implementation. Do not assert which internal methods were called; assert what changed in the system.

## Fake Only When Asserting Dispatch

Fake events and jobs only when the test needs to assert that the event/job was fired, and assert the arguments passed to the event/job class. If the test is not asserting dispatch, do not fake — let the real dispatch run.

```php
describe('CreateUserUserUseCase', function () {
    test('creates user and dispatches UserRegisteredEvent with the user', function () {
        Event::fake([UserRegisteredEvent::class]);
        Bus::fake([SendWelcomeEmailUserJob::class]);

        $usecase = $this->app->make(CreateUserUserUseCase::class);
        $dto = new CreateUserUserDto('jane@example.com', 'Jane', $roleId);

        $user = $usecase->execute($dto);

        expect($user->email)->toBe('jane@example.com');

        Event::assertDispatched(UserRegisteredEvent::class, function ($event) use ($user) {
            return $event->user->id === $user->id;
        });

        Bus::assertDispatched(SendWelcomeEmailUserJob::class, function ($job) use ($user) {
            return $job->data['userId'] === $user->id;
        });
    });

    test('creates a user without asserting dispatch', function () {
        // No fakes — listeners and subscribers are free to run
        $usecase = $this->app->make(CreateUserUserUseCase::class);
        $user = $usecase->execute(new CreateUserUserDto('jane@example.com', 'Jane', $roleId));

        expect($user->email)->toBe('jane@example.com');
    });
});
```

Fake narrowly (`Event::fake([Event::class])`, `Bus::fake([Job::class])`) so unrelated events and jobs still dispatch normally. Delivery mechanisms (listeners, subscribers, jobs) are tested independently — see `testing/delivery-mechanisms.md`.

## What to Assert

- Return value of `usecase.execute(dto)`
- Database state after execution (records created, updated, deleted)
- Events dispatched (only when asserted: class + payload passed to the event)
- Jobs queued (only when asserted: class + payload passed to the job)

## Setup Pattern

```
seed DB with prerequisite data
  ↓
build a DTO
  ↓
call usecase.execute(dto)
  ↓
assert return value
assert DB state
assert events / jobs
```

## Rules

- **Fake only to assert dispatch** — `Event::fake([...])` / `Bus::fake([...])` inside the test that asserts the event or job was fired, including its payload. No blanket fakes in `beforeEach`
- **Assert dispatch, not execution** — verify the event/job was dispatched with the correct arguments. Do not verify what listeners or workers do with it (tested separately)
- **Do not mock the usecase** — the usecase IS the entry point
- **Do not mock internal services or repositories** — let the full flow run
- Use a real DB (test DB, in-memory DB, or transactional fixture)
- Reset/rollback DB state between tests
- One meaningful scenario per test; name it in plain English
- Test both happy paths and error paths (throws on duplicate email, etc.)

## Test Naming

Plain English describing what the intent does:

```
it('creates a user and sends a welcome email')
it('throws UserAlreadyExistsError when email is taken')
it('cancels an order and refunds the payment')
```
