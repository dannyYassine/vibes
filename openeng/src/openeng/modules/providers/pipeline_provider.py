"""Pipeline module bindings: phase services, graph, driver, usecase."""

from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.browser.services.browser_service import BrowserService
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService
from openeng.modules.coding.services.coding_phase_service import CodingPhaseService
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.enrichment.services.enrichment_phase_service import (
    EnrichmentPhaseService,
)
from openeng.modules.enrichment.services.enrichment_service import EnrichmentService
from openeng.modules.pipeline.graphs.pipeline_graph import PipelineGraph
from openeng.modules.pipeline.services.pipeline_service import PipelineService
from openeng.modules.pipeline.usecases.run_pipeline_pipeline_use_case import (
    RunPipelinePipelineUseCase,
)
from openeng.modules.planning.services.planning_phase_service import PlanningPhaseService
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_pipeline(container: Container) -> None:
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
        PlanningPhaseService,
        lambda c: PlanningPhaseService(
            agent=c.resolve(Agent),
            agent_factory=c.resolve(AgentFactory),
            files_service=c.resolve(WorkspaceFilesService),
            repository=c.resolve(WorkspaceRepository),
            run_service=c.resolve(RunService),
        ),
    )
    container.bind(
        CodingPhaseService,
        lambda c: CodingPhaseService(
            agent=c.resolve(Agent),
            agent_factory=c.resolve(AgentFactory),
            files_service=c.resolve(WorkspaceFilesService),
            repository=c.resolve(WorkspaceRepository),
            run_service=c.resolve(RunService),
            developer_service=c.resolve(DeveloperService),
            browser_service=c.resolve(BrowserService),
        ),
    )
    container.bind(
        PipelineGraph,
        lambda c: PipelineGraph(
            enrichment=c.resolve(EnrichmentPhaseService),
            planning=c.resolve(PlanningPhaseService),
            coding=c.resolve(CodingPhaseService),
        ),
    )
    container.bind(
        PipelineService,
        lambda c: PipelineService(
            graph=c.resolve(PipelineGraph),
            developer_service=c.resolve(DeveloperService),
        ),
    )
    container.bind(
        RunPipelinePipelineUseCase,
        lambda c: RunPipelinePipelineUseCase(
            pipeline_service=c.resolve(PipelineService),
            checkpoint_service=c.resolve(CheckpointService),
        ),
    )
