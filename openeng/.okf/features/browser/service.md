---
type: Reference
title: BrowserService
description: Service-helper that owns browser enablement, allowed Playwright MCP tools, long-lived session lifecycle, and degradation.
tags: [reference, browser, playwright, mcp, service]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [browser]
---

# Source

`src/openeng/modules/browser/services/browser_service.py`

# Constructor

```python
BrowserService(helper: McpBrowserHelper, settings: Settings)
```

# Methods

## `tools() -> AsyncIterator[list[BaseTool]]`

Async context manager:

1. If `settings.browser_enabled` is false, yield `[]` and return.
2. Open `McpBrowserHelper.session()` through an `AsyncExitStack`.
3. On setup failure, print `openeng: browser tools disabled: ...` and yield `[]`.
4. Filter loaded tools to `ALLOWED_TOOL_NAMES`.
5. Yield the filtered list; close the MCP session in `finally`.

The `AsyncExitStack` matters: setup errors degrade, but exceptions raised by the coding agent propagate instead of being mistaken for browser failures.

# Policy Details

- One long-lived MCP session per coding run keeps navigation and browser state across tool calls.
- `streamable_http` is the transport; Playwright MCP exposes `/mcp` and legacy `/sse`.
- Tool filtering is the security boundary. `browser_evaluate`, `browser_run_code_unsafe`, file upload, and install tools are not exposed.
- Browser tools are only added to the coding definition; enrichment and planning never see them.
- No URL allowlist yet; the prompt points at `OPENENG_PREVIEW_URL`, but the tool can navigate elsewhere.

# Failure Behavior

| Failure | Result |
|---|---|
| Disabled | `[]` |
| MCP connection/setup failure | Warning, `[]` |
| Tool call failure | Agent loop handles it |
| Coding agent raises | Propagates; session closes |

# Used By

- [Browser feature](/features/browser/feature.md)
- [Coding phase](/features/coding/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)

# Related

- [Browser tests](/features/browser/tests.md)
- [Configuration](/architecture/configuration.md)
- [Deployment](/architecture/deployment.md)
