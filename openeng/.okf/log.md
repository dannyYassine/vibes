# openeng .okf update log

## 2026-11-29

* **Update**: Moved the test suite from top-level `tests/` to `src/openeng/modules/<module>/tests/`; shared fakes and test wiring now live in `src/openeng/testing/`.
* **Update**: Added module-level `tests.md` suites for all ten modules and linked them from feature docs and `architecture/testing.md`.
* **Update**: Clarified `okf-sync` so test files map to `features/<module>/tests.md`, not only `architecture/testing.md`.

## 2026-11-27

* **Creation**: Established the OKF v0.3 bundle at `openeng/.okf/`.
* **Creation**: Documented system overview, architecture, requirements, module features, shared data models, and infrastructure references.
* **Creation**: Added the agent-only maintenance contract in [Maintenance contract](/maintenance.md).
