from pathlib import Path

import pytest

from openeng.modules.enrichment.dtos.enrich_project_enrichment_dto import (
    EnrichProjectEnrichmentDto,
)
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)
from openeng.testing.container import build_test_container
from openeng.testing.fake_agent import FakeAgent
from openeng.testing.project import seed_project


async def test_writes_enrichment_artifact_with_detected_facts(tmp_path: Path):
    seed_project(tmp_path)
    agent = FakeAgent(reply="A small python project.")
    usecase = build_test_container(agent).resolve(EnrichProjectEnrichmentUseCase)

    enrichment = await usecase.execute(
        EnrichProjectEnrichmentDto(workspace=str(tmp_path))
    )

    assert enrichment.brief == "A small python project."
    assert enrichment.languages[0] == "python"
    assert enrichment.manifests == ["pyproject.toml"]
    assert (tmp_path / ".openeng" / "enrichment.json").is_file()
    assert agent.calls[0][0].name == "enrichment"
    assert agent.calls[0][0].read_only is True


async def test_agent_failure_writes_nothing(tmp_path: Path):
    seed_project(tmp_path)

    class FailingAgent(FakeAgent):
        async def ainvoke(self, definition, task):
            raise RuntimeError("provider down")

    usecase = build_test_container(FailingAgent()).resolve(EnrichProjectEnrichmentUseCase)

    with pytest.raises(RuntimeError, match="provider down"):
        await usecase.execute(EnrichProjectEnrichmentDto(workspace=str(tmp_path)))

    assert not (tmp_path / ".openeng" / "enrichment.json").exists()
