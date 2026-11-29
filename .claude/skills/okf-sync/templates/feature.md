---
type: Feature
title: {Feature Name}
description: {one-line feature purpose}
tags: [feature, {domain}]
status: stable
generated: { by: okf-sync/v3, at: "{UTC timestamp}" }
modules: [{feature-name}]
---

# Purpose

{what this feature lets a user or another module do}

# Flow

1. {step}
2. {step}

# Code

| Layer | Path |
|---|---|
| Command | `{path}` |
| Use case | `{path}` |
| Service | `{path}` |
| Model | `{path}` |

# Inputs and Outputs

- Input: {DTO or arguments}
- Output: {model or artifact}

# Failure Behavior

- {failure} → {error or degradation}

# Extension Points

- {where to add code safely}

# Tests

- [{Module} tests](tests.md) — {one-line coverage summary}

# Contents

- [Use Case](use-case.md)
- [Service](service.md)
- [Tests](tests.md)
- [{Model}](/{shared}/data-models/{model}.md)

# Fulfills Requirements

- [{Requirement}](/{requirements}/{requirement}.md)

# Related

- [{Concept}](/{section}/{concept}.md)
