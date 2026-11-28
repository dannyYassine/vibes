"""Workspace scan result: the files the enrichment phase may look at."""

from dataclasses import dataclass, field

from openeng.modules.workspace.models.workspace_file import WorkspaceFile


@dataclass(frozen=True)
class WorkspaceTree:
    root: str
    files: list[WorkspaceFile] = field(default_factory=list)
    truncated: bool = False

    @property
    def paths(self) -> list[str]:
        return [file.path for file in self.files]

    def by_name(self, *names: str) -> list[WorkspaceFile]:
        wanted = set(names)
        return [file for file in self.files if file.path.rsplit("/", 1)[-1] in wanted]

    def to_database(self) -> dict[str, object]:
        return {
            "root": self.root,
            "truncated": self.truncated,
            "files": [{"path": f.path, "size": f.size} for f in self.files],
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "WorkspaceTree":
        raw_files = row.get("files") or []
        return cls(
            root=str(row["root"]),
            files=[WorkspaceFile.from_database(f) for f in raw_files],  # type: ignore[union-attr]
            truncated=bool(row.get("truncated")),
        )
