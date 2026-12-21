---
name: backend-architecture
description: >
  Enforces clean architecture layer rules during code creation and review.
  All non-framework code — usecases, services (core/domain/service-helper), repositories, models,
  factories, handlers, helpers, DTOs (input and output), events, error handling, transactions, and
  cross-module boundaries — must comply with this architecture.
  Framework-owned files (controllers, jobs, commands, listeners, subscribers, DI bindings, service
  providers) are delivery or wiring concerns and may use framework conventions, but must still
  respect the dependency direction rules (delivery → usecases → services → models).
  Use when the user says "create a usecase", "add a service", "write a repository",
  "create a controller", "create a command", "create a job", "create a handler", "create a factory",
  "add a model", "create a DTO", "output DTO", "register in DI", "wire up dependency injection",
  "service provider", "follow clean architecture", "what layer does this belong to",
  "review architecture", "clean arch", "create a listener", "create a subscriber",
  "create an event", "dispatch an event", "service-helper", "is this violating clean architecture",
  "where does this code go", "can a controller call a repository", "error handling",
  "transaction boundary", "cross-module", "presenter", "view model", "component", "MVP",
  or when discussing layering or dependency rules.
  Also use when the user says "write a test", "how do I test", "test this usecase",
  "integration test", "functional test", "unit test", "test a helper", "test a controller",
  "test a listener", "what type of test", or asks about testing strategy for any layer.
---

# Clean Architecture

## Flow

```
delivery mechanisms → new {Action}{Module}Dto() → usecase.execute(dto) → services → models
```

## Layer Reference

| Layer               | DI Role             | Instantiation                           | May Call                                                          |
| ------------------- | ------------------- | --------------------------------------- | ----------------------------------------------------------------- |
| Delivery mechanisms | Receives injections | Framework-owned                         | Usecases (via DI or usecase-variant factory)                      |
| Input DTOs          | Not registered      | `new` inline in delivery                | — (data only)                                                     |
| Output DTOs         | Not registered      | `new` in usecase/service                | — (data only)                                                     |
| Usecases            | Registered          | DI container                            | Services, repositories, factories, handlers; tx port; dispatches events/jobs |
| Domain services     | Registered          | DI container                            | Other services, repositories, factories, handlers                 |
| Core services       | Registered          | DI container                            | Other services, repositories, factories, handlers                 |
| Service-helpers     | Registered          | DI container                            | **Their paired Helper only** (no services, repos, factories, handlers) |
| Helpers             | Registered          | DI container                            | External SDK/client only (callable **only** by paired service-helper) |
| Handlers            | **Never uses DI**   | `new(plainVar1, plainVar2)`             | Nothing injected — pure operation                                 |
| Repositories        | Registered          | DI container                            | Models (`fromDatabase` hydration only)                            |
| Models              | Not registered      | `new(...)` or `Model.fromDatabase(row)` | — (domain logic only)                                             |
| Factories           | Registered          | DI container                            | Models, other factories; service/usecase variants (via DI)        |
| Service providers   | Framework-owned     | App bootstrap                           | Registers module bindings (own module only)                       |

Server-side HTML MVP layers (optional, Django/HTMX adapter) live under `frameworks/django/` — see `frameworks/django.md`.

## Core Rules

1. **Dependency direction**: delivery → usecases → services → models. Never reversed, never skipped.
2. **DTOs**: usecases **always** accept a DTO (empty DTO for zero-input intents). Delivery builds input DTO from raw input and passes it to `usecase.execute(dto)`. Usecases never receive raw request objects or bare primitives.
3. **Helpers & Service-helpers**: Helpers wrap external SDKs and are callable **only** by their paired service-helper. Service-helpers wrap **their paired helper only** — they never call other services, repositories, factories, or handlers. Compose them in a core service or usecase.
4. **Handlers**: never DI-injected; always constructed inline (`new Handler(plainVars)`) with plain variables only. Callable from usecases, core services, and domain services — never from delivery mechanisms or service-helpers.
5. **Repositories**: all DB/ORM/storage queries live inside repositories — never in usecases, services, models, or delivery. Callable only from usecases, core services, and domain services (never delivery mechanisms or service-helpers).
6. **DI first**: the DI container/providers wire the entire dependency tree at bootstrap; delivery mechanisms sit at that boundary and receive resolved usecases (or usecase-variant factories). Delivery mechanisms, usecases, services (including service-helpers), helpers, repositories, and factories are DI-resolved via constructor injection. Handlers are never registered. Models, DTOs, and events are plain data/domain objects constructed directly.
7. **Single usecase rule**: each usecase does exactly one thing. No usecase calls another usecase.
8. **Models**: created via `new Model(...)` for new entities, or `Model.fromDatabase(row)` when hydrated from storage.
9. **Dispatch**: events and jobs are dispatched only from usecases and services (never delivery mechanisms, jobs, helpers, or service-helpers). Dispatch **after transaction commit**. A job that needs to chain work calls a usecase; that usecase dispatches the next job.
10. **Errors**: models/services/usecases throw domain errors; helpers/service-helpers and repositories wrap SDK/driver errors with cause; only delivery mechanisms map errors to HTTP status codes or exit codes.
11. **Transactions**: usecases own multi-write transaction boundaries. Never span external HTTP/SDK calls inside a DB transaction.
12. **Cross-module boundaries**: Module A never imports Module B's repositories, helpers, or provider bindings. Coordinate via events or Module B's public core/domain service interface.
13. **Factories**: centralise complex model construction **and** runtime variant selection for services or usecases (e.g. picking an implementation based on a request/DTO argument). Variant factories return DI-managed instances behind a shared interface — selection mapping only, no business workflow logic.

