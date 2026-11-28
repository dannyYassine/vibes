---
type: Domain Entity
title: PipelineState
description: TypedDict shared by the LangGraph nodes; all keys optional, carrying workspace, task, phase outputs, review feedback, and approval.
tags: [domain, pipeline, langgraph, state]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [pipeline]
---

# Fields

`PipelineState(TypedDict, total=False)` in `src/openeng/modules/pipeline/models/pipeline_state.py`:

| Key | Type | Written by | Meaning |
|---|---|---|---|
| `workspace` | `str` | CLI | Repository root |
| `task` | `str` | CLI | User request |
| `enrichment_brief` | `str` | `_enrich` | Brief for review |
| `plan_markdown` | `str` | `_plan` | Plan for review |
| `code_summary` | `str` | `_code` | Coding summary |
| `touched_files` | `list[str]` | `_code` | Files parsed from summary |
| `phase` | `str` | unused | Reserved |
| `feedback` | `str` | review nodes | Last review answer |
| `auto` | `bool` | CLI | Approve without asking |
| `approval` | `str` | review nodes | Truthy means retry |
| `current_phase` | `str` | phase nodes | Last completed phase |

# Notes

- All keys are optional (`total=False`); nodes return partial updates.
- `approval` and `feedback` carry the same review answer; routing reads only `approval`.
- Phase nodes reset `approval` to `""` before the next review.
- `phase` is not used by the current graph; `current_phase` is the one nodes write.
- `RunPipelinePipelineUseCase` returns `PipelineState(**state)`; runtime dicts may contain extra keys.

# Used By

- [Pipeline feature](/features/pipeline/feature.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
- [Pipeline use case](/features/pipeline/use-case.md)
