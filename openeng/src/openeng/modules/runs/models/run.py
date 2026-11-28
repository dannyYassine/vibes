"""One recorded phase run."""

from dataclasses import dataclass, field, replace
from datetime import UTC, datetime


@dataclass(frozen=True)
class Run:
    phase: str
    workspace: str
    status: str = "running"
    summary: str = ""
    started_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    finished_at: datetime | None = None

    def finish(self, status: str, summary: str = "") -> "Run":
        return replace(
            self, status=status, summary=summary, finished_at=datetime.now(UTC)
        )

    def to_database(self) -> dict[str, object]:
        return {
            "phase": self.phase,
            "workspace": self.workspace,
            "status": self.status,
            "summary": self.summary,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "Run":
        return cls(
            phase=str(row["phase"]),
            workspace=str(row["workspace"]),
            status=str(row["status"]),
            summary=str(row.get("summary") or ""),
            started_at=row["started_at"],  # type: ignore[arg-type]
            finished_at=row.get("finished_at"),  # type: ignore[arg-type]
        )
