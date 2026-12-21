---
type: Architecture
title: Agent runtime
description: Agent turns an AgentDefinition into a Deep Agent graph through DeepAgentHelper, using ChatOpenRouter, a filesystem backend, permissions, async tools, and an optional async checkpointer.
tags: [architecture, agent, langchain, deep-agents, openrouter, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser, enrichment, planning, coding]
---

# Public Entry Point

`async def ainvoke(definition: AgentDefinition, task: str) -> str` in `src/openeng/modules/agent/services/agent.py`.

Every phase goes through it. No phase imports `deepagents` or `langchain_openrouter` directly.

# Invocation Flow

1. Check `Settings.openrouter_api_key` or the `OPENROUTER_API_KEY` environment variable. Missing key raises `AgentRunError` before the SDK is touched.
2. Open `CheckpointService.checkpointer()` as an async context manager. It yields an `AsyncRedisSaver` or `None`.
3. Build `ChatOpenRouter` through `DeepAgentHelper.build_model(definition.model or settings.model)`.
4. Build the graph through `DeepAgentHelper.create(...)`:
   - `model`
   - `system_prompt`
   - `tools=definition.tools`
   - `backend=FilesystemBackend(root_dir=definition.workspace, virtual_mode=True)`
   - `permissions`: read allowed on `/**`; write allowed on `/**` unless `definition.read_only`, then denied
   - `subagents=definition.subagents`
   - `checkpointer`
5. `await graph.ainvoke({"messages": [{"role": "user", "content": task}]}, config)`.
6. Use `thread_id=definition.name` when a checkpointer exists; otherwise pass no config.
7. Extract the last message's `content`. A string is returned stripped. A list of blocks is joined from blocks where `type == "text"` and `text` is non-empty.
8. Any exception is wrapped as `AgentRunError(f"{definition.name} failed: {error}", error)`.
9. Empty final text raises `AgentRunError(f"{definition.name} returned no text")`.

# AgentDefinition

`src/openeng/modules/agent/models/agent_definition.py` is a frozen dataclass:

| Field | Type | Default | Meaning |
|---|---|---|---|
| `name` | `str` | required | Phase name; also the checkpoint thread ID |
| `model` | `str` | required | OpenRouter model ID |
| `system_prompt` | `str` | required | Phase instructions |
| `workspace` | `str` | required | Filesystem backend root |
| `read_only` | `bool` | `True` | Deny write operations when true |
| `subagents` | `list[dict[str, object]]` | `[]` | Passed to Deep Agents |
| `tools` | `list[BaseTool]` | `[]` | Passed to Deep Agents |

There is no `permissions` field; permissions are derived from `read_only` inside `DeepAgentHelper`.

# Model Configuration

`DeepAgentHelper.build_model`:

```python
ChatOpenRouter(
    model=model_id,
    app_title="openeng",
    temperature=0,
    openrouter_api_key=<settings key if present>,
)
```

Default model is `deepseek/deepseek-v4.1-flash-1017`, set in `config.py`. Override with `OPENENG_MODEL`.

# AgentFactory

`src/openeng/modules/agent/factories/agent_factory.py` is pure and performs no I/O. It builds three definitions:

| Method | Name | Read-only | Tools |
|---|---|---|---|
| `enrichment_agent(workspace, context, feedback="")` | `enrichment` | yes | none |
| `planner_agent(workspace, enrichment, task, feedback="")` | `planning` | yes | none |
| `coder_agent(workspace, enrichment, plan, feedback="", tools=None)` | `coding` | no | caller-supplied |

`coder_agent` also reads `Settings.preview_url` and adds a browser verification rule to the coding prompt when it is set.

Prompts live in each phase's `prompts.py`. See [Prompts](/shared/references/prompts.md).

# Checkpoint Behavior

`Agent` opens a checkpointer per invocation. With Redis configured, the same `thread_id` (the phase name) is reused across runs and workspaces. This means phase conversations can bleed between runs. The pipeline's own graph uses a unique `pipeline:<uuid>` thread, but the inner agents do not. Treat this as a known risk when Redis is enabled; use a unique thread ID per run if strict isolation is required.

# Tools and Subagents

- `definition.tools` is passed straight to `create_deep_agent`.
- The coding phase gets `ask_developer` plus filtered Playwright MCP tools from `BrowserService`.
- Browser tools are async; sync tools such as `ask_developer` run through the tool executor.
- `definition.subagents` is passed straight through; no factory currently populates it.
- Deep Agents supplies its built-in filesystem and planning tools.

# Failure Modes

| Failure | Result |
|---|---|
| Missing API key | `AgentRunError` before SDK construction |
| SDK or model error | `AgentRunError` wrapping the cause |
| Empty or non-text final message | `AgentRunError` |
| Redis unavailable | Warning; checkpointer is `None`; run continues |
| Browser MCP unavailable | Warning; browser tools are `[]`; coding continues |
| Write attempted in read-only phase | Denied by filesystem permissions |

# Extension Points

- Add a tool: build a `BaseTool` and pass it through `AgentDefinition.tools`.
- Add a browser tool: `BrowserService` filtering and `McpBrowserHelper` transport.
- Add a subagent: populate `AgentDefinition.subagents` in `AgentFactory`.
- Change model defaults: `Settings.model` / `OPENENG_MODEL`.
- Change permissions: `DeepAgentHelper.create`; keep the read-only contract intact.
- Change final text extraction: `Agent._final_text`.

# Related

- [DeepAgentHelper](/shared/references/deep-agent-helper.md)
- [Agent feature](/features/agent/feature.md)
- [Prompts](/shared/references/prompts.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
