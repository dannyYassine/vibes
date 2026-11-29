---
type: Test Suite
title: Planning tests
description: Integration tests that prove plan parsing, artifact writing, and missing-enrichment guidance.
tags: [tests, planning, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [planning]
---

# Location

`src/openeng/modules/planning/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/planning/tests/test_create_plan_planning_use_case.py` | integration | Numbered steps are parsed, `plan.json` is written, the `planning` agent is read-only, missing enrichment points at `openeng enrich` | `FakeAgent` |

# Commands

```bash
uv run pytest src/openeng/modules/planning/tests
```

# Gaps

- No unit test for `Plan.from_agent_output` edge cases: `1)` numbering, bullets, blank lines, no matching steps.
- No test for feedback re-running the planning prompt.
- No test for an empty `steps` list reaching the coding phase.

# Related

- [Planning feature](feature.md)
- [Planning use case](use-case.md)
- [Plan model](/shared/data-models/plan.md)
- [Testing architecture](/architecture/testing.md)
