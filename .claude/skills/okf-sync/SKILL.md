# Skill: okf-sync (agent-first, OKF v0.3)

Generate and maintain a `.okf/` knowledge bundle that agents write and agents read. The bundle is a compiled artifact of the codebase, not a human handbook and not a second source of truth. Reading is handled by the `okf-first` skill; this skill writes and refreshes.

## Trigger

Invoke when:

- the user says "update okf", "sync .okf", "refresh docs", "okf sync", "generate .okf";
- a code change lands and the user confirms "Update .okf docs?";
- a new module, phase, tool, repository, or provider is added;
- a test file is added or moved; module-level tests live under `src/openeng/modules/<module>/tests/`;
- a command, env var, artifact schema, or Docker service changes.

## Agent-Authored Corpus Policy

1. **Agents write it; agents read it.** Do not hand-edit concepts as a one-off. Patch them from source.
2. **Every concept is provenance-stamped.** `generated: { by: okf-sync/v3, at: "<UTC>" }`. Bump `at` on every meaningful change.
3. **Never claim human review.** Omit `verified` unless a human actually reviewed the concept. Only a `human:<id>` verifier reaches the human-reviewed tier.
4. **`status: stable` is the default.** Use `draft` for incomplete knowledge and `deprecated` + `superseded_by` when code is removed.
5. **Source wins.** If prose and `src/` disagree, fix the prose. `PLAN.md` is historical and may lag; do not treat it as current.
6. **Optimize for retrieval.** Lead with facts: paths, symbols, signatures, invariants, failure modes, extension points. Avoid tutorials and line-by-line narration.
7. **No secrets.** Never copy API keys, `.env` values, tokens, or content the scanner intentionally skips.

## Source of Truth

| Knowledge | Authoritative source |
|---|---|
| Runtime behavior | `src/` |
| CLI surface | `main.py`, `modules/*/commands/` |
| Wiring | `modules/providers/`, `container.py` |
| Environment | `config.py`, `.env.example`, `docker-compose.yml` |
| Tests | `src/openeng/modules/*/tests/`, `src/openeng/testing/`, `pyproject.toml` markers |
| Browser | `src/openeng/modules/browser/`, `docker-compose.yml`, Playwright MCP |
| Historical intent | `PLAN.md` (secondary) |
| Operator instructions | `README.md` |

## Bundle Layout

```
<project>/.okf/
  index.md                     # Bundle metadata (okf_version) + top-level map
  log.md                       # Reverse-chronological update log
  overview.md                  # System overview
  maintenance.md               # Agent-only generation contract
  architecture/                # Cross-cutting runtime and operations
    index.md
    <concept>.md
  requirements/                # User-facing needs
    index.md
    <requirement>.md
  features/                    # One feature per module
    index.md                   # Plain listing, no frontmatter
    <module>/
      index.md                 # Plain listing, no frontmatter
      feature.md               # The feature concept
      use-case.md
      service.md
      tests.md                 # Module-level test suite
  shared/
    data-models/
      index.md
      <model>.md
    references/
      index.md
      <reference>.md
```

Reserved filenames at any level: `index.md`, `log.md`. Subdirectory `index.md` has no frontmatter. The bundle-root `index.md` MAY have frontmatter and SHOULD declare `okf_version: "0.3"`.

## Detection Map

### openeng

