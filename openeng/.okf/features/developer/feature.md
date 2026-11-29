---
type: Feature
title: Developer
description: DeveloperService records questions before asking, prompts through the terminal, persists answers, and backs the ask_developer coding tool and the questions command.
tags: [feature, developer, human-in-the-loop, terminal]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [developer]
---

# Purpose

Own the communication policy with the human developer. The service records every question before it is asked, refuses to guess when no terminal exists, and persists the answer so the exchange is auditable.

# Flow

`DeveloperService.ask(workspace, phase, question, context="", options=None)`:

1. Create a `Question` with a 12-character UUID hex ID and `status="pending"`.
2. Append it to `.openeng/questions.json` **before** prompting.
3. If `TerminalPromptHelper.is_interactive()` is false, raise `DeveloperUnavailableError(question_id)`.
4. Print phase, context, question, options, and an answer prompt.
5. Read one line, strip it, mark the question answered, and persist.
6. Return the answer.

A blank answer is stored as `""`. The pipeline interprets blank as approval; the coding tool passes it back to the model as an empty answer.

# Code

| Layer | Path |
|---|---|
| Service | `modules/developer/services/developer_service.py` |
| Helper | `modules/developer/helpers/terminal_prompt_helper.py` |
| Model | `modules/developer/models/question.py` |
| Tool | `modules/developer/tools/ask_developer.py` |
| Command | `modules/developer/commands/list_questions_developer_command.py` |

# Question Lifecycle

`pending` → `answered`. There is no dismissed or timed-out state. An unanswered question stays pending and is visible through `openeng questions`.

# Commands

`openeng questions <workspace>` resolves the workspace, loads all questions, and prints `[phase] question` plus the answer or `(unanswered)`. It makes no LLM call.

# Non-Interactive Behavior

Both stdin and stdout must be TTYs. In CI or piped runs, a review or coding question raises `DeveloperUnavailableError`; the question remains recorded with `status="pending"`. The error message includes the question ID and the artifact path.

# Extension Points

- Add a transport (Slack, HTTP): add a second helper and a service policy branch; do not put transport logic in `DeveloperService`.
- Add options to the coding tool: extend `build_ask_developer_tool`.
- Change rendering: `_render` in `DeveloperService`.
- Change persistence: `WorkspaceRepository.append_question` / `answer_question`.

# Tests

- [Developer tests](tests.md) — unit coverage for `DeveloperService` plus indirect pipeline coverage.

# Contents

- [Developer service](service.md)
- [Developer interface reference](/shared/references/developer-interface.md)
- [Question model](/shared/data-models/question.md)

# Fulfills Requirements

- [Developer in the loop](/requirements/developer-in-the-loop.md)
- [Operational constraints](/requirements/operational-constraints.md)

# Related

- [Pipeline](/features/pipeline/feature.md)
- [Coding](/features/coding/feature.md)
