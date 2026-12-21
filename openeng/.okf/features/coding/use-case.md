---
type: Use Case
title: Apply code
description: ApplyCodeCodingUseCase delegates one workspace to CodingPhaseService and returns the saved CodeResult.
tags: [usecase, coding, phase]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [coding]
---

# Input

`ApplyCodeCodingDto`:

| Field | Type | Meaning |
|---|---|---|
| `workspace` | `str` | Repository root with existing enrichment and plan artifacts |

# Flow

1. `await execute(dto)` calls `await CodingPhaseService.run(dto.workspace)`.
2. The phase service loads both artifacts, builds the writable coding agent with `ask_developer` and optional browser tools, awaits it, parses touched files, and saves `code-result.json`.
3. The command prints the summary, the touched-file list, and the artifact path.

# Output

`CodeResult` with `workspace`, `summary`, and `touched_files`.

# Errors

| Error | Cause |
|---|---|
| `WorkspaceNotFoundError` | Path missing or not a directory |
| `ArtifactMissingError` | No enrichment or no plan; message names the command to run |
| `AgentRunError` | Missing key, SDK failure, or empty reply |
| `DeveloperUnavailableError` | Agent asked a question without an interactive terminal |

# Data Models

- [CodeResult](/shared/data-models/code-result.md)
- [Enrichment](/shared/data-models/enrichment.md)
- [Plan](/shared/data-models/plan.md)
- [Question](/shared/data-models/question.md)

# See Also

- [Coding feature](index.md)
- [Pipeline use case](/features/pipeline/use-case.md)
