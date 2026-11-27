# Helpers

## Rule

Helpers are thin wrappers over third-party tech or SDKs. No business logic. **Only their paired [service-helper](service-helpers.md) class may call them — no other class.**

## What a Helper Is

- One-liner adapter over a third-party library, SDK, or external API client
- Returns raw data; applies no filtering, transformation, or domain logic
- Stateless — injected dependencies are read-only clients/config, never mutable state
- DI-registered and constructor-injected with whatever the SDK needs
- The boundary between your codebase and external tech

## What a Helper Is Not

- Not a utility function bag (that's a domain service or inline code)
- Not a business logic layer
- Not callable from usecases, controllers, or any service other than its paired service-helper

## The Pairing Rule

Every helper has exactly one [service-helper](service-helpers.md) that owns it:

```
GithubReadHelper  ←→  GithubReadService  (service-helper)
SlackPostHelper   ←→  SlackPostService   (service-helper)
StripeApiHelper   ←→  StripePaymentService (service-helper)
```

No other class may call `GithubReadHelper`. If a usecase needs GitHub data, it calls `GithubReadService`.

## Structure

```typescript
class GithubReadHelper {
  constructor(private readonly octokit: Octokit) {}

  fetchRepo(owner: string, repo: string): RawGithubRepoResponse {
    return this.octokit.repos.get({ owner, repo });
  }

  listOrgRepos(org: string): RawGithubRepoResponse[] {
    return this.octokit.repos.listForOrg({ org });
  }
}
```

One-liner methods. Constructor injection carries the SDK client or config only — never a repository, service, or usecase. Methods return raw SDK/API responses. No `if/else` for business rules.

## Naming

Mirror the third-party tech and operation:

| Helper | Wraps |
|---|---|
| `GithubReadHelper` | GitHub API read operations |
| `SlackPostHelper` | Slack message posting |
| `StripeChargeHelper` | Stripe charge API |
| `S3UploadHelper` | AWS S3 upload operations |

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Helper called directly from a usecase | Call the paired service-helper instead |
| Helper called from a controller | Move through service-helper → service/usecase |
| Helper containing `if/else` domain logic | Move logic to the service-helper |
| Helper calling a repository | Helpers wrap external tech only — repositories are internal |
| Helper containing logic (mapping, filtering, error translation) | Move it to the paired service-helper |
| Two service-helpers sharing one helper | Split the helper or create a domain service |

## DI Registration

Registered as a singleton and constructor-injected into its paired service-helper:

```typescript
container.bind(GithubReadHelper).toSelf().inSingletonScope();
```
