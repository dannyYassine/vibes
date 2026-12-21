---
name: frontend-architecture
description: Strict Model-View-Presenter architecture for TypeScript frontends (Vue-first, React supported) with dependency injection and a two-tier testing strategy. Use this skill whenever scaffolding a new feature, adding API integration, organizing frontend code into layers, wiring Vue/React components to data, or writing tests — even when the user does not explicitly say "MVP". Trigger this skill any time work involves creating stateful or presentation components, services, API calls, gateways, presenters, entities, stores, event buses, DI wiring, or tests in a TypeScript frontend codebase.
---

# MVP Architecture (TypeScript, Vue-first)

This skill enforces a strict 6-layer Model-View-Presenter architecture for TypeScript frontends, wired together by a dependency injection container. **There are no ViewModels.** Components are Views, split into two buckets: **Stateful** (uses a Presenter) and **Presentation** (no Presenter).

Data flows in one direction: **API → Gateway → Service → Entity → Presenter → Component (View)**

The DI container (Layer 0) is the composition root that wires everything together.

Each layer has one responsibility. No layer may skip another. No layer may import from a layer above it.

| #   | Layer                | Responsibility                                                                                              | Knows about                            |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 0   | **Container**        | DI registration & resolution. Composition root.                                                             | All concrete classes (registration only) |
| 1   | **Gateway**          | All external I/O (HTTP, WS, localStorage). Owns API-shape types. Zero business logic.                       | HTTP, API model                        |
| 2   | **Entity**           | Pure domain model + invariants. Framework-free.                                                             | Nothing                                |
| 3   | **Service**          | Business logic / use cases. Maps API model → Entity.                                                        | Gateway, Entity                        |
| 4   | **Presenter**        | UI behavior + lifecycle. Owns screen state (Entities, primitives, flags). Calls Services, Stores, and Bus.  | Service, Entity, Store, Bus            |
| 5   | **Component (View)** | Framework component. **Stateful** (uses Presenter) or **Presentation** (props only). Internal UI state OK.  | Presenter (Stateful only), Entity      |

## File structure (strict — do not deviate)

```
src/
├── infra/
│   ├── container/{Container.ts, bootstrap.ts}
│   ├── http/HttpClient.ts
│   ├── events/EventBus.ts
│   └── presenter/
│       ├── Presenter.ts
│       ├── react/{ContainerProvider.tsx, usePresenter.ts}
│       └── vue/{useContainer.ts, usePresenter.ts}
└── features/<feature-name>/
    ├── data/<Feature>Gateway.ts               # Layer 1 (API model + interface + impl)
    ├── domain/<Feature>.ts                    # Layer 2 (Entity)
    ├── domain/<Feature>Service.ts             # Layer 3
    ├── state/<Feature>Store.ts                # optional — cross-view entities
    ├── presentation/<Feature>Presenter.ts     # Layer 4
    ├── presentation/<Feature>View.vue | .tsx  # Layer 5 (Stateful component)
    ├── presentation/<Part>.vue | .tsx         # Layer 5 (Presentation component)
    ├── <feature>Module.ts
    └── __tests__/
        ├── <feature>.integration.test.ts
        ├── <Feature>View.test.ts(.tsx)
        ├── fakes/{Fake<Feature>Gateway.ts, <feature>ApiModelFactory.ts}
        └── unit/
```

Naming is non-negotiable: singular noun. A `User` feature has `UserGateway`, `User`, `UserService`, `UserFormPresenter`, `UserFormView`. Never plural.

## Component buckets (2 categories)

Components **are** Views. Every component belongs to one of two buckets:

- **Stateful component** — uses a Presenter via `usePresenter(Token)`. Coordinates async flows, loading/error state, Services (indirectly through the Presenter), Stores, and Bus subscriptions.
- **Presentation component** — has **no Presenter**. Receives props (primitives and/or **domain Entities**) and emits callbacks/events.

**Internal UI state is allowed** in both buckets (e.g., modal open/closed, hover, active tab, disclosure toggle, local draft input string). Domain state, server state, and cross-view state still belong in Presenters, Services, or Stores.

Details in `references/07-view-components.md`.

## Import rules (enforced)

A layer may ONLY import from layers below it in the table:

