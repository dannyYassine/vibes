---
type: Reference
title: Foundation classes
description: Container is a type-keyed singleton registry; Settings is a frozen env-backed dataclass; errors map expected failures to CLI exit code 1.
tags: [reference, foundation, container, settings, errors]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [providers]
---

# Container

`src/openeng/container.py`

| Method | Behavior |
|---|---|
| `bind(key, factory)` | Store factory; drop any cached instance for `key` |
| `resolve(key)` | Build once via factory, cache, return; `LookupError` if unbound |

No scopes, no lazy proxies, no automatic constructor injection. Factories receive the container and resolve their own dependencies.

# Settings

`src/openeng/config.py` is a frozen dataclass. See [Configuration](/architecture/configuration.md) for the full field table.

`Settings.from_env()` calls `load_dotenv()` then reads environment variables with explicit defaults.

# Errors

`src/openeng/errors.py`:

| Class | Purpose |
|---|---|
| `OpenEngError` | Base for expected failures |
| `WorkspaceNotFoundError` | Missing or non-directory workspace |
| `ArtifactMissingError` | Missing phase artifact, with a command hint |
| `AgentRunError` | LLM key/SDK/empty-reply failure, optional cause |
| `DeveloperUnavailableError` | No TTY; includes the recorded question ID |

`main()` catches `OpenEngError`, prints to stderr, returns `1`. See [Error handling](/architecture/error-handling.md).

# Used By

- [Providers feature](/features/providers/feature.md)
- [Dependency injection](/architecture/dependency-injection.md)
- [Configuration](/architecture/configuration.md)