## Naming

Module name is always present on usecases, DTOs, delivery mechanisms, and events.

| File type          | Pattern                          | Examples                                                          |
| ------------------ | -------------------------------- | ----------------------------------------------------------------- |
| Usecase            | `{Action}{Module}UseCase`        | `CreateUserUserUseCase`, `SendWelcomeEmailUserUseCase`            |
| Paired input DTO   | mirrors usecase + `Dto`          | `CreateUserUserDto`, `SendWelcomeEmailUserDto`                    |
| Output DTO         | `{Action/Noun}{Module}Output`    | `CartSummaryOutput`, `GetUserUserOutput`                          |
| Delivery mechanism | `{Action}{Module}{Type}`         | `SendWelcomeEmailUserJob`, `CreateUserUserCommand`, `UserController` |
| Event              | `{Module}{VerbPastTense}Event`   | `UserRegisteredEvent`, `OrderPlacedEvent`                         |
| Listener           | `{Module}{VerbPastTense}Listener` | `UserRegisteredListener`, `OrderPlacedListener`                  |
| Subscriber         | `{Module}EventsSubscriber`       | `OrderEventsSubscriber`                                           |
| Handler            | `{Module}{Action}Handler`        | `UserSendWelcomeEmailHandler`, `OrderGeneratePdfHandler`          |
| Service (core)     | `{Noun}Service`                  | `UserService`, `NotificationService`                              |
| Service (domain)   | `{Noun}DomainService`            | `PricingDomainService`                                            |
| Service-helper     | mirrors helper (`Service` or `ServiceHelper`) | `GithubReadService` ↔ `GithubReadHelper`             |
| Helper             | `{Tech/Domain}{Action}Helper`    | `GithubReadHelper`, `SlackPostHelper`                             |
| Repository         | `{Noun}Repository`               | `UserRepository` / `OrmUserRepository`                            |
| Factory            | `{Noun}Factory`                  | `OrderFactory`                                                    |
| Model              | `{Noun}`                         | `User`, `Order`                                                   |

## Service Sub-Types

| Sub-type       | Purpose                                                               | Allowed outgoing calls                                |
| -------------- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| Domain service | Shareable business logic between multiple services                    | Other services, repositories, factories, handlers     |
| Core service   | Standard inner service used by usecases and/or other services         | Other services, repositories, factories, handlers     |
| Service-helper | 1:1 pair with a Helper class; applies policy/logic to helper output   | **Its paired Helper only**                            |

## Decision Guide

| Situation                                             | Layer                 | Reference                       |
| ----------------------------------------------------- | --------------------- | ------------------------------- |
| Handles HTTP request                                  | Controller            | `layers/delivery-mechanisms.md` |
| Handles CLI command                                   | Command               | `layers/delivery-mechanisms.md` |
| Dispatched to queue, picked up by worker              | Job                   | `layers/jobs.md`                |
| Something happened, notify other parts of system      | Event                 | `layers/events.md`              |
| Reacts to one event (sync)                            | Listener              | `layers/listeners.md`           |
| Reacts to multiple events (sync; triggers job via usecase) | Subscriber       | `layers/subscribers.md`         |
| Carries input to usecase or output from usecase       | DTO                   | `layers/dtos.md`                |
| Orchestrates a single user intent                     | Usecase               | `layers/usecases.md`            |
| Reusable business logic, no direct user intent        | Service (core/domain) | `layers/services.md`            |
| Wraps a Helper with logic (no other deps)             | Service-helper        | `layers/service-helpers.md`     |
| Thin 3rd-party tech wrapper, no business logic        | Helper                | `layers/helpers.md`             |
| Single focused operation, plain-var constructor       | Handler               | `layers/handlers.md`            |
| Persists or fetches from storage                      | Repository            | `layers/repositories.md`        |
| Represents a domain entity                            | Model                 | `layers/models.md`              |
| Creates complex model instances or picks service/usecase variants | Factory               | `layers/factories.md`           |
| Domain/infra errors and transport mapping             | Errors                | `layers/errors.md`              |
| Multi-write atomicity, outbox, post-commit dispatch   | Transactions          | `layers/transactions.md`        |
| Module-to-module dependency rules                     | Cross-module          | `layers/cross-module.md`        |
| Wires everything together                             | DI container          | `layers/di-container.md`        |
| Registers bindings / event wiring per module          | Service provider      | `layers/service-providers.md`   |
| Server-side HTML MVP (Django/HTMX)                    | Django adapter        | `frameworks/django.md`          |

