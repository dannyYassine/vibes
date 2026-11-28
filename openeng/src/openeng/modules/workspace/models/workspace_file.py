"""Workspace file model: one path plus its text content."""

from dataclasses import dataclass


@dataclass(frozen=True)
class WorkspaceFile:
    path: str
    size: int
    content: str | None = None

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "WorkspaceFile":
        return cls(
            path=str(row["path"]),
            size=int(row.get("size") or 0),  # type: ignore[arg-type]
            content=row.get("content"),  # type: ignore[arg-type]
        )
