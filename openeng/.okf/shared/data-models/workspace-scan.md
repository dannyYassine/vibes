---
type: Domain Entity
title: Workspace scan models
description: WorkspaceFile holds one path, size, and optional content; WorkspaceTree holds the root, sorted files, and a truncation flag.
tags: [domain, workspace, scan, dataclass]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [workspace]
---

# WorkspaceFile

`src/openeng/modules/workspace/models/workspace_file.py`

| Field | Type | Default | Notes |
|---|---|---|---|
| `path` | `str` | required | Workspace-relative path |
| `size` | `int` | required | Bytes |
| `content` | `str \| None` | `None` | `None` for skipped, oversized, or binary files |

`from_database(row)` reads `path`, `size` (default 0), and `content`.

# WorkspaceTree

`src/openeng/modules/workspace/models/workspace_tree.py`

| Field | Type | Default | Notes |
|---|---|---|---|
| `root` | `str` | required | Resolved absolute root |
| `files` | `list[WorkspaceFile]` | `[]` | Sorted by path |
| `truncated` | `bool` | `False` | `max_files` reached |

Methods:

- `paths` returns file paths.
- `by_name(*names)` matches basenames, so nested manifests are included.
- `to_database()` persists `root`, `truncated`, and `files` as `{path, size}` only.
- `from_database(row)` rebuilds files with `content=None`.

# Invariant

Content is intentionally not persisted. A loaded enrichment can inform planning and coding, but cannot reconstruct the original enrichment prompt context.

# Used By

- [Workspace feature](/features/workspace/feature.md)
- [Enrichment model](/shared/data-models/enrichment.md)
- [Workspace service](/features/workspace/service.md)
