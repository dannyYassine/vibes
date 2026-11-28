---
type: Reference
title: Prompts
description: Phase system prompts for enrichment, planning, and coding, including feedback blocks and output constraints.
tags: [reference, prompts, llm, phases]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [enrichment, planning, coding]
---

# Files

| Phase | Path | Builder |
|---|---|---|
| Enrichment | `modules/enrichment/prompts.py` | `enrichment_system_prompt(context, feedback="")` |
| Planning | `modules/planning/prompts.py` | `planner_system_prompt(brief, task, feedback="")` |
| Coding | `modules/coding/prompts.py` | `coder_system_prompt(brief, plan, feedback="")` |

# Enrichment

`ENRICHMENT_TEMPLATE` asks for a max-400-word technical brief covering:

- what the project is and its primary languages,
- entrypoints and how it is run,
- test command and layout,
- conventions from `AGENTS.md`, `CLAUDE.md`, `README`,
- anything that makes an edit unsafe (generated files, vendored code, migrations).

It instructs the model to use only the snapshot, say when something is unknown, and output prose with no preamble.

The snapshot is inserted between `<snapshot>` tags. Feedback, when present, is inserted after the snapshot as a developer review block.

# Planning

`PLANNING_TEMPLATE` embeds the brief and task in XML-like tags and requires:

- inspect the repository with read-only tools before planning,
- a numbered list of concrete steps, one file or decision per step,
- each step names the file path,
- no code blocks longer than 5 lines,
- no preamble or summary paragraph.

Feedback is appended as a developer review block asking for a corrected plan.

# Coding

`CODING_TEMPLATE` embeds the brief and plan and requires:

- follow the plan step by step and edit files with tools,
- match existing style and structure,
- do not create files unless a plan step requires it,
- do not run shell commands or touch files outside the workspace,
- call `ask_developer` when the brief and plan do not cover something; never invent a requirement,
- reply with a short file-by-file summary and anything undone.

Feedback is appended as a developer review block.

# Notes

- Prompts are plain strings; there is no prompt registry or versioning.
- Feedback is inserted verbatim; it is trusted developer input.
- The prompts do not include the full file tree for planning or coding; the agent uses its tools to inspect.

# Used By

- [Agent feature](/features/agent/feature.md)
- [Enrichment](/features/enrichment/feature.md)
- [Planning](/features/planning/feature.md)
- [Coding](/features/coding/feature.md)
