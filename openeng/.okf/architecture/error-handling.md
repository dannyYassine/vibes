---
type: Architecture
title: Error handling
description: OpenEngError subclasses model expected failures; delivery prints them to stderr and exits 1, while run history, checkpoint, and browser failures degrade with warnings.
tags: [architecture, errors, exit-codes, resilience, async, browser]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [agent, browser, workspace, coding, planning, developer, runs, checkpoint, providers]
---

# Error Classes

`src/openeng/errors.py`:

| Class | Raised when | Message shape |
|---|---|---|
| `OpenEngError` | Base for expected failures | — |
| `WorkspaceNotFoundError` | Path missing or not a directory | `workspace not found: <path>` |
| `ArtifactMissingError` | Required phase artifact absent | `missing <artifact>; run `openeng <hint>` first` |
| `AgentRunError` | Key missing, SDK failure, empty reply | `<phase> failed: <cause>` or `... returned no text` |
| `DeveloperUnavailableError` | No interactive TTY while asking | `no interactive terminal ... question <id> recorded ...` |

# Where They Are Raised

- `WorkspaceFilesService.ensure_workspace` raises `WorkspaceNotFoundError`.
- `PlanningPhaseService.run` raises `ArtifactMissingError("enrichment.json", "enrich <workspace>")`.
- `CodingPhaseService.run` raises `ArtifactMissingError` for enrichment or plan.
- `Agent.ainvoke` raises `AgentRunError` for missing key, SDK exceptions, and empty text.
- `DeveloperService.ask` raises `DeveloperUnavailableError` after recording the pending question.

# Delivery Mapping

`main()` catches `OpenEngError`, prints `openeng: <message>` to stderr, and returns `1`. `KeyboardInterrupt` returns `130`. Unexpected exceptions propagate with a traceback.

# Degradation Rules

These failures are logged to stderr and do **not** fail the phase:

| Failure | Behavior |
|---|---|
| Postgres unavailable or insert fails | `openeng: run history unavailable: ...` |
| Redis unavailable or saver setup fails | `openeng: checkpointing disabled: ...`; checkpointer is `None` |
| Playwright MCP disabled or unreachable | `openeng: browser tools disabled: ...`; browser tools are `[]` |
| Pipeline has no checkpointer | `InMemorySaver()` fallback |
| Developer review exceeds 10 rounds | `RuntimeError("too many developer review rounds")`; not an `OpenEngError`, so traceback |

# Phase Atomicity

- Enrichment writes the artifact only after a successful agent reply; a failure writes nothing.
- Planning and coding load prerequisites before invoking the agent; a missing artifact fails before any model call.
- Coding writes `code-result.json` after the agent returns; partial file edits by the agent are not rolled back.

# Related

- [Entrypoint](/architecture/entrypoint.md)
- [Persistence](/architecture/persistence.md)
- [Testing](/architecture/testing.md)
