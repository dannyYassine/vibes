"""Developer module bindings: terminal helper, developer service, question log command."""

from openeng.container import Container
from openeng.modules.developer.commands.list_questions_developer_command import (
    ListQuestionsDeveloperCommand,
)
from openeng.modules.developer.helpers.terminal_prompt_helper import (
    TerminalPromptHelper,
)
from openeng.modules.developer.services.developer_service import DeveloperService
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_developer(container: Container) -> None:
    container.bind(TerminalPromptHelper, lambda _: TerminalPromptHelper())
    container.bind(
        DeveloperService,
        lambda c: DeveloperService(
            c.resolve(TerminalPromptHelper), c.resolve(WorkspaceRepository)
        ),
    )
    container.bind(
        ListQuestionsDeveloperCommand,
        lambda c: ListQuestionsDeveloperCommand(
            c.resolve(WorkspaceRepository), c.resolve(WorkspaceFilesService)
        ),
    )
