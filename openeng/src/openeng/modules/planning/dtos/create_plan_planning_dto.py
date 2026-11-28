"""Input for the planning usecase."""

from dataclasses import dataclass


@dataclass(frozen=True)
class CreatePlanPlanningDto:
    workspace: str
    task: str
