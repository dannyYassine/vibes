"""Shared test wiring: real services and repository, FakeAgent at the LLM boundary."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.browser.helpers.mcp_browser_helper import McpBrowserHelper
from openeng.modules.browser.services.browser_service import BrowserService
from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService
from openeng.modules.coding.services.coding_phase_service import CodingPhaseService
from openeng.modules.coding.usecases.apply_code_coding_use_case import ApplyCodeCodingUseCase
from openeng.modules.developer.helpers.terminal_prompt_helper import (
    TerminalPromptHelper,
)
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.enrichment.services.enrichment_phase_service import (
    EnrichmentPhaseService,
)
from openeng.modules.enrichment.services.enrichment_service import EnrichmentService
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)
from openeng.modules.pipeline.graphs.pipeline_graph import PipelineGraph
from openeng.modules.pipeline.services.pipeline_service import PipelineService
from openeng.modules.pipeline.usecases.run_pipeline_pipeline_use_case import (
    RunPipelinePipelineUseCase,
)
from openeng.modules.planning.services.planning_phase_service import PlanningPhaseService
from openeng.modules.planning.usecases.create_plan_planning_use_case import (
    CreatePlanPlanningUseCase,
)
from openeng.modules.providers.application_provider import build_container
from openeng.modules.runs.repositories.null_run_repository import NullRunRepository
from openeng.modules.runs.repositories.run_repository import RunRepository
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.helpers.workspace_files_helper import WorkspaceFilesHelper
from openeng.modules.workspace.repositories.file_workspace_repository import (
    FileWorkspaceRepository,
)
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService
from openeng.testing.fake_agent import FakeAgent
from openeng.testing.scripted_prompt import ScriptedPromptHelper


def build_test_container(
    agent: FakeAgent,
    settings: Settings | None = None,
    run_repository: RunRepository | None = None,
    prompt_helper: ScriptedPromptHelper | TerminalPromptHelper | None = None,
) -> Container:
    settings = settings or Settings()
    container = build_container(settings)
    container.bind(Settings, lambda _: settings)
    container.bind(WorkspaceFilesHelper, lambda _: WorkspaceFilesHelper())
    container.bind(
        WorkspaceFilesService,
        lambda c: WorkspaceFilesService(c.resolve(WorkspaceFilesHelper), settings),
    )
    container.bind(WorkspaceRepository, lambda _: FileWorkspaceRepository())
    container.bind(AgentFactory, lambda _: AgentFactory(settings))
    container.bind(Agent, lambda _: agent)
    container.bind(EnrichmentService, lambda _: EnrichmentService())
    container.bind(McpBrowserHelper, lambda _: McpBrowserHelper(settings))
    container.bind(
        BrowserService,
        lambda c: BrowserService(c.resolve(McpBrowserHelper), settings),
    )
    container.bind(
        RedisCheckpointHelper, lambda _: RedisCheckpointHelper(Settings(redis_url=None))
    )
    container.bind(
        CheckpointService,
        lambda c: CheckpointService(c.resolve(RedisCheckpointHelper)),
    )
    container.bind(RunRepository, lambda _: run_repository or NullRunRepository())
    container.bind(RunService, lambda c: RunService(c.resolve(RunRepository)))
    container.bind(
        TerminalPromptHelper, lambda _: prompt_helper or ScriptedPromptHelper()
    )
    container.bind(
        DeveloperService,
        lambda c: DeveloperService(
            c.resolve(TerminalPromptHelper), c.resolve(WorkspaceRepository)
        ),
    )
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
        EnrichProjectEnrichmentUseCase,
        lambda c: EnrichProjectEnrichmentUseCase(
            phase_service=c.resolve(EnrichmentPhaseService)
        ),
    )
    container.bind(
        CreatePlanPlanningUseCase,
        lambda c: CreatePlanPlanningUseCase(
            phase_service=c.resolve(PlanningPhaseService)
        ),
    )
    container.bind(
        ApplyCodeCodingUseCase,
        lambda c: ApplyCodeCodingUseCase(phase_service=c.resolve(CodingPhaseService)),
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
    return container
