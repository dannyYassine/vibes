"""Thin wrapper over the Playwright MCP client. No policy — see services/browser_service.py."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from langchain_core.tools import BaseTool
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_mcp_adapters.tools import load_mcp_tools

from openeng.config import Settings


class McpBrowserHelper:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    @asynccontextmanager
    async def session(self) -> AsyncIterator[list[BaseTool]]:
        client = MultiServerMCPClient(
            {
                "playwright": {
                    "url": self._settings.mcp_url,
                    "transport": "streamable_http",
                }
            }
        )
        async with client.session("playwright") as session:
            yield await load_mcp_tools(session)
