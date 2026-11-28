---
type: Architecture
title: Clean architecture layers
description: Dependency direction is command to DTO to use case to service to model; SDK and I/O details stay in helpers, repositories, and providers.
tags: [architecture, layers, clean-architecture, conventions]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [agent, enrichment, planning, coding, pipeline, developer, workspace, checkpoint, runs, providers]
---

# Dependency Rule

```
command -> dto -> use case -> service -> model
                         \-> repository port -> repository implementation
                         \-> helper (third-party SDK)
providers -> wire everything, imported only by main.py and tests
```

A lower layer never imports a higher layer. Models import the standard library, other models, and (for `AgentDefinition` only) the `langchain_core` tool type; they never import a vendor SDK. Services may import models, repository ports, and helpers. Use cases import services and DTOs. Commands import use cases and DTOs.

# Layer Map

| Layer | Path | Examples | Allowed to import |
|---|---|---|---|
| Command (delivery) | `modules/*/commands/` | `ApplyCodeCodingCommand` | Use cases, DTOs, argparse |
| DTO | `modules/*/dtos/` | `RunPipelineDto` | Standard library only |
| Use case | `modules/*/usecases/` | `RunPipelinePipelineUseCase` | Services, DTOs, models |
| Core service | `modules/enrichment/services/enrichment_service.py` | `EnrichmentService` | Models |
| Service-helper | `modules/*/services/` | `Agent`, `WorkspaceFilesService`, `DeveloperService`, `CheckpointService`, `RunService`, `PipelineService` | Helpers, ports, models, settings |
| Helper (SDK wrapper) | `modules/*/helpers/` | `DeepAgentHelper`, `WorkspaceFilesHelper`, `RedisCheckpointHelper`, `TerminalPromptHelper` | Third-party SDKs, standard library |
| Factory | `modules/agent/factories/` | `AgentFactory` | Models, prompts, settings |
| Repository port | `modules/*/repositories/*.py` | `WorkspaceRepository`, `RunRepository` | Models |
| Repository implementation | `modules/*/repositories/file_*.py`, `postgres_*.py`, `null_*.py` | `FileWorkspaceRepository`, `PostgresRunRepository`, `NullRunRepository` | Port, models, driver |
| Model | `modules/*/models/` | `Enrichment`, `Plan`, `Question`, `AgentDefinition` | Standard library, other models; `AgentDefinition` also imports `BaseTool` |
| Graph | `modules/pipeline/graphs/` | `PipelineGraph` | Phase services, state model, LangGraph |
| Tool | `modules/developer/tools/` | `build_ask_developer_tool` | Developer service, LangChain tool decorator |
| Provider (DI) | `modules/providers/` | `register_coding` | Everything it wires |
| Container | `container.py` | `Container` | Standard library |

# Service-Helper Pairs

A service-helper owns policy and is paired 1:1 with a thin helper that owns the vendor call:

| Service-helper | Helper | Policy |
|---|---|---|
| `Agent` | `DeepAgentHelper` | API-key check, graph assembly, final text, error mapping |
| `WorkspaceFilesService` | `WorkspaceFilesHelper` | Skip lists, caps, binary detection, containment |
| `DeveloperService` | `TerminalPromptHelper` | Record before ask, refuse without TTY, persist answer |
| `CheckpointService` | `RedisCheckpointHelper` | Configured-or-degrade decision |
| `PipelineService` | none | Interrupt-to-question loop |

Helpers stay one-liners. If a helper grows a branch, the policy belongs in the service.

# SDK Isolation

- `deepagents` is imported only in `DeepAgentHelper`.
- `langchain_openrouter` is imported only in `DeepAgentHelper`.
- `langgraph` is imported in `PipelineGraph`, `PipelineService`, and `RunPipelinePipelineUseCase`.
- `psycopg` is imported only in `PostgresRunRepository`.
- `redis` is reached only through `langgraph.checkpoint.redis` in `RedisCheckpointHelper`.

This keeps an SDK rename or version bump local to one file.

# Naming Conventions

- Classes are `{Module}{File}{Type}`, except `Agent`, which is deliberately named for the core concept.
- Feature directories mirror modules: `features/<module>/`.
- One concept per file; file names are kebab-case.
- `modules` frontmatter lists module directory names, not Python import paths.

# Adding a Phase

1. Add `modules/<phase>/` with `models/`, `dtos/`, `usecases/`, `commands/`, `prompts.py`, and a phase service.
2. Reuse `Agent` and `AgentFactory`; do not import `deepagents` outside `DeepAgentHelper`.
3. Persist through `WorkspaceRepository` or add a new port.
4. Bind the service and use case in a new provider and register it in `application_provider.py`.
5. If the phase belongs in the pipeline, add a node and review edge in `PipelineGraph`.
6. Add a feature concept under `.okf/features/<phase>/`.

# Related

- [Dependency injection](/architecture/dependency-injection.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [Entrypoint](/architecture/entrypoint.md)
