"""Planning usecase: one intent, delegates to the phase service."""

from openeng.modules.planning.dtos.create_plan_planning_dto import CreatePlanPlanningDto
from openeng.modules.planning.models.plan import Plan
from openeng.modules.planning.services.planning_phase_service import PlanningPhaseService


class CreatePlanPlanningUseCase:
    def __init__(self, phase_service: PlanningPhaseService) -> None:
        self._phase_service = phase_service

    async def execute(self, dto: CreatePlanPlanningDto) -> Plan:
        return await self._phase_service.run(dto.workspace, dto.task)
