---
type: Reference
title: Infrastructure helpers
description: RedisCheckpointHelper builds and sets up an AsyncRedisSaver; PostgresRunRepository creates the runs table and inserts one row per save; NullRunRepository is the unconfigured sink.
tags: [reference, infrastructure, redis, postgres, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [checkpoint, runs]
---

# RedisCheckpointHelper

`src/openeng/modules/checkpoint/helpers/redis_checkpoint_helper.py`

| Method | Behavior |
|---|---|
| `configured()` | `bool(settings.redis_url)` |
| `create()` | `AsyncRedisSaver(redis_url=...)`, awaits `setup()`, returns saver |

No retry, no TTL, no namespace. Redis Stack is required for RediSearch.

# PostgresRunRepository

`src/openeng/modules/runs/repositories/postgres_run_repository.py`

- Constructor takes a DSN.
- `save(run)` opens one connection, creates the `runs` table on first call per instance, inserts phase, workspace, status, summary, started_at, finished_at.
- `_ready` is a per-instance boolean; a second process creates the table again (idempotent).
- No connection pool, no migrations, no indexes.

# NullRunRepository

`src/openeng/modules/runs/repositories/null_run_repository.py`

`save(run)` returns `None`. Bound when `DATABASE_URL` is unset.

# Failure Behavior

`CheckpointService` and `RunService` catch helper/repository errors and print warnings; phases continue. Neither helper retries.

# Used By

- [Checkpoint feature](/features/checkpoint/feature.md)
- [Runs feature](/features/runs/feature.md)
- [Persistence](/architecture/persistence.md)
