---
type: Domain Entity
title: Question
description: Frozen dataclass for one developer question, including context, options, answer, status, and asked-at timestamp.
tags: [domain, developer, question, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [developer]
---

# Fields

| Field | Type | Default | Notes |
|---|---|---|---|
| `id` | `str` | required | 12-character UUID hex prefix |
| `workspace` | `str` | required | Workspace root |
| `phase` | `str` | required | `enrichment`, `planning`, or `coding` |
| `question` | `str` | required | Prompt text |
| `context` | `str` | `""` | Brief, plan, or agent-supplied context |
| `options` | `list[str]` | `[]` | Optional choices |
| `answer` | `str \| None` | `None` | Answer text |
| `status` | `str` | `"pending"` | `pending` or `answered` |
| `asked_at` | `datetime` | `now(UTC)` | Creation time |

# Domain File

`src/openeng/modules/developer/models/question.py`

# Methods

- `answered(answer)` returns a `dataclasses.replace` copy with `answer` and `status="answered"`.
- `to_database()` serializes `asked_at` with `isoformat()`.
- `from_database(row)` parses `asked_at` with `datetime.fromisoformat`.

# Persistence

Stored in `.openeng/questions.json` as `{"questions": [...]}`. The whole list is rewritten on append and on answer, atomically.

# Used By

- [Developer feature](/features/developer/feature.md)
- [Pipeline](/features/pipeline/feature.md)
- [Persistence](/architecture/persistence.md)
