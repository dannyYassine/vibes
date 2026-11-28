"""Postgres run history. Creates its table on first write; one connection per save."""

import psycopg

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.run_repository import RunRepository

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
    id BIGSERIAL PRIMARY KEY,
    phase TEXT NOT NULL,
    workspace TEXT NOT NULL,
    status TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ
)
"""

INSERT = """
INSERT INTO runs (phase, workspace, status, summary, started_at, finished_at)
VALUES (%s, %s, %s, %s, %s, %s)
"""


class PostgresRunRepository(RunRepository):
    def __init__(self, dsn: str) -> None:
        self._dsn = dsn
        self._ready = False

    def save(self, run: Run) -> None:
        with psycopg.connect(self._dsn) as connection, connection.cursor() as cursor:
            if not self._ready:
                cursor.execute(SCHEMA)
                self._ready = True
            cursor.execute(
                INSERT,
                (
                    run.phase,
                    run.workspace,
                    run.status,
                    run.summary,
                    run.started_at,
                    run.finished_at,
                ),
            )
