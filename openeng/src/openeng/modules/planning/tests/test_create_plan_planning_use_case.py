from pathlib import Path

import pytest

from openeng.errors import ArtifactMissingError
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


async def test_writes_plan_with_steps_from_agent_markdown(tmp_path: Path):
    seed_project(tmp_path)
    agent = FakeAgent(reply="1. edit src/app.py to add a flag\n2. add a test in tests/")
    container = build_test_container(agent)
    await container.resolve(EnrichProjectEnrichmentUseCase).execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )

    plan = await container.resolve(CreatePlanPlanningUseCase).execute(
        CreatePlanPlanningDto(workspace=str(tmp_path), task="add a flag")
    )

    assert plan.task == "add a flag"
    assert plan.steps == ["edit src/app.py to add a flag", "add a test in tests/"]
    assert (tmp_path / ".openeng" / "plan.json").is_file()
    assert agent.calls[-1][0].name == "planning"
    assert agent.calls[-1][0].read_only is True


async def test_missing_enrichment_points_at_the_enrich_command(tmp_path: Path):
    seed_project(tmp_path)
    usecase = build_test_container(FakeAgent()).resolve(CreatePlanPlanningUseCase)

    with pytest.raises(ArtifactMissingError, match="openeng enrich"):
        await usecase.execute(CreatePlanPlanningDto(workspace=str(tmp_path), task="x"))
