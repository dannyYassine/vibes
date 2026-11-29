---
type: Test Suite
title: Agent tests
description: Unit tests for the Agent service-helper and DeepAgentHelper, plus one live OpenRouter smoke test.
tags: [tests, agent, unit, live]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent]
---

# Location

`src/openeng/modules/agent/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/agent/tests/test_agent.py` | unit | SDK kwargs assembled, checkpointer and thread ID, final text extraction, SDK error mapping, empty reply, missing key fails before SDK | `FakeHelper`, `FakeCheckpoints` |
| `src/openeng/modules/agent/tests/test_deep_agent_helper.py` | unit | `ChatOpenRouter` is a LangChain `BaseChatModel`, targets OpenRouter, carries the API key | none |
| `src/openeng/modules/agent/tests/test_live_smoke.py` | live | One real Deep Agent call reads a file through OpenRouter | real OpenRouter |

# Commands

```bash
uv run pytest src/openeng/modules/agent/tests
uv run pytest -m live   # needs OPENROUTER_API_KEY
```

# Gaps

- `src/openeng/modules/agent/tests/test_live_smoke.py` still constructs `Agent` with two arguments; the current constructor needs a `CheckpointService`. The test is skipped without a key and will fail once enabled.
- No direct assertion that `tools` and `subagents` pass through to `DeepAgentHelper.create`.
- No test for the filesystem permission matrix in `DeepAgentHelper.create` beyond the `read_only` flag reaching `Agent`.

# Related

- [Agent feature](feature.md)
- [Agent class](agent.md)
- [Testing architecture](/architecture/testing.md)
