"""Run history sink used when no Postgres DSN is configured."""

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.run_repository import RunRepository


class NullRunRepository(RunRepository):
    def save(self, run: Run) -> None:
        return None
