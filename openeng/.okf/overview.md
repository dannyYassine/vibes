---
type: Architecture
title: System overview
description: openeng is an async CLI coding agent that enriches a workspace, plans a task, edits code, and optionally verifies the result in a browser through Playwright MCP.
tags: [architecture, overview, langchain, langgraph, coding-agent, async, browser]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser, enrichment, planning, coding, pipeline, developer, workspace, checkpoint, runs, providers]
---

# What It Is

`openeng` is a Python CLI with three phases:

| Phase | Command | Input | Output |
|---|---|---|---|
| Enrichment | `openeng enrich <workspace>` | Project files | `.openeng/enrichment.json` |
| Planning | `openeng plan <workspace> "<task>"` | Task plus enrichment | `.openeng/plan.json` |
| Coding | `openeng code <workspace>` | Enrichment plus plan | Edited files plus `.openeng/code-result.json` |

The `openeng run <workspace> "<task>"` command chains all three in one LangGraph with developer review gates.

# Runtime Flow

```
CLI (main.py)
  -> asyncio.run
    -> argparse command
      -> async use case
        -> async phase service
          -> Agent.ainvoke(AgentDefinition, task)
            -> DeepAgentHelper
              -> ChatOpenRouter (deepseek/deepseek-v4.1-flash-1017)
              -> create_deep_agent (FilesystemBackend, permissions, tools)
              -> optional Playwright MCP browser tools
          -> WorkspaceRepository (.openeng/*.json)
          -> RunService (Postgres, optional)
          -> CheckpointService (Redis, optional)
```

`run` adds a second graph on top:

```
START -> enrich -> review_enrichment -> plan -> review_plan -> code -> END
                 | retry                       | retry
                 +------------------------------+
```

Reviews use LangGraph `interrupt()` and resume through `Command(resume=answer)`. A blank answer approves; non-blank feedback re-runs the phase.

# Key Boundaries

- **LLM boundary:** `Agent` is the only public entry point for LLM work. `DeepAgentHelper` is the only file that imports `create_deep_agent`.
- **Browser boundary:** `BrowserService` filters Playwright MCP tools and only the coding phase receives them.
- **Filesystem boundary:** `FilesystemBackend(virtual_mode=True)` confines edits to the workspace root. This is a path boundary, not process isolation.
- **Delivery boundary:** commands parse argv and print results; they contain no phase logic.
- **Persistence boundary:** `WorkspaceRepository` is the port; `FileWorkspaceRepository` is the JSON implementation.
- **Optional infrastructure:** Postgres run history, Redis checkpointing, and Playwright MCP degrade with a warning. They never fail a phase.

# Repository Map

```
openeng/
  src/openeng/
    main.py                 CLI parser and dispatcher
    config.py               Settings from environment
    container.py            Type-keyed singleton DI registry
    errors.py               Domain errors mapped to exit codes
    modules/
      agent/                Agent, DeepAgentHelper, AgentFactory, AgentDefinition
      browser/              Playwright MCP tools for coding verification
      enrichment/           Scan-derived brief and artifact
      planning/             Plan artifact
      coding/               Code edits and CodeResult
      pipeline/             LangGraph review pipeline
      developer/            Developer questions and terminal I/O
      workspace/            Scanning, artifact persistence, models
      checkpoint/           Redis LangGraph checkpointer
      runs/                 Postgres run history
      providers/            DI registration per module
      <module>/tests/       unit, integration, functional, live
    testing/                shared fakes, test container, project fixture
```

# Where to Start

- To change a phase: read its `features/<phase>/` concept and `architecture/agent-runtime.md`.
- To change wiring: read `architecture/dependency-injection.md`.
- To change the review loop: read `architecture/pipeline-graph.md`.
- To change browser verification: read `features/browser/feature.md` and `architecture/deployment.md`.
- To change artifacts or DB behavior: read `architecture/persistence.md`.
- To add a tool or subagent: read `architecture/agent-runtime.md` and `shared/references/deep-agent-helper.md`.

# Related

- [Architecture index](/architecture/index.md)
- [Features index](/features/index.md)
- [Requirements index](/requirements/index.md)
- [Maintenance contract](/maintenance.md)
