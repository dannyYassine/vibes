"""JSON-file implementation of WorkspaceRepository. Writes atomically under .openeng/."""

import json
import os
import tempfile
from pathlib import Path

from openeng.modules.coding.models.code_result import CodeResult
from openeng.modules.developer.models.question import Question
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.planning.models.plan import Plan
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository

ARTIFACT_DIR = ".openeng"
ENRICHMENT_FILE = "enrichment.json"
PLAN_FILE = "plan.json"
CODE_RESULT_FILE = "code-result.json"
QUESTIONS_FILE = "questions.json"


class FileWorkspaceRepository(WorkspaceRepository):
    def save_enrichment(self, enrichment: Enrichment) -> None:
        self._write(enrichment.workspace, ENRICHMENT_FILE, enrichment.to_database())

    def load_enrichment(self, workspace: str) -> Enrichment | None:
        row = self._read(workspace, ENRICHMENT_FILE)
        return Enrichment.from_database(row) if row else None

    def save_plan(self, plan: Plan) -> None:
        self._write(plan.workspace, PLAN_FILE, plan.to_database())

    def load_plan(self, workspace: str) -> Plan | None:
        row = self._read(workspace, PLAN_FILE)
        return Plan.from_database(row) if row else None

    def save_code_result(self, result: CodeResult) -> None:
        self._write(result.workspace, CODE_RESULT_FILE, result.to_database())

    def load_code_result(self, workspace: str) -> CodeResult | None:
        row = self._read(workspace, CODE_RESULT_FILE)
        return CodeResult.from_database(row) if row else None

    def append_question(self, question: Question) -> None:
        questions = self.load_questions(question.workspace)
        questions.append(question)
        self._write(
            question.workspace,
            QUESTIONS_FILE,
            {"questions": [item.to_database() for item in questions]},
        )

    def answer_question(self, workspace: str, question_id: str, answer: str) -> None:
        questions = [
            item.answered(answer) if item.id == question_id else item
            for item in self.load_questions(workspace)
        ]
        self._write(
            workspace,
            QUESTIONS_FILE,
            {"questions": [item.to_database() for item in questions]},
        )

    def load_questions(self, workspace: str) -> list[Question]:
        row = self._read(workspace, QUESTIONS_FILE)
        if not row:
            return []
        return [Question.from_database(item) for item in row.get("questions") or []]  # type: ignore[union-attr]

    def _write(self, workspace: str, name: str, payload: dict[str, object]) -> None:
        directory = Path(workspace) / ARTIFACT_DIR
        directory.mkdir(parents=True, exist_ok=True)
        target = directory / name
        handle, temporary = tempfile.mkstemp(dir=directory, suffix=".tmp")
        try:
            with os.fdopen(handle, "w", encoding="utf-8") as file:
                json.dump(payload, file, indent=2, ensure_ascii=False)
                file.write("\n")
            os.replace(temporary, target)
        except BaseException:
            os.unlink(temporary)
            raise

    def _read(self, workspace: str, name: str) -> dict[str, object] | None:
        path = Path(workspace) / ARTIFACT_DIR / name
        if not path.is_file():
            return None
        with path.open(encoding="utf-8") as file:
            return json.load(file)
