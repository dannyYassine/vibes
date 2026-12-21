---
type: Reference
title: WorkspaceFilesService
description: Service-helper that scans a workspace with skip lists and caps, then renders a bounded context digest for the enrichment prompt.
tags: [reference, workspace, scan, service]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [workspace]
---

# Source

`src/openeng/modules/workspace/services/workspace_files_service.py`

# Constructor

```python
WorkspaceFilesService(helper: WorkspaceFilesHelper, settings: Settings)
```

# Methods

## `ensure_workspace(workspace) -> str`

Checks existence and directory status, then returns the resolved absolute path. Raises `WorkspaceNotFoundError`.

## `scan(workspace) -> WorkspaceTree`

The method is sync; the enrichment phase calls it through `asyncio.to_thread` so a large repository does not block the event loop.

1. Resolve the root.
2. Walk files with `iter_files(root, SKIP_DIRS)`; symlinks are skipped by the helper.
3. Convert to a relative path.
4. Skip binary suffixes and secret/minified glob patterns.
5. Stop at `settings.max_files` and set `truncated=True`.
6. Read content only when `size <= settings.max_file_bytes`; set `content=None` if the first 1024 characters contain `\x00`.
7. Sort files by path.
8. Return `WorkspaceTree(root, files, truncated)`.

## `render_context(tree) -> str`

- Header: `root: ...`, `files: ...`.
- Manifest/docs excerpts (max 4000 chars each, bounded by `summary_chars`): `pyproject.toml`, `package.json`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `requirements.txt`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `Makefile`, `Dockerfile`, `docker-compose.yml`.
- File list with size in bytes.
- Appends `... N files total (truncated)` when the budget runs out.

# Invariants

- `.openeng` is always skipped, so artifacts never become input.
- Content is never persisted by `WorkspaceTree.to_database`; only path and size survive.
- The service does not follow symlinks.
- The service does not sanitize file content; it is untrusted model input.

# Used By

- [Enrichment phase](/features/enrichment/feature.md)
- [Workspace feature](/features/workspace/feature.md)

# Related

- [WorkspaceFilesHelper](/shared/references/workspace-files-helper.md)
- [Security](/architecture/security.md)
