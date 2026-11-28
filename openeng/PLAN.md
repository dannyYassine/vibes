# openeng — Scaffold Plan

A CLI coding agent in Python on LangChain + Deep Agents, laid out with the clean-architecture
layers from the `backend-architecture` skill.

Flow: `delivery (command) → DTO → usecase → services → models`, with third-party SDK calls isolated
in a helper behind a 1:1 service-helper.

## Goal

Three phases, chained by artifacts on disk:

| Phase | Command | Input | Output |
|---|---|---|---|
| 1. Enrichment | `openeng enrich <workspace>` | project files | `.openeng/enrichment.json` |
| 2. Planning | `openeng plan <workspace> "<task>"` | task + enrichment | `.openeng/plan.json` |
| 3. Coding | `openeng code <workspace>` | plan + enrichment | code edits + `.openeng/code-result.json` |

Each phase is its own usecase. Phases are separate commands, so planning can be re-run without
re-scanning, and coding can be re-run without re-planning. Artifacts are plain JSON in the target
workspace.

## Layer Map

| Skill layer | Python package | Classes |
|---|---|---|
| Delivery (command) | `modules/*/commands/` | `EnrichProjectEnrichmentCommand`, `CreatePlanPlanningCommand`, `ApplyCodeCodingCommand` |
| DTO | `modules/*/dtos/` | `EnrichProjectEnrichmentDto`, `CreatePlanPlanningDto`, `ApplyCodeCodingDto` |
| Usecase | `modules/*/usecases/` | `EnrichProjectEnrichmentUseCase`, `CreatePlanPlanningUseCase`, `ApplyCodeCodingUseCase` |
| Core service | `modules/enrichment/services/` | `EnrichmentService` |
| Service-helper | `modules/agent/services/` | **`Agent`** (pairs with `DeepAgentHelper`) |
| Service-helper | `modules/workspace/services/` | `WorkspaceFilesService` (pairs with `WorkspaceFilesHelper`) |
| Helper | `modules/agent/helpers/` | `DeepAgentHelper` — only class that calls `create_deep_agent` |
| Helper | `modules/workspace/helpers/` | `WorkspaceFilesHelper` — pathlib walk/read only |
| Factory | `modules/agent/factories/` | `AgentFactory` |
| Repository | `modules/workspace/repositories/` | `WorkspaceRepository` (interface), `FileWorkspaceRepository` |
| Models | `modules/*/models/` | `AgentDefinition`, `Enrichment`, `Plan`, `CodeResult`, `WorkspaceTree`, `WorkspaceFile` |
| Providers | `modules/providers/` | application + one per module |
| Container | `container.py` | hand-rolled singleton registry (~30 lines) |

### The `Agent` class

`Agent` is the service-helper paired 1:1 with `DeepAgentHelper`. Naming exception to
`{Module}{file}{Type}` is deliberate: `Agent` is the public concept the project is built around.

```python
class Agent:
    def __init__(
        self,
        helper: DeepAgentHelper,      # only class allowed to touch deepagents SDK
        settings: Settings,
    ) -> None: ...

    def invoke(self, definition: AgentDefinition, task: str) -> str:
        graph = self.helper.create(
            model=definition.model,
            system_prompt=definition.system_prompt,
            backend_root=definition.workspace,
            permissions=definition.permissions,
            subagents=definition.subagents,
        )
        result = self.helper.invoke(graph, task)
        return self._extract_text(result)   # final AIMessage text
```

- `DeepAgentHelper.create(...)` → `create_deep_agent(model=..., system_prompt=...,
  backend=FilesystemBackend(root_dir=..., virtual_mode=True), permissions=..., subagents=...)`
- `DeepAgentHelper.invoke(graph, task)` → `graph.invoke({"messages": [{"role": "user",
  "content": task}]})`
- `Agent` owns the logic: definition → SDK kwargs, final-message extraction, exception mapping to
  `AgentRunError`. Helper stays one-liners.
- Agent "functions" (tools/subagents) are fields on `AgentDefinition` and passed straight through.
  v1 relies on Deep Agents' built-in filesystem/planning tools; no custom LangChain tools yet.
- Compiled graphs are not cached. Stateless singleton, per-call build.

`AgentDefinition` (model, no SDK imports): `name`, `model`, `system_prompt`, `workspace`,
`permissions`, `subagents: list[dict]`.

