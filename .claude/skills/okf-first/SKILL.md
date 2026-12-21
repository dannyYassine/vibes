---
name: OKF First
description: Read the project's .okf knowledge bundle before exploring source; route to the right concept, then verify against code.
---

# Skill: okf-first

Use the `.okf/` bundle as the entry map for any codebase that has one. The bundle is written by agents for agents. It tells you where the code lives, what each module owns, and which invariants matter. It is not the territory: verify against source before editing.

## Trigger

Use at the start of any task that touches a codebase with a `.okf` bundle:

- exploring or explaining the codebase;
- planning or implementing a change;
- debugging a failure;
- reviewing a diff or estimating impact;
- answering "how does X work" or "where does X live";
- adding a module, phase, tool, repository, or provider.

## Rule

Read `.okf` first, then the smallest relevant source. Do not start with a broad `grep` or a full-repo read when the bundle already maps the area.

## Workflow

1. **Locate the bundle.** Check the repo root and likely subprojects:
   ```bash
   find . -maxdepth 3 -type f -path '*/.okf/index.md'
   ```
2. **Read the root index.** `openeng/.okf/index.md` gives the top-level map and the bundle version.
3. **Read `overview.md`** for the system flow and boundaries. Read `maintenance.md` before editing the bundle itself.
4. **Check trust and freshness.** Inspect `status`, `generated.at`, and `verified` on the concepts you use. Treat `draft` as incomplete and `deprecated` as historical; follow `superseded_by`.
5. **Route by task** using the table below.
6. **Read one to three concepts, not the whole bundle.** Follow their links only as needed.
7. **Follow `modules` and `# Code` tables to exact source files.** Open the named symbols, not entire directories.
8. **Verify before editing.** Confirm the symbol still exists, the signature matches, and the behavior in source agrees with the concept.
9. **If the bundle is missing, stale, or contradicted by source:** trust source, note the drift, and run `okf-sync` after the change if the user wants the bundle refreshed.
10. **After a code change:** update the affected concepts, indexes, and `log.md` through `okf-sync`. Never hand-edit a concept as a one-off.

## Routing Table

| Task | Read first | Then |
|---|---|---|
| Change a phase or module | `features/<module>/feature.md` | `use-case.md`, `service.md`, `tests.md`, `shared/data-models/`, `shared/references/` |
| CLI command or argument | `architecture/entrypoint.md` | `features/<module>/feature.md`, command source |
| Wiring or dependency injection | `architecture/dependency-injection.md` | `features/providers/feature.md` |
| LLM, tools, subagents, model | `architecture/agent-runtime.md` | `features/agent/feature.md`, `shared/references/deep-agent-helper.md` |
| Pipeline, reviews, interrupts | `architecture/pipeline-graph.md` | `features/pipeline/feature.md`, `shared/data-models/pipeline-state.md` |
| Artifacts, Postgres, Redis | `architecture/persistence.md` | `features/workspace/feature.md`, `features/runs/feature.md`, `features/checkpoint/feature.md` |
| Env vars, defaults, Docker | `architecture/configuration.md` | `architecture/deployment.md` |
| Tests and fakes | `architecture/testing.md` | `features/<module>/tests.md`, then the relevant `src/openeng/modules/<module>/tests/` path |
| Security or trust boundary | `architecture/security.md` | `features/coding/feature.md`, `features/workspace/feature.md` |
| Errors and exit codes | `architecture/error-handling.md` | `shared/references/foundation.md` |
| Why the project exists | `requirements/index.md` | the specific requirement |
| Browser verification | `features/browser/feature.md` | `architecture/agent-runtime.md`, `architecture/deployment.md`, `architecture/security.md` |
| System overview | `overview.md` | `architecture/index.md` |

## After the Bundle

Use the cheapest tool for the remaining question:

- **Relationships:** code-review-graph `query_graph` (`callers_of`, `callees_of`, `imports_of`, `tests_for`) or `get_impact_radius`.
- **Exact behavior:** read the named source file.
- **String literals, log messages, env names, config keys:** `grep`; the graph does not index text.
- **Recent changes:** `git diff` / `detect_changes`.
- **Proof:** run the smallest relevant test, not the whole suite first.

## Staleness Checks

A concept is suspect when:

- `status` is `draft` or `deprecated`;
- `generated.at` predates recent changes to the source paths it names;
- a linked file or symbol no longer exists;
- `modules` names a directory that no longer exists;
- the body describes a field or method that source does not have.

When suspect, read source, then update the concept through `okf-sync`.

## Guardrails

- Do not read the entire `.okf` tree; use progressive disclosure.
- Do not treat generated prose as human-reviewed; check `verified`.
- Do not edit `.okf` by hand; regenerate it.
- Do not let the bundle replace tests or source inspection.
- Do not copy secrets, `.env` values, or skipped file content into notes.
- Do not assume the bundle is complete; a missing concept means "not documented yet", not "does not exist".

## Token Budget

Aim for:

1. root `index.md`;
2. `overview.md` or one architecture concept;
3. one to three feature/model/reference concepts;
4. then targeted source files.

If you are about to read more than five concepts, stop and ask whether the task is really a broad architecture question or whether the bundle needs a new concept.
