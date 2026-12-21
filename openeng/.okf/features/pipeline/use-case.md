---
type: Use Case
title: Run pipeline
description: RunPipelinePipelineUseCase executes the async review graph with a Redis or in-memory checkpointer and returns the final PipelineState.
tags: [usecase, pipeline, langgraph]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [pipeline]
---

# Input

`RunPipelineDto`:

| Field | Type | Default | Meaning |
|---|---|---|---|
| `workspace` | `str` | required | Repository root |
| `task` | `str` | required | What to implement |
| `auto` | `bool` | `False` | Approve every review without asking |

# Flow

1. Open `CheckpointService.checkpointer()` as a context manager.
2. Pass the saver, or `InMemorySaver()` when the saver is `None`, to `PipelineService.run`.
3. `PipelineService` builds `PipelineGraph`, awaits `graph.ainvoke` with `{workspace, task, auto}`, and loops over interrupts with `await graph.aget_state`.
4. Each interrupt becomes a `DeveloperService.ask` call unless `auto` is true.
5. Return `PipelineState(**state)`.

# Output

`PipelineState` with at least:

- `workspace`, `task`, `auto`
- `enrichment_brief`
- `plan_markdown`
- `code_summary`
- `touched_files`
- `current_phase`
- `approval`, `feedback`

# Errors

| Error | Cause |
|---|---|
| `WorkspaceNotFoundError` | Bad workspace path in a phase |
| `ArtifactMissingError` | A phase cannot find its prerequisite (unlikely in the graph because phases run in order) |
| `AgentRunError` | LLM failure in any phase |
| `DeveloperUnavailableError` | Review needs an answer but there is no TTY |
| `RuntimeError` | More than 10 review rounds |

# Data Models

- [PipelineState](/shared/data-models/pipeline-state.md)
- [Enrichment](/shared/data-models/enrichment.md)
- [Plan](/shared/data-models/plan.md)
- [CodeResult](/shared/data-models/code-result.md)

# See Also

- [Pipeline feature](index.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
