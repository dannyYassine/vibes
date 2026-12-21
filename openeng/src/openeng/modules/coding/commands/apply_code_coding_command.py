"""CLI delivery for the coding phase."""

import argparse

from openeng.modules.coding.dtos.apply_code_coding_dto import ApplyCodeCodingDto
from openeng.modules.coding.usecases.apply_code_coding_use_case import ApplyCodeCodingUseCase


class ApplyCodeCodingCommand:
    def __init__(self, usecase: ApplyCodeCodingUseCase) -> None:
        self._usecase = usecase

    def configure(self, parser: argparse.ArgumentParser) -> None:
        parser.add_argument("workspace", help="path to the project")

    async def handle(self, args: argparse.Namespace) -> int:
        result = await self._usecase.execute(ApplyCodeCodingDto(workspace=args.workspace))
        print(result.summary)
        if result.touched_files:
            print("touched:")
            for path in result.touched_files:
                print(f"  {path}")
        print("wrote .openeng/code-result.json")
        return 0
