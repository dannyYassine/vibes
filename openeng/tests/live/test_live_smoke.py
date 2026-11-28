"""One real OpenRouter call. Opt in with: uv run pytest -m live"""

import os
from pathlib import Path

import pytest

from openeng.config import Settings
from openeng.modules.agent.helpers.deep_agent_helper import DeepAgentHelper
from openeng.modules.agent.models.agent_definition import AgentDefinition
from openeng.modules.agent.services.agent import Agent

pytestmark = pytest.mark.live


@pytest.mark.skipif(not os.getenv("OPENROUTER_API_KEY"), reason="needs OPENROUTER_API_KEY")
def test_deepseek_flash_answers_through_deep_agent(tmp_path: Path):
    (tmp_path / "hello.txt").write_text("hello from openeng")
    settings = Settings.from_env()
    agent = Agent(DeepAgentHelper(settings), settings)
    definition = AgentDefinition(
        name="live-smoke",
        model=settings.model,
        system_prompt="Read hello.txt with your tools and repeat its exact contents.",
        workspace=str(tmp_path),
        read_only=True,
    )

    answer = agent.invoke(definition, "Read the file and repeat its contents.")

    assert "hello from openeng" in answer
