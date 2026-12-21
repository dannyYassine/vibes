---
type: Test Suite
title: Browser tests
description: Unit tests for browser enablement, tool filtering, and MCP degradation, plus a coding integration test that browser tools reach the agent.
tags: [tests, browser, unit, integration]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [browser]
---

# Location

`src/openeng/modules/browser/tests/`, `src/openeng/modules/coding/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `src/openeng/modules/browser/tests/test_browser_service.py::test_disabled_browser_yields_no_tools` | unit | Disabled browser yields `[]` | `FakeHelper` |
| `src/openeng/modules/browser/tests/test_browser_service.py::test_enabled_browser_filters_to_allowed_tools` | unit | Only allowed Playwright tools pass the filter | `FakeHelper`, `FakeTool` |
| `src/openeng/modules/browser/tests/test_browser_service.py::test_unavailable_browser_degrades_to_no_tools` | unit | MCP failure warns and yields `[]` | `FakeHelper` |
| `src/openeng/modules/coding/tests/test_apply_code_coding_use_case.py::test_browser_tools_are_passed_to_the_coding_agent` | integration | Browser tools are appended to `AgentDefinition.tools` | `FakeBrowser`, `FakeAgent` |

# Commands

```bash
uv run pytest src/openeng/modules/browser/tests src/openeng/modules/coding/tests
```

# Gaps

- No automated test against a real Playwright MCP sidecar; the real connection was verified manually with 25 tools, a 14-tool filtered surface, and a navigate + snapshot against `https://example.com`.
- No test for browser tool call failure inside the agent loop.
- No test for URL/origin restriction because no allowlist is implemented yet.
- No test for screenshot persistence.

# Related

- [Browser feature](feature.md)
- [Browser service](service.md)
- [Testing architecture](/architecture/testing.md)
