"""Thin pathlib wrapper. No filtering, no caps, no policy — that is the service-helper's job."""

import os
from pathlib import Path


class WorkspaceFilesHelper:
    def exists(self, path: str) -> bool:
        return Path(path).exists()

    def is_dir(self, path: str) -> bool:
        return Path(path).is_dir()

    def resolve(self, path: str) -> str:
        return str(Path(path).resolve())

    def iter_files(self, root: str, skip_dirs: set[str] = frozenset()):
        """Yield (absolute path, size) for every regular file under root."""
        for current, dirs, names in os.walk(root):
            dirs[:] = [name for name in dirs if name not in skip_dirs]
            for name in names:
                full = Path(current) / name
                if full.is_file() and not full.is_symlink():
                    yield str(full), full.stat().st_size

    def read_text(self, path: str) -> str:
        return Path(path).read_text(encoding="utf-8", errors="replace")