| Source path | `.okf/` target | Scope |
|---|---|---|
| `src/openeng/main.py` | `architecture/entrypoint.md` | Project |
| `src/openeng/config.py`, `.env.example` | `architecture/configuration.md` | Project |
| `src/openeng/container.py`, `modules/providers/**` | `architecture/dependency-injection.md`, `features/providers/feature.md` | Project |
| `src/openeng/errors.py` | `architecture/error-handling.md` | Project |
| `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `uv.lock` | `architecture/deployment.md` | Project |
| `src/openeng/modules/agent/**` | `features/agent/`, `shared/references/deep-agent-helper.md`, `shared/data-models/agent-definition.md` | Feature + shared |
| `src/openeng/modules/browser/**` | `features/browser/`, `architecture/agent-runtime.md`, `architecture/security.md` | Feature + architecture |
| `src/openeng/modules/enrichment/**` | `features/enrichment/`, `shared/data-models/enrichment.md` | Feature + shared |
| `src/openeng/modules/planning/**` | `features/planning/`, `shared/data-models/plan.md` | Feature + shared |
| `src/openeng/modules/coding/**` | `features/coding/`, `shared/data-models/code-result.md` | Feature + shared |
| `src/openeng/modules/pipeline/**` | `features/pipeline/`, `architecture/pipeline-graph.md`, `shared/data-models/pipeline-state.md` | Feature + architecture |
| `src/openeng/modules/developer/**` | `features/developer/`, `shared/references/developer-interface.md`, `shared/data-models/question.md` | Feature + shared |
| `src/openeng/modules/workspace/**` | `features/workspace/`, `shared/references/file-workspace-repository.md`, `shared/references/workspace-files-helper.md`, `shared/data-models/workspace-scan.md` | Feature + shared |
| `src/openeng/modules/checkpoint/**` | `features/checkpoint/`, `shared/references/infrastructure-helpers.md` | Feature + shared |
| `src/openeng/modules/runs/**` | `features/runs/`, `shared/references/infrastructure-helpers.md`, `shared/data-models/run.md` | Feature + shared |
| `src/openeng/modules/<module>/tests/**` | `features/<module>/tests.md` + `architecture/testing.md` | Feature + project |
| `src/openeng/testing/**` | `architecture/testing.md` + `features/providers/tests.md` | Project |
| `README.md` | `overview.md`, `architecture/deployment.md` | Project |
| `PLAN.md` | `maintenance.md` known-drift note only | Secondary |

### Generic module pattern

| Source path pattern | `.okf/` target | Scope |
|---|---|---|
| `<app>/modules/<feature>/usecases/*.py` | `features/<feature>/use-case.md` | Feature |
| `<app>/modules/<feature>/commands/*.py` | `features/<feature>/feature.md` or `architecture/entrypoint.md` | Mixed |
| `<app>/modules/<feature>/services/*.py` | `features/<feature>/service.md` or `shared/references/<service>.md` | Feature/shared |
| `<app>/modules/<feature>/repositories/*.py` | `shared/references/<impl>.md` | Shared |
| `<app>/modules/<feature>/models/*.py` | `shared/data-models/<entity>.md` | Shared |
| `<app>/modules/<feature>/dtos/*.py` | `features/<feature>/use-case.md` | Feature |
| `<app>/modules/<feature>/helpers/*.py` | `shared/references/<helper>.md` | Shared |
| `<app>/modules/<feature>/prompts.py` | `shared/references/prompts.md` or feature index | Shared |
| `<app>/modules/providers/*.py` | `features/providers/feature.md`, `architecture/dependency-injection.md` | Project |
| `<app>/modules/<module>/tests/**` | `features/<module>/tests.md` | Feature |
| `<app>/testing/**` | `architecture/testing.md` | Project |

## Feature ↔ Module Derivation

- `modules/` is the source of truth. Every feature documents exactly one module.
- Feature name = module directory name, verbatim.
- Do not create a feature for a module that does not exist.
- Creating a module creates its feature; renaming renames it; deleting deprecates it with `superseded_by` when a replacement exists.
- `modules` frontmatter on feature docs MUST equal the feature name.

## Workflow

### 1. Detect changes

```bash
git diff HEAD --name-only
```

Include untracked files under the project root. Exclude `.venv`, caches, and generated artifacts.

### 2. Map to targets

Match each path against the Detection Map. For unmatched files, run the Novel Pattern Protocol:

1. Read the file.
2. Classify: use case, command, service, helper, repository, model, prompt, graph, config, test.
3. Decide feature membership from sibling modules.
4. Create the feature only if a module exists.
5. Add a row to this Detection Map.

### 3. Read the existing concept

Preserve frontmatter keys, update `generated.at`, and merge body content. Do not drop unknown keys.

### 4. Read the source

Collect signatures, constructor dependencies, public methods, side effects, failure modes, persistence format, and extension points. Do not guess.

### 5. Write the concept

Use the per-type rules below. Link to siblings relatively and to other sections with a leading `/`.

### 6. Update indexes and log

- New child → add it to the nearest `index.md` with the child's `description`.
- New feature → add it to `features/index.md`.
- Every sync → append a dated entry to `log.md`.

### 7. Validate

Run the checklist at the end. Fix every broken link and every missing `type` or `modules`.

## Frontmatter Contract

```yaml
---
type: Architecture | Feature | Use Case | Reference | Domain Entity | Requirement | Playbook | Test Suite
title: Short display name
description: One sentence an index can show
tags: [lowercase, hyphenated]
status: stable              # draft | stable | deprecated
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [module-name]      # required on code-narrating concepts
---
```

Rules:

- `type` is required and non-empty.
- `generated.by` and `generated.at` are required in this bundle.
- `verified` is optional and only for real human or process checks.
- `superseded_by` is a bundle-relative path and only with `status: deprecated`.
- `modules` names directories under `modules/`, not import paths.
- Unknown extension keys are allowed; keep them on rewrite.

## Per-Type Rules

### Architecture

```markdown
# Location
# Responsibility
# Flow
# Contracts
# Failure Modes
# Invariants
# Extension Points
# Related
```

Cover entrypoint, layers, DI, agent runtime, pipeline graph, persistence, configuration, deployment, testing, security, and errors. Name exact files and symbols.

### Use Case

```markdown
# Input        (DTO class and fields)
# Flow         (numbered execute path)
# Output       (return type and artifact)
# Errors       (error class -> cause)
# Data Models  (links)
# See Also     (links)
```

### Reference

```markdown
# Source
# Constructor / Signature
# Details
# Failure Behavior
# Used By
# Related
```

Use for helpers, repositories, SDK wrappers, prompts, foundation classes, and service-helper contracts.

### Domain Entity

```markdown
# Fields       (table: field, type, default, notes)
# Domain File
# Persistence  (to_database / from_database, JSON shape)
# Invariants
# Used By
```

Include a `# Schema` heading when the entity maps to a table or JSON artifact.

### Feature concept (`features/<module>/feature.md`)

```markdown
# Purpose
# Flow
# Code         (layer -> path table)
# Inputs and Outputs
# Failure Behavior
# Extension Points
# Tests      (link to tests.md; one-line coverage summary)
# Contents     (links to use case, service, tests, models, references)
# Fulfills Requirements
# Related
```

### Test Suite (`features/<module>/tests.md`)

```markdown
# Location
# Coverage
| Test file | Layer | What it proves | Fakes |
# Commands
# Gaps
# Related
```

Every feature with tests gets one suite concept. A test file belongs to exactly one module suite; cross-cutting harness tests (`conftest.py`, fakes, markers) live in `architecture/testing.md`. Name the actual test functions when the detail matters. Record missing coverage honestly under `# Gaps`.

### Feature directory index (`features/<module>/index.md`)

Plain listing, no frontmatter:

```markdown
# <Module>

* [<Module> feature](feature.md) - {description}
* [Use case](use-case.md) - {description}
* [Service](service.md) - {description}
* [Tests](tests.md) - {description}
```

### Requirement

```markdown
# Description
# Acceptance Criteria
# Priority
# Stakeholder
# Features
```

Requirements are user-facing. Do not describe implementation details unless they are acceptance criteria.

### Playbook

```markdown
# Purpose
# Trigger
# Steps
# Validation
# Known Drift
```

Use for maintenance contracts and operational procedures.

## Link Conventions

- Sibling: `[Use case](use-case.md)`.
- Cross-section: `[Pipeline graph](/architecture/pipeline-graph.md)`.
- Code paths in prose: backticks, not links.
- Broken links are tolerated by OKF but should be fixed in this bundle.
- Link text should name the target concept, not "here".

## Blast Radius

| Change | Update | Cascade |
|---|---|---|
| Phase service or prompt | `features/<phase>/` | `shared/references/prompts.md`, `architecture/agent-runtime.md` |
| Data model or artifact schema | `shared/data-models/<model>.md` | Feature docs that use it, `architecture/persistence.md` |
| Helper or repository | `shared/references/<impl>.md` | Feature docs that use it |
| Provider or wiring | `features/providers/feature.md` | `architecture/dependency-injection.md`, `architecture/entrypoint.md` |
| CLI command | `architecture/entrypoint.md` | Feature index, `README.md` |
| Env var or default | `architecture/configuration.md` | `architecture/deployment.md`, feature docs |
| Docker or Compose | `architecture/deployment.md` | `architecture/configuration.md` |
| Test layout, marker, or module suite | `architecture/testing.md` + `features/<module>/tests.md` | `maintenance.md` known drift |
| New module | `features/<module>/` + `features/index.md` | `overview.md`, `requirements/index.md` |
| Deleted module | `status: deprecated` + `superseded_by` | `features/index.md`, `log.md` |

## Validation

1. Bundle-root `index.md` frontmatter parses and declares `okf_version: "0.3"`.
2. Every non-reserved `.md` has parseable YAML frontmatter with non-empty `type`.
3. Every subdirectory `index.md` and `log.md` has no frontmatter.
4. Every concept has `generated.by` and `generated.at`.
5. No `verified` entry unless a real human or process verified it.
6. Every code-narrating concept has non-empty `modules`.
7. Every link resolves to an existing file in the bundle.
8. Every feature mirrors a real module; no orphan feature directories.
9. Every feature with tests has `features/<module>/tests.md`, and every test file is listed in exactly one suite or in `architecture/testing.md`.
10. `log.md` has a dated entry for this sync.
11. No deleted code has a live concept; deprecate it instead.

## Spec

Current OKF v0.3 spec: https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md

Legacy Google Cloud spec (deprecated; points to the current spec): https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md
