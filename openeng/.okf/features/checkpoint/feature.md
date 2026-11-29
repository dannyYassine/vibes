---
type: Feature
title: Checkpoint
description: CheckpointService hands out a Redis-backed LangGraph saver when REDIS_URL is configured, and degrades to no checkpointer with a warning.
tags: [feature, checkpoint, redis, langgraph]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [checkpoint]
---

# Purpose

Give LangGraph durable state without making Redis mandatory. The pipeline can resume after a crash when Redis is available; otherwise it uses memory.

# Components

| Component | Path | Responsibility |
|---|---|---|
| `CheckpointService` | `modules/checkpoint/services/checkpoint_service.py` | Configured-or-degrade policy, context manager |
| `RedisCheckpointHelper` | `modules/checkpoint/helpers/redis_checkpoint_helper.py` | `RedisSaver` construction and `setup()` |

# Flow

1. `CheckpointService.checkpointer()` checks `settings.redis_url`.
2. If unset, yields `None`.
3. If set, calls `RedisCheckpointHelper.create()`.
4. On success, yields the `RedisSaver`; on any exception, prints `openeng: checkpointing disabled: ...` to stderr and yields `None`.
5. The caller closes the context; the saver has no explicit close method in this wrapper.

# Consumers

- `Agent.invoke` opens a checkpointer per phase run.
- `RunPipelinePipelineUseCase` opens one for the review graph.
- The pipeline falls back to `InMemorySaver` when the service yields `None`.

# Configuration

| Variable | Effect |
|---|---|
| `REDIS_URL` unset | No checkpointer |
| `REDIS_URL` set | `RedisSaver(redis_url=...)` plus `setup()` |
| Redis unreachable | Warning, no checkpointer |

Redis Stack is required for RediSearch. The Compose service uses `redis/redis-stack-server:7.4.0-v8`.

# Risks

- Phase thread IDs are the phase names, so Redis-backed phase memory can bleed across runs and workspaces.
- `setup()` runs on every saver creation; it is idempotent but adds latency.
- No retry, no TTL policy, no key namespace beyond the LangGraph thread ID.

# Extension Points

- Add a different saver: extend `CheckpointService` with another helper.
- Change degradation behavior: `CheckpointService.checkpointer`.
- Namespace threads: change `Agent.invoke` and `PipelineService.run`.

# Tests

- [Checkpoint tests](tests.md) — unit degradation and integration Redis saver setup.

# Fulfills Requirements

- [Operational constraints](/requirements/operational-constraints.md)

# Related

- [Persistence](/architecture/persistence.md)
- [Infrastructure helpers](/shared/references/infrastructure-helpers.md)
