---
type: Feature
title: Coding
description: Loads the brief and plan, runs a writable async agent with ask_developer and optional Playwright MCP tools, and records a summary plus touched files.
tags: [feature, coding, phase, tools, browser, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [coding, browser]
---

# Purpose

Execute the approved plan by editing files in the workspace. This is the only phase with write permission, the only phase with custom tools, and the only phase that can inspect the running app in a browser.

# Flow

1. Resolve the workspace and load `enrichment.json` and `plan.json`; either missing raises `ArtifactMissingError`.
2. Build the writable `coding` agent definition with `ask_developer` plus optional filtered Playwright MCP tools from `BrowserService`.
3. Await the agent with `"Execute the plan above. Start with step 1."`.
4. Parse file paths from the final summary with `PATH_PATTERN`.
5. Save `CodeResult(workspace, summary, touched_files)` to `.openeng/code-result.json`.

The agent call is wrapped in `async with RunService.record("coding", workspace)`.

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

`DeepAgentHelper.create` passes `read_only=False`, so writes are allowed on `/**` inside `FilesystemBackend(root_dir=workspace, virtual_mode=True)`. There is no shell or git tool. Browser tools are filtered Playwright MCP tools; they can navigate and inspect pages but not run arbitrary JS.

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
- If `OPENENG_PREVIEW_URL` is set, open it after edits and verify with `browser_snapshot`, console, and network; screenshots are secondary.
- Reply with a short file-by-file summary and anything undone.

# Failure Behavior

- Missing enrichment or plan: `ArtifactMissingError` with the command hint.
- Agent failure: `AgentRunError`; no `code-result.json`.
- Developer unavailable: `DeveloperUnavailableError`; the question remains in `questions.json`.
- Browser MCP unavailable: warning; coding continues without browser tools.
- Partial edits are not rolled back if the agent fails mid-run.

# Extension Points

- Add a tool: pass it through `AgentFactory.coder_agent(tools=...)`.
- Add browser tools: `BrowserService` and `McpBrowserHelper`.
- Add a code review gate: add a `review_code` node in `PipelineGraph`.
- Improve touched-file detection: replace `PATH_PATTERN` with a filesystem diff.
- Add shell/test execution: requires a new tool and an explicit safety gate; not in v1.

# Tests

- [Coding tests](tests.md) — integration coverage for writable execution, touched-file parsing, and browser tool injection.

# Contents

- [Use case](use-case.md)
- [Browser feature](/features/browser/feature.md)
- [CodeResult model](/shared/data-models/code-result.md)
- [Developer interface](/shared/references/developer-interface.md)
- [Prompts](/shared/references/prompts.md)

# Fulfills Requirements

- [Three-phase coding agent](/requirements/three-phase-agent.md)
- [Browser verification](/requirements/browser-verification.md)
- [Developer in the loop](/requirements/developer-in-the-loop.md)

# Related

- [Planning feature](/features/planning/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [Security](/architecture/security.md)
