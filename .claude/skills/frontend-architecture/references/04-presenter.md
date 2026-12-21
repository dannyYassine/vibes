# Layer 4: Presenter

**Path:** `src/features/user/presentation/UserFormPresenter.ts`

## Responsibility

The Presenter holds **UI behavior, async coordination, and screen lifecycle** for a Stateful component. It extends `Presenter<TState>` where `TState` is a plain TypeScript state type (holding domain **Entities**, primitives, loading/error flags — **no separate ViewModel class**), calls Services, and keeps state in sync with Stores and the EventBus.

The Presenter is the seam between business (Services, Entities) and presentation (Stateful component).

## Strict rules

- **Extends `Presenter<TState>`.** `TState` is a plain interface/object (e.g., `status`, `user: User | null`, `isSaving`, `errorMessage`).
- **No ViewModel class.** Expose Entities and plain screen-state fields directly on `TState`.
- **Immutable updates in React (`setState` / `replaceState`).** `useSyncExternalStore` compares snapshot references.
- **Direct updates in Vue (`setState` or mutate `this.state` + `notify()`).** The Vue adapter wraps the Presenter in `reactive()`.
- **No business logic.** If a method is more than "call Service, update state, handle errors," move it to the Service.
- **Calls Services, never Gateways.** API models die at the Service mapping boundary.
- **Registered transient in the container.** One Presenter per Stateful component mount.
- **Bus subscriptions in `onCreated`, cleanup in `onDestroyed`.**

## The abstract base class

```typescript
// src/infra/presenter/Presenter.ts

export type PresenterListener<TState> = (state: TState) => void;

export abstract class Presenter<TState> {
  private _state: TState;
  private listeners = new Set<PresenterListener<TState>>();
  private _isMounted = false;

  constructor(initialState: TState) {
    this._state = initialState;
  }

  onCreated(): void | Promise<void> {}
  onMounted(): void | Promise<void> {}
  onDestroyed(): void | Promise<void> {}

  get state(): TState {
    return this._state;
  }

  getState(): TState {
    return this._state;
  }

  subscribe(listener: PresenterListener<TState>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get isMounted(): boolean {
    return this._isMounted;
  }

  /** @internal Called by framework adapters — do not call from subclasses. */
  _markMounted(): void {
    this._isMounted = true;
  }

  /** @internal Called by framework adapters — do not call from subclasses. */
  _markUnmounted(): void {
    this._isMounted = false;
  }

  protected setState(patch: Partial<TState>): void {
    this._state = { ...this._state, ...patch };
    this.listeners.forEach((l) => l(this._state));
  }

  protected replaceState(next: TState): void {
    this._state = next;
    this.listeners.forEach((l) => l(this._state));
  }

  protected notify(): void {
    this.listeners.forEach((l) => l(this._state));
  }
}
```

## Canonical example

```typescript
// src/features/user/presentation/UserDetailPresenter.ts
import { Presenter } from "@/infra/presenter/Presenter";
import type { UserService } from "../domain/UserService";
import type { User, UserRole } from "../domain/User";

export type UserDetailState = {
  status: "idle" | "loading" | "loaded" | "error";
  user: User | null;
  currentUser: User | null;
  isSaving: boolean;
  errorMessage: string | null;
};

export class UserDetailPresenter extends Presenter<UserDetailState> {
  private userId = "";

  constructor(private readonly userService: UserService) {
    super({
      status: "idle",
      user: null,
      currentUser: null,
      isSaving: false,
      errorMessage: null,
    });
  }

  configure(userId: string, currentUser: User): void {
    this.userId = userId;
    this.setState({ currentUser });
  }

  override async onMounted(): Promise<void> {
    await this.loadUser();
  }

  async loadUser(): Promise<void> {
    this.setState({ status: "loading", errorMessage: null });
    try {
      const user = await this.userService.getUser(this.userId);
      this.setState({ status: "loaded", user });
    } catch (error) {
      this.setState({
        status: "error",
        errorMessage: error instanceof Error ? error.message : "Failed to load user.",
      });
    }
  }

  async changeRole(role: UserRole): Promise<void> {
    if (!this.state.user || !this.state.currentUser) return;
    this.setState({ isSaving: true, errorMessage: null });
    try {
      const updated = await this.userService.changeRole(
        this.state.user.id,
        role,
        this.state.currentUser,
      );
      this.setState({ user: updated });
    } catch (error) {
      this.setState({
        errorMessage: error instanceof Error ? error.message : "Failed to update role.",
      });
    } finally {
      this.setState({ isSaving: false });
    }
  }

  dismissError(): void {
    this.setState({ errorMessage: null });
  }
}
```

## Lifecycle semantics

| Hook | Fires when | Typical work |
|------|-----------|--------------|
| `onCreated` | DI container constructs the Presenter | Subscribe to event bus, register cross-cutting listeners |
| `onMounted` | Stateful component mounts | Fetch initial data, open screen-scoped subscriptions |
| `onDestroyed` | Stateful component unmounts | Cancel requests, close connections, unsubscribe bus, clear timers |

## Configuration vs. construction

Presenters are DI-resolved, so pass route params or per-render context via `configure(...)` (called synchronously before mount) or method arguments — never register route params in the container.

## What does NOT belong in a Presenter

- **API calls** — go through a Service.
- **Business/authorization rules** — enforced in the Service/Entity.
- **Ephemeral UI-only state** (hover, dropdown open, accordion toggle, local input draft) — components may hold that locally.
- **Routing** — the component handles navigation.

## Testing

Presenter unit tests are reserved for bug fixes or tricky lifecycle behavior (e.g. abort-on-unmount): construct with a mocked Service, assert state transitions and `subscribe` notifications. See `testing/06-unit-tests.md`.
