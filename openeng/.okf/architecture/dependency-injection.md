---
type: Architecture
title: Dependency injection
description: A hand-rolled type-keyed container binds factories lazily and caches singletons; per-module providers register the graph and rebind phase services last.
tags: [architecture, di, container, providers, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [providers, agent, browser, workspace, checkpoint, runs, developer, enrichment, planning, coding, pipeline]
---

# Container

`src/openeng/container.py` implements a minimal registry:

- `bind(key, factory)` stores a factory and invalidates any cached instance for that key.
- `resolve(key)` builds once, caches the instance, and returns the same object thereafter.
- Missing binding raises `LookupError(f"no binding for {key.__name__}")`.

There are no scopes, no request lifetime, and no lazy rebinding beyond cache invalidation. This is documented in the module docstring as a deliberate shortcut.

# Registration Order

`build_container(settings)` in `modules/providers/application_provider.py` calls, in order:

1. `register_workspace` — binds `Settings`, `WorkspaceFilesHelper`, `WorkspaceFilesService`, `WorkspaceRepository`.
2. `register_checkpoint` — binds `RedisCheckpointHelper`, `CheckpointService`.
3. `register_runs` — binds `RunRepository` to Postgres when `DATABASE_URL` is set, otherwise `NullRunRepository`; binds `RunService`.
4. `register_agent` — binds `DeepAgentHelper`, `Agent`, `AgentFactory`.
5. `register_browser` — binds `McpBrowserHelper`, `BrowserService`.
6. `register_developer` — binds `TerminalPromptHelper`, `DeveloperService`, `ListQuestionsDeveloperCommand`.
7. `register_enrichment` — binds `EnrichmentService`, `EnrichmentPhaseService`, `EnrichProjectEnrichmentUseCase`.
8. `register_planning` — binds `PlanningPhaseService`, `CreatePlanPlanningUseCase`.
9. `register_coding` — binds `CodingPhaseService`, `ApplyCodeCodingUseCase`.
10. `register_pipeline` — binds `PipelineGraph`, `PipelineService`, `RunPipelinePipelineUseCase`, and **rebinds** `EnrichmentPhaseService`, `PlanningPhaseService`, and `CodingPhaseService`.

# Rebinding Nuance

`register_pipeline` is last, so its phase-service factories win. The standalone commands and the pipeline therefore use the same service class with identical constructor arguments. This is harmless today but easy to break: if a phase provider gains a dependency that the pipeline provider omits, the standalone command silently loses it. Keep the two bindings in sync or extract a shared factory.

# Singleton Implications

- `FileWorkspaceRepository` is stateless; one instance is fine.
- `PostgresRunRepository` caches a `_ready` flag per process; the table is created on first save.
- `RedisCheckpointHelper` is stateless; each `create()` makes a new saver.
- `Agent` is stateless; each `ainvoke()` builds a fresh graph.
- `AgentFactory` is stateless and reads `Settings`.
- `Settings` is a frozen dataclass bound by identity.

# Test Overrides

`src/openeng/testing/container.py` calls `build_container(settings)` and then rebinds:

- `Agent` to `FakeAgent` (the only faked LLM boundary),
- `TerminalPromptHelper` to `ScriptedPromptHelper`,
- `RunRepository` to `NullRunRepository` or a recorder,
- `RedisCheckpointHelper` to an unconfigured instance,
- `BrowserService` to a disabled or fake browser,
- all services and use cases with the fakes.

`build_test_container` duplicates the production provider graph intentionally so tests exercise the real wiring shape. It binds `McpBrowserHelper` and `BrowserService`; the default `Settings.browser_enabled` is false, so tests do not touch MCP unless a fake browser is bound.

# Adding a Binding

1. Add the class and its constructor dependencies.
2. Add a `register_<module>(container, settings)` function if the module does not have one.
3. Register it in `build_container` **before** anything that resolves it.
4. If the class is used by the pipeline, update both the module provider and `register_pipeline`.
5. Add or update a test container binding in `src/openeng/testing/container.py`.

# Related

- [Layers](/architecture/layers.md)
- [Configuration](/architecture/configuration.md)
- [Features: providers](/features/providers/feature.md)
