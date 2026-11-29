"""RunService unit tests: history must never fail a phase."""

from openeng.modules.runs.models.run import Run
from openeng.modules.runs.repositories.run_repository import RunRepository
from openeng.modules.runs.services.run_service import RunService


class RecordingRunRepository(RunRepository):
    def __init__(self, error=None):
        self.runs: list[Run] = []
        self.error = error

    def save(self, run: Run) -> None:
        if self.error:
            raise self.error
        self.runs.append(run)


def test_record_saves_success():
    repository = RecordingRunRepository()

    with RunService(repository).record("planning", "/ws"):
        pass

    assert repository.runs[0].phase == "planning"
    assert repository.runs[0].status == "succeeded"
    assert repository.runs[0].finished_at is not None


def test_record_saves_failure_then_reraises():
    repository = RecordingRunRepository()

    try:
        with RunService(repository).record("coding", "/ws"):
            raise RuntimeError("agent exploded")
    except RuntimeError:
        pass

    assert repository.runs[0].status == "failed"
    assert "agent exploded" in repository.runs[0].summary


def test_history_outage_does_not_break_the_phase(capsys):
    repository = RecordingRunRepository(error=OSError("postgres down"))

    with RunService(repository).record("enrichment", "/ws"):
        pass

    assert "run history unavailable" in capsys.readouterr().err
