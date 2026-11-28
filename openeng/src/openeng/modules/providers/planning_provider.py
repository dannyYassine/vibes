"""Planning module bindings."""

from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.planning.services.planning_phase_service import PlanningPhaseService
from openeng.modules.planning.usecases.create_plan_planning_use_case import (
    CreatePlanPlanningUseCase,
)
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_planning(container: Container) -> None:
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
        CreatePlanPlanningUseCase,
        lambda c: CreatePlanPlanningUseCase(
            phase_service=c.resolve(PlanningPhaseService)
        ),
    )
