---
type: Domain Entity
title: Run
description: "Frozen dataclass for one phase run record: phase, workspace, status, summary, and start/finish timestamps."
tags: [domain, runs, postgres, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [runs]
---

# Fields

| Field | Type | Default | Notes |
|---|---|---|---|
| `phase` | `str` | required | `enrichment`, `planning`, or `coding` |
| `workspace` | `str` | required | Workspace root |
| `status` | `str` | `"running"` | `running`, `succeeded`, or `failed` |
| `summary` | `str` | `""` | Error summary, truncated to 500 chars by `RunService` |
| `started_at` | `datetime` | `now(UTC)` | Start time |
| `finished_at` | `datetime \| None` | `None` | Finish time |

# Domain File

`src/openeng/modules/runs/models/run.py`

# Methods

- `finish(status, summary="")` returns a `dataclasses.replace` copy with status, summary, and `finished_at=now(UTC)`.
- `to_database()` returns the fields as-is (datetimes are passed to psycopg).
- `from_database(row)` coerces strings and passes datetimes through.

# Persistence

Postgres `runs` table. See [Runs feature](/features/runs/feature.md) for the schema and degradation behavior.

# Used By

- [Runs feature](/features/runs/feature.md)
- [Persistence](/architecture/persistence.md)
