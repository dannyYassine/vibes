---
type: Feature
title: Coding
description: Loads the brief and plan, runs a writable agent with the ask_developer tool, and records a summary plus touched files in code-result.json.
tags: [feature, coding, phase, tools]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [coding]
---

# Purpose

Execute the approved plan by editing files in the workspace. This is the only phase with write permission and the only phase with a custom tool.

# Flow

1. Resolve the workspace and load `enrichment.json` and `plan.json`; either missing raises `ArtifactMissingError`.
2. Build the writable `coding` agent definition with `tools=[build_ask_developer_tool(developer_service, workspace)]`.
3. Invoke the agent with `"Execute the plan above. Start with step 1."`.
4. Parse file paths from the final summary with `PATH_PATTERN`.
5. Save `CodeResult(workspace, summary, touched_files)` to `.openeng/code-result.json`.

The agent call is wrapped in `RunService.record("coding", workspace)`.

# Code

| Layer | Path |
|---|---|
| Command | `modules/coding/commands/apply_code_coding_command.py` |
| DTO | `modules/coding/dtos/apply_code_coding_dto.py` |
| Use case | `modules/coding/usecases/apply_code_coding_use_case.py` |
| Phase service | `modules/coding/services/coding_phase_service.py` |
| Prompt | `modules/coding/prompts.py` |
| Model | `modules/coding/models/code_result.py` |

# Write Scope

`DeepAgentHelper.create` passes `read_only=False`, so writes are allowed on `/**` inside `FilesystemBackend(root_dir=workspace, virtual_mode=True)`. There is no shell, git, or network tool.

# ask_developer

`build_ask_developer_tool` closes over `DeveloperService` and the workspace. The tool signature is `ask_developer(question: str, context: str = "") -> str`; it calls `service.ask(workspace, phase="coding", question, context)`. See [Developer interface](/shared/references/developer-interface.md).

# Touched Files

`PATH_PATTERN = r"([\w./-]+\.\w{1,8})\b"` matches path-like tokens in the summary. Results are deduplicated in first-seen order. This is a best-effort parse of the model's prose, not a filesystem diff.

# Prompt Rules

- Follow the plan step by step.
- Match existing style and structure.
- Do not create files unless a plan step requires it.
- Do not run shell commands or touch files outside the workspace.
- If the brief and plan do not cover something, call `ask_developer`; never invent a requirement.
- Reply with a short file-by-file summary and anything undone.

# Failure Behavior

- Missing enrichment or plan: `ArtifactMissingError` with the command hint.
- Agent failure: `AgentRunError`; no `code-result.json`.
- Developer unavailable: `DeveloperUnavailableError`; the question remains in `questions.json`.
- Partial edits are not rolled back if the agent fails mid-run.

# Extension Points

- Add a tool: pass it through `AgentFactory.coder_agent(tools=...)`.
- Add a code review gate: add a `review_code` node in `PipelineGraph`.
- Improve touched-file detection: replace `PATH_PATTERN` with a filesystem diff.
- Add shell/test execution: requires a new tool and an explicit safety gate; not in v1.

# Tests

- [Coding tests](tests.md) — integration coverage for writable execution and touched-file parsing.

# Contents

- [Use case](use-case.md)
- [CodeResult model](/shared/data-models/code-result.md)
- [Developer interface](/shared/references/developer-interface.md)
- [Prompts](/shared/references/prompts.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)
- [Developer in the loop](/requirements/developer-in-the-loop.md)

# Related

- [Planning feature](/features/planning/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [Security](/architecture/security.md)
