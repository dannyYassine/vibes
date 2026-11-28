"""LangChain tool the coding agent calls when the plan or brief does not cover something.

Built at the call site like a handler: not DI-registered, closes over the developer service.
"""

from langchain_core.tools import BaseTool, tool

from openeng.modules.developer.services.developer_service import DeveloperService


def build_ask_developer_tool(service: DeveloperService, workspace: str) -> BaseTool:
    @tool
    def ask_developer(question: str, context: str = "") -> str:
        """Ask the developer when the plan or project brief does not cover something you need.

        Use this instead of guessing. Include what you found and the options you considered.
        """
        return service.ask(
            workspace=workspace,
            phase="coding",
            question=question,
            context=context,
        )

    return ask_developer