`AgentFactory` (DI singleton, pure) exposes `enrichment_agent(workspace)`,
`planner_agent(workspace, enrichment)`, `coder_agent(workspace, enrichment, plan)`. Prompts live in
each module's `prompts.py`. Read-only phases (enrichment, planning) get
`FilesystemPermission(operations=["write"], paths=["/**"], mode="deny")`; coding allows writes
under the workspace root only (`FilesystemBackend(virtual_mode=True)`).

## File Tree

```
openeng/
  PLAN.md
  README.md
  pyproject.toml
  .env.example
  src/openeng/
    __init__.py
    main.py                         # argparse entrypoint, builds container, dispatches command
    config.py                       # Settings from env
    container.py                    # type-keyed singleton registry
    errors.py                       # WorkspaceNotFoundError, ArtifactMissingError, AgentRunError
    modules/
      agent/
        helpers/deep_agent_helper.py
        services/agent.py
        factories/agent_factory.py
        models/agent_definition.py
      workspace/
        helpers/workspace_files_helper.py
        services/workspace_files_service.py
        repositories/workspace_repository.py
        repositories/file_workspace_repository.py
        models/workspace_tree.py
      runs/
        models/run.py
        repositories/run_repository.py
        repositories/postgres_run_repository.py
        repositories/null_run_repository.py
        services/run_service.py
      checkpoint/
        helpers/redis_checkpoint_helper.py
        services/checkpoint_service.py
      enrichment/
        models/enrichment.py
        dtos/enrich_project_enrichment_dto.py
        services/enrichment_service.py
        usecases/enrich_project_enrichment_use_case.py
        commands/enrich_project_enrichment_command.py
        prompts.py
      planning/
        models/plan.py
        dtos/create_plan_planning_dto.py
        usecases/create_plan_planning_use_case.py
        commands/create_plan_planning_command.py
        prompts.py
      coding/
        models/code_result.py
        dtos/apply_code_coding_dto.py
        usecases/apply_code_coding_use_case.py
        commands/apply_code_coding_command.py
        prompts.py
      providers/
        application_provider.py
        agent_provider.py
        workspace_provider.py
        enrichment_provider.py
        planning_provider.py
        coding_provider.py
  tests/
    fakes/fake_agent.py             # Agent subclass returning canned text
    unit/agent/test_agent.py
    unit/workspace/test_workspace_files_service.py
    integration/workspace/test_file_workspace_repository.py
    integration/enrichment/test_enrich_project_enrichment_use_case.py
    integration/planning/test_create_plan_planning_use_case.py
    integration/coding/test_apply_code_coding_use_case.py
    functional/test_cli.py
    live/test_live_smoke.py         # @pytest.mark.live, skipped by default
```

## Phase Behaviour

### 1. Enrichment — `EnrichProjectEnrichmentUseCase`

1. `WorkspaceFilesService.scan(root)` walks the tree: skips `.git`, `node_modules`, `.venv`,
   `dist`, `build`, `.openeng`, secrets (`.env`, `*.pem`, `*.key`), caps file count and file size
   from settings. Returns `WorkspaceTree`.
2. `AgentFactory.enrichment_agent(root)` + `Agent.invoke(...)` produces a prose project brief
   (languages, entrypoints, test command, conventions from `AGENTS.md`/`README`).
3. `EnrichmentService.create(root, tree, brief)` detects languages/manifests from filenames and
   assembles the `Enrichment` model.
4. `WorkspaceRepository.save_enrichment(enrichment)`.

LLM failure fails the phase — no silently partial artifact.

### 2. Planning — `CreatePlanPlanningUseCase`

1. Load `Enrichment` (missing → `ArtifactMissingError` telling the user to run `enrich`).
2. `AgentFactory.planner_agent(root, enrichment)` — enrichment is embedded in the system prompt.
3. `Agent.invoke(definition, dto.task)` returns plan markdown.
4. `Plan.fromAgentOutput(task, markdown)` extracts numbered steps; saves `plan.json`.

### 3. Coding — `ApplyCodeCodingUseCase`

1. Load `Enrichment` + `Plan` (either missing → `ArtifactMissingError` with the phase to run).
2. `AgentFactory.coder_agent(root, enrichment, plan)`; the agent edits files via Deep Agents'
   built-in read/write/edit tools, sandboxed to the workspace root.
3. Collect touched files from the result's file state; save `CodeResult` (`summary`,
   `touched_files`, `plan_step_count`).

## Artifacts

