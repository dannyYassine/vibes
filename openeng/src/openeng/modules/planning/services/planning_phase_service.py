"""Planning phase logic. Shared by the standalone usecase and the pipeline graph."""

from openeng.errors import ArtifactMissingError
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.planning.models.plan import Plan
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService

PLANNING_TASK = "Write the implementation plan for the task above."


class PlanningPhaseService:
    def __init__(
        self,
        agent: Agent,
        agent_factory: AgentFactory,
        files_service: WorkspaceFilesService,
        repository: WorkspaceRepository,
        run_service: RunService,
    ) -> None:
        self._agent = agent
        self._agent_factory = agent_factory
        self._files_service = files_service
        self._repository = repository
        self._run_service = run_service

    async def run(self, workspace: str, task: str, feedback: str = "") -> Plan:
        workspace = self._files_service.ensure_workspace(workspace)
        enrichment = self._repository.load_enrichment(workspace)
        if enrichment is None:
            raise ArtifactMissingError("enrichment.json", f"enrich {workspace}")

        definition = self._agent_factory.planner_agent(
            workspace, enrichment, task, feedback
        )
        async with self._run_service.record("planning", workspace):
            markdown = await self._agent.ainvoke(definition, PLANNING_TASK)
        plan = Plan.from_agent_output(workspace, task, markdown)
        self._repository.save_plan(plan)
        return plan
