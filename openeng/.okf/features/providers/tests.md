---
type: Test Suite
title: Providers tests
description: Provider wiring is exercised indirectly through the test container and functional CLI tests; there is no dedicated provider unit suite.
tags: [tests, providers, integration, gap]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [providers]
---

# Location

`src/openeng/testing/container.py`, `src/openeng/modules/providers/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/testing/container.py::build_test_container` | test wiring | The production provider graph can be rebuilt and rebound for tests | `FakeAgent`, `ScriptedPromptHelper` |
| `src/openeng/modules/providers/tests/test_cli.py` | functional | Missing workspace, missing API key, missing enrichment, parser requirement, and model env all surface through `main()` | `FakeAgent` via container |
| Every integration suite | integration | `build_test_container` resolves the real phase services and use cases | `FakeAgent` |

# Commands

```bash
uv run pytest src/openeng/modules
```

# Gaps

- No direct unit test for `Container.bind` cache invalidation or missing-binding `LookupError`.
- No test asserting `register_pipeline` rebinds the phase services with the same dependencies as the module providers.
- No test for `build_container` with and without `DATABASE_URL`/`REDIS_URL`.

# Related

- [Providers feature](feature.md)
- [Dependency injection](/architecture/dependency-injection.md)
- [Foundation classes](/shared/references/foundation.md)
- [Testing architecture](/architecture/testing.md)
