"""Runs module bindings: Postgres history, or a no-op sink when DATABASE_URL is unset."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.runs.repositories.null_run_repository import NullRunRepository
from openeng.modules.runs.repositories.postgres_run_repository import (
    PostgresRunRepository,
)
from openeng.modules.runs.repositories.run_repository import RunRepository
from openeng.modules.runs.services.run_service import RunService


def register_runs(container: Container, settings: Settings) -> None:
    if settings.database_url:
        container.bind(
            RunRepository, lambda _: PostgresRunRepository(settings.database_url or "")
        )
    else:
        container.bind(RunRepository, lambda _: NullRunRepository())
    container.bind(RunService, lambda c: RunService(c.resolve(RunRepository)))
