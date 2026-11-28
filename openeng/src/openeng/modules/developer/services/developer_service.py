"""Service-helper paired 1:1 with TerminalPromptHelper.

Owns the communication policy: record the question before asking, refuse to guess when there is
no terminal, and persist the answer so the exchange is auditable after the run.
"""

from uuid import uuid4

from openeng.errors import DeveloperUnavailableError
from openeng.modules.developer.helpers.terminal_prompt_helper import (
    TerminalPromptHelper,
)
from openeng.modules.developer.models.question import Question
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository


class DeveloperService:
    def __init__(
        self, helper: TerminalPromptHelper, repository: WorkspaceRepository
    ) -> None:
        self._helper = helper
        self._repository = repository

    def ask(
        self,
        workspace: str,
        phase: str,
        question: str,
        context: str = "",
        options: list[str] | None = None,
    ) -> str:
        record = Question(
            id=uuid4().hex[:12],
            workspace=workspace,
            phase=phase,
            question=question,
            context=context,
            options=options or [],
        )
        self._repository.append_question(record)
        if not self._helper.is_interactive():
            raise DeveloperUnavailableError(record.id)

        self._render(record)
        answer = self._helper.read_line().strip()
        self._repository.answer_question(workspace, record.id, answer)
        return answer

    def _render(self, record: Question) -> None:
        self._helper.print_line("")
        self._helper.print_line(f"[{record.phase}] the agent needs a decision:")
        if record.context:
            self._helper.print_line(record.context)
        self._helper.print_line(record.question)
        if record.options:
            self._helper.print_line(f"options: {', '.join(record.options)}")
        self._helper.print_line("answer (blank = approve):")
