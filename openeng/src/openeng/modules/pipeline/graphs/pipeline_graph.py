"""The LangGraph wiring: enrich -> review -> plan -> review -> code, with interrupts at reviews.

`interrupt()` pauses the graph and returns the developer's answer when the graph is resumed with
`Command(resume=...)`. A blank answer means approve. A non-blank answer is fed back into the same
phase, which re-runs with that feedback.
"""

from typing import Any

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from openeng.modules.coding.services.coding_phase_service import CodingPhaseService
from openeng.modules.enrichment.services.enrichment_phase_service import (
    EnrichmentPhaseService,
)
from openeng.modules.pipeline.models.pipeline_state import PipelineState
from openeng.modules.planning.services.planning_phase_service import (
    PlanningPhaseService,
)


class PipelineGraph:
    def __init__(
        self,
        enrichment: EnrichmentPhaseService,
        planning: PlanningPhaseService,
        coding: CodingPhaseService,
    ) -> None:
        self._enrichment = enrichment
        self._planning = planning
        self._coding = coding

    def build(self, checkpointer: Any | None = None) -> Any:
        graph = StateGraph(PipelineState)
        graph.add_node("enrich", self._enrich)
        graph.add_node("review_enrichment", self._review_enrichment)
        graph.add_node("plan", self._plan)
        graph.add_node("review_plan", self._review_plan)
        graph.add_node("code", self._code)

        graph.add_edge(START, "enrich")
        graph.add_edge("enrich", "review_enrichment")
        graph.add_conditional_edges(
            "review_enrichment",
            self._route,
            {"retry": "enrich", "next": "plan"},
        )
        graph.add_edge("plan", "review_plan")
        graph.add_conditional_edges(
            "review_plan",
            self._route,
            {"retry": "plan", "next": "code"},
        )
        graph.add_edge("code", END)
        return graph.compile(checkpointer=checkpointer)

    async def _enrich(self, state: PipelineState) -> dict[str, Any]:
        enrichment = await self._enrichment.run(
            state["workspace"], state.get("feedback", "")
        )
        return {
            "enrichment_brief": enrichment.brief,
            "current_phase": "enrichment",
            "approval": "",
        }

    async def _plan(self, state: PipelineState) -> dict[str, Any]:
        plan = await self._planning.run(
            state["workspace"], state["task"], state.get("feedback", "")
        )
        return {
            "plan_markdown": plan.markdown,
            "current_phase": "planning",
            "approval": "",
        }

    async def _code(self, state: PipelineState) -> dict[str, Any]:
        result = await self._coding.run(state["workspace"], state.get("feedback", ""))
        return {
            "code_summary": result.summary,
            "touched_files": result.touched_files,
            "current_phase": "coding",
        }

    async def _review_enrichment(self, state: PipelineState) -> dict[str, Any]:
        answer = interrupt(
            {
                "phase": "enrichment",
                "body": state.get("enrichment_brief", ""),
                "question": (
                    "Approve the enrichment brief? "
                    "Blank approves, otherwise say what to change."
                ),
            }
        )
        return {"approval": str(answer or ""), "feedback": str(answer or "")}

    async def _review_plan(self, state: PipelineState) -> dict[str, Any]:
        answer = interrupt(
            {
                "phase": "planning",
                "body": state.get("plan_markdown", ""),
                "question": (
                    "Approve the plan? "
                    "Blank approves, otherwise say what to change."
                ),
            }
        )
        return {"approval": str(answer or ""), "feedback": str(answer or "")}

    def _route(self, state: PipelineState) -> str:
        return "retry" if state.get("approval") else "next"
