"""Service-helper paired 1:1 with McpBrowserHelper.

Owns the browser policy: enabled flag, allowed tool surface, and degradation to no tools when the
MCP sidecar is unavailable. Browser failures never fail the coding phase.
"""

import sys
from collections.abc import AsyncIterator
from contextlib import AsyncExitStack, asynccontextmanager

from langchain_core.tools import BaseTool

from openeng.config import Settings
from openeng.modules.browser.helpers.mcp_browser_helper import McpBrowserHelper

ALLOWED_TOOL_NAMES = frozenset(
    {
        "browser_navigate",
        "browser_snapshot",
        "browser_click",
        "browser_type",
        "browser_press_key",
        "browser_hover",
        "browser_select_option",
        "browser_wait_for",
        "browser_take_screenshot",
        "browser_console_messages",
        "browser_network_requests",
        "browser_network_request",
        "browser_tabs",
        "browser_close",
    }
)


class BrowserService:
    def __init__(self, helper: McpBrowserHelper, settings: Settings) -> None:
        self._helper = helper
        self._settings = settings

    @asynccontextmanager
    async def tools(self) -> AsyncIterator[list[BaseTool]]:
        if not self._settings.browser_enabled:
            yield []
            return

        stack = AsyncExitStack()
        try:
            loaded = await stack.enter_async_context(self._helper.session())
        except Exception as error:
            print(f"openeng: browser tools disabled: {error}", file=sys.stderr)
            yield []
            return

        try:
            yield [tool for tool in loaded if tool.name in ALLOWED_TOOL_NAMES]
        finally:
            await stack.aclose()
