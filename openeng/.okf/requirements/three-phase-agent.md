---
type: Requirement
title: Three-phase coding agent
description: A developer can point the CLI at a repository, get a project brief, approve a plan, and have the agent edit files, with each phase's output persisted for the next.
tags: [requirement, coding-agent, phases, artifacts]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
---

# Description

The user needs a coding agent that works in three explicit phases rather than one opaque prompt:

1. **Enrichment** scans the repository and writes a short technical brief.
2. **Planning** turns a task and the brief into a numbered implementation plan.
3. **Coding** executes the plan and edits files.

Each phase must be runnable on its own and must persist its output so later phases do not re-scan or re-plan. The same phase services must also be chainable into one pipeline.

# Acceptance Criteria

1. `openeng enrich <workspace>` writes `.openeng/enrichment.json` with workspace, languages, manifests, brief, and file tree.
2. `openeng plan <workspace> "<task>"` reads the enrichment artifact and writes `.openeng/plan.json` with the task, markdown, and extracted steps.
3. `openeng code <workspace>` reads both artifacts, invokes a writable agent, and writes `.openeng/code-result.json` with a summary and touched files.
4. `openeng run <workspace> "<task>"` performs all three phases in order.
5. A missing prerequisite fails with a message naming the command to run first.
6. Enrichment and planning cannot write files; coding can write only inside the workspace root.
7. A failed agent call does not write a partial artifact for that phase.
8. The default model is `deepseek/deepseek-v4.1-flash-1017` through OpenRouter, overridable by `OPENENG_MODEL`.

# Priority

Critical.

# Stakeholder

The developer using the CLI.

# Features

- [Enrichment](/features/enrichment/feature.md)
- [Planning](/features/planning/feature.md)
- [Coding](/features/coding/feature.md)
- [Pipeline](/features/pipeline/feature.md)

# Related

- [System overview](/overview.md)
- [Persistence](/architecture/persistence.md)
