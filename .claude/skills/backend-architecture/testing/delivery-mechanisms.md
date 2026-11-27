# Testing Delivery Mechanisms

**Test type: Functional**

See `testing/types/functional.md` for the full philosophy.

## Rule

Test the delivery mechanism as a black box. Mock the usecase. Assert that the correct DTO is constructed from the raw input and the usecase is called once.

## Controllers

Use a real HTTP test client. Do not invoke the controller method directly.

```typescript
describe('POST /users', () => {
  test('returns 201 with user id on valid input', async () => {
    mockCreateUserUserUseCase.execute.mockResolvedValue({ id: 'abc', email: 'jane@example.com' });

    const res = await request(app)
      .post('/users')
      .send({ email: 'jane@example.com', name: 'Jane', roleId: 1 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'abc' });
    expect(mockCreateUserUserUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'jane@example.com', name: 'Jane' })
    );
  });

  test('returns 422 when email is missing', async () => {
    const res = await request(app).post('/users').send({ name: 'Jane' });
    expect(res.status).toBe(422);
    expect(mockCreateUserUserUseCase.execute).not.toHaveBeenCalled();
  });
});
```

## Listeners

See `layers/listeners.md`. Invoke `handle(event)` directly; assert the usecase received the correct DTO:

```typescript
describe('UserRegisteredListener', () => {
  test('calls OnboardUserUserUseCase with correct DTO', async () => {
    const event = new UserRegisteredEvent({ userId: '123', email: 'jane@example.com' });

    await userRegisteredListener.handle(event);

    expect(mockOnboardUserUserUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ userId: '123', email: 'jane@example.com' })
    );
  });
});
```

## Jobs

Construct the job with its payload, then call `handle(usecase)` with the mocked usecase:

```typescript
describe('SendWelcomeEmailUserJob', () => {
  test('calls SendWelcomeEmailUserUseCase with correct DTO', async () => {
    const job = new SendWelcomeEmailUserJob({ userId: '123' });

    await job.handle(mockSendWelcomeEmailUserUseCase);

    expect(mockSendWelcomeEmailUserUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ userId: '123' })
    );
  });
});
```

## Commands (CLI)

```typescript
describe('CreateUserUserCommand', () => {
  test('calls CreateUserUserUseCase with correct DTO', async () => {
    await createUserUserCommand.handle({ email: 'jane@example.com', name: 'Jane', roleId: 1 });

    expect(mockCreateUserUserUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'jane@example.com' })
    );
  });
});
```

## Subscribers

See `layers/subscribers.md`. Emit the event on the bus; assert the handler called its usecase with the correct DTO. Subscribers never dispatch jobs — the usecase does:

```typescript
describe('OrderEventsSubscriber', () => {
  test('calls ProcessPaymentOrderUseCase when order.placed is emitted', async () => {
    subscriber.subscribe();
    eventBus.emit('order.placed', { orderId: '42', amount: 100 });

    expect(mockProcessPaymentUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: '42', amount: 100 })
    );
  });
});
```

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Asserting DB state in a functional test | DB assertions belong in integration tests |
| Not mocking the usecase | Mock it — delivery tests are about translation only |
| Calling controller method directly instead of HTTP client | Use a test HTTP client for controllers |
