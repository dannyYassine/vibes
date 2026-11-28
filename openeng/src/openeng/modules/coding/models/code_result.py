"""Coding artifact: what the agent says it changed."""

from dataclasses import dataclass


@dataclass(frozen=True)
class CodeResult:
    workspace: str
    summary: str
    touched_files: list[str]

    def to_database(self) -> dict[str, object]:
        return {
            "workspace": self.workspace,
            "summary": self.summary,
            "touched_files": self.touched_files,
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "CodeResult":
        return cls(
            workspace=str(row["workspace"]),
            summary=str(row["summary"]),
            touched_files=[str(item) for item in row.get("touched_files") or []],  # type: ignore[union-attr]
        )
