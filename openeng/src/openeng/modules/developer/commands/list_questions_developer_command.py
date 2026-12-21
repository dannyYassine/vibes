"""CLI delivery: list the questions the agent asked the developer."""

import argparse

from openeng.modules.developer.models.question import Question
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


class ListQuestionsDeveloperCommand:
    def __init__(
        self, repository: WorkspaceRepository, files_service: WorkspaceFilesService
    ) -> None:
        self._repository = repository
        self._files_service = files_service

    def configure(self, parser: argparse.ArgumentParser) -> None:
        parser.add_argument("workspace", help="path to the project")

    async def handle(self, args: argparse.Namespace) -> int:
        workspace = self._files_service.ensure_workspace(args.workspace)
        questions = self._repository.load_questions(workspace)
        if not questions:
            print("no questions recorded")
            return 0
        for question in questions:
            print(self._render(question))
        return 0

    def _render(self, question: Question) -> str:
        answer = question.answer if question.answer else "(unanswered)"
        return (
            f"[{question.phase}] {question.question}\n"
            f"  answer: {answer}"
        )
