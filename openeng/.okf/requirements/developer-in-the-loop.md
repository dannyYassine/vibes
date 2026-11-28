---
type: Requirement
title: Developer in the loop
description: The pipeline pauses after enrichment and planning for terminal review, and the coding agent can ask the developer a question when the brief and plan do not cover something.
tags: [requirement, human-in-the-loop, review, interrupts]
status: stable
generated: { by: okf-sync/v3, at: "2026-11-27T23:27:09Z" }
---

# Description

The user needs control at the points where an autonomous coding agent is most likely to go wrong:

- after enrichment, before planning,
- after planning, before any file is edited,
- during coding, when the agent finds something the brief and plan do not cover.

The first two are review gates. The third is a tool call. Both must be auditable after the run.

# Acceptance Criteria

1. `openeng run` pauses after enrichment and prints the brief plus a question.
2. A blank line approves and advances to planning.
3. A non-blank answer is fed back into enrichment, which re-runs and asks again.
4. The same behavior applies after planning, before coding.
5. `--auto` approves every review without asking.
6. During coding, the agent has an `ask_developer(question, context)` tool.
7. Every question is recorded in `.openeng/questions.json` before it is asked.
8. The recorded question includes id, workspace, phase, question, context, options, answer, status, and timestamp.
9. `openeng questions <workspace>` lists recorded questions and answers.
10. Without an interactive terminal, the coding question fails with `DeveloperUnavailableError` and the question remains recorded as pending.
11. A pipeline cannot loop forever: reviews are capped at 10 rounds.

# Priority

High.

# Stakeholder

The developer supervising the run.

# Features

- [Pipeline](/features/pipeline/feature.md)
- [Developer](/features/developer/feature.md)
- [Coding](/features/coding/feature.md)

# Related

- [Pipeline graph](/architecture/pipeline-graph.md)
- [Question model](/shared/data-models/question.md)
