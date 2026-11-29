# openeng

A three-phase coding agent CLI: **enrich → plan → code**. LangChain Deep Agents over OpenRouter.

## Install

Local (needs Python 3.11+ and [uv](https://docs.astral.sh/uv/)):

```bash
cd openeng
uv sync --extra dev
cp .env.example .env   # then set OPENROUTER_API_KEY
```

Docker (agent + Postgres + Redis):

```bash
cp .env.example .env   # then set OPENROUTER_API_KEY
docker compose build
docker compose run --rm agent enrich /workspace
```

The compose `agent` service mounts `${OPENENG_WORKSPACE:-.}` at `/workspace`, so point it at the
repo you want the agent to work on:

```bash
OPENENG_WORKSPACE=../my-project docker compose run --rm agent plan /workspace "add a --json flag"
```

## Use

One command, with developer reviews between phases:

```bash
uv run openeng run ../my-project "add a --json flag to the CLI"
```

The graph is `enrich → review → plan → review → code`. At each review it prints the brief or plan
and asks in the terminal. **Blank line = approve.** Anything else is fed back into that phase, which
re-runs and asks again. `--auto` approves every phase without asking.

During coding the agent also has an `ask_developer` tool, so when it hits something neither the brief
nor the plan covers it asks instead of guessing. Every question and answer is appended to
`.openeng/questions.json`, readable later:

```bash
uv run openeng questions ../my-project
```

Phases can still be run on their own:

```bash
uv run openeng enrich ../my-project
uv run openeng plan   ../my-project "add a --json flag to the CLI"
uv run openeng code   ../my-project
```

Each phase writes to `<workspace>/.openeng/`:

| Phase | Command | Writes | Reads |
|---|---|---|---|
| Pipeline | `run` | all of the below | — |
| Enrichment | `enrich` | `enrichment.json` | workspace files |
| Planning | `plan` | `plan.json` | `enrichment.json` |
| Coding | `code` | `code-result.json`, `questions.json` | `enrichment.json`, `plan.json` |

Phases are independent commands: re-run `plan` without re-scanning, re-run `code` without re-planning.
`run` is the pipeline: the same phase services, wired into one LangGraph with review gates.

## Services

`docker-compose.yml` runs three containers:

| Service | Image | Host port | Purpose |
|---|---|---|---|
| `agent` | built from `Dockerfile` | — | the CLI, mounts the target repo at `/workspace` |
| `postgres` | `postgres:17-alpine` | `5433` | run history: one row per phase run |
| `redis` | `redis/redis-stack-server:7.4.0-v8` | `6379` | LangGraph checkpointer (needs RediSearch) |

Host port 5433 because 5432 is commonly taken by another local Postgres. Both services are
optional at runtime: with `DATABASE_URL` unset run history is a no-op, with `REDIS_URL` unset the
agent runs without a checkpointer. Neither failure aborts a phase — both print a warning to stderr.

```bash
docker compose up -d postgres redis
docker compose ps
docker compose exec postgres psql -U openeng -d openeng -c "select * from runs;"
```

## Model

OpenRouter via `langchain-openrouter`, default `deepseek/deepseek-v4.1-flash-1017`.
Override with `OPENENG_MODEL`.

| Variable | Default |
|---|---|
| `OPENROUTER_API_KEY` | — (required) |
| `OPENENG_MODEL` | `deepseek/deepseek-v4.1-flash-1017` |
| `OPENENG_MAX_FILES` | `2000` |
| `OPENENG_MAX_FILE_BYTES` | `262144` |
| `OPENENG_SUMMARY_CHARS` | `20000` |
| `DATABASE_URL` | unset — run history disabled |
| `REDIS_URL` | unset — checkpointing disabled |

## Architecture

Clean architecture layers, dependency direction `command → usecase → services → models`:

| Layer | Where |
|---|---|
| Command (delivery) | `modules/*/commands/` |
| DTO | `modules/*/dtos/` |
| Usecase | `modules/*/usecases/` |
| Core service | `modules/enrichment/services/`, `modules/runs/services/` |
| Service-helper | `modules/agent/services/agent.py` (`Agent`), `modules/workspace/services/`, `modules/checkpoint/services/`, `modules/developer/services/`, `modules/pipeline/services/` |
| Helper (SDK wrapper) | `modules/agent/helpers/`, `modules/workspace/helpers/`, `modules/checkpoint/helpers/`, `modules/developer/helpers/` |
| LangGraph | `modules/pipeline/graphs/pipeline_graph.py` |
| LangChain tool | `modules/developer/tools/ask_developer.py` |
| Factory | `modules/agent/factories/agent_factory.py` |
| Repository | `modules/workspace/repositories/`, `modules/runs/repositories/` |
| Model | `modules/*/models/` |
| Providers (DI) | `modules/providers/` |

`Agent` is the only entry point for LLM work and the only caller of `DeepAgentHelper`.
`DeepAgentHelper` is the only file that imports `create_deep_agent`, so an SDK change is one file.

Read-only phases (enrichment, planning) run with write denied. Coding writes only inside the
workspace root (`FilesystemBackend(virtual_mode=True)`).

## Agent knowledge

`.okf/` is an OKF v0.3 bundle generated and consumed by agents. Start at [`.okf/index.md`](.okf/index.md). Agents should load the `okf-first` skill before exploring and the `okf-sync` skill after code changes. Do not hand-edit the bundle.

## Tests

```bash
uv run pytest                   # unit + integration + functional, no network
uv run pytest -m live           # one real OpenRouter call, needs OPENROUTER_API_KEY
uv run pytest -m integration_db # needs the compose Postgres/Redis, see below
uv run ruff check .
```

Tests live next to their module: `src/openeng/modules/<module>/tests/`. Shared fakes and test wiring live in `src/openeng/testing/`; there is no project-level `tests/` directory.

```bash
DATABASE_URL=postgresql://openeng:openeng_dev@localhost:5433/openeng \
REDIS_URL=redis://localhost:6379/0 \
uv run pytest -m integration_db
```

## Limits (v1)

- No shell/test execution: the agent edits files but cannot run them.
- No git operations. Commit before running `code`.
- Developer communication is terminal-only. Non-interactive (no TTY) fails the coding tool with the
  question recorded in `.openeng/questions.json`; Slack/HTTP delivery would be a second helper.
- No subagents, streaming or retries.
- Checkpointer thread id is unique per run; resume-after-crash mid-run is not exposed as a command.
- `FilesystemBackend(virtual_mode=True)` is a path boundary, not process isolation.
- Scans skip `.env`, keys and common vendored dirs; it cannot catch every secret.
