---
type: Architecture
title: Testing
description: Pytest suites split into unit, integration, functional, live, and DB-marked tests; async tests use pytest-asyncio, each module owns a tests.md suite, and only the Agent LLM boundary is faked in phase tests.
tags: [architecture, testing, pytest, fakes, async, browser]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser, enrichment, planning, coding, pipeline, developer, workspace, checkpoint, runs, providers]
---

# Commands

```bash
uv run pytest                    # all tests; live and DB tests skip without env vars
uv run pytest -m live            # one real OpenRouter call; needs OPENROUTER_API_KEY
uv run pytest -m integration_db  # Postgres/Redis; needs DATABASE_URL and/or REDIS_URL
uv run ruff check .
```

Async tests run with `pytest-asyncio` in auto mode (`asyncio_mode = "auto"`).

Markers are declared in `pyproject.toml`: `live` and `integration_db`.

# Layout

| Path | Type | What it proves |
|---|---|---|
| `src/openeng/modules/agent/tests/test_agent.py` | unit | SDK kwargs assembled, checkpointer/thread ID, text extraction, errors, missing key |
| `src/openeng/modules/agent/tests/test_deep_agent_helper.py` | unit | `ChatOpenRouter` is a LangChain `BaseChatModel` and targets OpenRouter |
| `src/openeng/modules/checkpoint/tests/test_checkpoint_service.py` | unit | Checkpoint degrades to `None` without Redis or on failure |
| `src/openeng/modules/runs/tests/test_run_service.py` | unit | Run history succeeds, fails, and degrades |
| `src/openeng/modules/developer/tests/test_developer_service.py` | unit | Records before asking, persists answers, stays pending without a TTY |
| `src/openeng/modules/workspace/tests/test_workspace_files_service.py` | unit | Skip dirs/secrets, caps, binary/oversized content, missing workspace, context rendering |
| `src/openeng/modules/enrichment/tests/` | integration | Artifact written, read-only agent, failure writes nothing |
| `src/openeng/modules/planning/tests/` | integration | Steps parsed, artifact written, missing enrichment error |
| `src/openeng/modules/coding/tests/` | integration | Summary and touched files, missing plan error, coding is writable |
| `src/openeng/modules/workspace/tests/` | integration | JSON round-trips and missing-artifact `None` |
| `src/openeng/modules/pipeline/tests/` | integration | Auto mode, feedback retry, memory fallback, no state bleed, question persistence |
| `src/openeng/modules/checkpoint/tests/` | DB-marked | Redis saver creation and setup |
| `src/openeng/modules/runs/tests/` | DB-marked | Postgres row insert and status |
| `src/openeng/modules/providers/tests/test_cli.py` | functional | Exit codes, missing-artifact hints, parser requirements, settings env |
| `src/openeng/modules/agent/tests/test_live_smoke.py` | live | One real Deep Agent call reads a file |
| `src/openeng/modules/browser/tests/test_browser_service.py` | unit | Disabled, filtered, and degraded browser tools |
| `src/openeng/modules/coding/tests/test_apply_code_coding_use_case.py` | integration | Browser tools reach the coding agent |

# Module Suites

Every test file belongs to exactly one module suite. This page is the cross-cutting index; the details and gaps live with the feature.

| Module | Suite | Covers |
|---|---|---|
| Agent | [tests.md](/features/agent/tests.md) | `Agent`, `DeepAgentHelper`, live smoke |
| Browser | [tests.md](/features/browser/tests.md) | Filtering, degradation, coding integration |
| Enrichment | [tests.md](/features/enrichment/tests.md) | Enrichment use case and artifact |
| Planning | [tests.md](/features/planning/tests.md) | Plan parsing and artifact |
| Coding | [tests.md](/features/coding/tests.md) | Coding use case and touched files |
| Pipeline | [tests.md](/features/pipeline/tests.md) | Reviews, auto mode, question persistence |
| Developer | [tests.md](/features/developer/tests.md) | Direct service tests and indirect question persistence |
| Workspace | [tests.md](/features/workspace/tests.md) | Scan policy and JSON round-trips |
| Checkpoint | [tests.md](/features/checkpoint/tests.md) | Degradation and Redis saver |
| Runs | [tests.md](/features/runs/tests.md) | Recording/degradation and Postgres |
| Providers | [tests.md](/features/providers/tests.md) | Wiring and functional CLI |

# Fakes

- `FakeAgent` (`src/openeng/testing/fake_agent.py`) implements `invoke(definition, task)`, returns canned text, and records calls. It is the only LLM-boundary fake.
- `ScriptedPromptHelper` (`src/openeng/testing/scripted_prompt.py`) extends `TerminalPromptHelper`, returns scripted answers, records printed lines, and can report non-interactive.
- `build_test_container` (`src/openeng/testing/container.py`) builds the real provider graph then rebinds `Agent`, prompt helper, checkpoint helper, browser service, and run repository.

# What Is Not Mocked

Phase tests use the real `FileWorkspaceRepository`, real `WorkspaceFilesService`, real phase services, and real `AgentFactory`. Only the vendor LLM call is replaced. This is deliberate: wiring and artifact behavior are the parts most likely to break.

# Known Drift

Browser MCP is tested with fakes; there is no automated test against a real Playwright sidecar. The real connection was verified manually (25 MCP tools, 14 after filtering, navigate + snapshot against `https://example.com`). The live OpenRouter smoke test now passes a `CheckpointService` and uses `Agent.ainvoke`.

# Adding Tests

- Put tests next to the module: `src/openeng/modules/<module>/tests/`.
- New phase behavior: integration test with `FakeAgent`, real repository, tmp workspace.
- New SDK wrapper behavior: unit test with a fake helper.
- New CLI behavior: functional test in `src/openeng/modules/providers/tests/test_cli.py`.
- New external dependency: mark `integration_db` and skip when the env var is absent.
- New real-model behavior: mark `live` and skip without `OPENROUTER_API_KEY`.

# Related

- [Agent runtime](/architecture/agent-runtime.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
- [Error handling](/architecture/error-handling.md)
