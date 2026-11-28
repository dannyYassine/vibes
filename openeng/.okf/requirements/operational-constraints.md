---
type: Requirement
title: Operational constraints
description: The CLI must work with or without Postgres and Redis, must not run shell or git commands, and must communicate with the developer through the terminal only.
tags: [requirement, operations, constraints, v1]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
---

# Description

The agent is a local developer tool, not a service. It must be usable with the minimum of infrastructure and must not take irreversible actions on its own.

# Acceptance Criteria

1. With `DATABASE_URL` unset, run history is a no-op; the phase still succeeds.
2. With `REDIS_URL` unset, the agent runs without a checkpointer; the pipeline falls back to memory.
3. If Postgres or Redis is configured but unreachable, the phase prints a warning and continues.
4. The coding agent cannot run shell commands or tests.
5. The coding agent cannot perform git operations; the user must commit before running.
6. Developer communication is terminal-only; there is no Slack, email, or HTTP delivery.
7. `openeng questions` works without an LLM call.
8. The Docker Compose stack includes the agent, Postgres, and Redis, and the target repo is mounted at `/workspace`.
9. No phase writes outside the target workspace root.

# Priority

Medium.

# Stakeholder

The developer operating the CLI.

# Features

- [Runs](/features/runs/feature.md)
- [Checkpoint](/features/checkpoint/feature.md)
- [Developer](/features/developer/feature.md)
- [Pipeline](/features/pipeline/feature.md)

# Related

- [Deployment](/architecture/deployment.md)
- [Persistence](/architecture/persistence.md)
- [Security](/architecture/security.md)
