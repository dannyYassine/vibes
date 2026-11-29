"""Small project fixture used by phase integration tests."""

from pathlib import Path


def seed_project(root: Path) -> None:
    (root / "src").mkdir(parents=True, exist_ok=True)
    (root / "src" / "app.py").write_text("def main():\n    return 1\n")
    (root / "pyproject.toml").write_text('[project]\nname = "demo"\n')
    (root / "README.md").write_text("# demo\n")
