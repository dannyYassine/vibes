---
type: Playbook
title: Maintaining the openeng knowledge bundle
description: Agent-only rules for generating, refreshing, and extending the .okf bundle from openeng source.
tags: [okf, maintenance, agents, workflow]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
---

# Purpose

This bundle is written by agents for agents. It exists so a fresh agent can change openeng without re-reading every source file. Treat the bundle as a compiled artifact of the codebase, not as a second source of truth.

# Generation Contract

1. **Agents write it; agents read it.** Do not hand-edit a concept as a one-off. Regenerate or patch it from source.
2. **Every concept is provenance-stamped.** Use `generated: { by: okf-sync/v3, at: "<UTC timestamp>" }`. Bump `at` on every meaningful content change.
3. **Do not claim human review.** Omit `verified` unless a human actually reviewed the concept. A `human:` verifier is the only way to reach the human-reviewed trust tier.
4. **`status` is `stable` by default.** Use `draft` for incomplete knowledge and `deprecated` plus `superseded_by` when code is removed.
5. **Source beats prose.** If this bundle and `src/` disagree, fix the bundle. `PLAN.md` is a historical scaffold plan and is known to lag the code; do not treat it as current.
6. **Keep it navigable.** Every concept links to its parent index and to the code-level concepts it depends on. Every index lists its children with the child's `description`.
7. **No secrets.** Never copy API keys, `.env` values, tokens, or file contents that the workspace scanner intentionally skips.

# Source of Truth

| Knowledge | Authoritative source |
|---|---|
| Runtime behavior | `src/openeng/` |
| CLI surface | `src/openeng/main.py` and `modules/*/commands/` |
| Dependency wiring | `src/openeng/modules/providers/` and `container.py` |
| Environment contract | `src/openeng/config.py`, `.env.example`, `docker-compose.yml` |
| Test contract | `src/openeng/modules/*/tests/`, `src/openeng/testing/`, and `pyproject.toml` markers |
| Browser contract | `features/browser/`, `docker-compose.yml`, Playwright MCP |
| Historical intent | `PLAN.md` (secondary, may be stale) |
| Operator instructions | `README.md` |

# Sync Procedure

1. Read `git diff HEAD --name-only` and classify each path by module.
2. For a changed module, update its `features/<module>/` concepts first.
3. If a shared dataclass, repository, helper, or prompt changed, update the matching concept under `shared/`.
4. If wiring, ports, env vars, Docker, or tests changed, update `architecture/`.
5. Update the affected `index.md` files, then append a dated entry to `log.md`.
6. Validate: frontmatter parses, every `type` is non-empty, every relative and bundle-relative link resolves, every code-narrating concept has `modules`, and no deleted module still has a live feature doc.

# What to Document

Document the facts an agent needs to make a safe change:

- The responsibility of the unit and the one thing it owns.
- Constructor dependencies and who supplies them.
- Public methods, inputs, outputs, and side effects.
- Failure modes and whether they fail the phase or degrade.
- Persistence format and migration concerns.
- Extension points: where to add a phase, tool, provider, repository, or model.
- Invariants that are easy to break, including known drift and risks.

Do not document line-by-line code, restate docstrings, or copy large code blocks. Link to the source path and name the symbols.

# Frontmatter Extensions

| Key | Meaning |
|---|---|
| `modules` | Module directory names under `src/openeng/modules/` that the concept narrates. Required on code-narrating concepts. |
| `superseded_by` | Bundle-relative path to the replacement concept when `status: deprecated`. |

`modules` is an OKF extension key. Consumers must tolerate it; this bundle's agents use it to map prose back to code.

# Known Drift

- `PLAN.md` describes an earlier design (for example an `AgentDefinition.permissions` field and `finished_at` on `CodeResult`) that the implementation does not have.
- The README is operator-facing and may lag code details; use it for commands, not for internals.
- Browser MCP is covered by unit/integration tests with fakes; there is no automated test against a real Playwright sidecar. The real connection was verified manually.

# Spec

- Current OKF v0.3: https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md
- Legacy Google Cloud spec (deprecated; points to the current spec): https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md
