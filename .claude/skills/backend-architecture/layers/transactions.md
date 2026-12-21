# Transactions & Post-Commit Dispatch

## Rule

**Usecases own transaction boundaries.** When a usecase writes to multiple repositories (or updates state and dispatches events/jobs), wrap the write work in a single transaction and dispatch events/jobs **only after commit succeeds**.

## Why

- Repositories execute one persistence operation; they do not know if the caller needs atomicity across two writes.
- Dispatching an event or job **before commit** lets listeners/workers read uncommitted rows or act on work that later rolls back.

## Pattern

```text
usecase.execute(dto):
  1. run read checks / domain validation
  2. transaction.run(() => {
       repoA.save(entityA)
       repoB.save(entityB)
     })
  3. after commit: dispatch events / enqueue jobs
  4. return Output DTO / result
```

Inject a thin transaction/Unit-of-Work port when multiple writes must succeed or fail together. Single-repository atomic writes do not need a wrapper unless the driver requires it.

## Reliability for Deferred Work

- If losing an event/job on crash after commit is unacceptable, write an **outbox record inside the same transaction** and publish asynchronously from a worker.
- Keep **jobs idempotent** — queues deliver at-least-once; retrying a job must produce the same final state.

## Anti-patterns

| Anti-pattern | Fix |
|---|---|
| Repository starting/committing a multi-step business transaction | Lift transaction boundary to the usecase |
| Dispatching events or jobs inside an uncommitted DB transaction | Dispatch after commit, or persist to an outbox table in the transaction |
| External HTTP/SDK call held open inside a DB transaction | Call external API outside the transaction or via a deferred job |
| Non-idempotent job handler assuming exactly-once delivery | Deduplicate via idempotency key or unique constraint |
