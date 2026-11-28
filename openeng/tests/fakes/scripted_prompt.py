"""Terminal stand-in for tests: returns scripted answers and records prompts."""

from openeng.modules.developer.helpers.terminal_prompt_helper import (
    TerminalPromptHelper,
)


class ScriptedPromptHelper(TerminalPromptHelper):
    def __init__(self, answers: list[str] | None = None, interactive: bool = True) -> None:
        self.answers = list(answers or [])
        self.interactive = interactive
        self.printed: list[str] = []

    def is_interactive(self) -> bool:
        return self.interactive

    def read_line(self) -> str:
        return self.answers.pop(0) if self.answers else ""

    def print_line(self, text: str) -> None:
        self.printed.append(text)
