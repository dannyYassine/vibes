---
type: Architecture
title: Pipeline graph
description: Async LangGraph StateGraph wires enrich, review, plan, review, code; interrupts become developer questions and non-blank answers re-run the phase.
tags: [architecture, langgraph, pipeline, interrupts, review, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [pipeline, enrichment, planning, coding, developer]
---

# Location

`src/openeng/modules/pipeline/graphs/pipeline_graph.py`

# State

`PipelineState` is a `TypedDict` with `total=False`:

| Key | Producer | Meaning |
|---|---|---|
| `workspace` | CLI | Target repository root |
| `task` | CLI | User request |
| `enrichment_brief` | `_enrich` | Brief text for review |
| `plan_markdown` | `_plan` | Plan text for review |
| `code_summary` | `_code` | Coding summary |
| `touched_files` | `_code` | Files parsed from the summary |
| `phase` | unused | Reserved |
| `feedback` | review nodes | Last review answer |
| `auto` | CLI | Approve without asking |
| `approval` | review nodes | Last review answer; truthy means retry |
| `current_phase` | phase nodes | Last completed phase |

# Nodes and Edges

```
START -> enrich -> review_enrichment -> plan -> review_plan -> code -> END
                      | retry                    | retry
                      +--------------------------+
```

- `_enrich` awaits `EnrichmentPhaseService.run(workspace, feedback)` and resets `approval`.
- `_plan` awaits `PlanningPhaseService.run(workspace, task, feedback)` and resets `approval`.
- `_code` awaits `CodingPhaseService.run(workspace, feedback)` and writes summary and touched files.
- `_review_enrichment` and `_review_plan` call `interrupt(payload)` and return `approval` and `feedback` set to the answer.
- `_route` is sync and returns `"retry"` when `approval` is truthy, otherwise `"next"`.

A blank answer is falsy, so it approves. Any non-blank answer retries the same phase with that answer as feedback.

# Interrupt Payload

```python
{
    "phase": "enrichment" | "planning",
    "body": <brief or plan markdown>,
    "question": "Approve ...? Blank approves, otherwise say what to change.",
}
```

`PipelineService` reads `snapshot.interrupts[0].value` and passes `phase`, `question`, and `body` to `DeveloperService.ask` through `asyncio.to_thread`, so blocking `input()` does not block the event loop.

# Driver Loop

`async PipelineService.run(workspace, task, checkpointer, auto=False)`:

1. Build the graph with the supplied checkpointer.
2. Create a unique thread ID: `pipeline:<uuid4hex>`.
3. `await graph.ainvoke(initial_state, config)`.
4. Loop at most `MAX_REVIEW_ROUNDS = 10` times:
   - `snapshot = await graph.aget_state(config)`.
   - No interrupts: return the result.
   - `auto=True`: resume with `""` without asking.
   - Otherwise await the developer answer and `await graph.ainvoke(Command(resume=answer), config)`.
5. More than 10 review rounds raises `RuntimeError("too many developer review rounds")`.

The unique thread ID prevents a second run from inheriting the previous run's feedback or approval state. The inner `Agent` calls still use phase-name thread IDs; see [Agent runtime](/architecture/agent-runtime.md).

# Checkpointer Fallback

`RunPipelinePipelineUseCase.execute` is async and opens `CheckpointService.checkpointer()` as an async context manager. If Redis is not configured or unavailable, it falls back to `InMemorySaver()`. The graph still runs; it just cannot resume after a crash.

# Invariants

- Every phase node resets `approval` so a previous retry cannot leak into the next review.
- Every review node returns both `approval` and `feedback`; the routing function reads only `approval`.
- Coding runs once per pipeline execution. There is no code review node.
- The graph compiles per run; it is not cached.

# Extension Points

- Add a phase: add a node, an edge, and a review node if needed; extend `PipelineState`.
- Change review policy: `_route`, `_review_*`, or `PipelineService.run`.
- Add a code review: add `review_code` and route back to `code`.
- Change resume transport: replace `DeveloperService` in `PipelineService`.

# Related

- [Pipeline feature](/features/pipeline/feature.md)
- [Pipeline state](/shared/data-models/pipeline-state.md)
- [Developer-in-the-loop requirement](/requirements/developer-in-the-loop.md)
