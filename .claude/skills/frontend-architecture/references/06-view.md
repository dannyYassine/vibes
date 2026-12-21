# Layer 5: Components (Views)

**Path:** `src/features/user/presentation/<Name>.vue` (or `.tsx`)

## Responsibility

**Components are Views.** There is no ViewModel layer. Every component falls into one of two buckets (details in `07-view-components.md`):

1. **Stateful component** — binds to a Presenter via `usePresenter(Token)`. Coordinates loading/error state, Entities, and user actions.
2. **Presentation component** — has no Presenter. Receives props (primitives and/or domain **Entities**) and emits callbacks/events.

Both buckets may keep **internal UI state** (e.g., modal open, hover, active tab, disclosure toggle, local draft input string). Domain state, server state, and cross-view state stay in Presenters, Services, or Stores.

## Strict rules

- **Never construct a Presenter with `new`.** Stateful components always use `usePresenter(Token)`.
- **Pass the Presenter token (class), not an instance.** The adapter resolves it from DI and manages lifecycle.
- **Allowed imports:**
  - Stateful component: Presenter token, Entity types, child Presentation components, framework adapter.
  - Presentation component: Entity types, child Presentation components, feature EventBus (when deeply nested), framework primitives.
  - **Forbidden in any component:** Service, Gateway, API model, direct `container.resolve(...)`.
- **Internal UI state only.** Keep ephemeral UI toggles and draft inputs local; send domain intents/mutations to the Presenter.
- **No business logic.** Authorization, invariants, and persistence belong in Entities and Services.

## Canonical Stateful component (Vue)

```vue
<!-- src/features/user/presentation/UserDetailView.vue -->
<script setup lang="ts">
import { ref } from "vue";
import { usePresenter } from "@/infra/presenter/vue/usePresenter";
import { UserDetailPresenter } from "./UserDetailPresenter";
import type { User, UserRole } from "../domain/User";
import UserRoleMenu from "./UserRoleMenu.vue";

const props = defineProps<{ userId: string; currentUser: User }>();

const presenter = usePresenter(UserDetailPresenter, {
  configure: (p) => p.configure(props.userId, props.currentUser),
});

// Internal UI state is allowed
const isDetailsExpanded = ref(false);
</script>

<template>
  <p v-if="presenter.state.status === 'loading'">Loading…</p>
  <div v-else-if="presenter.state.status === 'error'">
    <p>{{ presenter.state.errorMessage }}</p>
    <button @click="presenter.dismissError()">Dismiss</button>
  </div>
  <section v-else-if="presenter.state.user">
    <h1>{{ presenter.state.user.fullName }}</h1>
    <button @click="isDetailsExpanded = !isDetailsExpanded">
      {{ isDetailsExpanded ? "Hide" : "Show" }} details
    </button>
    <UserRoleMenu
      v-if="isDetailsExpanded"
      :user="presenter.state.user"
      :disabled="presenter.state.isSaving"
      @change-role="(role: UserRole) => presenter.changeRole(role)"
    />
  </section>
</template>
```

## Framework-specific details

- Vue: `frameworks/vue/usePresenter.md`
- React: `frameworks/react/usePresenter.md`

## What does NOT belong in a component

- **`new SomePresenter(...)` or `container.resolve(...)`** — always use `usePresenter(Token)`.
- **Imports from data/service layers** (`UserGateway`, `UserApiModel`, `UserService`).
- **API calls or business rules.**
- **Domain/server state stored only in component state** — lift it to the Presenter or Store.

## Testing

- **Stateful components:** render inside a test container with a fake Presenter (extending `Presenter<TState>`); assert rendered output and Presenter method calls.
- **Presentation components:** render directly with props (primitives and/or Entities); assert rendered output and emitted events.
