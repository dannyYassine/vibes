"""DeveloperService unit tests: record before asking, persist answers, degrade without a TTY."""

from pathlib import Path

import pytest

from openeng.errors import DeveloperUnavailableError
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.workspace.repositories.file_workspace_repository import (
    FileWorkspaceRepository,
)
from openeng.testing.scripted_prompt import ScriptedPromptHelper


def test_records_question_and_persists_answer(tmp_path: Path):
    helper = ScriptedPromptHelper(answers=["use option A"])
    repository = FileWorkspaceRepository()
    service = DeveloperService(helper, repository)

    answer = service.ask(
        str(tmp_path),
        "coding",
        "which option?",
        context="found two paths",
        options=["A", "B"],
    )

    assert answer == "use option A"
    questions = repository.load_questions(str(tmp_path))
    assert questions[0].status == "answered"
    assert questions[0].answer == "use option A"
    assert any("found two paths" in line for line in helper.printed)
    assert any("options: A, B" in line for line in helper.printed)


def test_non_interactive_records_pending_and_raises(tmp_path: Path):
    repository = FileWorkspaceRepository()
    service = DeveloperService(ScriptedPromptHelper(interactive=False), repository)

    with pytest.raises(DeveloperUnavailableError):
        service.ask(str(tmp_path), "coding", "which option?")

    questions = repository.load_questions(str(tmp_path))
    assert questions[0].status == "pending"
    assert questions[0].answer is None
