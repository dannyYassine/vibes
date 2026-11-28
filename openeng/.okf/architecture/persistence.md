---
type: Architecture
title: Persistence
description: Phase artifacts are atomic JSON under .openeng; Postgres stores run history and Redis stores LangGraph checkpoints, both optional and degrading with warnings.
tags: [architecture, persistence, postgres, redis, json]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [workspace, runs, checkpoint]
---

# Artifact Files

`FileWorkspaceRepository` writes to `<workspace>/.openeng/`:

| File | Model | Written by | Read by |
|---|---|---|---|
| `enrichment.json` | `Enrichment` | Enrichment phase | Planning, coding |
| `plan.json` | `Plan` | Planning phase | Coding |
| `code-result.json` | `CodeResult` | Coding phase | Operators, later tooling |
| `questions.json` | `Question` list | Developer service | `openeng questions` |

Writes are atomic: `tempfile.mkstemp` in the target directory, `json.dump` with indent 2 and `ensure_ascii=False`, then `os.replace`. A failed write unlinks the temporary file.

Reads return `None` for missing artifacts and let the caller raise `ArtifactMissingError` with the command to run.

# Artifact Schemas

`enrichment.json`:

```json
{
  "workspace": "/abs/path",
  "languages": ["python"],
  "manifests": ["pyproject.toml"],
  "brief": "prose",
  "tree": {"root": "/abs/path", "truncated": false, "files": [{"path": "src/app.py", "size": 42}]}
}
```

File content is deliberately not persisted; only path and size survive. `Enrichment.from_database` reconstructs `WorkspaceFile` with `content=None`.

`plan.json`:

```json
{"workspace": "/abs/path", "task": "add a flag", "markdown": "1. ...", "steps": ["..."]}
```

`code-result.json`:

```json
{"workspace": "/abs/path", "summary": "prose", "touched_files": ["src/app.py"]}
```

`questions.json`:

```json
{"questions": [{"id": "...", "workspace": "...", "phase": "coding", "question": "...", "context": "...", "options": [], "answer": "...", "status": "answered", "asked_at": "ISO-8601"}]}
```

# Postgres Run History

`PostgresRunRepository` creates this table on first save:

```sql
CREATE TABLE IF NOT EXISTS runs (
    id BIGSERIAL PRIMARY KEY,
    phase TEXT NOT NULL,
    workspace TEXT NOT NULL,
    status TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ
)
```

One connection is opened per save. `_ready` caches table creation per repository instance. There is no index, migration tool, or connection pool. `RunService` records `succeeded` or `failed` with a summary truncated to 500 characters.

If `DATABASE_URL` is unset, `NullRunRepository` is bound and saves are no-ops. If Postgres is down, `RunService` prints `openeng: run history unavailable: ...` and the phase continues.

# Redis Checkpoints

`RedisCheckpointHelper.create()` builds `RedisSaver(redis_url=...)` and calls `setup()`. `CheckpointService` only tries when `REDIS_URL` is set; any exception prints `openeng: checkpointing disabled: ...` and yields `None`.

The checkpointer is used twice:

- by `Agent` for each phase invocation, with `thread_id` equal to the phase name;
- by `PipelineService` for the review graph, with a unique `pipeline:<uuid>` thread.

Redis Stack is required because the saver needs RediSearch. Plain Redis is not enough.

# Why `.openeng` Is Skipped

`WorkspaceFilesService.SKIP_DIRS` includes `.openeng`, so artifacts never feed back into a later enrichment scan. This prevents the agent's own output from becoming project context.

# Known Risks

- Per-phase `Agent` thread IDs are not unique per run or workspace; with Redis enabled, phase memory can bleed between runs.
- `PostgresRunRepository` opens a connection per save and never closes the pool because there is none; fine for a CLI, not for a server.
- Artifacts may contain code snippets or file paths; they are plain JSON with no encryption.

# Related

- [Workspace feature](/features/workspace/feature.md)
- [Runs feature](/features/runs/feature.md)
- [Checkpoint feature](/features/checkpoint/feature.md)
- [FileWorkspaceRepository](/shared/references/file-workspace-repository.md)
- [Infrastructure helpers](/shared/references/infrastructure-helpers.md)
