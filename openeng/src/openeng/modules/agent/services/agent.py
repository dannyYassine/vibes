"""Service-helper paired 1:1 with DeepAgentHelper.

`Agent` is the public entry point for every LLM call: definition -> graph -> final text.
Named `Agent` rather than `AgentService` on purpose; it is the concept the project is built around.
"""

import os
from typing import Any

from openeng.config import Settings
from openeng.errors import AgentRunError
from openeng.modules.agent.helpers.deep_agent_helper import DeepAgentHelper
from openeng.modules.agent.models.agent_definition import AgentDefinition
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService


class Agent:
    def __init__(
        self,
        helper: DeepAgentHelper,
        settings: Settings,
        checkpoint_service: CheckpointService,
    ) -> None:
        self._helper = helper
        self._settings = settings
        self._checkpoint_service = checkpoint_service

    async def ainvoke(self, definition: AgentDefinition, task: str) -> str:
        if not (self._settings.openrouter_api_key or os.getenv("OPENROUTER_API_KEY")):
            raise AgentRunError("OPENROUTER_API_KEY is not set; add it to .env")
        try:
            async with self._checkpoint_service.checkpointer() as checkpointer:
                model = self._helper.build_model(definition.model or self._settings.model)
                graph = self._helper.create(
                    model=model,
                    system_prompt=definition.system_prompt,
                    root_dir=definition.workspace,
                    read_only=definition.read_only,
                    subagents=definition.subagents,
                    checkpointer=checkpointer,
                    tools=definition.tools,
                )
                result = await self._helper.ainvoke(
                    graph, task, thread_id=definition.name if checkpointer else None
                )
        except Exception as error:
            raise AgentRunError(f"{definition.name} failed: {error}", error) from error

        text = self._final_text(result)
        if not text:
            raise AgentRunError(f"{definition.name} returned no text")
        return text

    def _final_text(self, result: dict[str, Any]) -> str:
        messages = result.get("messages") or []
        if not messages:
            return ""
        content = getattr(messages[-1], "content", "")
        if isinstance(content, str):
            return content.strip()
        parts = [
            block.get("text", "")
            for block in content
            if isinstance(block, dict) and block.get("type") == "text"
        ]
        return "\n".join(part for part in parts if part).strip()
