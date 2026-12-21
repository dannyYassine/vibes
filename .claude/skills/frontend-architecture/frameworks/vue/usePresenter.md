# Vue Framework Adapter

**Path:** `src/infra/presenter/vue/`

This reference describes how Vue 3 Views bind to Presenters. It covers:

1. The `usePresenter` composable — resolves a Presenter from the DI container, wraps it in Vue's `reactive()`, and manages its lifecycle
2. The container injection key and `provideContainer` helper
3. Why Vue's `reactive()` makes `presenter.state` directly bindable

## Why Vue's composables are a natural fit

Vue's composables solve exactly the problem that Presenter lifecycle integration creates. When a composable calls `onMounted` or `onUnmounted` internally, those hooks automatically tie to the **calling component's lifecycle** — no manual effect plumbing required. This means `usePresenter` can be a drop-in composable that returns the presenter itself, and the Presenter's `onMounted`/`onDestroyed` fire automatically because the composable wires them into Vue's lifecycle for you.

Vue also doesn't have React's Strict Mode double-mount, so lifecycle hooks fire exactly once per real mount — no idempotency concerns from the framework side.

## Strict rules

- **Never `new` a Presenter inside a component.** Always go through `usePresenter` so the container resolves it and lifecycle hooks fire correctly.
- **The composable accepts a Presenter token (the class), not an instance.** Passing the class lets the composable resolve a fresh instance from the container per mount.
- **The Presenter is built exactly once per component mount.** It survives re-renders.
- **Lifecycle hooks fire in this order:** `onCreated` (synchronously after construction, inside the composable call) → `onMounted` (Vue's `onMounted` hook) → `onDestroyed` (Vue's `onUnmounted` hook).
- **Stateful components read state through `presenter.state.*`.** Never call `presenter.getState()` in templates and never wrap the returned presenter in `ref`/`shallowRef` yourself.
- **Internal UI state** (hover, modal open, active tab, local draft inputs) may live in `ref(...)` inside the component.

## The `usePresenter` composable

```typescript
// src/infra/presenter/vue/usePresenter.ts
import { reactive, onMounted, onUnmounted } from "vue";
import type { Presenter } from "../Presenter";
import type { Token } from "@/infra/container/Container";
import { useContainer } from "./useContainer";

export type UsePresenterOptions<TPresenter> = {
  /**
   * Synchronous configuration callback. Runs exactly once after the Presenter
   * is constructed and before `onMounted`. Use this to call `presenter.configure(...)`
   * with per-render context (route params, current user, etc.).
   */
  configure?: (presenter: TPresenter) => void;
};

/**
 * Resolves a Presenter from the DI container, wraps it in `reactive()`,
 * manages lifecycle. Returns the SAME presenter instance — reactive proxy.
 * View binds: v-model="localDraft", @click="presenter.handleSave(localDraft)", reads presenter.state.*.
 */
export function usePresenter<TPresenter extends Presenter<unknown>>(
  Token: Token<TPresenter>,
  options: UsePresenterOptions<TPresenter> = {},
): TPresenter {
  const container = useContainer();
  const presenter = container.resolve(Token);

  options.configure?.(presenter);

  Promise.resolve(presenter.onCreated()).catch((err) => {
    console.error(`[usePresenter] ${Token.name}.onCreated threw:`, err);
  });

  onMounted(() => {
    presenter._markMounted();
    Promise.resolve(presenter.onMounted()).catch((err) => {
      console.error(`[usePresenter] ${Token.name}.onMounted threw:`, err);
    });
  });

  onUnmounted(() => {
    presenter._markUnmounted();
    Promise.resolve(presenter.onDestroyed()).catch((err) => {
      console.error(`[usePresenter] ${Token.name}.onDestroyed threw:`, err);
    });
  });

  return reactive(presenter) as TPresenter;
}
```

## Why `reactive(presenter)`

The Presenter owns `state` — a plain typed object holding domain Entities, primitives, and screen flags (`status`, `isSaving`, `errorMessage`). Wrapping the **Presenter** in Vue's `reactive()` means reads of `presenter.state.*` stay reactive automatically. Call `setState(patch)` (or mutate `this.state` + `notify()`) in Presenter methods.

You never need to wrap `state` separately. Vue's `reactive()` proxies deeply, so `presenter.state.user` is reactive on access.

**Dates caveat:** Vue's `reactive()` proxy can break `Date` method calls in rare cases — prefer immutable replacement or `toRaw()` if a component calls methods on a proxied `Date`.

## Lifecycle wiring

