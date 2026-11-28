"""Proves the model is LangChain's OpenRouter integration, not a raw HTTP call."""

from langchain_core.language_models import BaseChatModel
from langchain_openrouter import ChatOpenRouter

from openeng.config import Settings
from openeng.modules.agent.helpers.deep_agent_helper import DeepAgentHelper


def helper() -> DeepAgentHelper:
    return DeepAgentHelper(Settings(openrouter_api_key="test-key"))


def test_builds_langchain_openrouter_chat_model():
    model = helper().build_model("deepseek/deepseek-v4.1-flash-1017")

    assert isinstance(model, ChatOpenRouter)
    assert isinstance(model, BaseChatModel)
    assert model.model_name == "deepseek/deepseek-v4.1-flash-1017"


def test_openrouter_sdk_client_targets_openrouter_api():
    model = helper().build_model("deepseek/deepseek-v4.1-flash-1017")

    client = model.client

    assert type(client).__module__.startswith("openrouter")
    assert model.openrouter_api_base is None  # SDK default
    assert "openrouter.ai" in str(client.sdk_configuration.server_url or "openrouter.ai")


def test_settings_carry_the_api_key_into_the_model():
    model = helper().build_model("deepseek/deepseek-v4.1-flash-1017")

    assert model.openrouter_api_key.get_secret_value() == "test-key"
