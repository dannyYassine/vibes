from pathlib import Path

import pytest

from openeng.errors import ArtifactMissingError
from openeng.modules.coding.dtos.apply_code_coding_dto import ApplyCodeCodingDto
from openeng.modules.coding.usecases.apply_code_coding_use_case import ApplyCodeCodingUseCase
from openeng.modules.enrichment.dtos.enrich_project_enrichment_dto import (
    EnrichProjectEnrichmentDto,
)
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)
from openeng.modules.planning.dtos.create_plan_planning_dto import CreatePlanPlanningDto
from openeng.modules.planning.usecases.create_plan_planning_use_case import (
    CreatePlanPlanningUseCase,
)
from openeng.testing.container import build_test_container
from openeng.testing.fake_agent import FakeAgent
from openeng.testing.project import seed_project


def prepared(tmp_path: Path, agent: FakeAgent):
    seed_project(tmp_path)
    container = build_test_container(agent)
    container.resolve(EnrichProjectEnrichmentUseCase).execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )
    container.resolve(CreatePlanPlanningUseCase).execute(
        CreatePlanPlanningDto(workspace=str(tmp_path), task="add a flag")
    )
    return container


def test_executes_plan_and_records_touched_files(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container = prepared(tmp_path, agent)

    result = container.resolve(ApplyCodeCodingUseCase).execute(
        ApplyCodeCodingDto(workspace=str(tmp_path))
    )

    assert result.summary.startswith("1. edit src/app.py")
    assert result.touched_files == ["src/app.py", "README.md"]
    assert (tmp_path / ".openeng" / "code-result.json").is_file()
    assert agent.calls[-1][0].name == "coding"
    assert agent.calls[-1][0].read_only is False


def test_missing_plan_points_at_the_plan_command(tmp_path: Path):
    seed_project(tmp_path)
    container = build_test_container(FakeAgent())
    container.resolve(EnrichProjectEnrichmentUseCase).execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )

    with pytest.raises(ArtifactMissingError, match="openeng plan"):
        container.resolve(ApplyCodeCodingUseCase).execute(
            ApplyCodeCodingDto(workspace=str(tmp_path))
        )
