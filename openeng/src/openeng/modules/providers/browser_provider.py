"""Browser module bindings: MCP helper and browser service-helper."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.browser.helpers.mcp_browser_helper import McpBrowserHelper
from openeng.modules.browser.services.browser_service import BrowserService


def register_browser(container: Container, settings: Settings) -> None:
    container.bind(McpBrowserHelper, lambda _: McpBrowserHelper(settings))
    container.bind(
        BrowserService,
        lambda c: BrowserService(c.resolve(McpBrowserHelper), settings),
    )
