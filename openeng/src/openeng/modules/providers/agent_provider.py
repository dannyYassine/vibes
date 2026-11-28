"""Agent module bindings: SDK helper, Agent service-helper, AgentFactory."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.agent.factories.agent_factory import AgentFactory
from openeng.modules.agent.helpers.deep_agent_helper import DeepAgentHelper
from openeng.modules.agent.services.agent import Agent
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService


def register_agent(container: Container, settings: Settings) -> None:
    container.bind(DeepAgentHelper, lambda _: DeepAgentHelper(settings))
    container.bind(
        Agent,
        lambda c: Agent(
            c.resolve(DeepAgentHelper), settings, c.resolve(CheckpointService)
        ),
    )
    container.bind(AgentFactory, lambda _: AgentFactory(settings))
