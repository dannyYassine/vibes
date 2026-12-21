---
type: Domain Entity
title: AgentDefinition
description: "Frozen dataclass describing one agent run: name, model, system prompt, workspace, read-only flag, subagents, and tools."
tags: [domain, agent, model, dataclass, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser]
---

# Fields

| Field | Type | Default | Notes |
|---|---|---|---|
| `name` | `str` | required | Phase name; used as checkpoint thread ID |
| `model` | `str` | required | OpenRouter model ID |
| `system_prompt` | `str` | required | Phase instructions |
| `workspace` | `str` | required | Filesystem backend root |
| `read_only` | `bool` | `True` | Denies writes when true |
| `subagents` | `list[dict[str, object]]` | `[]` | Passed to Deep Agents |
| `tools` | `list[BaseTool]` | `[]` | Passed to Deep Agents |

# Domain File

`src/openeng/modules/agent/models/agent_definition.py`

# Notes

- Frozen: no mutation after construction.
- Imports `BaseTool` from `langchain_core`, but no vendor SDK.
- There is no `permissions` field; `DeepAgentHelper` derives permissions from `read_only`.
- `tools` may contain sync tools (`ask_developer`) and async MCP tools (`browser_*`).
- `Agent.ainvoke` uses `definition.model or settings.model`, so an empty model string falls back.

# Used By

- [Agent feature](/features/agent/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [DeepAgentHelper](/shared/references/deep-agent-helper.md)
