"""Enrichment artifact: what the project is, so later phases do not re-scan blind."""

from dataclasses import dataclass

from openeng.modules.workspace.models.workspace_tree import WorkspaceTree


@dataclass(frozen=True)
class Enrichment:
    workspace: str
    languages: list[str]
    manifests: list[str]
    brief: str
    tree: WorkspaceTree

    def to_database(self) -> dict[str, object]:
        return {
            "workspace": self.workspace,
            "languages": self.languages,
            "manifests": self.manifests,
            "brief": self.brief,
            "tree": self.tree.to_database(),
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "Enrichment":
        return cls(
            workspace=str(row["workspace"]),
            languages=[str(item) for item in row.get("languages") or []],  # type: ignore[union-attr]
            manifests=[str(item) for item in row.get("manifests") or []],  # type: ignore[union-attr]
            brief=str(row["brief"]),
            tree=WorkspaceTree.from_database(row["tree"]),  # type: ignore[arg-type]
        )
