"""Planning artifact: the task and the ordered steps to satisfy it."""

import re
from dataclasses import dataclass

STEP_PATTERN = re.compile(r"^\s*(?:\d+[.)]|[-*])\s+(.*\S)\s*$")


@dataclass(frozen=True)
class Plan:
    workspace: str
    task: str
    markdown: str
    steps: list[str]

    @classmethod
    def from_agent_output(cls, workspace: str, task: str, markdown: str) -> "Plan":
        steps = [
            match.group(1).strip()
            for line in markdown.splitlines()
            if (match := STEP_PATTERN.match(line))
        ]
        return cls(workspace=workspace, task=task, markdown=markdown.strip(), steps=steps)

    def to_database(self) -> dict[str, object]:
        return {
            "workspace": self.workspace,
            "task": self.task,
            "markdown": self.markdown,
            "steps": self.steps,
        }

    @classmethod
    def from_database(cls, row: dict[str, object]) -> "Plan":
        return cls(
            workspace=str(row["workspace"]),
            task=str(row["task"]),
            markdown=str(row["markdown"]),
            steps=[str(step) for step in row.get("steps") or []],  # type: ignore[union-attr]
        )
