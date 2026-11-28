---
type: Reference
title: WorkspaceFilesHelper
description: A pathlib and os.walk wrapper that checks paths, resolves them, yields regular non-symlink files, and reads text.
tags: [reference, workspace, helper, filesystem]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [workspace]
---

# Source

`src/openeng/modules/workspace/helpers/workspace_files_helper.py`

# Methods

| Method | Behavior |
|---|---|
| `exists(path)` | `Path.exists()` |
| `is_dir(path)` | `Path.is_dir()` |
| `resolve(path)` | `str(Path(path).resolve())` |
| `iter_files(root, skip_dirs)` | Yields `(absolute path, size)` for regular files; prunes `skip_dirs`; skips symlinks |
| `read_text(path)` | UTF-8 read with `errors="replace"` |

# Design Notes

- No filtering, caps, or secret policy; those belong to `WorkspaceFilesService`.
- Symlinks are skipped to avoid escaping the workspace.
- `read_text` never raises on decode errors; it replaces invalid bytes.
- `iter_files` does not sort; the service sorts the final tree.

# Used By

- [Workspace service](/features/workspace/service.md)
- [Workspace feature](/features/workspace/feature.md)
