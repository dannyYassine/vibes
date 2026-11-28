---
type: Architecture
title: {Layer Name}
description: {one-line purpose}
tags: [architecture, {layer-name}]
status: stable
generated: { by: okf-sync/v3, at: "{UTC timestamp}" }
modules: [{module-name}]
---

# Location

{source dir or file path relative to project root}

# Responsibility

{the one thing this layer owns}

# Dependency Rule

{what this layer may import; what may import it}

# Sub-packages

- `{subpackage}/` — {purpose}
- `{file.py}` — {purpose}

# Contracts

- `{Class.method}({args}) -> {return}` — {behavior}

# Failure Modes

- {failure} → {behavior or error class}

# Invariants

- {invariant that is easy to break}

# Extension Points

- {where to add code safely}

# Related

- [{Concept}](/{section}/{concept}.md)
