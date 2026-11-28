# Architecture

* [Entrypoint](/architecture/entrypoint.md) - Argparse surface, command dispatch, exit codes, and the order in which the container is built.
* [Layers](/architecture/layers.md) - Clean-architecture dependency direction, module layout, and where SDK imports are allowed.
* [Dependency injection](/architecture/dependency-injection.md) - The type-keyed container, provider registration order, rebinding behavior, and test overrides.
* [Agent runtime](/architecture/agent-runtime.md) - How an `AgentDefinition` becomes a compiled Deep Agent graph, and how final text and errors are handled.
* [Pipeline graph](/architecture/pipeline-graph.md) - LangGraph nodes, edges, interrupts, feedback routing, thread IDs, and review limits.
* [Persistence](/architecture/persistence.md) - `.openeng` JSON artifacts, Postgres run history, Redis checkpoints, and degradation rules.
* [Configuration](/architecture/configuration.md) - `Settings`, environment variables, defaults, and `.env` loading.
* [Deployment](/architecture/deployment.md) - Dockerfile, Compose services, ports, volumes, healthchecks, and workspace mounting.
* [Testing](/architecture/testing.md) - Test layout, markers, fakes, coverage by layer, and known drift.
* [Security](/architecture/security.md) - Trust boundaries, path containment, secret handling, prompt exposure, and missing isolation.
* [Error handling](/architecture/error-handling.md) - Domain error classes, where they are raised, and how delivery maps them to exit codes.
