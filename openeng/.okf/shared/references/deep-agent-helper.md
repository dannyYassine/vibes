---
type: Reference
title: DeepAgentHelper
description: Thin SDK wrapper that builds ChatOpenRouter, assembles the Deep Agent graph with filesystem permissions, and invokes it.
tags: [reference, agent, deep-agents, openrouter, sdk]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [agent]
---

# Source

`src/openeng/modules/agent/helpers/deep_agent_helper.py`

This is the only file that imports `deepagents` and `langchain_openrouter`. An SDK rename or version bump should be a one-file change.

# Constructor

```python
DeepAgentHelper(settings: Settings)
```

# Methods

## `build_model(model_id: str) -> ChatOpenRouter`

```python
ChatOpenRouter(
    model=model_id,
    app_title="openeng",
    temperature=0,
    openrouter_api_key=<settings key if set>,
)
```

If no key is in settings, the SDK falls back to its own environment handling; `Agent` has already validated that a key exists.

## `create(model, system_prompt, root_dir, read_only, subagents, checkpointer=None, tools=None)`

Builds:

```python
FilesystemPermission(operations=["read"], paths=["/**"], mode="allow")
FilesystemPermission(operations=["write"], paths=["/**"], mode="deny" if read_only else "allow")
```

and calls `create_deep_agent` with:

- `model`
- `system_prompt`
- `tools=tools or []`
- `backend=FilesystemBackend(root_dir=root_dir, virtual_mode=True)`
- `permissions`
- `subagents`
- `checkpointer`

Returns the compiled graph.

## `invoke(graph, task, thread_id=None)`

Calls `graph.invoke({"messages": [{"role": "user", "content": task}]}, config)` where `config` is `{"configurable": {"thread_id": thread_id}}` when a thread ID is provided, otherwise `None`.

# Design Notes

- No logic beyond argument assembly; policy lives in `Agent`.
- Permissions are derived from `read_only`, not stored on `AgentDefinition`.
- `virtual_mode=True` is a path boundary, not process isolation.
- No retries, streaming, or token accounting.

# Used By

- [Agent](/features/agent/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [AgentDefinition](/shared/data-models/agent-definition.md)
