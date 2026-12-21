# Service-Helper

## Rule

A service-helper is a one-to-one pair with a Helper class. It contains the required application logic around third-party SDK calls. The helper is the thin wrapper; the service-helper is where the logic lives.

**Only the service-helper may call its paired helper.** No other class touches the helper directly.

## Why This Layer Exists

Helpers wrap third-party SDKs — they are thin, stateless, and contain no logic:

```typescript
class GithubReadHelper {
  fetchRepoData(owner: string, repo: string): RawGithubRepo {
    return octokit.repos.get({ owner, repo });
  }
}
```

But real applications always need logic around those calls:

- Transform raw API responses into domain models
- Filter, map, or aggregate results
- Handle API pagination
- Map error types from SDK exceptions to domain errors
- Validate response shape before passing it upward

That logic belongs in the service-helper, not in the helper, not scattered across usecases:

```typescript
class GithubReadService {
  constructor(private readonly helper: GithubReadHelper) {}

  async getActiveRepos(org: string): Promise<Repo[]> {
    const raw = this.helper.fetchRepoData(org, '*');
    // Business logic lives here — filtering, mapping, error handling
    return raw
      .filter(r => !r.archived)
      .map(r => Repo.fromRaw(r));
  }

  async getRepoById(owner: string, repo: string): Promise<Repo> {
    try {
      const raw = this.helper.fetchRepoData(owner, repo);
      return Repo.fromRaw(raw);
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw new RepoNotFoundError(`${owner}/${repo}`);
      }
      throw new ExternalServiceError('GitHub API error', { cause: error });
    }
  }
}
```

## Why Not Put Logic in the Helper?

Helpers are mocked in tests. If logic lives in the helper, it cannot be tested without calling the real SDK. By putting logic in the service-helper, the helper is mocked and the service-helper's logic is fully testable:

```typescript
// Test — mock the helper, test the logic
const mockHelper = { fetchRepoData: jest.fn() };
const service = new GithubReadService(mockHelper);

mockHelper.fetchRepoData.mockReturnValue([{ archived: true }, { archived: false }]);

const result = await service.getActiveRepos('my-org');

expect(result).toHaveLength(1);
expect(mockHelper.fetchRepoData).toHaveBeenCalledWith('my-org', '*');
```

## Naming

Mirror the helper. Keep naming consistent per project:

| Helper | Service-Helper |
|---|---|
| `GithubReadHelper` | `GithubReadService` |
| `SlackPostHelper` | `SlackPostService` |
| `StripeChargeHelper` | `StripePaymentService` |
| `S3UploadHelper` | `S3UploadService` |

If the project convention uses a `ServiceHelper` suffix, that is also valid — just stay consistent:

| Helper | Service-Helper |
|---|---|
| `GithubReadHelper` | `GithubReadServiceHelper` |
| `SlackPostHelper` | `SlackPostServiceHelper` |

## Structure

```typescript
class SlackPostService {
  constructor(private readonly helper: SlackPostHelper) {}

  async sendAlert(channel: string, message: string): Promise<void> {
    const formatted = this.formatAlertMessage(message);
    await this.helper.postMessage(channel, formatted);
  }

  private formatAlertMessage(msg: string): string {
    return `[ALERT] ${msg}`;
  }
}
```

## Allowed Calls

- Its paired helper (exclusive — no other class may call this helper)
- Pure data/model construction (no other collaborators)

## Forbidden Calls

- Other services (core, domain, or another service-helper)
- Repositories
- Factories
- Handlers
- Usecases
- Delivery-layer concerns (controllers, commands, jobs, listeners, subscribers)
- Any helper other than its paired helper

If logic needs both a helper and a repository, factory, handler, or another service, compose them inside a **core service** or **usecase** — not inside the service-helper.

## DI Registration

Both classes are registered as singletons. The service-helper receives its paired helper (and read-only config if needed) through constructor injection:

```typescript
container.bind(GithubReadHelper).toSelf().inSingletonScope();
container.bind(GithubReadService).toSelf().inSingletonScope();
```

## Key Constraints

- **1:1 with a helper** — never one service-helper for multiple helpers, never one helper shared by multiple service-helpers
- **Paired helper only** — never inject other services, repositories, factories, or handlers
- **Helper is always mocked in tests** — the service-helper contains the logic that gets tested

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Logic in the helper (untestable) | Move to the service-helper |
| Usecase calling the helper directly | Call the service-helper instead |
| Service-helper calling another service or service-helper | Compose both in a core service or usecase |
| Service-helper calling a repository, factory, or handler | Move orchestration up to a core service or usecase |
| Service-helper calling another helper | Call only its own paired helper |
| Service-helper that just delegates (no logic) | Re-evaluate if a helper is needed |
| Two service-helpers sharing one helper | Split the helper or compose via a core service |
| Helper injected with a repository, service, or usecase | Helpers take SDK clients/config only — move logic up |