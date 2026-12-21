"""CLI delivery for the planning phase."""

import argparse

from openeng.modules.planning.dtos.create_plan_planning_dto import CreatePlanPlanningDto
from openeng.modules.planning.usecases.create_plan_planning_use_case import (
    CreatePlanPlanningUseCase,
)


class CreatePlanPlanningCommand:
    def __init__(self, usecase: CreatePlanPlanningUseCase) -> None:
        self._usecase = usecase

    def configure(self, parser: argparse.ArgumentParser) -> None:
        parser.add_argument("workspace", help="path to the project")
        parser.add_argument("task", help="what to implement")

    async def handle(self, args: argparse.Namespace) -> int:
        plan = await self._usecase.execute(
            CreatePlanPlanningDto(workspace=args.workspace, task=args.task)
        )
        print(f"plan for: {plan.task}")
        for index, step in enumerate(plan.steps, start=1):
            print(f"  {index}. {step}")
        print(f"steps: {len(plan.steps)}")
        print("wrote .openeng/plan.json")
        return 0
