"""Pipeline integration: interrupts, review feedback loops, auto mode."""

from contextlib import asynccontextmanager
from pathlib import Path

from langgraph.checkpoint.memory import InMemorySaver

from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService
from openeng.modules.pipeline.dtos.run_pipeline_dto import RunPipelineDto
from openeng.modules.pipeline.services.pipeline_service import PipelineService
from openeng.modules.pipeline.usecases.run_pipeline_pipeline_use_case import (
    RunPipelinePipelineUseCase,
)
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.testing.container import build_test_container
from openeng.testing.fake_agent import FakeAgent
from openeng.testing.project import seed_project
from openeng.testing.scripted_prompt import ScriptedPromptHelper


class MemoryCheckpoints(CheckpointService):
    def __init__(self) -> None:
        pass

    @asynccontextmanager
    async def checkpointer(self):
        yield InMemorySaver()


class _NoCheckpoints(CheckpointService):
    def __init__(self) -> None:
        pass

    @asynccontextmanager
    async def checkpointer(self):
        yield None


def build(tmp_path: Path, agent: FakeAgent, answers: list[str] | None = None):
    seed_project(tmp_path)
    prompt = ScriptedPromptHelper(answers=answers)
    container = build_test_container(agent, prompt_helper=prompt)
    container.bind(CheckpointService, lambda _: MemoryCheckpoints())
    return container, prompt


async def run(container, workspace: Path, auto: bool = False):
    return await RunPipelinePipelineUseCase(
        container.resolve(PipelineService),
        container.resolve(CheckpointService),
    ).execute(RunPipelineDto(workspace=str(workspace), task="add a flag", auto=auto))


async def test_auto_mode_runs_all_three_phases_without_asking(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container, prompt = build(tmp_path, agent)

    state = await run(container, tmp_path, auto=True)

    assert state["code_summary"].startswith("1. edit src/app.py")
    assert prompt.printed == []
    assert [call[0].name for call in agent.calls] == [
        "enrichment",
        "planning",
        "coding",
    ]


async def test_review_feedback_reruns_the_phase(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container, prompt = build(tmp_path, agent, answers=["make the brief shorter", ""])

    state = await run(container, tmp_path)

    assert state["code_summary"].startswith("1. edit src/app.py")
    names = [call[0].name for call in agent.calls]
    assert names.count("enrichment") == 2
    assert prompt.printed


async def test_missing_checkpointer_falls_back_to_memory(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container, _ = build(tmp_path, agent)
    container.bind(CheckpointService, lambda _: _NoCheckpoints())

    state = await run(container, tmp_path, auto=True)

    assert state["code_summary"].startswith("1. edit src/app.py")


async def test_second_run_does_not_inherit_previous_feedback(tmp_path: Path):
    agent = FakeAgent(reply="1. edit src/app.py\n2. update README.md")
    container, _ = build(tmp_path, agent, answers=["change it", "", "", ""])

    await run(container, tmp_path)
    names_first = [call[0].name for call in agent.calls]
    agent.calls.clear()
    await run(container, tmp_path, auto=True)

    assert names_first.count("enrichment") == 2
    # second run approves immediately: each phase exactly once
    assert [call[0].name for call in agent.calls] == [
        "enrichment",
        "planning",
        "coding",
    ]


def test_questions_are_persisted_and_answerable(tmp_path: Path):
    from openeng.modules.developer.services.developer_service import DeveloperService

    agent = FakeAgent()
    container, _ = build(tmp_path, agent, answers=["use option A"])
    repository = container.resolve(WorkspaceRepository)
    service = container.resolve(DeveloperService)

    answer = service.ask(str(tmp_path), "coding", "which option?", "context")

    questions = repository.load_questions(str(tmp_path))
    assert answer == "use option A"
    assert questions[0].status == "answered"
    assert questions[0].answer == "use option A"
