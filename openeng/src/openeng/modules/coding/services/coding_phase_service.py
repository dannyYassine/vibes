"""Coding phase logic. Shared by the standalone usecase and the pipeline graph.

The agent gets the `ask_developer` tool, so it can ask instead of guessing when the plan and the
brief do not cover something it finds.
"""

import re

from openeng.errors import ArtifactMissingError
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.services.agent import Agent
from openeng.modules.browser.services.browser_service import BrowserService
from openeng.modules.coding.models.code_result import CodeResult
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.developer.tools.ask_developer import build_ask_developer_tool
from openeng.modules.runs.services.run_service import RunService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService

CODING_TASK = "Execute the plan above. Start with step 1."

PATH_PATTERN = re.compile(r"([\w./-]+\.\w{1,8})\b")


class CodingPhaseService:
    def __init__(
        self,
        agent: Agent,
        agent_factory: AgentFactory,
        files_service: WorkspaceFilesService,
        repository: WorkspaceRepository,
        run_service: RunService,
        developer_service: DeveloperService,
        browser_service: BrowserService,
    ) -> None:
        self._agent = agent
        self._agent_factory = agent_factory
        self._files_service = files_service
        self._repository = repository
        self._run_service = run_service
        self._developer_service = developer_service
        self._browser_service = browser_service

    async def run(self, workspace: str, feedback: str = "") -> CodeResult:
        workspace = self._files_service.ensure_workspace(workspace)
        enrichment = self._repository.load_enrichment(workspace)
        if enrichment is None:
            raise ArtifactMissingError("enrichment.json", f"enrich {workspace}")
        plan = self._repository.load_plan(workspace)
        if plan is None:
            raise ArtifactMissingError("plan.json", f'plan {workspace} "<task>"')

        async with self._browser_service.tools() as browser_tools:
            definition = self._agent_factory.coder_agent(
                workspace,
                enrichment,
                plan,
                feedback,
                tools=[
                    build_ask_developer_tool(self._developer_service, workspace),
                    *browser_tools,
                ],
            )
            async with self._run_service.record("coding", workspace):
                summary = await self._agent.ainvoke(definition, CODING_TASK)
        result = CodeResult(
            workspace=workspace,
            summary=summary,
            touched_files=self._touched_files(summary),
        )
        self._repository.save_code_result(result)
        return result

    def _touched_files(self, summary: str) -> list[str]:
        seen: list[str] = []
        for match in PATH_PATTERN.finditer(summary):
            path = match.group(1)
            if path not in seen:
                seen.append(path)
        return seen
