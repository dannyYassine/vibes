---
type: Feature
title: Enrichment
description: Scans the workspace, asks the read-only enrichment agent for a project brief, derives languages and manifests, and saves enrichment.json.
tags: [feature, enrichment, phase, scan]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [enrichment]
---

# Purpose

Produce a compact, trustworthy description of a repository before planning. The brief tells later phases how the project is run, tested, and changed without re-scanning everything.

# Flow

1. `await asyncio.to_thread(WorkspaceFilesService.scan, workspace)` walks the tree with skip lists and caps.
2. `await asyncio.to_thread(WorkspaceFilesService.render_context, tree)` builds a bounded text digest of manifests and file names.
3. `AgentFactory.enrichment_agent(tree.root, context, feedback)` creates a read-only definition named `enrichment`.
4. `await Agent.ainvoke(definition, ENRICHMENT_TASK)` returns prose.
5. `EnrichmentService.create(tree, brief)` derives languages and manifests.
6. `WorkspaceRepository.save_enrichment(enrichment)` writes `.openeng/enrichment.json`.

The whole agent call is wrapped in `async with RunService.record("enrichment", tree.root)`.

# Code

| Layer | Path |
|---|---|
| Command | `modules/enrichment/commands/enrich_project_enrichment_command.py` |
| DTO | `modules/enrichment/dtos/enrich_project_enrichment_dto.py` |
| Use case | `modules/enrichment/usecases/enrich_project_enrichment_use_case.py` |
| Phase service | `modules/enrichment/services/enrichment_phase_service.py` |
| Core service | `modules/enrichment/services/enrichment_service.py` |
| Prompt | `modules/enrichment/prompts.py` |
| Model | `modules/enrichment/models/enrichment.py` |

# Inputs and Outputs

- Input: workspace path.
- Output: `Enrichment` model and `.openeng/enrichment.json`.
- Agent task text: `"Write the project brief for this repository, following your instructions exactly."`
- Prompt constraints: max 400 words; cover purpose, languages, entrypoints, test command, conventions, unsafe-to-edit areas; use only the snapshot; prose only.

# Failure Behavior

- Missing workspace: `WorkspaceNotFoundError`.
- Agent failure: `AgentRunError`; no artifact is written.
- Scan caps: `truncated=True` on the tree; the brief is still produced from what was read.
- Postgres/Redis failures: warnings only; the phase continues.

# Extension Points

- Change what the brief covers: `ENRICHMENT_TEMPLATE` in `prompts.py`.
- Change scan policy: `WorkspaceFilesService`.
- Add derived facts: `EnrichmentService` and the `Enrichment` model.
- Change model: `OPENENG_MODEL`.

# Tests

- [Enrichment tests](tests.md) — integration coverage for artifact writing and failure atomicity.

# Contents

- [Use case](use-case.md)
- [Core service](service.md)
- [Enrichment model](/shared/data-models/enrichment.md)
- [Prompts](/shared/references/prompts.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)

# Related

- [Workspace feature](/features/workspace/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
