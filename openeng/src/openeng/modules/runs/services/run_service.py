"""Records one row per phase run. Bookkeeping only — never fails the phase."""

import sys
from collections.abc import Iterator
from contextlib import contextmanager

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.run_repository import RunRepository


class RunService:
    def __init__(self, repository: RunRepository) -> None:
        self._repository = repository

    @contextmanager
    def record(self, phase: str, workspace: str) -> Iterator[None]:
        run = Run(phase=phase, workspace=workspace)
        try:
            yield
        except Exception as error:
            self._save(run.finish("failed", str(error)[:500]))
            raise
        self._save(run.finish("succeeded"))

    def _save(self, run: Run) -> None:
        try:
            self._repository.save(run)
        except Exception as error:
            print(f"openeng: run history unavailable: {error}", file=sys.stderr)
