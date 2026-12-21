"""Coding module bindings."""

from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.browser.services.browser_service import BrowserService
from openeng.modules.coding.services.coding_phase_service import CodingPhaseService
from openeng.modules.coding.usecases.apply_code_coding_use_case import ApplyCodeCodingUseCase
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_coding(container: Container) -> None:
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
        ApplyCodeCodingUseCase,
        lambda c: ApplyCodeCodingUseCase(
            phase_service=c.resolve(CodingPhaseService)
        ),
    )