Identical to the framework-agnostic contract: `onCreated` fires synchronously during setup (wrapped in `Promise.resolve` so async overrides don't produce unhandled rejections) → `_markMounted()` + `onMounted` in Vue's `onMounted` → `_markUnmounted()` + `onDestroyed` in Vue's `onUnmounted`.

Vue has no Strict Mode double-mount. Hooks fire once per real mount/unmount cycle.

## The container injection key and helpers

Vue's `provide`/`inject` is the idiomatic way to thread a singleton through the component tree. We use a typed `InjectionKey` so consumers get full TypeScript inference.

```typescript
// src/infra/presenter/vue/useContainer.ts
import { inject, provide, type InjectionKey, type App } from "vue";
import type { Container } from "@/infra/container/Container";

export const ContainerKey: InjectionKey<Container> = Symbol("Container");

/**
 * Provides the container to descendants. Call this from the app root or
 * from a layout component that wraps the routes needing access.
 */
export function provideContainer(container: Container): void {
  provide(ContainerKey, container);
}

/**
 * Resolves the container injected by an ancestor.
 * Throws a clear error if no provider is present — usually means the
 * app forgot to install the container at the root.
 */
export function useContainer(): Container {
  const container = inject(ContainerKey);
  if (!container) {
    throw new Error(
      "useContainer must be called inside a component tree that has " +
        "called provideContainer(container) — typically from the app root.",
    );
  }
  return container;
}

/**
 * Optional Vue plugin form, for projects that prefer `app.use(...)`
 * over an explicit provideContainer call in the root component.
 */
export function containerPlugin(container: Container) {
  return {
    install(app: App) {
      app.provide(ContainerKey, container);
    },
  };
}
```

## App bootstrap

Two equivalent ways to install the container:

**Plugin form (preferred for most apps):**

```typescript
// src/main.ts
import { createApp } from "vue";
import { bootstrapContainer } from "@/infra/container/bootstrap";
import { containerPlugin } from "@/infra/presenter/vue/useContainer";
import App from "./App.vue";

const container = bootstrapContainer();

createApp(App).use(containerPlugin(container)).mount("#app");
```

**Composition root component form (if you need conditional provisioning):**

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import { bootstrapContainer } from "@/infra/container/bootstrap";
import { provideContainer } from "@/infra/presenter/vue/useContainer";
import RouterView from "./RouterView.vue";

const container = bootstrapContainer();
provideContainer(container);
</script>

<template>
  <RouterView />
</template>
```

## Canonical View example

```vue
<!-- src/features/user/presentation/UserFormView.vue -->
<script setup lang="ts">
import { ref } from "vue";
import { usePresenter } from "@/infra/presenter/vue/usePresenter";
import { UserFormPresenter } from "./UserFormPresenter";

const props = defineProps<{ userId: string }>();

const presenter = usePresenter(UserFormPresenter, {
  configure: (p) => p.configure(props.userId),
});

// Local draft input state is allowed inside the component
const fullName = ref("");
const birthYear = ref("");
</script>

<template>
  <form @submit.prevent="presenter.handleSave(fullName, birthYear)">
    <label>
      Full Name:
      <input v-model="fullName" type="text" />
    </label>

    <label>
      Birth Year:
      <input v-model="birthYear" type="number" />
    </label>

    <p v-if="presenter.state.errorMessage" class="error">
      {{ presenter.state.errorMessage }}
    </p>

    <button type="submit" :disabled="!fullName.trim() || presenter.state.isSaving">
      {{ presenter.state.isSaving ? "Saving…" : "Save Profile" }}
    </button>
  </form>
</template>
```

Note how clean the script section is. Local draft input stays inside the component; screen state (`isSaving`, `errorMessage`, Entities) comes from `presenter.state`; actions call Presenter methods.

## Common mistakes

- **Calling `presenter.getState()` in templates** instead of `presenter.state.*`. The direct call returns a raw, unproxied reference — no reactivity.
- **Passing a presenter instance to the composable** instead of the class token. The composable can only manage lifecycle if it owns construction.
- **Constructing presenters in components** with `new UserFormPresenter(...)`. Bypasses the container and breaks dependency substitution in tests.
- **Wrapping the presenter in `ref`/`shallowRef` yourself** instead of using the reactive proxy `usePresenter` already returns. Double-wrapping creates two sources of truth.
- **Forgetting to install the container at the root.** `useContainer` throws a clear error in this case — but it's an easy mistake in test setups.

## Testing Views with the composable

For Stateful component tests, build a test container with a fake presenter (`Presenter<TState>` with controllable state and `vi.fn()` actions) — see `testing/05-component-vue.md`. Presentation components need no container; pass props (primitives/Entities) directly.

```typescript
import { mount } from "@vue/test-utils";
import { Container } from "@/infra/container/Container";
import { ContainerKey } from "@/infra/presenter/vue/useContainer";
import { UserFormPresenter } from "@/features/user/presentation/UserFormPresenter";
import { FakeUserFormPresenter } from "@/features/user/__tests__/fakes/FakeUserFormPresenter";
import UserFormView from "@/features/user/presentation/UserFormView.vue";

test("UserFormView renders error from presenter state", () => {
  const container = new Container();
  const fakePresenter = new FakeUserFormPresenter({ isSaving: false, errorMessage: "Save failed" });
  container.register(UserFormPresenter, () => fakePresenter, "transient");

  const wrapper = mount(UserFormView, {
    props: { userId: "user-1" },
    global: {
      provide: { [ContainerKey as symbol]: container },
    },
  });

  expect(wrapper.text()).toContain("Save failed");
});
```

## Cross-framework parity

Both adapters expose the same `usePresenter(Token, { configure })` signature. The state model deliberately diverges:

| Concept          | React                                                     | Vue                                                          |
| ---------------- | --------------------------------------------------------- | ------------------------------------------------------------ |
| Hook             | `usePresenter(Token, { configure })`                      | `usePresenter(Token, { configure })`                         |
| Returns          | `{ presenter, state }` — state via `useSyncExternalStore` | presenter wrapped in `reactive()` — read `presenter.state.*` |
| State updates    | Presenter calls `setState(patch)` (immutable)             | Presenter calls `setState(patch)` or mutates + `notify()`    |
| Container access | `useContainer()`                                          | `useContainer()`                                             |
| Provider         | `<ContainerProvider container={c}>`                       | `provideContainer(c)` / `app.use(containerPlugin(c))`        |
| Configure        | `{ configure: (p) => ... }`                               | `{ configure: (p) => ... }`                                  |

**Why the divergence:** React's `useSyncExternalStore` requires the snapshot reference to change for re-renders, so React presenters must use immutable `setState`. Vue's reactive proxy tracks mutations automatically. The base `Presenter` class supports both styles (`setState` + `notify`), so Layers 0 through 4 are identical across frameworks.
