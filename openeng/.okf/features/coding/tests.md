---
type: Test Suite
title: Coding tests
description: Integration tests that prove plan execution, touched-file parsing, writable agent mode, and missing-plan guidance.
tags: [tests, coding, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [coding]
---

# Location

`src/openeng/modules/coding/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/coding/tests/test_apply_code_coding_use_case.py` | integration | Summary and touched files are recorded, `code-result.json` is written, the coding agent is writable, missing plan points at `openeng plan` | `FakeAgent` |
| `src/openeng/modules/coding/tests/test_apply_code_coding_use_case.py::test_browser_tools_are_passed_to_the_coding_agent` | integration | Filtered browser tools are appended to the coding definition | `FakeBrowser`, `FakeAgent` |

# Commands

```bash
uv run pytest src/openeng/modules/coding/tests
```

# Gaps

- No test that the `ask_developer` tool is passed to the coding agent or that a tool answer reaches the model.
- No test that a browser tool call succeeds against a real MCP sidecar.
- No test for `DeveloperUnavailableError` during coding.
- No test for `PATH_PATTERN` edge cases: duplicate paths, absolute paths, paths with unusual extensions.

# Related

- [Coding feature](feature.md)
- [Coding use case](use-case.md)
- [CodeResult model](/shared/data-models/code-result.md)
- [Developer interface](/shared/references/developer-interface.md)
- [Testing architecture](/architecture/testing.md)
