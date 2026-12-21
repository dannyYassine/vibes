"""Builds the AgentDefinition for each phase. Pure — no SDK calls, no I/O."""

from langchain_core.tools import BaseTool

from openeng.config import Settings
from openeng.modules.agent.models.agent_definition import AgentDefinition
from openeng.modules.coding.prompts import coder_system_prompt
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.enrichment.prompts import enrichment_system_prompt
from openeng.modules.planning.models.plan import Plan
from openeng.modules.planning.prompts import planner_system_prompt


class AgentFactory:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def enrichment_agent(
        self, workspace: str, context: str, feedback: str = ""
    ) -> AgentDefinition:
        return AgentDefinition(
            name="enrichment",
            model=self._settings.model,
            system_prompt=enrichment_system_prompt(context, feedback),
            workspace=workspace,
            read_only=True,
        )

    def planner_agent(
        self, workspace: str, enrichment: Enrichment, task: str, feedback: str = ""
    ) -> AgentDefinition:
        return AgentDefinition(
            name="planning",
            model=self._settings.model,
            system_prompt=planner_system_prompt(enrichment.brief, task, feedback),
            workspace=workspace,
            read_only=True,
        )

    def coder_agent(
        self,
        workspace: str,
        enrichment: Enrichment,
        plan: Plan,
        feedback: str = "",
        tools: list[BaseTool] | None = None,
    ) -> AgentDefinition:
        return AgentDefinition(
            name="coding",
            model=self._settings.model,
            system_prompt=coder_system_prompt(
                enrichment.brief, plan.markdown, feedback, self._settings.preview_url
            ),
            workspace=workspace,
            read_only=False,
            tools=tools or [],
        )
