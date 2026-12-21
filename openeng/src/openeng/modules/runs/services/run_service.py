"""Records one row per phase run. Bookkeeping only — never fails the phase."""

import asyncio
import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.run_repository import RunRepository


class RunService:
    def __init__(self, repository: RunRepository) -> None:
        self._repository = repository

    @asynccontextmanager
    async def record(self, phase: str, workspace: str) -> AsyncIterator[None]:
        run = Run(phase=phase, workspace=workspace)
        try:
            yield
        except Exception as error:
            await self._save(run.finish("failed", str(error)[:500]))
            raise
        await self._save(run.finish("succeeded"))

    async def _save(self, run: Run) -> None:
        try:
            await asyncio.to_thread(self._repository.save, run)
        except Exception as error:
            print(f"openeng: run history unavailable: {error}", file=sys.stderr)
