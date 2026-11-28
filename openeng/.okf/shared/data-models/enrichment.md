---
type: Domain Entity
title: Enrichment
description: Frozen artifact model with workspace, detected languages, manifest paths, the agent brief, and the scanned WorkspaceTree.
tags: [domain, enrichment, artifact, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [enrichment]
---

# Fields

| Field | Type | Notes |
|---|---|---|
| `workspace` | `str` | Resolved workspace root |
| `languages` | `list[str]` | Sorted by descending file count |
| `manifests` | `list[str]` | Relative manifest paths |
| `brief` | `str` | Agent prose, max 400 words by prompt |
| `tree` | `WorkspaceTree` | Scan result; content is not persisted |

# Domain File

`src/openeng/modules/enrichment/models/enrichment.py`

# Persistence

`to_database()` returns `workspace`, `languages`, `manifests`, `brief`, and `tree.to_database()`.

`from_database(row)` rebuilds the model. `WorkspaceTree.from_database` creates files with `content=None`, so a loaded enrichment cannot re-render the original prompt context; it is for planning and coding, not re-enrichment.

# Used By

- [Enrichment feature](/features/enrichment/feature.md)
- [Planning feature](/features/planning/feature.md)
- [Coding feature](/features/coding/feature.md)
- [Persistence](/architecture/persistence.md)
