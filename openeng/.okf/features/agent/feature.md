---
type: Feature
title: Agent
description: Agent is the async LLM entry point; AgentFactory builds phase definitions and DeepAgentHelper isolates the Deep Agents and OpenRouter SDKs.
tags: [feature, agent, llm, deep-agents, openrouter, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser]
---

# Purpose

Provide one stable interface for every LLM call and isolate vendor SDK details. A phase builds an `AgentDefinition`; `Agent.ainvoke` turns it into a graph, awaits it, and returns text.

# Components

| Component | Path | Responsibility |
|---|---|---|
| `Agent` | `modules/agent/services/agent.py` | API-key check, graph assembly, invocation, text extraction, error mapping |
| `DeepAgentHelper` | `modules/agent/helpers/deep_agent_helper.py` | Only importer of `deepagents` and `langchain_openrouter` |
| `AgentFactory` | `modules/agent/factories/agent_factory.py` | Pure builders for enrichment, planning, coding definitions |
| `AgentDefinition` | `modules/agent/models/agent_definition.py` | Frozen input data for one run |

# Contract

```python
async def ainvoke(definition: AgentDefinition, task: str) -> str
```

- Returns the last message's text, stripped.
- Raises `AgentRunError` on missing key, SDK failure, or empty text.
- Builds a fresh graph per call; no graph caching.
- Opens an async checkpointer per call when Redis is configured.

# Read-Only Enforcement

`DeepAgentHelper.create` always allows reads on `/**`. Writes are denied on `/**` when `definition.read_only` is true, otherwise allowed. Enrichment and planning are read-only; coding is writable.

# Model

`ChatOpenRouter(model=<id>, app_title="openeng", temperature=0)`. Default ID is `deepseek/deepseek-v4.1-flash-1017`. The API key comes from `Settings.openrouter_api_key` or the environment.

# Tools and Subagents

`AgentDefinition.tools` and `AgentDefinition.subagents` pass straight to `create_deep_agent`. Coding supplies `ask_developer` plus optional filtered Playwright MCP tools from `BrowserService`. Subagents are not populated by any factory.

# Extension Points

- Add a phase definition: add a method to `AgentFactory`.
- Add a tool: build a `BaseTool` and pass it through the definition.
- Add a subagent: populate `AgentDefinition.subagents`.
- Change model defaults: `Settings` / `OPENENG_MODEL`.
- Change SDK behavior: `DeepAgentHelper` only.

# Tests

- [Agent tests](tests.md) — unit coverage for `Agent` and `DeepAgentHelper`; live smoke test uses the async API.

# Contents

- [Agent class contract](agent.md)
- [Agent runtime architecture](/architecture/agent-runtime.md)
- [DeepAgentHelper](/shared/references/deep-agent-helper.md)
- [AgentDefinition](/shared/data-models/agent-definition.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)

# Related

- [Prompts](/shared/references/prompts.md)
- [Configuration](/architecture/configuration.md)
