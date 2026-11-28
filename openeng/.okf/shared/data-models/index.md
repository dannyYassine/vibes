# Data Models

Dataclasses and TypedDicts that cross module boundaries. All are plain Python; none import an SDK.

* [AgentDefinition](/shared/data-models/agent-definition.md) - Frozen input for one agent run.
* [Enrichment](/shared/data-models/enrichment.md) - Project brief plus detected languages, manifests, and scan tree.
* [Plan](/shared/data-models/plan.md) - Task, plan markdown, and parsed steps.
* [CodeResult](/shared/data-models/code-result.md) - Coding summary and touched files.
* [Question](/shared/data-models/question.md) - One developer question and its answer.
* [Run](/shared/data-models/run.md) - One phase run record for Postgres.
* [Workspace scan models](/shared/data-models/workspace-scan.md) - `WorkspaceFile` and `WorkspaceTree`.
* [PipelineState](/shared/data-models/pipeline-state.md) - LangGraph state for the review pipeline.
