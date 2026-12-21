---
type: Feature
title: Providers
description: One register function per module binds concrete classes into the type-keyed container; application_provider composes them in dependency order.
tags: [feature, providers, dependency-injection, wiring]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [providers]
---

# Purpose

Keep construction out of business logic. Every concrete class is bound in a provider; `main.py` and tests only resolve types.

# Files

| Provider | Binds |
|---|---|
| `application_provider.py` | Calls every provider in order; no bindings itself |
| `workspace_provider.py` | `Settings`, `WorkspaceFilesHelper`, `WorkspaceFilesService`, `WorkspaceRepository` |
| `checkpoint_provider.py` | `RedisCheckpointHelper`, `CheckpointService` |
| `runs_provider.py` | `RunRepository` (Postgres or null), `RunService` |
| `agent_provider.py` | `DeepAgentHelper`, `Agent`, `AgentFactory` |
| `browser_provider.py` | `McpBrowserHelper`, `BrowserService` |
| `developer_provider.py` | `TerminalPromptHelper`, `DeveloperService`, `ListQuestionsDeveloperCommand` |
| `enrichment_provider.py` | `EnrichmentService`, `EnrichmentPhaseService`, `EnrichProjectEnrichmentUseCase` |
| `planning_provider.py` | `PlanningPhaseService`, `CreatePlanPlanningUseCase` |
| `coding_provider.py` | `CodingPhaseService`, `ApplyCodeCodingUseCase` |
| `pipeline_provider.py` | Phase services (rebound), `PipelineGraph`, `PipelineService`, `RunPipelinePipelineUseCase` |

# Registration Order

`build_container` calls workspace, checkpoint, runs, agent, browser, developer, enrichment, planning, coding, pipeline. Order matters because factories resolve dependencies lazily, but a provider that resolves eagerly would need its dependencies bound first.

# Rebinding Nuance

`pipeline_provider.py` rebinds all three phase services after their module providers. The last binding wins. Keep the constructor arguments identical or the standalone commands will silently use a different graph.

# Test Overrides

`src/openeng/testing/container.py` builds the real container then rebinds `Agent`, `TerminalPromptHelper`, `RunRepository`, `RedisCheckpointHelper`, and the phase services. The fake `Agent` is the only LLM-boundary replacement.

# Adding a Provider

1. Create `modules/providers/<module>_provider.py` with `register_<module>(container, settings=None)`.
2. Import and call it from `application_provider.build_container` before dependents.
3. Add any test override to `src/openeng/testing/container.py`.
4. Update [Dependency injection](/architecture/dependency-injection.md).

# Tests

- [Providers tests](tests.md) — indirect wiring coverage through the test container and functional CLI.

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)

# Related

- [Dependency injection](/architecture/dependency-injection.md)
- [Foundation classes](/shared/references/foundation.md)
