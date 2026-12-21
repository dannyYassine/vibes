---
type: Use Case
title: Create plan
description: CreatePlanPlanningUseCase delegates workspace and task to PlanningPhaseService and returns the saved Plan.
tags: [usecase, planning, phase]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [planning]
---

# Input

`CreatePlanPlanningDto`:

| Field | Type | Meaning |
|---|---|---|
| `workspace` | `str` | Repository root |
| `task` | `str` | What the user wants implemented |

# Flow

1. `await execute(dto)` awaits `PlanningPhaseService.run(dto.workspace, dto.task)`.
2. The phase service resolves the workspace, loads `enrichment.json`, builds the read-only planning agent, invokes it, parses the plan, and saves `plan.json`.
3. The command prints the task, each numbered step, the step count, and the artifact path.

# Output

`Plan` with `workspace`, `task`, `markdown`, and `steps`.

# Errors

| Error | Cause |
|---|---|
| `WorkspaceNotFoundError` | Path missing or not a directory |
| `ArtifactMissingError` | No `enrichment.json`; message points to `openeng enrich` |
| `AgentRunError` | Missing key, SDK failure, or empty reply |

# Data Models

- [Plan](/shared/data-models/plan.md)
- [Enrichment](/shared/data-models/enrichment.md)

# See Also

- [Planning feature](index.md)
- [Pipeline use case](/features/pipeline/use-case.md)
