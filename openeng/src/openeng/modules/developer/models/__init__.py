"""Question log persisted next to the other artifacts."""

from openeng.modules.developer.models.question import Question


class QuestionLog:
    """No behaviour — questions live in the workspace repository, this names the collection."""

    def __init__(self, questions: list[Question]) -> None:
        self.questions = questions
