---
type: Domain Entity
title: Plan
description: Frozen artifact model with workspace, task, raw markdown, and steps parsed from numbered or bullet lines.
tags: [domain, planning, artifact, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [planning]
---

# Fields

| Field | Type | Notes |
|---|---|---|
| `workspace` | `str` | Resolved workspace root |
| `task` | `str` | User request |
| `markdown` | `str` | Stripped agent output |
| `steps` | `list[str]` | Captured step text |

# Domain File

`src/openeng/modules/planning/models/plan.py`

# Step Extraction

`Plan.from_agent_output(workspace, task, markdown)` applies:

```python
STEP_PATTERN = re.compile(r"^\s*(?:\d+[.)]|[-*])\s+(.*\S)\s*$")
```

It accepts `1.`, `1)`, `-`, and `*` lines. The captured group is stripped. Non-matching lines are ignored. A plan with no matching lines still saves with `steps=[]`.

# Persistence

`to_database()` returns `workspace`, `task`, `markdown`, `steps`. `from_database(row)` coerces values and defaults missing steps to `[]`.

# Used By

- [Planning feature](/features/planning/feature.md)
- [Coding feature](/features/coding/feature.md)
- [Pipeline](/features/pipeline/feature.md)
- [Persistence](/architecture/persistence.md)
