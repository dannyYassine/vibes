---
type: Test Suite
title: Developer tests
description: Unit tests for DeveloperService plus indirect pipeline coverage for question persistence.
tags: [tests, developer, unit, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [developer]
---

# Location

`src/openeng/modules/developer/tests/`, `src/openeng/modules/pipeline/tests/`, `src/openeng/testing/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/developer/tests/test_developer_service.py::test_records_question_and_persists_answer` | unit | Records before asking, renders context and options, persists `status="answered"` | `ScriptedPromptHelper`, real `FileWorkspaceRepository` |
| `src/openeng/modules/developer/tests/test_developer_service.py::test_non_interactive_records_pending_and_raises` | unit | No TTY raises `DeveloperUnavailableError` and leaves the question pending | `ScriptedPromptHelper`, real `FileWorkspaceRepository` |
| `src/openeng/modules/pipeline/tests/test_run_pipeline_use_case.py::test_questions_are_persisted_and_answerable` | integration | `DeveloperService.ask` records a question, returns the scripted answer, and persists `status="answered"` | `ScriptedPromptHelper` |
| `src/openeng/testing/scripted_prompt.py` | test helper | Stands in for terminal I/O and records printed lines | none |
| `src/openeng/testing/container.py` | test wiring | Binds `TerminalPromptHelper` to the scripted helper | none |

# Commands

```bash
uv run pytest src/openeng/modules/developer/tests
uv run pytest src/openeng/modules/pipeline/tests -k questions
```

# Gaps

- No CLI test for `openeng questions`.
- No test for a repository failure during `append_question` or `answer_question`.
- No test for a blank answer being stored as `""`.

# Related

- [Developer feature](feature.md)
- [Developer service](service.md)
- [Developer interface](/shared/references/developer-interface.md)
- [Question model](/shared/data-models/question.md)
- [Testing architecture](/architecture/testing.md)
