---
type: Feature
title: Planning
description: Loads the enrichment brief, asks the read-only planning agent for a numbered plan, parses steps, and saves plan.json.
tags: [feature, planning, phase, plan]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [planning]
---

# Purpose

Turn a task and a project brief into an ordered, file-oriented plan that the coding phase can execute without inventing requirements.

# Flow

1. `WorkspaceFilesService.ensure_workspace(workspace)` resolves the root.
2. `WorkspaceRepository.load_enrichment(workspace)` loads the brief; missing raises `ArtifactMissingError`.
3. `AgentFactory.planner_agent(workspace, enrichment, task, feedback)` builds a read-only definition named `planning`.
4. `await Agent.ainvoke(definition, PLANNING_TASK)` returns markdown.
5. `Plan.from_agent_output(workspace, task, markdown)` extracts numbered or bullet steps.
6. `WorkspaceRepository.save_plan(plan)` writes `.openeng/plan.json`.

The agent call is wrapped in `async with RunService.record("planning", workspace)`.

# Code

| Layer | Path |
|---|---|
| Command | `modules/planning/commands/create_plan_planning_command.py` |
| DTO | `modules/planning/dtos/create_plan_planning_dto.py` |
| Use case | `modules/planning/usecases/create_plan_planning_use_case.py` |
| Phase service | `modules/planning/services/planning_phase_service.py` |
| Prompt | `modules/planning/prompts.py` |
| Model | `modules/planning/models/plan.py` |

# Inputs and Outputs

- Input: workspace path and task string.
- Output: `Plan` and `.openeng/plan.json`.
- Agent task text: `"Write the implementation plan for the task above."`
- Prompt constraints: inspect the repo with read-only tools; numbered concrete steps; one file or decision per step; name file paths; no long code blocks; no preamble or summary.

# Step Parsing

`Plan.from_agent_output` uses:

```python
r"^\s*(?:\d+[.)]|[-*])\s+(.*\S)\s*$"
```

It captures lines starting with `1.`, `1)`, `-`, or `*`. The plan `markdown` is stripped; `steps` is the captured text with surrounding whitespace removed.

# Failure Behavior

- Missing enrichment: `ArtifactMissingError("enrichment.json", "enrich <workspace>")`.
- Agent failure: `AgentRunError`; no plan is saved.
- A plan with no numbered lines is still saved with `steps=[]`; coding will see an empty plan.

# Extension Points

- Change plan format: `PLANNING_TEMPLATE` and `Plan.from_agent_output`.
- Add plan validation: `PlanningPhaseService.run` before save.
- Change feedback handling: `planner_system_prompt`.

# Tests

- [Planning tests](tests.md) — integration coverage for step parsing and missing-enrichment guidance.

# Contents

- [Use case](use-case.md)
- [Plan model](/shared/data-models/plan.md)
- [Prompts](/shared/references/prompts.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)
- [Developer in the loop](/requirements/developer-in-the-loop.md)

# Related

- [Enrichment feature](/features/enrichment/feature.md)
- [Coding feature](/features/coding/feature.md)
