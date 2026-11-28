"""What one agent run needs. Pure data — no SDK imports, no behaviour."""

from dataclasses import dataclass, field

from langchain_core.tools import BaseTool


@dataclass(frozen=True)
class AgentDefinition:
    name: str
    model: str
    system_prompt: str
    workspace: str
    read_only: bool = True
    subagents: list[dict[str, object]] = field(default_factory=list)
    tools: list[BaseTool] = field(default_factory=list)
