---
type: Test Suite
title: Pipeline tests
description: Integration tests for auto mode, review feedback retries, memory fallback, state isolation, and developer question persistence.
tags: [tests, pipeline, integration, langgraph]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [pipeline]
---

# Location

`src/openeng/modules/pipeline/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/pipeline/tests/test_run_pipeline_use_case.py` | integration | Auto mode runs all three phases without asking; non-blank review feedback re-runs the phase; missing checkpointer falls back to memory; a second run does not inherit feedback; developer questions persist and can be answered | `FakeAgent`, `ScriptedPromptHelper`, `MemoryCheckpoints` |

# Commands

```bash
uv run pytest src/openeng/modules/pipeline/tests
```

# Gaps

- No test for the `MAX_REVIEW_ROUNDS = 10` cap.
- No test for a non-interactive review failing with `DeveloperUnavailableError`.
- No test using a real Redis saver; the suite uses `InMemorySaver`/`MemoryCheckpoints`.
- No test that a phase failure leaves earlier artifacts on disk.

# Related

- [Pipeline feature](feature.md)
- [Pipeline use case](use-case.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
- [Testing architecture](/architecture/testing.md)
