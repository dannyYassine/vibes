---
type: Architecture
title: Testing
description: Pytest suites split into unit, integration, functional, live, and DB-marked tests; only the Agent LLM boundary is faked in phase tests.
tags: [architecture, testing, pytest, fakes]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [agent, enrichment, planning, coding, pipeline, developer, workspace, checkpoint, runs, providers]
---

# Commands

```bash
uv run pytest                    # all tests; live and DB tests skip without env vars
uv run pytest -m live            # one real OpenRouter call; needs OPENROUTER_API_KEY
uv run pytest -m integration_db  # Postgres/Redis; needs DATABASE_URL and/or REDIS_URL
uv run ruff check .
```

Markers are declared in `pyproject.toml`: `live` and `integration_db`.

# Layout

| Path | Type | What it proves |
|---|---|---|
| `tests/unit/agent/test_agent.py` | unit | SDK kwargs assembled, checkpointer/thread ID, text extraction, errors, missing key |
| `tests/unit/agent/test_deep_agent_helper.py` | unit | `ChatOpenRouter` is a LangChain `BaseChatModel` and targets OpenRouter |
| `tests/unit/test_services.py` | unit | Run history succeeds/fails/degrades; checkpoint degrades to `None` |
| `tests/unit/workspace/test_workspace_files_service.py` | unit | Skip dirs/secrets, caps, binary/oversized content, missing workspace, context rendering |
| `tests/integration/enrichment/` | integration | Artifact written, read-only agent, failure writes nothing |
| `tests/integration/planning/` | integration | Steps parsed, artifact written, missing enrichment error |
| `tests/integration/coding/` | integration | Summary and touched files, missing plan error, coding is writable |
| `tests/integration/workspace/` | integration | JSON round-trips and missing-artifact `None` |
| `tests/integration/pipeline/` | integration | Auto mode, feedback retry, memory fallback, no state bleed, question persistence |
| `tests/integration/checkpoint/` | DB-marked | Redis saver creation and setup |
| `tests/integration/runs/` | DB-marked | Postgres row insert and status |
| `tests/functional/test_cli.py` | functional | Exit codes, missing-artifact hints, parser requirements, settings env |
| `tests/live/test_live_smoke.py` | live | One real Deep Agent call reads a file |

# Fakes

- `FakeAgent` (`tests/fakes/fake_agent.py`) implements `invoke(definition, task)`, returns canned text, and records calls. It is the only LLM-boundary fake.
- `ScriptedPromptHelper` (`tests/fakes/scripted_prompt.py`) extends `TerminalPromptHelper`, returns scripted answers, records printed lines, and can report non-interactive.
- `build_test_container` (`tests/conftest.py`) builds the real provider graph then rebinds `Agent`, prompt helper, checkpoint helper, and run repository.

# What Is Not Mocked

Phase tests use the real `FileWorkspaceRepository`, real `WorkspaceFilesService`, real phase services, and real `AgentFactory`. Only the vendor LLM call is replaced. This is deliberate: wiring and artifact behavior are the parts most likely to break.

# Known Drift

`tests/live/test_live_smoke.py` constructs `Agent(DeepAgentHelper(settings), settings)`, but `Agent.__init__` now requires `(helper, settings, checkpoint_service)`. The live test will fail with `TypeError` once the skip condition is removed. Fix by passing a `CheckpointService` (for example an unconfigured `RedisCheckpointHelper`) or a null context stub.

# Adding Tests

- New phase behavior: integration test with `FakeAgent`, real repository, tmp workspace.
- New SDK wrapper behavior: unit test with a fake helper.
- New CLI behavior: functional test through `main(argv)`.
- New external dependency: mark `integration_db` and skip when the env var is absent.
- New real-model behavior: mark `live` and skip without `OPENROUTER_API_KEY`.

# Related

- [Agent runtime](/architecture/agent-runtime.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
- [Error handling](/architecture/error-handling.md)
