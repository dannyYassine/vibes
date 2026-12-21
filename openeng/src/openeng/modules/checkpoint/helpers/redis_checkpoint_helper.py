"""Thin wrapper over the LangGraph Redis checkpointer. No logic."""

from langgraph.checkpoint.redis import AsyncRedisSaver

from openeng.config import Settings


class RedisCheckpointHelper:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def configured(self) -> bool:
        return bool(self._settings.redis_url)

    async def create(self) -> AsyncRedisSaver:
        saver = AsyncRedisSaver(redis_url=self._settings.redis_url)
        await saver.setup()
        return saver
