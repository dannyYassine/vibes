"""Core service: derives project facts from the scanned workspace tree. No SDK, no helper."""

from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.workspace.models.workspace_tree import WorkspaceTree

LANGUAGE_BY_SUFFIX = {
    ".py": "python",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".js": "javascript",
    ".jsx": "javascript",
    ".go": "go",
    ".rs": "rust",
    ".java": "java",
    ".kt": "kotlin",
    ".rb": "ruby",
    ".php": "php",
    ".cs": "csharp",
    ".swift": "swift",
    ".c": "c",
    ".h": "c",
    ".cpp": "cpp",
    ".hpp": "cpp",
    ".sh": "shell",
}

MANIFESTS = (
    "pyproject.toml",
    "package.json",
    "go.mod",
    "Cargo.toml",
    "pom.xml",
    "build.gradle",
    "requirements.txt",
    "Gemfile",
    "composer.json",
)


class EnrichmentService:
    def create(self, tree: WorkspaceTree, brief: str) -> Enrichment:
        return Enrichment(
            workspace=tree.root,
            languages=self._languages(tree),
            manifests=[file.path for file in tree.by_name(*MANIFESTS)],
            brief=brief,
            tree=tree,
        )

    def _languages(self, tree: WorkspaceTree) -> list[str]:
        counts: dict[str, int] = {}
        for file in tree.files:
            suffix = "." + file.path.rsplit(".", 1)[-1] if "." in file.path else ""
            language = LANGUAGE_BY_SUFFIX.get(suffix.lower())
            if language:
                counts[language] = counts.get(language, 0) + 1
        return [language for language, _ in sorted(counts.items(), key=lambda kv: -kv[1])]
