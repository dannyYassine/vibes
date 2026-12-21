"""BrowserService unit tests: disabled, filtered, and degraded browser tools."""

from contextlib import asynccontextmanager

from openeng.config import Settings
from openeng.modules.browser.services.browser_service import BrowserService


class FakeTool:
    def __init__(self, name: str) -> None:
        self.name = name


class FakeHelper:
    def __init__(self, tools=None, error=None) -> None:
        self.tools = tools or []
        self.error = error

    @asynccontextmanager
    async def session(self):
        if self.error:
            raise self.error
        yield self.tools


async def test_disabled_browser_yields_no_tools():
    service = BrowserService(FakeHelper([FakeTool("browser_navigate")]), Settings())

    async with service.tools() as tools:
        assert tools == []


async def test_enabled_browser_filters_to_allowed_tools():
    helper = FakeHelper(
        [
            FakeTool("browser_navigate"),
            FakeTool("browser_snapshot"),
            FakeTool("browser_evaluate"),
            FakeTool("browser_install"),
        ]
    )
    service = BrowserService(helper, Settings(browser_enabled=True))

    async with service.tools() as tools:
        assert [tool.name for tool in tools] == ["browser_navigate", "browser_snapshot"]


async def test_unavailable_browser_degrades_to_no_tools(capsys):
    service = BrowserService(
        FakeHelper(error=ConnectionError("mcp down")), Settings(browser_enabled=True)
    )

    async with service.tools() as tools:
        assert tools == []

    assert "browser tools disabled" in capsys.readouterr().err
