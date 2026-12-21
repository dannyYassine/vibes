"""Run all three phases as one intent, pausing for the developer between them."""

from langgraph.checkpoint.memory import InMemorySaver

from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService
from openeng.modules.pipeline.dtos.run_pipeline_dto import RunPipelineDto
from openeng.modules.pipeline.models.pipeline_state import PipelineState
from openeng.modules.pipeline.services.pipeline_service import PipelineService


class RunPipelinePipelineUseCase:
    def __init__(
        self, pipeline_service: PipelineService, checkpoint_service: CheckpointService
    ) -> None:
        self._pipeline_service = pipeline_service
        self._checkpoint_service = checkpoint_service

    async def execute(self, dto: RunPipelineDto) -> PipelineState:
        async with self._checkpoint_service.checkpointer() as checkpointer:
            # in-process memory is enough for one run; Redis only adds resume-after-crash
            state = await self._pipeline_service.run(
                dto.workspace,
                dto.task,
                checkpointer or InMemorySaver(),
                auto=dto.auto,
            )
        return PipelineState(**state)  # type: ignore[typeddict-item]
