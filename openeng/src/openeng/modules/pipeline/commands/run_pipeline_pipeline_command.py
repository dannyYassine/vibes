"""CLI delivery for the full pipeline."""

import argparse

from openeng.modules.pipeline.dtos.run_pipeline_dto import RunPipelineDto
from openeng.modules.pipeline.usecases.run_pipeline_pipeline_use_case import (
    RunPipelinePipelineUseCase,
)


class RunPipelinePipelineCommand:
    def __init__(self, usecase: RunPipelinePipelineUseCase) -> None:
        self._usecase = usecase

    def configure(self, parser: argparse.ArgumentParser) -> None:
        parser.add_argument("workspace", help="path to the project")
        parser.add_argument("task", help="what to implement")
        parser.add_argument(
            "--auto",
            action="store_true",
            help="skip developer reviews; approve every phase automatically",
        )

    async def handle(self, args: argparse.Namespace) -> int:
        state = await self._usecase.execute(
            RunPipelineDto(workspace=args.workspace, task=args.task, auto=args.auto)
        )
        print("")
        print("pipeline finished")
        print("phases: enrichment -> planning -> coding")
        print(f"files touched: {', '.join(state.get('touched_files') or []) or 'none'}")
        return 0
