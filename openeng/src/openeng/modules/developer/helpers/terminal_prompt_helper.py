"""Thin wrapper over stdin/stdout. No policy — see services/developer_service.py."""

import sys


class TerminalPromptHelper:
    def is_interactive(self) -> bool:
        return sys.stdin.isatty() and sys.stdout.isatty()

    def read_line(self) -> str:
        return input("> ")

    def print_line(self, text: str) -> None:
        print(text)
