---
type: Architecture
title: CLI entrypoint
description: main.py builds the DI container, registers five argparse commands, dispatches one async handler through asyncio.run, and maps domain errors to exit codes.
tags: [architecture, cli, entrypoint, argparse, async]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-29T18:30:07Z" }
modules: [providers]
---

# Location

`src/openeng/main.py`

# Command Surface

| Command | Positional arguments | Flags | Handler |
|---|---|---|---|
| `run` | `workspace`, `task` | `--auto` | `RunPipelinePipelineCommand` |
| `enrich` | `workspace` | — | `EnrichProjectEnrichmentCommand` |
| `plan` | `workspace`, `task` | — | `CreatePlanPlanningCommand` |
| `code` | `workspace` | — | `ApplyCodeCodingCommand` |
| `questions` | `workspace` | — | `ListQuestionsDeveloperCommand` |

The parser requires a subcommand (`add_subparsers(..., required=True)`).

# Flow

1. `main()` calls `asyncio.run(_dispatch(argv))`.
2. `_dispatch` calls `Settings.from_env()`.
3. `build_container(settings)` registers every provider and returns a `Container`.
4. `build_parser(container)` resolves each use case or command **once**, at parser construction time, and stores `command.handle` as the subparser default.
5. `parse_args()` selects the handler.
6. `await args.handler(args)` executes and returns an `int`.
7. `OpenEngError` is printed to stderr as `openeng: <message>` and returns `1`.
8. `KeyboardInterrupt` returns `130`.

Because handlers are resolved before dispatch, every command's object graph is instantiated eagerly when `main()` runs. A binding error surfaces at startup, not mid-phase.

# Exit Codes

| Code | Meaning |
|---|---|
| `0` | Command completed |
| `1` | Expected domain error (`OpenEngError`) |
| `130` | SIGINT / Ctrl-C |

Unexpected exceptions are not caught by `main()`; they propagate with a traceback.

# Command Responsibilities

Commands only:

- declare argparse arguments,
- build the input DTO,
- `await` the use case,
- print a short result.

They do not scan files, call agents, or write artifacts. See [Layers](/architecture/layers.md).

# Adding a Command

1. Add a DTO under `modules/<module>/dtos/`.
2. Add or extend a use case under `modules/<module>/usecases/`.
3. Add a command under `modules/<module>/commands/` with `configure()` and `handle()`.
4. Bind the use case and command in the module provider.
5. Register the command in the `builders` dict in `main.py`.
6. Add a functional CLI test in `src/openeng/modules/providers/tests/test_cli.py`.

# Related

- [Layers](/architecture/layers.md)
- [Dependency injection](/architecture/dependency-injection.md)
- [Error handling](/architecture/error-handling.md)
