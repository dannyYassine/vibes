---
type: Feature
title: Workspace
description: WorkspaceFilesService owns scan policy and WorkspaceRepository owns atomic JSON artifact persistence under .openeng.
tags: [feature, workspace, scan, persistence]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [workspace]
---

# Purpose

Provide the only way phases read the repository and the only way they persist artifacts. Both concerns are behind ports so tests can use real implementations in temporary directories.

# Components

| Component | Path | Responsibility |
|---|---|---|
| `WorkspaceFilesService` | `modules/workspace/services/workspace_files_service.py` | Scan policy, caps, secret/binary skipping, prompt context |
| `WorkspaceFilesHelper` | `modules/workspace/helpers/workspace_files_helper.py` | Pathlib/os.walk wrapper |
| `WorkspaceRepository` | `modules/workspace/repositories/workspace_repository.py` | Artifact and question port |
| `FileWorkspaceRepository` | `modules/workspace/repositories/file_workspace_repository.py` | Atomic JSON implementation |
| `WorkspaceFile` | `modules/workspace/models/workspace_file.py` | Path, size, optional content |
| `WorkspaceTree` | `modules/workspace/models/workspace_tree.py` | Root, files, truncation flag |

# Scan Policy

Skipped directories: `.git`, `.hg`, `.svn`, `.venv`, `venv`, `node_modules`, `__pycache__`, `.pytest_cache`, `.ruff_cache`, `.mypy_cache`, `.openeng`, `dist`, `build`, `target`, `.next`, `.turbo`, `coverage`.

Skipped files: `.env`, `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `*.lock`, `*.min.js`, `*.min.css`, `*.map`.

Binary suffixes include images, archives, compiled artifacts, fonts, media, SQLite, and DB files.

# Caps

| Setting | Effect |
|---|---|
| `max_files` | Stops adding files; sets `truncated=True` |
| `max_file_bytes` | Files larger than this keep `content=None` |
| `summary_chars` | Bounds the rendered context |

# Artifacts

`FileWorkspaceRepository` reads/writes `enrichment.json`, `plan.json`, `code-result.json`, and `questions.json` under `<workspace>/.openeng/`. Writes are atomic; reads return `None` for missing files.

# Failure Behavior

- Missing or non-directory workspace: `WorkspaceNotFoundError`.
- Symlinks are skipped by `iter_files`.
- Unreadable files are read with `errors="replace"`.
- A failed write unlinks the temporary file and re-raises.

# Extension Points

- Change skip lists or caps: `WorkspaceFilesService` and `Settings`.
- Add an artifact: extend `WorkspaceRepository` and `FileWorkspaceRepository`.
- Add a storage backend: implement `WorkspaceRepository` and bind it in `workspace_provider.py`.

# Tests

- [Workspace tests](tests.md) — unit scan policy and integration artifact round-trips.

# Contents

- [Workspace service](service.md)
- [FileWorkspaceRepository](/shared/references/file-workspace-repository.md)
- [Workspace scan models](/shared/data-models/workspace-scan.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)
- [Operational constraints](/requirements/operational-constraints.md)

# Related

- [Persistence](/architecture/persistence.md)
- [Security](/architecture/security.md)
