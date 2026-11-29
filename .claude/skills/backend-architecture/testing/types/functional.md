# Functional Testing

## Location

Place the test next to the module that owns the delivery mechanism: `<module>/tests/`. Shared test support lives in the test-support package, not in a project-level `tests/` tree.

## Philosophy

Test the delivery mechanism as a black box from the outside. Functional tests verify that the delivery mechanism correctly translates external input (HTTP request, event, job payload, CLI args) into the right DTO and passes it to the right usecase.

The usecase may be mocked — functional tests are not about business logic. They are about the translation layer.

## What to Assert

- Correct HTTP status code and response shape (controllers)
- Usecase was called exactly once with the correct DTO
- DTO fields map correctly from raw input
- Error input produces correct error response (400, 422, etc.)

## Per-Type Approach

### Controller

Make a real HTTP request via a test client:

```typescript
it('POST /users returns 201 with user id', async () => {
  mockCreateUserUserUseCase.execute.mockResolvedValue({ id: 'abc', email: 'jane@example.com' });

  const res = await request(app).post('/users').send({ email: 'jane@example.com', name: 'Jane' });

  expect(res.status).toBe(201);
  expect(res.body.id).toBe('abc');
  expect(mockCreateUserUserUseCase.execute).toHaveBeenCalledWith(
    expect.objectContaining({ email: 'jane@example.com' })
  );
});
```

### Listener

Invoke `handle(event)` directly and assert the usecase received the correct DTO:

```typescript
it('passes correct DTO to OnboardUserUserUseCase on UserRegisteredEvent', async () => {
  const event = new UserRegisteredEvent({ userId: '123', email: 'jane@example.com' });

  await userRegisteredListener.handle(event);

  expect(mockOnboardUserUserUseCase.execute).toHaveBeenCalledWith(
    expect.objectContaining({ userId: '123', email: 'jane@example.com' })
  );
});
```

### Job

Construct the job with its payload, then call `handle(usecase)` directly with the mocked usecase:

```typescript
it('passes correct DTO to SendWelcomeEmailUserUseCase', async () => {
  const job = new SendWelcomeEmailUserJob({ userId: '123' });

  await job.handle(mockSendWelcomeEmailUserUseCase);

  expect(mockSendWelcomeEmailUserUseCase.execute).toHaveBeenCalledWith(
    expect.objectContaining({ userId: '123' })
  );
});
```

### Command (CLI)

```typescript
it('passes correct DTO to CreateUserUserUseCase', async () => {
  await createUserUserCommand.handle({ email: 'jane@example.com', name: 'Jane', roleId: 1 });

  expect(mockCreateUserUserUseCase.execute).toHaveBeenCalledWith(
    expect.objectContaining({ email: 'jane@example.com' })
  );
});
```

## Rules

- Mock the usecase — isolate delivery mechanism behaviour from business logic
- Do not assert DB state — that belongs in integration tests
- One test per input shape / edge case (missing field, malformed input, auth failure)
