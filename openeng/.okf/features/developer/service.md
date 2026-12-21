---
type: Reference
title: DeveloperService
description: Service-helper that owns question recording, TTY policy, rendering, and answer persistence for all developer communication.
tags: [reference, developer, service, policy]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [developer]
---

# Source

`src/openeng/modules/developer/services/developer_service.py`

# Constructor

```python
DeveloperService(helper: TerminalPromptHelper, repository: WorkspaceRepository)
```

# Methods

| Method | Behavior |
|---|---|
| `ask(workspace, phase, question, context="", options=None) -> str` | Records, prompts, persists, returns the stripped answer |
| `_render(record)` | Prints phase, context, question, options, and prompt |

# Policy Details

- The question is persisted before the TTY check, so a non-interactive failure still leaves an audit record.
- `is_interactive()` requires both stdin and stdout to be TTYs.
- The answer is stored via `answer_question`, which rewrites the whole `questions.json` atomically.
- The service does not interpret blank answers; callers do.
- The service does not catch repository errors; a failed append aborts the ask.

# Used By

- `PipelineService._ask` for review gates, through `asyncio.to_thread` so `input()` does not block the event loop.
- `build_ask_developer_tool` for coding questions; sync tools run through the tool executor.
- `ListQuestionsDeveloperCommand` reads the same repository.

# Related

- [Developer feature](/features/developer/feature.md)
- [Developer interface](/shared/references/developer-interface.md)
- [Question model](/shared/data-models/question.md)
