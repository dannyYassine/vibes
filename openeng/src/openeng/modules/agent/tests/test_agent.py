"""Agent unit tests. The DeepAgentHelper and CheckpointService are fakes."""

from contextlib import asynccontextmanager

import pytest

from openeng.config import Settings
from openeng.errors import AgentRunError
from openeng.modules.agent.models.agent_definition import AgentDefinition
from openeng.modules.agent.services.agent import Agent


class FakeMessage:
    def __init__(self, content):
        self.content = content


class FakeHelper:
    def __init__(self, result=None, error=None):
        self.result = result or {"messages": [FakeMessage("done")]}
        self.error = error
        self.created = None
        self.model_id = None
        self.thread_id = None

    def build_model(self, model_id):
        self.model_id = model_id
        return f"model:{model_id}"

    def create(
        self, model, system_prompt, root_dir, read_only, subagents, checkpointer, tools
    ):
        self.created = {
            "model": model,
            "system_prompt": system_prompt,
            "root_dir": root_dir,
            "read_only": read_only,
            "subagents": subagents,
            "checkpointer": checkpointer,
            "tools": tools,
        }
        return "graph"

    async def ainvoke(self, graph, task, thread_id=None):
        self.thread_id = thread_id
        if self.error:
            raise self.error
        return self.result


class FakeCheckpoints:
    def __init__(self, saver=None):
        self.saver = saver

    @asynccontextmanager
    async def checkpointer(self):
        yield self.saver


def definition(read_only: bool = True) -> AgentDefinition:
    return AgentDefinition(
        name="planning",
        model="deepseek/deepseek-v4.1-flash-1017",
        system_prompt="plan it",
        workspace="/tmp/ws",
        read_only=read_only,
    )


def settings() -> Settings:
    return Settings(model="fallback", openrouter_api_key="test-key")


async def test_assembles_sdk_arguments_and_returns_final_text():
    helper = FakeHelper()

    text = await Agent(helper, settings(), FakeCheckpoints()).ainvoke(
        definition(), "the task"
    )

    assert text == "done"
    assert helper.model_id == "deepseek/deepseek-v4.1-flash-1017"
    assert helper.created["root_dir"] == "/tmp/ws"
    assert helper.created["read_only"] is True
    assert helper.created["system_prompt"] == "plan it"
    assert helper.created["checkpointer"] is None
    assert helper.thread_id is None


async def test_checkpointer_is_passed_and_thread_id_follows_phase_name():
    helper = FakeHelper()

    await Agent(helper, settings(), FakeCheckpoints(saver="redis")).ainvoke(
        definition(), "x"
    )

    assert helper.created["checkpointer"] == "redis"
    assert helper.thread_id == "planning"


async def test_extracts_text_blocks_from_content_list():
    blocks = [{"type": "text", "text": "a"}, {"type": "text", "text": "b"}]
    helper = FakeHelper(result={"messages": [FakeMessage(blocks)]})

    assert (
        await Agent(helper, settings(), FakeCheckpoints()).ainvoke(definition(), "x")
    ) == "a\nb"


async def test_sdk_error_becomes_agent_run_error():
    helper = FakeHelper(error=RuntimeError("boom"))

    with pytest.raises(AgentRunError, match="planning failed: boom"):
        await Agent(helper, settings(), FakeCheckpoints()).ainvoke(definition(), "x")


async def test_empty_reply_is_an_error():
    helper = FakeHelper(result={"messages": []})

    with pytest.raises(AgentRunError, match="no text"):
        await Agent(helper, settings(), FakeCheckpoints()).ainvoke(definition(), "x")


async def test_missing_api_key_fails_before_the_sdk_is_touched(monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    helper = FakeHelper()

    with pytest.raises(AgentRunError, match="OPENROUTER_API_KEY is not set"):
        await Agent(
            helper, Settings(openrouter_api_key=None), FakeCheckpoints()
        ).ainvoke(definition(), "x")

    assert helper.created is None
