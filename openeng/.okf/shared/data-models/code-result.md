---
type: Domain Entity
title: CodeResult
description: Frozen artifact model with the coding summary and the file paths parsed from that summary.
tags: [domain, coding, artifact, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [coding]
---

# Fields

| Field | Type | Notes |
|---|---|---|
| `workspace` | `str` | Resolved workspace root |
| `summary` | `str` | Agent's final summary |
| `touched_files` | `list[str]` | Paths matched in the summary, deduplicated in first-seen order |

# Domain File

`src/openeng/modules/coding/models/code_result.py`

# Persistence

`to_database()` returns all three fields. `from_database(row)` coerces values and defaults missing `touched_files` to `[]`.

# Notes

- There is no `finished_at` field; `PLAN.md` mentions one but the implementation does not have it.
- `touched_files` is a best-effort regex over prose, not a filesystem diff. The agent may edit a file it does not mention, or mention a file it did not edit.
- No rollback or patch is stored; the actual edits live in the working tree.

# Used By

- [Coding feature](/features/coding/feature.md)
- [Pipeline](/features/pipeline/feature.md)
- [Persistence](/architecture/persistence.md)
