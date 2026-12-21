# Services

## Rule

Services encapsulate business logic. All service sub-types are DI-injected. Services never call usecases or interact with the delivery layer.

## Three Sub-Types

### 1. Domain Service

Shareable business logic used by multiple other services.

- Use when the same logic would otherwise be duplicated across services
- Has no corresponding helper
- Named: `NounDomainService`

```typescript
class PricingDomainService {
  constructor(private readonly taxRepository: TaxRepository) {}

  calculateTotal(basePrice: number, regionCode: string): Money {
    const taxRate = await this.taxRepository.findByRegion(regionCode);
    return new Money(basePrice * (1 + taxRate.rate));
  }
}
// Used by both OrderService and QuoteService
```

### 2. Core Service

Standard inner service. The default type when no qualifier is needed. Used directly by usecases and/or other services.

- Named: `NounService`

```typescript
class NotificationService {
  constructor(
    private readonly userRepository: UserRepository,
  ) {}

  async sendWelcome(user: User): Promise<void> {
    const handler = new UserSendWelcomeEmailHandler(user.email, user.name);
    await handler.execute();
  }
}
```

### 3. Service-Helper

See `layers/service-helpers.md`. One-to-one pair with a Helper class. Applies policy/logic to the helper's raw output. **The only class that may call its paired Helper — and it may call nothing else (no other services, repositories, factories, or handlers).**

## Core & Domain Services: Allowed Calls

- Other services (any sub-type)
- Repositories (own module)
- Factories
- Handlers (constructed inline via `new Handler(plainVars)` — never injected)
- Models (construction and domain methods)

## Service-Helpers: Allowed Calls

- Their paired helper only (plus pure data/model construction)

## All Services: Forbidden Calls

- Usecases
- Delivery-layer concerns (HTTP, CLI)
- Helpers — except a service-helper calling its own paired helper
- Event/job dispatch from service-helpers (dispatch from core/domain services or usecases only)

## DI Registration

All services registered as singletons:

```typescript
container.bind(NotificationService).toSelf().inSingletonScope();
container.bind(GithubReadService).toSelf().inSingletonScope();
container.bind(PricingDomainService).toSelf().inSingletonScope();
```

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Service calling a usecase | Never — reverse the dependency or introduce an event |
| Service calling a helper it doesn't own | Route through the helper's paired service-helper |
| Service acting as a controller (accepts request objects) | Move delivery concerns to the delivery mechanism |
| God service with many unrelated responsibilities | Split into focused services or extract a domain service |
| Service-helper not mirroring its helper 1:1 | Keep the pairing strict — one service-helper per helper |
