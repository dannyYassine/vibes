# Features

One feature per module under `src/openeng/modules/`. Each feature directory links to its use cases, services, tests, models, and requirements.

* [Agent](/features/agent/feature.md) - `Agent`, `DeepAgentHelper`, `AgentFactory`, and `AgentDefinition`; the only path to an LLM.
* [Browser](/features/browser/feature.md) - Filtered Playwright MCP tools for coding verification.
* [Enrichment](/features/enrichment/feature.md) - Scans a workspace and writes the project brief artifact.
* [Planning](/features/planning/feature.md) - Turns the brief and a task into a numbered plan artifact.
* [Coding](/features/coding/feature.md) - Executes the plan with write access and the `ask_developer` tool.
* [Pipeline](/features/pipeline/feature.md) - LangGraph review pipeline that chains all three phases.
* [Developer](/features/developer/feature.md) - Records and asks developer questions through the terminal.
* [Workspace](/features/workspace/feature.md) - File scanning policy and JSON artifact persistence.
* [Checkpoint](/features/checkpoint/feature.md) - Optional Redis checkpointer for LangGraph.
* [Runs](/features/runs/feature.md) - Optional Postgres run history.
* [Providers](/features/providers/feature.md) - Dependency-injection registration for every module.
