---
type: Architecture
title: Configuration
description: Settings is a frozen dataclass loaded once from environment variables, with .env support and model, scan-cap, Postgres, and Redis fields.
tags: [architecture, configuration, settings, environment]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [providers, agent, workspace, checkpoint, runs]
---

# Settings

`src/openeng/config.py`:

| Field | Env var | Default | Used by |
|---|---|---|---|
| `model` | `OPENENG_MODEL` | `deepseek/deepseek-v4.1-flash-1017` | `AgentFactory`, `Agent` |
| `openrouter_api_key` | `OPENROUTER_API_KEY` | `None` | `DeepAgentHelper` |
| `max_files` | `OPENENG_MAX_FILES` | `2000` | `WorkspaceFilesService.scan` |
| `max_file_bytes` | `OPENENG_MAX_FILE_BYTES` | `262144` | `WorkspaceFilesService.scan` |
| `summary_chars` | `OPENENG_SUMMARY_CHARS` | `20000` | `WorkspaceFilesService.render_context` |
| `database_url` | `DATABASE_URL` | `None` | `register_runs` |
| `redis_url` | `REDIS_URL` | `None` | `CheckpointService` |

`Settings.from_env()` calls `python-dotenv`'s `load_dotenv()` before reading `os.getenv`. A `.env` in the current working directory is loaded; values already in the process environment win according to `python-dotenv` defaults.

# Model Selection

`DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash-1017"`. `AgentFactory` copies `settings.model` into every `AgentDefinition`. `Agent.invoke` uses `definition.model or settings.model`, so an empty definition model falls back. `DeepAgentHelper` passes the ID to `ChatOpenRouter` and does not rewrite it.

# Missing API Key

`Agent.invoke` accepts a key from `Settings` or from `OPENROUTER_API_KEY` at call time. If both are absent, it raises `AgentRunError("OPENROUTER_API_KEY is not set; add it to .env")` before constructing the model.

# Docker Overrides

`docker-compose.yml` sets container-only values:

- `DATABASE_URL=postgresql://openeng:openeng_dev@postgres:5432/openeng`
- `REDIS_URL=redis://redis:6379/0`

The `.env` file is optional (`required: false`) and is used for `OPENROUTER_API_KEY` and model overrides. Host-side runs use `localhost:5433` for Postgres and `localhost:6379` for Redis.

# Changing Settings

1. Add the field to the frozen `Settings` dataclass with a default.
2. Read it in `from_env()` with an explicit fallback.
3. Bind or pass it where needed; providers already receive the `Settings` instance.
4. Update `.env.example`, `README.md`, and this concept.
5. Add a functional test if parsing behavior matters.

# Related

- [Deployment](/architecture/deployment.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [Foundation classes](/shared/references/foundation.md)
