---
type: Architecture
title: Deployment
description: The Dockerfile builds a uv-managed Python 3.13 image; Compose runs the CLI plus Postgres 17, Redis Stack, and a Playwright MCP sidecar with a mounted workspace.
tags: [architecture, deployment, docker, compose, postgres, redis, browser, playwright]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [providers, workspace, runs, checkpoint, browser]
---

# Dockerfile

`openeng/Dockerfile`:

- Base: `python:3.13-slim`.
- Installs `uv` 0.10.0 from `ghcr.io/astral-sh/uv`.
- Sets `UV_COMPILE_BYTECODE=1`, `UV_LINK_MODE=copy`, `PYTHONUNBUFFERED=1`.
- Copies `pyproject.toml` and `uv.lock`, runs `uv sync --frozen --no-dev --no-install-project`.
- Copies `src`, runs `uv sync --frozen --no-dev`.
- Puts `/app/.venv/bin` on `PATH`.
- Sets `WORKDIR /workspace`, `ENTRYPOINT ["openeng"]`, `CMD ["--help"]`.

The image runs as root; there is no `USER` directive.

# Compose Services

`openeng/docker-compose.yml`:

| Service | Image | Host port | Purpose |
|---|---|---|---|
| `agent` | build from `.` | — | CLI; mounts the target repo at `/workspace` |
| `postgres` | `postgres:17-alpine` | `5433:5432` | Run history |
| `redis` | `redis/redis-stack-server:7.4.0-v8` | `6379:6379` | LangGraph checkpointer; needs RediSearch |
| `playwright` | `mcr.microsoft.com/playwright/mcp` | `8931:8931` | Headless Chromium MCP sidecar for browser verification |

`agent` waits for Postgres and Redis to be healthy and for Playwright to start, reads `.env` if present, and overrides `DATABASE_URL`, `REDIS_URL`, `OPENENG_BROWSER_ENABLED`, and `OPENENG_MCP_URL` to the Compose service names.

# Workspace Mount

```yaml
volumes:
  - ${OPENENG_WORKSPACE:-.}:/workspace
```

`OPENENG_WORKSPACE` must be the target repository. If unset, Compose mounts the `openeng/` directory itself. Pass the mount explicitly for real work:

```bash
OPENENG_WORKSPACE=/absolute/path/to/repo \
  docker compose run --rm agent run /workspace "add a --json flag"
```

# Volumes and Health

- `pgdata` persists Postgres data.
- `redisdata` persists Redis data.
- Postgres healthcheck: `pg_isready -U openeng -d openeng`.
- Redis healthcheck: `redis-cli ping`.
- Playwright runs headless Chromium with `--no-sandbox` and `shm_size: 2gb`.

# Operational Commands

```bash
cp .env.example .env                 # set OPENROUTER_API_KEY
docker compose build
docker compose up -d postgres redis playwright  # optional infrastructure only
docker compose run --rm agent enrich /workspace
docker compose run --rm agent plan /workspace "add a --json flag"
OPENENG_PREVIEW_URL=http://host.docker.internal:3000 \
  docker compose run --rm agent code /workspace
docker compose run --rm agent run /workspace "add a --json flag"
docker compose exec postgres psql -U openeng -d openeng -c "select * from runs;"
```

# Failure Behavior

Postgres, Redis, and Playwright are optional at runtime:

- No `DATABASE_URL`: `NullRunRepository`, no run rows.
- No `REDIS_URL` or unreachable Redis: warning, no checkpointer, in-memory fallback for the pipeline.
- Playwright disabled or unreachable: warning, no browser tools; coding continues.
- None of these failures aborts a phase.

# Risks

- The container has network access and the workspace mount; the filesystem backend confines writes by path, not by process or mount.
- The image runs as root.
- Compose publishes Postgres, Redis, and Playwright on host ports; change the mappings or bind to `127.0.0.1` if the host is shared.
- Playwright runs with `--no-sandbox`; treat the sidecar as trusted code with network access.
- `docker compose run` starts dependencies and may wait on healthchecks; `--no-deps` is available if only the CLI is needed.

# Related

- [Configuration](/architecture/configuration.md)
- [Persistence](/architecture/persistence.md)
- [Security](/architecture/security.md)
