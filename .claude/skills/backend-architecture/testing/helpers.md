# Testing Helpers

**Test type: none — thin SDK wrapper**

## Rule

A helper is a one-liner wrapper over a third-party SDK. It has no logic of its own, so there is nothing to unit test. The logic lives in the paired [service-helper](../layers/service-helpers.md) and is tested there with the helper mocked.

Testing a helper directly means calling the real SDK — that is an integration test of the vendor, not of your code. Skip it in the default unit/integration suite.

**Exception — opt-in contract/smoke probe:** a skipped-by-default test (e.g. marked `live` or `integration_db`) may exercise a real helper against a real sandbox/service to catch SDK upgrades or connection regressions. Keep it out of the default CI run.

## What to Do Instead

Mock the helper and test the service-helper:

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
});
```

See `testing/services.md` for the service-helper unit test guidance.

## What NOT to Do

```typescript
// WRONG — exercises the vendor SDK, not your code
it('fetches a repo', async () => {
  const helper = new GithubReadHelper(new Octokit(...));
  const raw = await helper.fetchRepo('owner', 'repo');
  expect(raw.name).toBe('repo');
});
```

## If a Helper Looks Testable

Logic found in a helper is misplaced:

| Found in helper | Move to |
|---|---|
| Parsing, filtering, mapping, aggregation | Paired service-helper |
| Error translation from SDK exceptions | Paired service-helper |
| Validation of the response shape | Paired service-helper |
| Repository or service calls | Service-helper (or the service it coordinates) |

A helper that needs a unit test is a service-helper in disguise.
