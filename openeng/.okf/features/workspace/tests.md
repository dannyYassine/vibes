---
type: Test Suite
title: Workspace tests
description: Unit tests for scan policy and integration tests for atomic JSON artifact round-trips.
tags: [tests, workspace, unit, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [workspace]
---

# Location

`src/openeng/modules/workspace/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/workspace/tests/test_workspace_files_service.py` | unit | Skips vendored dirs and `.env`, enforces `max_files`, keeps no content for oversized/binary files, rejects a missing workspace, renders manifests and file list | real `WorkspaceFilesHelper`, tmp dirs |
| `src/openeng/modules/workspace/tests/test_file_workspace_repository.py` | integration | Enrichment, plan, and code-result round-trip; missing artifacts return `None`; tree content is not persisted | real `FileWorkspaceRepository` |

# Commands

```bash
uv run pytest src/openeng/modules/workspace/tests
```

# Gaps

- No test that `.openeng` is skipped specifically.
- No test for symlink skipping.
- No test for secret glob variants beyond `.env` (`*.pem`, `id_rsa*`, etc.).
- No test for atomic-write failure cleanup.

# Related

- [Workspace feature](feature.md)
- [Workspace service](service.md)
- [FileWorkspaceRepository](/shared/references/file-workspace-repository.md)
- [Testing architecture](/architecture/testing.md)