## Behavior Modes

**Mode A — Creating new code**

1. Identify the layer using the Decision Guide above.
2. Load the corresponding reference file.
3. Apply naming conventions, constructor rules, and call constraints from that file.
4. After generating code, state which DI bindings are needed (or "no DI binding" for handlers, models, DTOs, and events — helpers are bound like services).
5. Flag any violations in the user's own description before writing code.

**Mode B — Reviewing existing code**

1. Load the reference file for the layer the code claims to belong to.
2. Check each Core Rule systematically.
3. Report violations: layer violated → rule number → specific location → corrective action.
4. Offer to fix specific violations only — do not rewrite the whole file.

**Mode C — Architecture question**

1. Answer directly from Core Rules above.
2. Cite the rule number: "Rule 3 — helpers are callable only by their paired service-helper, and service-helpers wrap only their paired helper."
3. Load a reference file only when the question needs deeper detail.

## Testing

| Layer               | Test type                                                    | Reference                        |
| ------------------- | ------------------------------------------------------------ | -------------------------------- |
| Usecases            | Integration (real services; fake external helpers if needed) | `testing/usecases.md`            |
| Core/domain services | Integration (via usecase)                                   | `testing/services.md`            |
| Service-helpers     | **Unit** (mock the paired helper)                            | `testing/services.md`            |
| Helpers             | None (optional opt-in vendor/contract smoke probe)           | `testing/helpers.md`             |
| Handlers            | Integration (via usecase)                                    | `testing/handlers.md`            |
| Repositories        | Integration                                                  | `testing/repositories.md`        |
| Models              | Integration (via usecase)                                    | `testing/models.md`              |
| Factories           | Integration (via usecase)                                    | `testing/factories.md`           |
| Delivery mechanisms | Functional                                                   | `testing/delivery-mechanisms.md` |
| Events              | Integration (assert dispatch + payload in usecase test)      | `testing/events.md`              |
| Listeners/Subscribers | Functional + integration wiring                            | `testing/listeners.md`, `testing/subscribers.md` |
| Service providers   | Integration (binding resolution)                             | `testing/service-providers.md`   |

Test type philosophy: `testing/types/`

## Test Location

Tests live with the module they exercise, not in a project-level `tests/` tree:

- Python: `src/<app>/modules/<module>/tests/test_<behavior>.py`
- Laravel/PHP: `app/Modules/<Module>/Tests/<Behavior>Test.php`
- TypeScript: `src/modules/<module>/tests/<behavior>.test.ts`

Shared fakes, bootstrap, and test containers live in a dedicated test-support package (for example `src/<app>/testing/`), not in a tests tree. If a framework forces a central test directory, mirror module paths and document the exception. See `testing/test-location.md`.

## Reference Files

Load on demand:

- `layers/dtos.md` — input DTOs (always required for usecases) + output DTOs
- `layers/usecases.md`
- `layers/services.md` — core, domain, and service-helper sub-types
- `layers/service-helpers.md` — 1:1 pair with a Helper (helper-only outgoing calls)
- `layers/helpers.md`
- `layers/handlers.md`
- `layers/repositories.md`
- `layers/models.md`
- `layers/factories.md`
- `layers/events.md`
- `layers/delivery-mechanisms.md`
- `layers/listeners.md`
- `layers/subscribers.md`
- `layers/jobs.md`
- `layers/errors.md` — domain vs infra errors and delivery mapping
- `layers/transactions.md` — transaction boundaries, outbox, post-commit dispatch
- `layers/cross-module.md` — module-to-module dependency rules
- `layers/di-container.md`
- `layers/service-providers.md` — module / application / event provider tiers
- `testing/types/integration.md`, `testing/types/functional.md`, `testing/types/unit.md`
- `testing/test-location.md`
- `testing/{layer}.md` — layer-specific test guidance
- `testing/listeners.md`, `testing/subscribers.md`, `testing/service-providers.md`, `testing/test-bootstrap.md`
- `frameworks/django.md` — optional server-side HTML MVP adapter (`frameworks/django/{views,presenters,view-models,components,mvp}.md`)
- `diagrams/` — architecture diagrams
