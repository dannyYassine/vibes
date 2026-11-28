---
type: Reference
title: Developer interface
description: TerminalPromptHelper wraps stdin/stdout, ask_developer exposes it to the coding model, and the questions command lists persisted exchanges.
tags: [reference, developer, tool, terminal]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [developer, coding]
---

# Components

| Component | Path | Role |
|---|---|---|
| `TerminalPromptHelper` | `modules/developer/helpers/terminal_prompt_helper.py` | `is_interactive`, `read_line`, `print_line` |
| `DeveloperService` | `modules/developer/services/developer_service.py` | Record, ask, persist |
| `build_ask_developer_tool` | `modules/developer/tools/ask_developer.py` | LangChain tool for coding |
| `ListQuestionsDeveloperCommand` | `modules/developer/commands/list_questions_developer_command.py` | CLI reader |

# TerminalPromptHelper

- `is_interactive()` returns `sys.stdin.isatty() and sys.stdout.isatty()`.
- `read_line()` calls `input("> ")`.
- `print_line(text)` calls `print(text)`.

No policy, no persistence, no exception handling.

# ask_developer Tool

```python
@tool
def ask_developer(question: str, context: str = "") -> str:
    """Ask the developer when the plan or project brief does not cover something you need."""
    return service.ask(
        workspace=workspace,
        phase="coding",
        question=question,
        context=context,
    )
```

Built at the coding call site, not DI-registered. It closes over `DeveloperService` and the resolved workspace. The tool description tells the model to include what it found and the options it considered.

# Questions Command

`openeng questions <workspace>`:

1. Resolve the workspace.
2. Load `questions.json`.
3. Print `no questions recorded` or one block per question: `[phase] question` and `answer: <answer|(unanswered)>`.

It does not call the LLM and does not require an API key.

# Failure Behavior

- No TTY: `DeveloperUnavailableError` after the pending question is recorded.
- Repository write failure: propagates; the question may not be recorded.
- Blank answer: returned as `""`; the pipeline treats it as approval.

# Used By

- [Developer feature](/features/developer/feature.md)
- [Coding feature](/features/coding/feature.md)
- [Pipeline](/features/pipeline/feature.md)
