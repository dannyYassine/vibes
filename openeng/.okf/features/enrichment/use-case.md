---
type: Use Case
title: Enrich project
description: EnrichProjectEnrichmentUseCase delegates one workspace path to EnrichmentPhaseService and returns the saved Enrichment.
tags: [usecase, enrichment, phase]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [enrichment]
---

# Input

`EnrichProjectEnrichmentDto`:

| Field | Type | Meaning |
|---|---|---|
| `workspace` | `str` | Path to the repository to scan |

# Flow

1. `await EnrichProjectEnrichmentUseCase.execute(dto)` awaits `EnrichmentPhaseService.run(dto.workspace)`.
2. The phase service scans, renders context, builds the read-only agent definition, invokes the agent, derives facts, saves the artifact, and returns the `Enrichment`.
3. The command prints the workspace, detected languages, file count, and the artifact path.

# Output

`Enrichment` with `workspace`, `languages`, `manifests`, `brief`, and `tree`.

# Errors

| Error | Cause |
|---|---|
| `WorkspaceNotFoundError` | Path does not exist or is not a directory |
| `AgentRunError` | Missing API key, SDK failure, or empty reply |

# Data Models

- [Enrichment](/shared/data-models/enrichment.md)
- [Workspace scan models](/shared/data-models/workspace-scan.md)

# See Also

- [Enrichment feature](index.md)
- [Enrichment core service](service.md)