```
<workspace>/.openeng/enrichment.json   # workspace, languages, manifests, brief, file tree
<workspace>/.openeng/plan.json         # task, markdown, steps[]
<workspace>/.openeng/code-result.json  # summary, touched_files[], finished_at
```

Repositories hydrate with `Model.fromDatabase(dict)`. `FileWorkspaceRepository` creates
`.openeng/` on first save and writes atomically (tmp file + replace).

## Config (`Settings`, env)

| Variable | Default | Purpose |
|---|---|---|
| `OPENENG_MODEL` | `deepseek/deepseek-v4.1-flash-1017` | model id passed to `ChatOpenRouter` |
| `OPENENG_MAX_FILES` | `2000` | scan cap |
| `OPENENG_MAX_FILE_BYTES` | `262144` | per-file read cap for the brief |
| `OPENENG_SUMMARY_CHARS` | `20000` | brief context budget |

Provider credentials come from the provider's own env vars (`ANTHROPIC_API_KEY`, etc.).
`python-dotenv` loads `.env` from the current directory.

## pyproject

- `requires-python = ">=3.11"` (deepagents 0.7.x requirement; local 3.13 works)
- deps: `deepagents`, `langchain`, `python-dotenv`
- dev: `pytest`, `pytest-asyncio`, `ruff`, `mypy`
- script: `openeng = "openeng.main:main"`
- uv-managed, `src/` layout

## Tests

| Layer | Type | What it proves |
|---|---|---|
| `Agent` | unit, mock `DeepAgentHelper` | SDK kwargs assembled, final text extracted, SDK errors → `AgentRunError` |
| `WorkspaceFilesService` | unit, mock `WorkspaceFilesHelper` | skips dirs/secrets, enforces caps, rejects path escape |
| `FileWorkspaceRepository` | integration, tmp dir | round-trip + hydration of all three artifacts |
| Usecases ×3 | integration, real repo + `FakeAgent` | artifact written/loaded, phase ordering errors |
| CLI | functional, `main(argv)` with fake agent in container | exit codes, missing-artifact hint, DTO construction |
| Live smoke | `@pytest.mark.live`, skipped by default | one real Deep Agent call |

The LLM boundary (`Agent`) is the only thing faked in usecase tests — same justification the skill
gives for mocking a vendor helper.

## Build Order

1. `pyproject.toml`, `config.py`, `errors.py`, `container.py`, providers skeleton.
2. Workspace module: helper, service-helper, models, repository + tests.
3. Agent module: `DeepAgentHelper`, `Agent`, `AgentDefinition`, `AgentFactory` + unit tests.
4. Enrichment usecase + command + integration test.
5. Planning usecase + command + integration test.
6. Coding usecase + command + integration test.
7. `main.py` wiring, functional CLI test, README, `.env.example`.
8. Live smoke test, manual run against a scratch repo.

## Not in v1

- Shell / test execution tool (agent cannot run `pytest`; risky, needs sandboxing) — add a
  `run_tests` tool later behind an explicit `OPENENG_ALLOW_EXEC` gate.
- Streaming output, retries, token accounting, run history.
- Custom LangChain tools beyond Deep Agents' built-ins.
- Subagent definitions (field exists on `AgentDefinition`, list stays empty).
- Git operations (commit/branch) — coding phase only edits the working tree.
- Any HTTP/API delivery; CLI only.
- Parallel phases / resumable runs.

## Decisions and Risks

- **`Agent` naming exception** — it is a service-helper, not a core service; only
  `DeepAgentHelper` calls the SDK. Documented in the module docstring.
- **Filesystem trust boundary** — coding agent can write inside the workspace root only
  (`FilesystemBackend(virtual_mode=True)`), but this is not process isolation. Do not point it at
  a repo you would not let an LLM edit; commit first.
- **Model provider** — OpenRouter via `langchain-openrouter` (`ChatOpenRouter`), default
  `deepseek/deepseek-v4.1-flash-1017`. The model instance is built in `DeepAgentHelper` and passed
  to `create_deep_agent`, so `OPENENG_MODEL` only needs a bare model id.
- **Version drift** — `deepagents` API (`permissions`, `backend`, `create_deep_agent` kwargs) is
  pre-1.0; pin a minor range and keep all SDK calls in one helper file.
- **Artifacts may contain code snippets** — stored as plain JSON locally; never send a workspace
  with secrets to a remote model (scan skips common secret files, it cannot catch everything).
