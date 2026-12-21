# Testing Events

**Test type: Integration** (asserted within the usecase integration test)

## Rule

Events are never tested in isolation. Assert that an event is dispatched at the correct point in the usecase integration test — not in a separate event test.

## Pattern

Assert the dispatch inside the usecase integration test. Fake or spy on the injected `eventBus` port (or `Event::fake([UserRegisteredEvent::class])` in frameworks with a facade) and assert the event class and payload passed to `emit`:

```typescript
it('dispatches UserRegisteredEvent after user is created', async () => {
  const emitSpy = jest.spyOn(eventBus, 'emit');

  const dto = new CreateUserUserDto('jane@example.com', 'Jane', roleId);
  await createUserUseCase.execute(dto);

  expect(emitSpy).toHaveBeenCalledTimes(1);
  expect(emitSpy).toHaveBeenCalledWith(
    expect.objectContaining({
      email: 'jane@example.com',
    })
  );
});
```

## What to Assert

- Event was dispatched exactly once (not zero, not twice)
- Event payload contains the correct primitive/ID data
- Event is dispatched at the right point (after transaction commit, not before)

## What NOT to Do

```typescript
// WRONG — testing the event class in isolation has no value
it('UserRegisteredEvent stores the userId', () => {
  const event = new UserRegisteredEvent('123', 'jane@example.com');
  expect(event.userId).toBe('123'); // trivial, meaningless
});
```

Events are dumb data carriers. Their value is in when and where they are dispatched — which is only visible in context of the usecase.
