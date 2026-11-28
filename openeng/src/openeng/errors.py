"""Domain errors. Delivery mechanisms translate these into exit codes."""


class OpenEngError(Exception):
    """Base class for every expected openeng failure."""


class WorkspaceNotFoundError(OpenEngError):
    def __init__(self, workspace: str) -> None:
        super().__init__(f"workspace not found: {workspace}")


class ArtifactMissingError(OpenEngError):
    def __init__(self, artifact: str, hint: str) -> None:
        super().__init__(f"missing {artifact}; run `openeng {hint}` first")


class AgentRunError(OpenEngError):
    def __init__(self, message: str, cause: Exception | None = None) -> None:
        super().__init__(message)
        self.__cause__ = cause


class DeveloperUnavailableError(OpenEngError):
    def __init__(self, question_id: str) -> None:
        super().__init__(
            f"no interactive terminal to ask the developer; "
            f"question {question_id} recorded in .openeng/questions.json"
        )
