---
type: External Communication
title: {Communication Name}
description: {one-line purpose}
tags: [external-comm, {event|email|webhook|notification}]
status: stable
generated: { by: okf-sync/v3, at: "{UTC timestamp}" }
modules: [{module-name}]
---

# Direction

{inbound | outbound | bidirectional}

# Trigger / Source

{what initiates this: event, webhook, cron, or user action}

# Schema / Payload

| Field | Type | Description |
|---|---|---|
| `{field}` | `{type}` | {description} |

# Handlers / Consumers

- `{handler}` — {what it does}

# Error / Retry

{retry policy, DLQ, fallback behavior}

# Related

- [{Use Case}](../use-case.md)
- [{Job}](../job.md)
