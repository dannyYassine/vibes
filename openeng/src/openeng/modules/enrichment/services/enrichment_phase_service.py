"""Enrichment phase logic. Shared by the standalone usecase and the pipeline graph."""

import asyncio

from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.enrichment.services.enrichment_service import EnrichmentService
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService

ENRICHMENT_TASK = (
    "Write the project brief for this repository, following your instructions exactly."
)


class EnrichmentPhaseService:
    def __init__(
        self,
        agent: Agent,
        agent_factory: AgentFactory,
        enrichment_service: EnrichmentService,
        files_service: WorkspaceFilesService,
        repository: WorkspaceRepository,
        run_service: RunService,
    ) -> None:
        self._agent = agent
        self._agent_factory = agent_factory
        self._enrichment_service = enrichment_service
        self._files_service = files_service
        self._repository = repository
        self._run_service = run_service

    async def run(self, workspace: str, feedback: str = "") -> Enrichment:
        tree = await asyncio.to_thread(self._files_service.scan, workspace)
        context = await asyncio.to_thread(self._files_service.render_context, tree)
        definition = self._agent_factory.enrichment_agent(tree.root, context, feedback)
        async with self._run_service.record("enrichment", tree.root):
            brief = await self._agent.ainvoke(definition, ENRICHMENT_TASK)
        enrichment = self._enrichment_service.create(tree, brief)
        self._repository.save_enrichment(enrichment)
        return enrichment
