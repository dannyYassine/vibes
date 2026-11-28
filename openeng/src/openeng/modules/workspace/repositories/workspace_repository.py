"""Repository contract for workspace artifacts, developer questions and file access."""

from abc import ABC, abstractmethod

from openeng.modules.coding.models.code_result import CodeResult
from openeng.modules.developer.models.question import Question
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.planning.models.plan import Plan


class WorkspaceRepository(ABC):
    @abstractmethod
    def save_enrichment(self, enrichment: Enrichment) -> None: ...

    @abstractmethod
    def load_enrichment(self, workspace: str) -> Enrichment | None: ...

    @abstractmethod
    def save_plan(self, plan: Plan) -> None: ...

    @abstractmethod
    def load_plan(self, workspace: str) -> Plan | None: ...

    @abstractmethod
    def save_code_result(self, result: CodeResult) -> None: ...

    @abstractmethod
    def load_code_result(self, workspace: str) -> CodeResult | None: ...

    @abstractmethod
    def append_question(self, question: Question) -> None: ...

    @abstractmethod
    def answer_question(self, workspace: str, question_id: str, answer: str) -> None: ...

    @abstractmethod
    def load_questions(self, workspace: str) -> list[Question]: ...
