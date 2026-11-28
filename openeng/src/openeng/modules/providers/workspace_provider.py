"""Workspace module bindings: files helper, files service-helper, artifact repository."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.workspace.helpers.workspace_files_helper import WorkspaceFilesHelper
from openeng.modules.workspace.repositories.file_workspace_repository import (
    FileWorkspaceRepository,
)
from openeng.modules.workspace.repositories.workspace_repository import WorkspaceRepository
from openeng.modules.workspace.services.workspace_files_service import WorkspaceFilesService


def register_workspace(container: Container, settings: Settings) -> None:
    container.bind(Settings, lambda _: settings)
    container.bind(WorkspaceFilesHelper, lambda _: WorkspaceFilesHelper())
    container.bind(
        WorkspaceFilesService,
        lambda c: WorkspaceFilesService(c.resolve(WorkspaceFilesHelper), settings),
    )
    container.bind(WorkspaceRepository, lambda _: FileWorkspaceRepository())
