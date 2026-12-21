---
type: Test Suite
title: Checkpoint tests
description: Unit tests for degradation without Redis and integration tests for creating and setting up the Redis saver.
tags: [tests, checkpoint, unit, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [checkpoint]
---

# Location

`src/openeng/modules/checkpoint/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/checkpoint/tests/test_checkpoint_service.py::test_no_redis_url_yields_none` | unit | No `REDIS_URL` yields no checkpointer | unconfigured `RedisCheckpointHelper` |
| `src/openeng/modules/checkpoint/tests/test_checkpoint_service.py::test_redis_outage_degrades_to_none` | unit | Redis failure prints a warning and yields `None` | `ExplodingHelper` |
| `src/openeng/modules/checkpoint/tests/test_redis_checkpoint_helper.py` | integration, `integration_db` | `AsyncRedisSaver` is created and `await setup()` runs | real Redis Stack |

# Commands

```bash
uv run pytest src/openeng/modules/checkpoint/tests
REDIS_URL=redis://localhost:6379/0 uv run pytest -m integration_db
```

# Gaps

- No test for `RedisCheckpointHelper.configured()` directly.
- No test for saver reuse or concurrent savers.
- No test for a Redis instance without RediSearch.

# Related

- [Checkpoint feature](feature.md)
- [Infrastructure helpers](/shared/references/infrastructure-helpers.md)
- [Testing architecture](/architecture/testing.md)
