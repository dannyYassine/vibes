"""One real OpenRouter call. Opt in with: uv run pytest -m live"""

import os
from pathlib import Path

import pytest

from openeng.config import Settings
from openeng.modules.agent.helpers.deep_agent_helper import DeepAgentHelper
from openeng.modules.agent.models.agent_definition import AgentDefinition
from openeng.modules.agent.services.agent import Agent
from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService

pytestmark = pytest.mark.live


@pytest.mark.skipif(not os.getenv("OPENROUTER_API_KEY"), reason="needs OPENROUTER_API_KEY")
async def test_deepseek_flash_answers_through_deep_agent(tmp_path: Path):
    (tmp_path / "hello.txt").write_text("hello from openeng")
    settings = Settings.from_env()
    checkpoints = CheckpointService(RedisCheckpointHelper(Settings(redis_url=None)))
    agent = Agent(DeepAgentHelper(settings), settings, checkpoints)
    definition = AgentDefinition(
        name="live-smoke",
        model=settings.model,
        system_prompt="Read hello.txt with your tools and repeat its exact contents.",
        workspace=str(tmp_path),
        read_only=True,
    )

    answer = await agent.ainvoke(definition, "Read the file and repeat its contents.")

    assert "hello from openeng" in answer
