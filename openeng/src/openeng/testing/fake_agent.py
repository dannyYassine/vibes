"""Stand-in for Agent in tests: returns canned text, records what it was asked."""

from openeng.modules.agent.models.agent_definition import AgentDefinition


class FakeAgent:
    def __init__(self, reply: str = "1. touch src/app.py\n2. add a test") -> None:
        self.reply = reply
        self.calls: list[tuple[AgentDefinition, str]] = []

    async def ainvoke(self, definition: AgentDefinition, task: str) -> str:
        self.calls.append((definition, task))
        return self.reply
