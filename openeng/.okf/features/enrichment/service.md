---
type: Reference
title: EnrichmentService
description: A pure core service that derives language counts and manifest paths from a WorkspaceTree and assembles the Enrichment model.
tags: [reference, enrichment, service]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
modules: [enrichment]
---

# Source

`src/openeng/modules/enrichment/services/enrichment_service.py`

# Details

`EnrichmentService.create(tree: WorkspaceTree, brief: str) -> Enrichment`:

1. `_languages(tree)` counts files by suffix using `LANGUAGE_BY_SUFFIX`.
2. Returns languages sorted by descending count.
3. Collects manifest paths with `tree.by_name(*MANIFESTS)`.
4. Returns `Enrichment(workspace=tree.root, languages=..., manifests=..., brief=..., tree=tree)`.

The service has no SDK, no helper, and no I/O. It is the only core service in the project.

# Language Map

`.py` python; `.ts`/`.tsx` typescript; `.js`/`.jsx` javascript; `.go` go; `.rs` rust; `.java` java; `.kt` kotlin; `.rb` ruby; `.php` php; `.cs` csharp; `.swift` swift; `.c`/`.h` c; `.cpp`/`.hpp` cpp; `.sh` shell.

# Manifests

`pyproject.toml`, `package.json`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `requirements.txt`, `Gemfile`, `composer.json`.

Matching is by basename, so nested manifests are included.

# Notes

- Ties preserve the order in which suffixes first appear in the sorted file list.
- Unknown suffixes are ignored.
- `Enrichment.to_database` persists the tree without file content.

# Used By

- [Enrichment feature](/features/enrichment/feature.md)
- [Enrichment use case](/features/enrichment/use-case.md)
