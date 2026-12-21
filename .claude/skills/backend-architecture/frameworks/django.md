# Django Clean Architecture

Server-Side HTML apps with clean architecture, MVP presentation pattern, and django-components.

## When to Use

When building Django apps with server-rendered HTML (no JSON APIs, no client-side state management). The server owns all state and logic; the browser just renders.

## Architecture

Keep the same vertical modular layout as the rest of this skill (`modules/<module>/`), mapping server-side MVP pieces inside the owning module:

```text
src/<app>/modules/<module>/
├── models/        # domain entities (pure Python)
├── dtos/          # input & output DTOs
├── usecases/      # single-intent orchestration
├── services/      # core, domain, service-helper
├── repositories/  # repository interfaces + Django ORM implementations
├── views/         # Django View coordinators (root + fragment)
├── presenters/    # domain output → component + view model
├── components/    # passive templates + CSS/JS + co-located view models
└── tests/         # co-located module tests
```

Dependency direction: `views → usecases → services → models`. Presenters bridge usecase output DTOs to components and view models. Infrastructure (ORM models, repositories) implements module repository interfaces.

## Key Concepts

| Concept | Reference |
|---|---|
| Views (root + fragment) | `frameworks/django/views.md` |
| MVP Pattern (server-side) | `frameworks/django/mvp.md` |
| Presenters | `frameworks/django/presenters.md` |
| ViewModels | `frameworks/django/view-models.md` |
| Components | `frameworks/django/components.md` |

## Full Reference

Detailed walkthrough with code examples: `frameworks/django/django-clean-architecture.html` (open in browser)