- ❌ Component imports Service / Gateway / API model → LEAK VIOLATION (Components talk to Presenter only; Presentation components take props)
- ❌ Presenter imports Gateway → SKIP VIOLATION (must go through Service)
- ❌ Service imports Presenter / Component → UPWARD VIOLATION
- ❌ API model imported above the Service → LEAK VIOLATION (wire shape dies at the Service's mapping method)
- ❌ Entity imports anything → PURITY VIOLATION
- ❌ Component constructs Presenter with `new` → CONTAINER BYPASS (use `usePresenter`)
- ✅ Component imports Entity types (for props or reading Presenter state containing Entities)

Set up `eslint-plugin-boundaries` to enforce these mechanically.

## Presenter state (no ViewModel class)

The Presenter extends `Presenter<TState>` where `TState` is a plain TypeScript interface/object holding screen state directly: domain Entities, primitives, loading/error flags (`isSaving`, `errorMessage`, `status`). There is no separate ViewModel class to maintain.

## Event Bus & Global Stores

- **EventBus** (`infra/events/EventBus.ts`): feature-scoped typed pub-sub so deeply nested Presentation components can signal the Stateful component's Presenter without deep prop-drilling. Events carry IDs. Presenter subscribes in `onCreated` and unsubscribes in `onDestroyed`.
- **Global Store** (`state/<Feature>Store.ts`): optional singleton holding Entities shared across views (e.g. session user).

## Reference files (read in order)

1. `references/00-container.md` — Layer 0: DI container & composition root
2. `references/01-gateway.md` — Layer 1: `UserGateway` (API model + interface + HTTP impl)
3. `references/02-entity.md` — Layer 2: `User` entity (pure domain model)
4. `references/03-service.md` — Layer 3: `UserService` (business logic, API-model→Entity mapping)
5. `references/04-presenter.md` — Layer 4: `UserPresenter` (owns `TState`, lifecycle hooks)
6. `references/06-view.md` — Layer 5: Components as Views (Stateful component rules, internal UI state, Entity usage)
7. `references/07-view-components.md` — Stateful vs Presentation taxonomy, EventBus, Global Store

## Framework adapters

- `frameworks/react/usePresenter.md` — React 18+ hook with `useSyncExternalStore`, immutable `setState`, `ContainerProvider`, Strict Mode handling.
- `frameworks/vue/usePresenter.md` — Vue 3 composable returning the Presenter wrapped in `reactive()`; read `presenter.state.*` directly.

## How to use this skill

1. **Identify the feature name** (singular noun, e.g., `User`, `Invoice`, `Project`).
2. **Read the reference files in order** (`00`–`04`, `06`–`07`) plus the project's framework adapter.
3. **Scaffold the layers** — do not create ViewModel files.
4. **Classify each component** as Stateful (calls `usePresenter`) or Presentation (no Presenter).
5. **Register in `<feature>Module.ts`** and call it from `bootstrap.ts`.
6. **Verify the import graph** matches the rules above.

## Testing

Two-tier testing strategy:

1. **PRIMARY — Service integration tests**: real Service → real Entity with only a `Fake<Feature>Gateway`. No HTTP, ever.
2. **Component tests**:
   - Stateful components: replace the Presenter via the DI container; verify rendering and Presenter calls.
   - Presentation components: pass props (primitives and/or Entities) directly; verify rendering and emitted events.

Unit tests exist only for **bug fixes** or tricky pure logic. Read `testing/00-strategy.md` through `testing/07-vitest-setup.md`.

**Non-negotiable rule:** no test ever makes a real HTTP call. The Gateway layer is always faked.

## Common mistakes to avoid

- **Creating a ViewModel class** — removed; use typed `TState` on the Presenter and pass Entities/props to components.
- **Collapsing the Gateway interface and impl** — the interface is the test seam.
- **Letting API models pass above the Service** — snake_case leaking into domain or UI code.
- **Putting business logic in the Presenter or Component** — call Service → update state → handle errors.
- **Putting domain/server state in component-local state** — internal UI state only (modal open, hover, active tab, draft input).
- **Mutating state in place in React presenters** — use `setState` (`useSyncExternalStore` needs new references).
- **Plural feature names.** It's `UserService`, not `UsersService`.
- **Constructing Presenters with `new` inside components** — always `usePresenter(Token)`.
- **Putting route params in the container.** Use `configure(...)` or method args.
- **Forgetting to register the feature module** in `bootstrap.ts`.
- **Mocking Services in integration tests** — fake the Gateway only.
- **Letting any test make a real HTTP call** — non-negotiable.
