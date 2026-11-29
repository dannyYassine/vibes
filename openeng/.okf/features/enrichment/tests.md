---
type: Test Suite
title: Enrichment tests
description: Integration tests that prove the enrichment use case writes the artifact, detects facts, and writes nothing on agent failure.
tags: [tests, enrichment, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [enrichment]
---

# Location

`src/openeng/modules/enrichment/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/enrichment/tests/test_enrich_project_enrichment_use_case.py` | integration | Writes `enrichment.json`, detects Python and `pyproject.toml`, invokes the read-only `enrichment` agent, writes nothing when the agent fails | `FakeAgent` |

# Commands

```bash
uv run pytest src/openeng/modules/enrichment/tests
```

# Gaps

- No unit test for `EnrichmentService` language ordering, unknown suffixes, or nested manifest matching.
- No test for feedback re-running the enrichment prompt.
- No test for a truncated scan (`max_files`) reaching the artifact.

# Related

- [Enrichment feature](feature.md)
- [Enrichment use case](use-case.md)
- [Enrichment core service](service.md)
- [Testing architecture](/architecture/testing.md)
