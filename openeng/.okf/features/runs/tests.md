---
type: Test Suite
title: Runs tests
description: Unit tests for run recording and degradation, plus an integration test for the Postgres insert.
tags: [tests, runs, unit, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [runs]
---

# Location

`src/openeng/modules/runs/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/runs/tests/test_run_service.py::test_record_saves_success` | unit | A successful phase saves `status="succeeded"` with `finished_at` | `RecordingRunRepository` |
| `src/openeng/modules/runs/tests/test_run_service.py::test_record_saves_failure_then_reraises` | unit | A failing phase saves `status="failed"` with the error summary, then re-raises | `RecordingRunRepository` |
| `src/openeng/modules/runs/tests/test_run_service.py::test_history_outage_does_not_break_the_phase` | unit | A repository error prints a warning and does not fail the phase | `RecordingRunRepository` |
| `src/openeng/modules/runs/tests/test_postgres_run_repository.py` | integration, `integration_db` | A run is inserted and the latest row has the expected status | real Postgres |

# Commands

```bash
uv run pytest src/openeng/modules/runs/tests
DATABASE_URL=postgresql://openeng:openeng_dev@localhost:5433/openeng uv run pytest -m integration_db
```

# Gaps

- No test for table creation idempotence across repository instances.
- No test for the 500-character summary truncation boundary.
- No test for `NullRunRepository` binding when `DATABASE_URL` is unset.

# Related

- [Runs feature](feature.md)
- [Run model](/shared/data-models/run.md)
- [Infrastructure helpers](/shared/references/infrastructure-helpers.md)
- [Testing architecture](/architecture/testing.md)
