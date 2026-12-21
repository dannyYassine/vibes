---
type: Requirement
title: Browser verification
description: The coding agent can inspect the running app after edits through Playwright MCP, with text-first snapshots and graceful degradation.
tags: [requirement, browser, verification, playwright]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
---

# Description

When a task changes a web UI, the coding agent should verify the result in a browser instead of relying only on source inspection. The browser is a coding-phase tool, not a separate phase.

# Acceptance Criteria

1. `OPENENG_BROWSER_ENABLED` enables browser tools for coding only.
2. The agent receives a filtered Playwright MCP tool set: navigate, snapshot, click, type, keyboard, hover, select, wait, screenshot, console, network, tabs, close.
3. Arbitrary JS, file upload, drag/drop, and install tools are not exposed.
4. A long-lived MCP session preserves browser state across tool calls in one coding run.
5. `OPENENG_PREVIEW_URL` is injected into the coding prompt as the app to verify.
6. The prompt tells the agent to use `browser_snapshot`, console, and network as primary signals; screenshots are secondary.
7. If the MCP sidecar is disabled or unreachable, coding continues without browser tools and prints a warning.
8. A browser failure never fails the coding phase by itself.

# Priority

High.

# Stakeholder

The developer reviewing UI changes.

# Features

- [Browser](/features/browser/feature.md)
- [Coding](/features/coding/feature.md)

# Related

- [Configuration](/architecture/configuration.md)
- [Deployment](/architecture/deployment.md)
- [Security](/architecture/security.md)
