"""Input for the pipeline usecase."""

from dataclasses import dataclass


@dataclass(frozen=True)
class RunPipelineDto:
    workspace: str
    task: str
    auto: bool = False
