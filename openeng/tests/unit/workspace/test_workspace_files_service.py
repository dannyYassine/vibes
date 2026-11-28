from pathlib import Path

import pytest

from openeng.config import Settings
from openeng.errors import WorkspaceNotFoundError
from openeng.modules.workspace.helpers.workspace_files_helper import WorkspaceFilesHelper
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def service(tmp_path: Path, **overrides) -> WorkspaceFilesService:
    settings = Settings(**{"max_files": 100, "max_file_bytes": 1000, **overrides})
    return WorkspaceFilesService(WorkspaceFilesHelper(), settings)


def test_scan_skips_vendored_dirs_and_secret_files(tmp_path: Path):
    (tmp_path / "src").mkdir()
    (tmp_path / "src" / "app.py").write_text("print('hi')")
    (tmp_path / "node_modules").mkdir()
    (tmp_path / "node_modules" / "x.js").write_text("noise")
    (tmp_path / ".env").write_text("SECRET=1")
    (tmp_path / "pyproject.toml").write_text("[project]\n")

    tree = service(tmp_path).scan(str(tmp_path))

    assert tree.paths == ["pyproject.toml", "src/app.py"]


def test_scan_truncates_at_max_files(tmp_path: Path):
    for index in range(5):
        (tmp_path / f"f{index}.py").write_text("x")

    tree = service(tmp_path, max_files=3).scan(str(tmp_path))

    assert len(tree.files) == 3
    assert tree.truncated is True


def test_oversized_and_binary_files_keep_no_content(tmp_path: Path):
    (tmp_path / "big.py").write_text("x" * 5000)
    (tmp_path / "blob.bin").write_bytes(b"\x00\x01binary")

    tree = service(tmp_path).scan(str(tmp_path))

    assert all(file.content is None for file in tree.files)


def test_missing_workspace_raises(tmp_path: Path):
    with pytest.raises(WorkspaceNotFoundError):
        service(tmp_path).scan(str(tmp_path / "nope"))


def test_render_context_includes_manifests_and_file_list(tmp_path: Path):
    (tmp_path / "pyproject.toml").write_text("[project]\nname='x'")
    (tmp_path / "src").mkdir()
    (tmp_path / "src" / "app.py").write_text("x")

    context = service(tmp_path).render_context(service(tmp_path).scan(str(tmp_path)))

    assert "### pyproject.toml" in context
    assert "src/app.py" in context
