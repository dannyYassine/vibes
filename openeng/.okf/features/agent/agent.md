---
type: Reference
title: Agent class
description: The async Agent service-helper contract, including constructor dependencies, invocation steps, thread IDs, and failure mapping.
tags: [reference, agent, service-helper, contract, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser]
---

# Source

`src/openeng/modules/agent/services/agent.py`

# Constructor

```python
Agent(
    helper: DeepAgentHelper,
    settings: Settings,
    checkpoint_service: CheckpointService,
)
```

All three are DI singletons. `Agent` is stateless.

# Methods

## `ainvoke(definition: AgentDefinition, task: str) -> str`

1. Validate `settings.openrouter_api_key` or `OPENROUTER_API_KEY`.
2. Enter `checkpoint_service.checkpointer()` as an async context manager.
3. Build `ChatOpenRouter` for `definition.model or settings.model`.
4. Build the Deep Agent graph with workspace root, read-only flag, subagents, tools, and checkpointer.
5. Await `graph.ainvoke` with a single user message.
6. Use `thread_id=definition.name` when a checkpointer is present.
7. Extract final text from the last message.
8. Wrap any exception in `AgentRunError`.

## `_final_text(result) -> str`

- Empty messages → `""`.
- String content → stripped.
- List content → join `text` fields of `{"type": "text", ...}` blocks, then strip.

# Thread ID Semantics

| Checkpointer | Thread ID |
|---|---|
| Present | `definition.name` (`enrichment`, `planning`, `coding`) |
| Absent | no config |

Phase names are not unique per run or workspace. With Redis enabled, two runs of the same phase share a thread. This is a known cross-run memory risk.

# Error Contract

| Condition | Exception |
|---|---|
| No API key | `AgentRunError` |
| Any SDK exception | `AgentRunError` with cause |
| Empty text | `AgentRunError` |

`Agent` does not catch `KeyboardInterrupt` or `SystemExit`; the CLI handles `KeyboardInterrupt`.

# Used By

- [Enrichment phase](/features/enrichment/feature.md)
- [Planning phase](/features/planning/feature.md)
- [Coding phase](/features/coding/feature.md)

# Related

- [Agent runtime](/architecture/agent-runtime.md)
- [AgentDefinition](/shared/data-models/agent-definition.md)
