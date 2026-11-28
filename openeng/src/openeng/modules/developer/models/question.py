"""One question asked of the developer, and its answer."""

from dataclasses import dataclass, field
from datetime import UTC, datetime


@dataclass(frozen=True)
class Question:
    id: str
    workspace: str
    phase: str
    question: str
    context: str = ""
    options: list[str] = field(default_factory=list)
    answer: str | None = None
    status: str = "pending"
    asked_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    def answered(self, answer: str) -> "Question":
        from dataclasses import replace

        return replace(self, answer=answer, status="answered")

    def to_database(self) -> dict[str, object]:
        return {
            "id": self.id,
            "workspace": self.workspace,
            "phase": self.phase,
            "question": self.question,
            "context": self.context,
            "options": self.options,
            "answer": self.answer,
            "status": self.status,
            "asked_at": self.asked_at.isoformat(),
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "Question":
        return cls(
            id=str(row["id"]),
            workspace=str(row["workspace"]),
            phase=str(row["phase"]),
            question=str(row["question"]),
            context=str(row.get("context") or ""),
            options=[str(item) for item in row.get("options") or []],  # type: ignore[union-attr]
            answer=row.get("answer"),  # type: ignore[arg-type]
            status=str(row.get("status") or "pending"),
            asked_at=datetime.fromisoformat(str(row["asked_at"])),
        )
