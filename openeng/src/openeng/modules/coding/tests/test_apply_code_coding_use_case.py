from contextlib import asynccontextmanager
from pathlib import Path

import pytest

from openeng.errors import ArtifactMissingError
from openeng.modules.browser.services.browser_service import BrowserService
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


async def prepared(tmp_path: Path, agent: FakeAgent):
    seed_project(tmp_path)
    container = build_test_container(agent)
    await container.resolve(EnrichProjectEnrichmentUseCase).execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )
    await container.resolve(CreatePlanPlanningUseCase).execute(
        CreatePlanPlanningDto(workspace=str(tmp_path), task="add a flag")
    )
    return container


async def test_executes_plan_and_records_touched_files(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container = await prepared(tmp_path, agent)

    result = await container.resolve(ApplyCodeCodingUseCase).execute(
        ApplyCodeCodingDto(workspace=str(tmp_path))
    )

    assert result.summary.startswith("1. edit src/app.py")
    assert result.touched_files == ["src/app.py", "README.md"]
    assert (tmp_path / ".openeng" / "code-result.json").is_file()
    assert agent.calls[-1][0].name == "coding"
    assert agent.calls[-1][0].read_only is False


async def test_missing_plan_points_at_the_plan_command(tmp_path: Path):
    seed_project(tmp_path)
    container = build_test_container(FakeAgent())
    await container.resolve(EnrichProjectEnrichmentUseCase).execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )

    with pytest.raises(ArtifactMissingError, match="openeng plan"):
        await container.resolve(ApplyCodeCodingUseCase).execute(
            ApplyCodeCodingDto(workspace=str(tmp_path))
        )


class FakeTool:
    name = "browser_navigate"


class FakeBrowser:
    @asynccontextmanager
    async def tools(self):
        yield [FakeTool()]


async def test_browser_tools_are_passed_to_the_coding_agent(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py")
    container = await prepared(tmp_path, agent)
    container.bind(BrowserService, lambda _: FakeBrowser())

    await container.resolve(ApplyCodeCodingUseCase).execute(
        ApplyCodeCodingDto(workspace=str(tmp_path))
    )

    tools = agent.calls[-1][0].tools
    assert any(tool.name == "browser_navigate" for tool in tools)
