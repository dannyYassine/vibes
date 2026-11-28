from pathlib import Path

from openeng.modules.coding.models.code_result import CodeResult
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.planning.models.plan import Plan
from openeng.modules.workspace.models.workspace_file import WorkspaceFile
from openeng.modules.workspace.models.workspace_tree import WorkspaceTree
from openeng.modules.workspace.repositories.file_workspace_repository import (
    FileWorkspaceRepository,
)


def enrichment(root: Path) -> Enrichment:
    tree = WorkspaceTree(
        root=str(root), files=[WorkspaceFile(path="a.py", size=1, content="x")]
    )
    return Enrichment(
        workspace=str(root),
        languages=["python"],
        manifests=["pyproject.toml"],
        brief="b",
        tree=tree,
    )


def test_enrichment_round_trips(tmp_path: Path):
    repository = FileWorkspaceRepository()

    repository.save_enrichment(enrichment(tmp_path))

    loaded = repository.load_enrichment(str(tmp_path))
    assert loaded is not None
    # content is deliberately not persisted, only path and size
    assert loaded.workspace == str(tmp_path)
    assert loaded.languages == ["python"]
    assert loaded.tree.paths == ["a.py"]
    assert (tmp_path / ".openeng" / "enrichment.json").is_file()


def test_plan_round_trips(tmp_path: Path):
    repository = FileWorkspaceRepository()
    plan = Plan.from_agent_output(str(tmp_path), "task", "1. edit a.py\n2. test it")

    repository.save_plan(plan)

    loaded = repository.load_plan(str(tmp_path))
    assert loaded == plan
    assert loaded.steps == ["edit a.py", "test it"]


def test_code_result_round_trips(tmp_path: Path):
    repository = FileWorkspaceRepository()
    result = CodeResult(
        workspace=str(tmp_path), summary="did it", touched_files=["a.py"]
    )

    repository.save_code_result(result)

    assert repository.load_code_result(str(tmp_path)) == result


def test_missing_artifacts_return_none(tmp_path: Path):
    repository = FileWorkspaceRepository()

    assert repository.load_enrichment(str(tmp_path)) is None
    assert repository.load_plan(str(tmp_path)) is None
    assert repository.load_code_result(str(tmp_path)) is None
