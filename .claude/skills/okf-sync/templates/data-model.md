---
type: Domain Entity
title: {Entity Name}
description: {one-line purpose}
tags: [domain, {entity-name}]
status: stable
generated: { by: okf-sync/v3, at: "{UTC timestamp}" }
modules: [{module-name}]
---

# Fields

| Field | Type | Default | Notes |
|---|---|---|---|
| `{field}` | `{type}` | `{default}` | {notes} |

# Domain File

`{path/to/model.py}`

# Persistence

- `to_database()` → {shape}
- `from_database(row)` → {behavior}

# Schema

| Column | Type | Constraints |
|---|---|---|
| `{column}` | `{type}` | `{constraints}` |

# Invariants

- {invariant}

# Used By

- [{Feature}](/{features}/{feature}/index.md)
