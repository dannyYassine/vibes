---
type: Reference
title: FileWorkspaceRepository
description: JSON implementation of WorkspaceRepository that writes enrichment, plan, code result, and question artifacts atomically under .openeng.
tags: [reference, workspace, repository, json]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [workspace]
---

# Source

`src/openeng/modules/workspace/repositories/file_workspace_repository.py`

# Constants

| Constant | Value |
|---|---|
| `ARTIFACT_DIR` | `.openeng` |
| `ENRICHMENT_FILE` | `enrichment.json` |
| `PLAN_FILE` | `plan.json` |
| `CODE_RESULT_FILE` | `code-result.json` |
| `QUESTIONS_FILE` | `questions.json` |

# Port Methods

| Method | Behavior |
|---|---|
| `save_enrichment` / `load_enrichment` | Round-trip `Enrichment` |
| `save_plan` / `load_plan` | Round-trip `Plan` |
| `save_code_result` / `load_code_result` | Round-trip `CodeResult` |
| `append_question` | Load list, append, rewrite |
| `answer_question` | Replace matching question with `answered(answer)`, rewrite |
| `load_questions` | Return list or `[]` when the file is absent |

# Atomic Write

`_write` creates `.openeng/` if needed, writes to a `tempfile.mkstemp(dir=directory, suffix=".tmp")` file, then `os.replace`s it over the target. On any `BaseException`, the temporary file is unlinked and the error re-raised.

# Read Behavior

`_read` returns `None` when the file is missing. Malformed JSON propagates `json.JSONDecodeError`; there is no schema version or migration.

# Notes

- The whole `questions.json` is rewritten for every append and answer; fine for a CLI, not for concurrent writers.
- No locking; two processes can lose updates.
- File content is not stored in `enrichment.json`.

# Used By

- [Workspace feature](/features/workspace/feature.md)
- [Persistence](/architecture/persistence.md)
