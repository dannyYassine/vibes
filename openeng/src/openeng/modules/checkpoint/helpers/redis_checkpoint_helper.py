"""Thin wrapper over the LangGraph Redis checkpointer. No logic."""

from langgraph.checkpoint.redis import RedisSaver

from openeng.config import Settings


class RedisCheckpointHelper:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def configured(self) -> bool:
        return bool(self._settings.redis_url)

    def create(self) -> RedisSaver:
        saver = RedisSaver(redis_url=self._settings.redis_url)
        saver.setup()
        return saver
