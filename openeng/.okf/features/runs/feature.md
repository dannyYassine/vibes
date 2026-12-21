---
type: Feature
title: Runs
description: RunService records one row per phase in Postgres when DATABASE_URL is set, and never fails a phase when history is unavailable.
tags: [feature, runs, postgres, observability, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [runs]
---

# Purpose

Keep a lightweight history of phase attempts without coupling phase success to database availability.

# Components

| Component | Path | Responsibility |
|---|---|---|
| `RunService` | `modules/runs/services/run_service.py` | Async context manager that records success/failure and swallows sink errors |
| `RunRepository` | `modules/runs/repositories/run_repository.py` | Port with `save(run)` |
| `PostgresRunRepository` | `modules/runs/repositories/postgres_run_repository.py` | Creates the table on first save and inserts rows |
| `NullRunRepository` | `modules/runs/repositories/null_run_repository.py` | No-op when no DSN is configured |
| `Run` | `modules/runs/models/run.py` | Phase, workspace, status, summary, timestamps |

# Flow

1. A phase service enters `async with RunService.record(phase, workspace)`.
2. `RunService` creates a `Run` with `status="running"` and `started_at=now(UTC)`.
3. The phase runs.
4. On success: save `status="succeeded"`, `finished_at=now(UTC)`.
5. On exception: save `status="failed"` with `summary=str(error)[:500]`, then re-raise.
6. `_save` awaits `asyncio.to_thread(self._repository.save, run)` and catches repository errors, printing `openeng: run history unavailable: ...`.

# Table

```sql
CREATE TABLE IF NOT EXISTS runs (
    id BIGSERIAL PRIMARY KEY,
    phase TEXT NOT NULL,
    workspace TEXT NOT NULL,
    status TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ
)
```

No index, no migration tool, one connection per save, `_ready` cached per repository instance.

# Configuration

| Variable | Effect |
|---|---|
| `DATABASE_URL` unset | `NullRunRepository`; no rows |
| `DATABASE_URL` set | `PostgresRunRepository`; table auto-created |
| Postgres unreachable | Warning; phase continues |

# Extension Points

- Add columns: change `SCHEMA`, `INSERT`, and `Run.to_database`.
- Add a sink: implement `RunRepository` and bind it in `runs_provider.py`.
- Add retention: a separate job or SQL, not in the phase path.

# Tests

- [Runs tests](tests.md) — unit recording/degradation and integration Postgres insert.

# Fulfills Requirements

- [Operational constraints](/requirements/operational-constraints.md)

# Related

- [Persistence](/architecture/persistence.md)
- [Infrastructure helpers](/shared/references/infrastructure-helpers.md)
