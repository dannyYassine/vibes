# Component Taxonomy (Stateful vs Presentation)

Components **are** Views. Every component belongs to exactly one of **two buckets**:

| Bucket | Uses Presenter? | Receives | May hold internal UI state? |
|---|---|---|---|
| **Stateful** | Yes — `usePresenter(Token)` | Route/context props (IDs, Entities) | Yes (modal open, active tab, draft input, etc.) |
| **Presentation** | No | Props (primitives and/or domain **Entities**) + emits callbacks | Yes (hover, focus, expand/collapse, draft input, etc.) |

## 1. Stateful component

Owns a Presenter via `usePresenter(Token)`. Bridges async state, Entities, Stores, and Bus subscriptions to the component tree.

**Allowed imports:** Presenter token, Entity types, child Presentation components, framework adapter.

```vue
<!-- src/features/user/presentation/UserDetailView.vue -->
<script setup lang="ts">
import { usePresenter } from "@/infra/presenter/vue/usePresenter";
import { UserDetailPresenter } from "./UserDetailPresenter";
import type { User } from "../domain/User";
import UserCard from "./UserCard.vue";

const props = defineProps<{ userId: string; currentUser: User }>();

const presenter = usePresenter(UserDetailPresenter, {
  configure: (p) => p.configure(props.userId, props.currentUser),
});
</script>

<template>
  <UserCard
    v-if="presenter.state.user"
    :user="presenter.state.user"
    :saving="presenter.state.isSaving"
    @select-role="(role) => presenter.changeRole(role)"
  />
</template>
```

## 2. Presentation component

No Presenter. Receives primitives and/or domain **Entities** as props, emits callbacks/events upward, and may hold local ephemeral UI state.

**Allowed imports:** Entity types, child Presentation components, feature EventBus (only when deeply nested), framework primitives.

```vue
<!-- src/features/user/presentation/UserCard.vue -->
<script setup lang="ts">
import { ref } from "vue";
import type { User, UserRole } from "../domain/User";

defineProps<{ user: User; saving?: boolean }>();
const emit = defineEmits<{ selectRole: [role: UserRole] }>();

// Internal UI state is fine here
const menuOpen = ref(false);
</script>

<template>
  <article class="card">
    <h3>{{ user.fullName }}</h3>
    <p>{{ user.email }}</p>
    <button type="button" @click="menuOpen = !menuOpen">Role</button>
    <div v-if="menuOpen">
      <button :disabled="saving" @click="emit('selectRole', 'admin')">Make admin</button>
    </div>
  </article>
</template>
```

## EventBus (deeply nested Presentation → Stateful Presenter)

Use a feature-scoped typed `EventBus` when emitting through 3+ intermediate Presentation components gets noisy:

```typescript
// src/features/user/presentation/userFormBus.ts
import { EventBus } from "@/infra/events/EventBus";

export type UserFormBusEvents = {
  addressRemoved: { itemId: string };
  addressMadePrimary: { itemId: string };
};
export const userFormBus = new EventBus<UserFormBusEvents>();
```

- Events carry **IDs**, not full objects.
- Feature-scoped singleton (not global event soup).
- Stateful component's Presenter subscribes in `onCreated` and unsubscribes in `onDestroyed`.

## Global Store

**Path:** `src/features/<feature>/state/<Feature>Store.ts` — optional singleton holding Entities shared across unrelated views (e.g., session user). Updated by Services or Presenters after success.

## Decision table

| Situation | Mechanism |
|---|---|
| Component needs async work, Services, Store, or screen lifecycle | **Stateful** component (`usePresenter`) |
| Reusable display/form UI, no Service needed | **Presentation** component (props + emits) |
| Modal open, active tab, hover, local draft input | Internal UI state inside the component |
| Child-to-parent action 1–2 levels deep | Props callback / emit |
| Action from 3+ levels deep | Feature `EventBus` event with `{ itemId }` → Presenter |
| Entity shared across unrelated screens | Global Store |

## Anti-patterns

- **Presentation component importing a Service/Gateway/Presenter.** Promote it to Stateful instead.
- **Putting domain/server state in local component state.** Keep server truth in Presenter/Store; only ephemeral UI state is local.
- **Bus events carrying whole objects instead of IDs.**
- **Prop-drilling callbacks through 4+ levels** when a feature EventBus fits better.
