# Unit Testing

## Location

Place the test next to the module: `<module>/tests/`. Shared fakes live in the test-support package, not in a project-level `tests/` tree.

## Philosophy

Test a single class in isolation with all or most dependencies mocked.

**Service-helpers are the primary — and almost only — target for unit tests.** They hold the logic around a third-party SDK, and their paired helper is mocked, so the logic is testable without touching the vendor. Helpers themselves are one-liners with no logic and are not unit tested.

For all other layers, prefer integration tests. Unit tests on services, usecases, handlers, etc. are very rare and only justified when:
- A class has complex branching logic that is impractical to exercise through a full integration test
- The integration path is too expensive to set up for a specific edge case

When in doubt, write an integration test instead.

## Service-Helpers: The Standard Case

Mock the helper, test the logic:

```typescript
describe('GithubReadService', () => {
  test('filters out archived repos', async () => {
    const helper = { listOrgRepos: jest.fn().mockReturnValue([
      { name: 'active', archived: false },
      { name: 'old', archived: true },
    ]) };

    const service = new GithubReadService(helper);
    const repos = await service.getActiveRepos('myorg');

    expect(repos).toHaveLength(1);
    expect(repos[0].name).toBe('active');
  });

  test('maps a 404 to RepoNotFoundError', async () => {
    const helper = { fetchRepo: jest.fn().mockRejectedValue(new NotFoundError()) };
    const service = new GithubReadService(helper);

    await expect(service.getRepoById('owner', 'repo')).rejects.toThrow(RepoNotFoundError);
  });
});
```

Cover every branch: filtering, mapping, pagination, error translation. These tests are fast and need no SDK credentials.

## Helpers: No Unit Tests

Helpers wrap the SDK in one line. A unit test either calls the real SDK (an integration test of the vendor) or asserts a mock — neither proves anything about your code. See `testing/helpers.md`.

## Rare Exception: Other Layers

When a unit test is justified outside of service-helpers:

```typescript
// Only if the edge case cannot be reached via integration
it('returns fallback price when pricing service throws', async () => {
  mockPricingService.calculate.mockRejectedValue(new Error('timeout'));
  const result = await orderService.getPrice(orderId);
  expect(result).toBe(0);
});
```

## Rules

- No DB, no network, no filesystem
- Mock the helper (or the boundary dependency) of the class under test
- If you find yourself writing more than 2-3 unit tests for a non-service-helper class, consider whether integration tests would be more valuable
