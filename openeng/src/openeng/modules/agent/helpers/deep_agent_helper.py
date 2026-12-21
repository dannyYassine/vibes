"""Thin wrapper over the deepagents SDK. No logic — see services/agent.py.

Every `create_deep_agent` call in the project lives here, so an SDK rename is a one-file change.
"""

from typing import Any

from deepagents import create_deep_agent
from deepagents.backends import FilesystemBackend
from deepagents.middleware.filesystem import FilesystemPermission
from langchain_openrouter import ChatOpenRouter

from openeng.config import Settings


class DeepAgentHelper:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def build_model(self, model_id: str) -> ChatOpenRouter:
        kwargs: dict[str, Any] = {
            "model": model_id,
            "app_title": "openeng",
            "temperature": 0,
        }
        if self._settings.openrouter_api_key:
            kwargs["openrouter_api_key"] = self._settings.openrouter_api_key
        return ChatOpenRouter(**kwargs)

    def create(
        self,
        model: ChatOpenRouter,
        system_prompt: str,
        root_dir: str,
        read_only: bool,
        subagents: list[dict[str, Any]],
        checkpointer: Any | None = None,
        tools: list[Any] | None = None,
    ) -> Any:
        permissions = [
            FilesystemPermission(operations=["read"], paths=["/**"], mode="allow"),
            FilesystemPermission(
                operations=["write"],
                paths=["/**"],
                mode="deny" if read_only else "allow",
            ),
        ]
        return create_deep_agent(
            model=model,
            system_prompt=system_prompt,
            tools=tools or [],
            backend=FilesystemBackend(root_dir=root_dir, virtual_mode=True),
            permissions=permissions,
            subagents=subagents,
            checkpointer=checkpointer,
        )

    async def ainvoke(
        self, graph: Any, task: str, thread_id: str | None = None
    ) -> dict[str, Any]:
        config = {"configurable": {"thread_id": thread_id}} if thread_id else None
        return await graph.ainvoke(
            {"messages": [{"role": "user", "content": task}]}, config
        )
