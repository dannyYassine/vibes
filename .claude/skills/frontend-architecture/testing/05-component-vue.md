# Vue Component Tests

**Path:** `src/features/<feature-name>/__tests__/<Feature>View.test.ts`

## Purpose

- **Stateful components:** verify rendering for given Presenter state and that user actions invoke the right Presenter methods. The Presenter is mocked via the test container; real Services and Gateways are not involved.
- **Presentation components:** mount directly with props (primitives and/or **Entities**); verify rendering and emitted events. No container needed.

## What's real, what's fake (Stateful components)

| Layer | In component tests |
|-------|--------------------|
| Service / Gateway | Not involved |
| Presenter | **Mocked** (fake instance extending `Presenter<TState>`) |
| Entity | **Real** (passed inside state or props) |
| Component (View) | **Real** Vue component |

## The test mount helper

```typescript
// src/__tests__/shared/mountWithContainer.ts
import { mount, type MountingOptions } from "@vue/test-utils";
import type { Component } from "vue";
import type { Container } from "@/infra/container/Container";
import { ContainerKey } from "@/infra/presenter/vue/useContainer";

export function mountWithContainer<TComponent extends Component>(
  component: TComponent,
  container: Container,
  options: MountingOptions<unknown> = {},
) {
  return mount(component, {
    ...options,
    global: {
      ...(options.global ?? {}),
      provide: {
        ...(options.global?.provide ?? {}),
        [ContainerKey as symbol]: container,
      },
    },
  });
}
```

## The fake presenter

The fake extends `Presenter<TState>` so `usePresenter`'s lifecycle hooks work without crashing. Action methods are `vi.fn()` spies.

```typescript
// src/features/user/__tests__/fakes/FakeUserFormPresenter.ts
import { vi } from "vitest";
import { Presenter } from "@/infra/presenter/Presenter";

export type UserFormState = {
  isSaving: boolean;
  errorMessage: string | null;
};

export class FakeUserFormPresenter extends Presenter<UserFormState> {
  configure = vi.fn();
  handleSave = vi.fn();
  dismissError = vi.fn();

  constructor(initial: UserFormState = { isSaving: false, errorMessage: null }) {
    super(initial);
  }

  setStateForTest(patch: Partial<UserFormState>): void {
    this.setState(patch);
  }
}
```

## Canonical example (Stateful component)

```typescript
// src/features/user/__tests__/UserFormView.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { nextTick } from "vue";
import { mountWithContainer } from "@/__tests__/shared/mountWithContainer";
import { Container } from "@/infra/container/Container";
import { FakeUserFormPresenter } from "./fakes/FakeUserFormPresenter";
import { UserFormPresenter } from "../presentation/UserFormPresenter";
import UserFormView from "../presentation/UserFormView.vue";

describe("UserFormView (Vue)", () => {
  let container: Container;
  let presenter: FakeUserFormPresenter;

  beforeEach(() => {
    container = new Container();
    presenter = new FakeUserFormPresenter();
    container.register(UserFormPresenter, () => presenter, "transient");
  });

  it("shows the error message when presenter state has one", async () => {
    presenter.setStateForTest({ errorMessage: "Network error" });
    const wrapper = mountWithContainer(UserFormView, container, {
      props: { userId: "user-1" },
    });
    await nextTick();

    expect(wrapper.text()).toContain("Network error");
  });

  it("calls handleSave with local draft values on submit", async () => {
    const wrapper = mountWithContainer(UserFormView, container, {
      props: { userId: "user-1" },
    });

    await wrapper.find('input[type="text"]').setValue("Jane Doe");
    await wrapper.find('input[type="number"]').setValue("1990");
    await wrapper.find("form").trigger("submit");

    expect(presenter.handleSave).toHaveBeenCalledWith("Jane Doe", "1990");
  });

  it("calls configure with the userId on mount", () => {
    mountWithContainer(UserFormView, container, {
      props: { userId: "user-42" },
    });

    expect(presenter.configure).toHaveBeenCalledWith("user-42");
  });
});
```

## Patterns to avoid

- **Don't use `wrapper.setData(...)`** — bypasses Presenter state and real user interaction.
- **Don't spy on the real Presenter** — substitute a fake via the container so real Services never fire.
- **Don't wrap Presentation component tests in a container** — pass props/Entities directly.

## Cross-framework parity

| Concept | React | Vue |
|---------|-------|-----|
| Mount helper | `renderWithContainer(ui, container)` | `mountWithContainer(component, container, options)` |
| Container provider | `<ContainerProvider>` | `provide: { [ContainerKey]: container }` |
| Fake Presenter | `createFakePresenter` (`Presenter<TState>`) | subclass of `Presenter<TState>` + `vi.fn()` actions |
| Drive state | `presenter.setStateForTest({...})` | `presenter.setStateForTest({...})` + `await nextTick()` |
| Assert Presenter call | `expect(presenter.handleSave).toHaveBeenCalledWith(...)` | identical |
