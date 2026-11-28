"""Service-helper paired 1:1 with WorkspaceFilesHelper.

Owns the scan policy: skipped directories, secret files, binary detection, file-count and
per-file byte caps, and path containment.
"""

import fnmatch

from openeng.config import Settings
from openeng.errors import WorkspaceNotFoundError
from openeng.modules.workspace.helpers.workspace_files_helper import WorkspaceFilesHelper
from openeng.modules.workspace.models.workspace_file import WorkspaceFile
from openeng.modules.workspace.models.workspace_tree import WorkspaceTree

SKIP_DIRS = {
    ".git",
    ".hg",
    ".svn",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    ".pytest_cache",
    ".ruff_cache",
    ".mypy_cache",
    ".openeng",
    "dist",
    "build",
    "target",
    ".next",
    ".turbo",
    "coverage",
}

SKIP_FILE_GLOBS = (
    ".env",
    ".env.*",
    "*.pem",
    "*.key",
    "*.p12",
    "*.pfx",
    "id_rsa*",
    "*.lock",
    "*.min.js",
    "*.min.css",
    "*.map",
)

BINARY_SUFFIXES = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".ico",
    ".pdf",
    ".zip",
    ".gz",
    ".tar",
    ".whl",
    ".so",
    ".dylib",
    ".dll",
    ".pyc",
    ".woff",
    ".woff2",
    ".ttf",
    ".mp4",
    ".mp3",
    ".sqlite",
    ".db",
}


class WorkspaceFilesService:
    def __init__(self, helper: WorkspaceFilesHelper, settings: Settings) -> None:
        self._helper = helper
        self._settings = settings

    def ensure_workspace(self, workspace: str) -> str:
        if not self._helper.exists(workspace) or not self._helper.is_dir(workspace):
            raise WorkspaceNotFoundError(workspace)
        return self._helper.resolve(workspace)

    def scan(self, workspace: str) -> WorkspaceTree:
        root = self.ensure_workspace(workspace)
        files: list[WorkspaceFile] = []
        truncated = False

        for absolute, size in self._helper.iter_files(root, SKIP_DIRS):
            relative = absolute[len(root) :].lstrip("/")
            if self._skipped(relative):
                continue
            if len(files) >= self._settings.max_files:
                truncated = True
                break
            content = None
            if size <= self._settings.max_file_bytes:
                content = self._helper.read_text(absolute)
                if "\x00" in content[:1024]:
                    content = None
            files.append(WorkspaceFile(path=relative, size=size, content=content))

        files.sort(key=lambda file: file.path)
        return WorkspaceTree(root=root, files=files, truncated=truncated)

    def _skipped(self, relative_path: str) -> bool:
        name = relative_path.rsplit("/", 1)[-1]
        suffix = "." + name.rsplit(".", 1)[-1].lower() if "." in name else ""
        if suffix in BINARY_SUFFIXES:
            return True
        return any(fnmatch.fnmatch(name, pattern) for pattern in SKIP_FILE_GLOBS)

    def render_context(self, tree: WorkspaceTree) -> str:
        """Compact text digest of the tree for the enrichment prompt."""
        lines = [f"root: {tree.root}", f"files: {len(tree.files)}", ""]
        budget = self._settings.summary_chars

        manifests = tree.by_name(
            "pyproject.toml",
            "package.json",
            "go.mod",
            "Cargo.toml",
            "pom.xml",
            "build.gradle",
            "requirements.txt",
            "README.md",
            "AGENTS.md",
            "CLAUDE.md",
            "Makefile",
            "Dockerfile",
            "docker-compose.yml",
        )
        for file in manifests:
            if file.content is None or budget <= 0:
                continue
            excerpt = file.content[: min(len(file.content), 4000, budget)]
            budget -= len(excerpt)
            lines.append(f"### {file.path}\n{excerpt}\n")

        lines.append("### file list")
        for file in tree.files:
            if budget <= 0:
                lines.append(f"... {len(tree.files)} files total (truncated)")
                break
            entry = f"{file.path} ({file.size}b)"
            budget -= len(entry)
            lines.append(entry)

        return "\n".join(lines)
