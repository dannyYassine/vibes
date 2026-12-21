---
type: Feature
title: Browser
description: BrowserService exposes a filtered Playwright MCP tool set to the coding phase and degrades to no tools when the sidecar is unavailable.
tags: [feature, browser, playwright, mcp, coding]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [browser]
---

# Purpose

Let the coding agent inspect the running app after edits. The browser is a verification tool, not a new phase: enrichment and planning stay read-only, and coding runs normally when the browser is disabled.

# Flow

1. `CodingPhaseService.run` enters `BrowserService.tools()`.
2. `BrowserService` checks `Settings.browser_enabled`.
3. `McpBrowserHelper.session()` opens a long-lived Playwright MCP session over streamable HTTP.
4. `load_mcp_tools(session)` returns LangChain tools.
5. `BrowserService` filters to the allowed browser surface.
6. `CodingPhaseService` appends the tools to `AgentDefinition.tools` alongside `ask_developer`.
7. `Agent.ainvoke` runs the coding graph with async MCP tools.

# Code

| Layer | Path |
|---|---|
| Service-helper | `modules/browser/services/browser_service.py` |
| Helper | `modules/browser/helpers/mcp_browser_helper.py` |
| Provider | `modules/providers/browser_provider.py` |
| Coding integration | `modules/coding/services/coding_phase_service.py` |
| Prompt | `modules/coding/prompts.py` |
| Tests | `modules/browser/tests/` |

# Configuration

| Setting | Default | Meaning |
|---|---|---|
| `OPENENG_BROWSER_ENABLED` | `false` | Enables browser tools |
| `OPENENG_MCP_URL` | `http://playwright:8931/mcp` | Playwright MCP streamable HTTP endpoint |
| `OPENENG_PREVIEW_URL` | empty | App URL the coding prompt tells the agent to verify |

Compose sets `OPENENG_BROWSER_ENABLED=true` and points at the `playwright` service.

# Allowed Tools

`browser_navigate`, `browser_snapshot`, `browser_click`, `browser_type`, `browser_press_key`, `browser_hover`, `browser_select_option`, `browser_wait_for`, `browser_take_screenshot`, `browser_console_messages`, `browser_network_requests`, `browser_network_request`, `browser_tabs`, `browser_close`.

Arbitrary JS (`browser_evaluate`, `browser_run_code_unsafe`), file upload, drag/drop, and install tools are filtered out.

# Failure Behavior

- Browser disabled: yields `[]`.
- MCP sidecar unreachable: prints `openeng: browser tools disabled: ...` and yields `[]`.
- Coding continues without browser tools; the phase never fails because of the browser.
- A browser tool call that fails inside the agent is handled by the agent loop and surfaces in the final summary.

# Extension Points

- Add or remove tools: `ALLOWED_TOOL_NAMES` in `BrowserService`.
- Change transport: `McpBrowserHelper` (`streamable_http`; legacy `/sse` is available on the sidecar).
- Add origin restrictions: wrap `browser_navigate` or add a policy check in `BrowserService`.
- Save screenshots: extend the coding prompt or add a tool wrapper that writes under `.openeng/browser/`.

# Tests

- [Browser tests](tests.md) — unit filtering/degradation and coding integration.

# Fulfills Requirements

- [Browser verification](/requirements/browser-verification.md)
- [Three-phase coding agent](/requirements/three-phase-agent.md)

# Related

- [Browser service](service.md)
- [Coding feature](/features/coding/feature.md)
- [Agent runtime](/architecture/agent-runtime.md)
- [Configuration](/architecture/configuration.md)
- [Deployment](/architecture/deployment.md)
