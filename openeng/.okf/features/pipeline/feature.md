---
type: Feature
title: Pipeline
description: RunPipelinePipelineUseCase chains enrichment, planning, and coding through an async LangGraph with interrupt-based reviews and a 10-round cap.
tags: [feature, pipeline, langgraph, review, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [pipeline]
---

# Purpose

Provide one command that performs all three phases while giving the developer review points between them. The standalone commands remain available; the pipeline reuses the same phase services.

# Flow

1. `RunPipelinePipelineUseCase.execute(dto)` opens `CheckpointService.checkpointer()`.
2. `await PipelineService.run(workspace, task, checkpointer or InMemorySaver(), auto)` builds and invokes the async graph.
3. `enrich` runs; `review_enrichment` interrupts with the brief.
4. A blank answer approves and routes to `plan`; a non-blank answer re-runs `enrich` with feedback.
5. `plan` runs; `review_plan` interrupts with the plan; the same approve/retry rule applies.
6. `code` runs once and the graph ends.
7. The use case returns a `PipelineState` containing the brief, plan, summary, touched files, and phase markers.

# Code

| Layer | Path |
|---|---|
| Command | `modules/pipeline/commands/run_pipeline_pipeline_command.py` |
| DTO | `modules/pipeline/dtos/run_pipeline_dto.py` |
| Use case | `modules/pipeline/usecases/run_pipeline_pipeline_use_case.py` |
| Driver | `modules/pipeline/services/pipeline_service.py` |
| Graph | `modules/pipeline/graphs/pipeline_graph.py` |
| State | `modules/pipeline/models/pipeline_state.py` |

# Review Semantics

- `auto=True` skips asking and resumes every interrupt with `""` (approve).
- A non-interactive terminal still fails when a review needs an answer, because `DeveloperService.ask` raises `DeveloperUnavailableError`.
- Reviews are capped at `MAX_REVIEW_ROUNDS = 10`; exceeding the cap raises `RuntimeError`.
- The pipeline graph thread ID is unique per run (`pipeline:<uuid>`), so a rerun does not inherit feedback.

# Failure Behavior

- A phase error aborts the graph; earlier artifacts remain on disk.
- Missing Redis falls back to `InMemorySaver`; the run cannot resume after a crash.
- A review answer is persisted to `questions.json` before the graph resumes.

# Extension Points

- Add a phase or review: `PipelineGraph`.
- Change routing: `_route`.
- Change developer transport: `PipelineService._ask`.
- Change review cap: `MAX_REVIEW_ROUNDS`.

# Tests

- [Pipeline tests](tests.md) — integration coverage for reviews, auto mode, and question persistence.

# Contents

- [Use case](use-case.md)
- [Pipeline graph](/architecture/pipeline-graph.md)
- [Pipeline state](/shared/data-models/pipeline-state.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)
- [Developer in the loop](/requirements/developer-in-the-loop.md)
- [Operational constraints](/requirements/operational-constraints.md)

# Related

- [Enrichment](/features/enrichment/feature.md)
- [Planning](/features/planning/feature.md)
- [Coding](/features/coding/feature.md)
- [Developer](/features/developer/feature.md)
