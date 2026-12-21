"""Service-helper: drives the phase graph, turning each interrupt into a developer question.

LangGraph pauses at `interrupt()`; this service reads the paused state, asks the developer through
DeveloperService, and resumes with `Command(resume=answer)`. It loops until the graph finishes, so
a review that asks for changes re-runs the phase and pauses again.
"""

import asyncio
from typing import Any
from uuid import uuid4

from langchain_core.runnables import RunnableConfig
from langgraph.types import Command

from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.pipeline.graphs.pipeline_graph import PipelineGraph

MAX_REVIEW_ROUNDS = 10


class PipelineService:
    def __init__(
        self, graph: PipelineGraph, developer_service: DeveloperService
    ) -> None:
        self._graph = graph
        self._developer_service = developer_service

    async def run(
        self,
        workspace: str,
        task: str,
        checkpointer: Any,
        auto: bool = False,
    ) -> dict[str, Any]:
        graph = self._graph.build(checkpointer=checkpointer)
        # unique per run: a rerun must not inherit the previous run's feedback/approval state
        config: RunnableConfig = {
            "configurable": {"thread_id": f"pipeline:{uuid4().hex}"}
        }
        result = await graph.ainvoke(
            {"workspace": workspace, "task": task, "auto": auto}, config
        )

        for _ in range(MAX_REVIEW_ROUNDS):
            snapshot = await graph.aget_state(config)
            if not snapshot.interrupts:
                return dict(result)
            payload = snapshot.interrupts[0].value
            answer = "" if auto else await self._ask(workspace, payload)
            result = await graph.ainvoke(Command(resume=answer), config)

        raise RuntimeError("too many developer review rounds")

    async def _ask(self, workspace: str, payload: dict[str, Any]) -> str:
        return await asyncio.to_thread(
            self._developer_service.ask,
            workspace=workspace,
            phase=str(payload.get("phase", "review")),
            question=str(payload.get("question", "Approve?")),
            context=str(payload.get("body", "")),
        )
