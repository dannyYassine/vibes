# Testing Usecases

**Test type: Integration**

See `testing/types/integration.md` for the full philosophy.

## The Usecase Is the Entry Point

Every integration test starts by calling `usecase.execute(dto)`. Never call a service or repository directly in a test — that bypasses the architecture and tests implementation details.

## Pattern

```typescript
describe('CreateUserUserUseCase', () => {
  test('creates a user and dispatches UserRegisteredEvent', async () => {
    const dto = new CreateUserUserDto('jane@example.com', 'Jane', roleId);

    const user = await createUserUseCase.execute(dto);

    // assert return value
    expect(user.id).toBeDefined();
    expect(user.email).toBe('jane@example.com');

    // assert DB state
    const saved = await userRepository.findByEmail('jane@example.com');
    expect(saved).not.toBeNull();

    // assert side effects
    expect(eventSpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id })
    );
  });

  test('throws UserAlreadyExistsError when email is taken', async () => {
    await seedUser({ email: 'jane@example.com' });
    const dto = new CreateUserUserDto('jane@example.com', 'Jane', roleId);

    await expect(createUserUseCase.execute(dto)).rejects.toThrow(UserAlreadyExistsError);
  });
});
```

## What to Cover

- Happy path: correct return value + DB state + events/jobs
- Error paths: each business rule violation should have a test
- Edge cases that surface in the usecase (empty results, boundary conditions)

## Setup

- Use real repositories with a test DB or in-memory equivalent
- Use real services (including real service-helpers) — do not mock them
- Fake external SDK **helpers** at the container boundary when a service-helper calls a third-party network/SDK; the service-helper's own policy still runs real
- Fake (or spy on) events and jobs only when the test asserts they were dispatched, and assert the arguments they received
- Reset DB state between tests (transaction rollback or truncation)
