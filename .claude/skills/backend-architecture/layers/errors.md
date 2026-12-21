# Errors

## Rule

Separate **domain errors**, **infrastructure errors**, and **delivery error mapping**. Throw domain errors in models, services, and usecases; translate SDK/storage failures in service-helpers or repositories; map errors to transport codes only in delivery mechanisms.

## Categories

| Error type | Raised by | Examples | Delivery mapping |
|---|---|---|---|
| **Domain error** | Models, services, usecases | `UserAlreadyExistsError`, `OrderAlreadyShippedError`, `InsufficientFundsError` | 400 / 404 / 409 / 422 (HTTP), non-zero exit code (CLI), dead-letter/no-retry (Job) |
| **Infrastructure error** | Service-helpers, repositories | `ExternalServiceError`, `StorageUnavailableError` | 502 / 503 (HTTP), non-zero exit code (CLI), retry with backoff (Job) |
| **Input validation error** | Delivery mechanisms (before DTO) | Missing field, invalid email format | 400 / 422 (HTTP), usage error (CLI) |

## Rules

- **Never throw framework transport errors** (`HttpException`, `NotFoundHttpException`, FastAPI `HTTPException`) from models, services, repositories, or usecases.
- **Wrap SDK/DB exceptions at the boundary**: service-helpers wrap third-party SDK errors; repositories wrap driver/ORM errors. Preserve the original cause.
- **Never swallow errors silently** unless explicit degradation policy lives in the service-helper or service (and logs/surfaces the fallback).
- **Usecases let domain errors bubble** to the delivery layer; they do not catch-and-format HTTP/CLI responses.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| `throw new HttpException(409, ...)` in a usecase | Throw `UserAlreadyExistsError`; map to 409 in controller |
| Raw SDK exception leaking to controller | Translate in the paired service-helper |
| Bare `catch {}` hiding DB/API failure | Re-throw, wrap with cause, or apply explicit degradation policy |
| Domain error messages coupled to HTTP status codes | Keep error classes transport-agnostic |
