# OKF Format Specification (v0.3, agent-first)

Reference (current OKF v0.3): https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md

Legacy Google Cloud reference (deprecated; points to the current spec): https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md

## Bundle Structure

```
<project>/.okf/
  index.md              # Bundle root. MAY carry okf_version, title, description, license.
  log.md                # Update history. No frontmatter. Reverse-chronological.
  <section>/
    index.md            # Directory listing. NO frontmatter.
    <concept>.md        # Leaf concept. MUST have YAML frontmatter with non-empty type.
  features/
    index.md            # Plain listing. NO frontmatter.
    <module>/
      index.md          # Plain listing. NO frontmatter.
      feature.md        # Feature concept. Frontmatter required.
      tests.md          # Module-level test suite. Frontmatter required.
  shared/
    data-models/
    references/
```

Reserved filenames at any level: `index.md`, `log.md`. They are never concepts.

## Frontmatter — Required

| Field | Where | Type | Notes |
|---|---|---|---|
| `okf_version` | Bundle-root `index.md` | string | `"0.3"` |
| `type` | Every concept | string | Non-empty. Not registered centrally. |

## Frontmatter — Agent-First Contract

| Field | Type | Rule |
|---|---|---|
| `title` | string | Short display name. |
| `description` | string | One sentence; used by indexes and retrieval. |
| `tags` | list | Lowercase, hyphenated. |
| `status` | `draft \| stable \| deprecated` | Default `stable`. Unknown values are not stable. |
| `generated` | `{ by, at }` | Required in this bundle. `by` is an actor; `at` is RFC 3339 UTC. |
| `verified` | `[{ by, at }]` | Optional. Only for real human or process checks. |
| `superseded_by` | path | Only with `status: deprecated`. |
| `modules` | list | Module directory names under `modules/`. Required on code-narrating concepts. |
| `sources` | list | Optional provenance; `resource` is required per entry. |
| `stale_after` | timestamp | Optional absolute instant. |

### Actor Convention

| Form | Example | Meaning |
|---|---|---|
| `<producer>/<version>` | `okf-sync/v3` | Agent or tool |
| `human:<id>` | `human:ahormati` | Person; the only human-reviewed tier |
| `team:<id>` | `team:platform` | Group; non-human for trust |
| `process:<id>` | `process:nightly` | Automated process |

## Trust Rules

- No `verified` → unverified.
- `verified` by non-`human:` actors → machine-confirmed.
- `verified` by `human:<id>` → human-reviewed.
- A verification event is current only when `at >= generated.at`.
- Do not add `verified` just to make a concept look trustworthy.

## Body Rules

- CommonMark plus GFM tables and `[^label]` footnotes.
- Prefer structure: headings, tables, fenced code, short lists.
- No required sections. Conventional headings: `# Schema`, `# Examples`, `# Computation`.
- Agent-first content: paths, symbols, signatures, contracts, failure modes, invariants, extension points.
- Do not copy large code blocks; link to the source path and name the symbols.
- Do not restate docstrings or narrate line by line.

## Link Conventions

- Sibling: `[Use case](use-case.md)`.
- Cross-section: `[Pipeline graph](/architecture/pipeline-graph.md)`.
- Bundle-relative links start with `/`; relative links resolve from the file's directory.
- Broken links are tolerated by OKF but should be fixed here.
- Code paths in prose use backticks, not links.

## Index Files

Subdirectory `index.md` has no frontmatter:

```markdown
# Section Title

* [Concept](concept.md) - description from the concept's frontmatter
* [Subdirectory](subdir/) - short description
```

Bundle-root `index.md` MAY have frontmatter:

```yaml
---
okf_version: "0.3"
title: openeng
description: Agent-maintained knowledge bundle for openeng.
---
```

## Log Files

No frontmatter. Newest date first:

```markdown
# Update Log

## 2026-11-27

* **Creation**: Established the bundle.
* **Update**: Documented the pipeline graph.
```

Date headings MUST be `YYYY-MM-DD`.

## Module Test Suites

Every module with tests has `features/<module>/tests.md` (`type: Test Suite`). Tests live next to the module at `src/openeng/modules/<module>/tests/`; there is no project-level `tests/` directory. The suite lists:

| Test file | Layer | What it proves | Fakes |
|---|---|---|---|

Cross-cutting harness files (`conftest.py`, fakes, markers) stay in `architecture/testing.md`. Each test file belongs to exactly one module suite. Record missing coverage under `# Gaps`.

## Persistence Shapes

| Model | Artifact | Key fields |
|---|---|---|
| `Enrichment` | `.openeng/enrichment.json` | workspace, languages, manifests, brief, tree |
| `Plan` | `.openeng/plan.json` | workspace, task, markdown, steps |
| `CodeResult` | `.openeng/code-result.json` | workspace, summary, touched_files |
| `Question` | `.openeng/questions.json` | id, phase, question, context, options, answer, status, asked_at |
| `Run` | Postgres `runs` | phase, workspace, status, summary, started_at, finished_at |

## Validation Checklist

1. Root index frontmatter parses; `okf_version` is `"0.3"`.
2. Every non-reserved `.md` has frontmatter with non-empty `type`.
3. Every subdirectory index and `log.md` has no frontmatter.
4. Every concept has `generated.by` and `generated.at`.
5. No unjustified `verified`.
6. Every code-narrating concept has `modules`.
7. Every feature with tests has `features/<module>/tests.md`; each test file appears in exactly one suite or in `architecture/testing.md`.
8. Every link resolves.
9. Every feature mirrors a real module.
10. `log.md` has a current entry.
11. Deleted code is deprecated, not silently documented as live.
