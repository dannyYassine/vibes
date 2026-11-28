"""Enrichment module bindings."""

from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.enrichment.services.enrichment_phase_service import (
    EnrichmentPhaseService,
)
from openeng.modules.enrichment.services.enrichment_service import EnrichmentService
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_enrichment(container: Container) -> None:
    container.bind(EnrichmentService, lambda _: EnrichmentService())
    container.bind(
        EnrichmentPhaseService,
        lambda c: EnrichmentPhaseService(
            agent=c.resolve(Agent),
            agent_factory=c.resolve(AgentFactory),
            enrichment_service=c.resolve(EnrichmentService),
            files_service=c.resolve(WorkspaceFilesService),
            repository=c.resolve(WorkspaceRepository),
            run_service=c.resolve(RunService),
        ),
    )
    container.bind(
        EnrichProjectEnrichmentUseCase,
        lambda c: EnrichProjectEnrichmentUseCase(
            phase_service=c.resolve(EnrichmentPhaseService)
        ),
    )
