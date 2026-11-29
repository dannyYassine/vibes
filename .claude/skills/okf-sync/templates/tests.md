---
type: Test Suite
title: {Module Name} tests
description: {one-line coverage summary}
tags: [tests, {module-name}]
status: stable
generated: { by: okf-sync/v3, at: "{UTC timestamp}" }
modules: [{module-name}]
---

# Location

`src/{package}/modules/{module}/tests/`

# Coverage

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|
| `{test_file.py}` | unit / integration / functional / live | {behavior} | {fakes} |

# Commands

```bash
uv run pytest {path}
```

# Gaps

- {missing coverage or "none"}

# Related

- [{Feature}](feature.md)
- [Testing architecture](/architecture/testing.md)
