"""Postgres run history, opt in with: uv run pytest -m integration_db"""

import os

import pytest

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.postgres_run_repository import (
    PostgresRunRepository,
)

pytestmark = pytest.mark.integration_db


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="needs DATABASE_URL")
def test_saves_and_finishes_a_run():
    dsn = os.environ["DATABASE_URL"]
    repository = PostgresRunRepository(dsn)

    repository.save(Run(phase="planning", workspace="/ws").finish("succeeded", "ok"))

    import psycopg

    with psycopg.connect(dsn) as connection, connection.cursor() as cursor:
        cursor.execute("SELECT status FROM runs ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
    assert row == ("succeeded",)
