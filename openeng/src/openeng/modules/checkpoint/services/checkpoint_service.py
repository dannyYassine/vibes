"""Service-helper paired 1:1 with RedisCheckpointHelper.

Hands out an async checkpointer when Redis is reachable and configured, otherwise None — the agent
still runs, it just loses cross-run memory.
"""

import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Any

from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)


class CheckpointService:
    def __init__(self, helper: RedisCheckpointHelper) -> None:
        self._helper = helper

    @asynccontextmanager
    async def checkpointer(self) -> AsyncIterator[Any | None]:
        saver = None
        if self._helper.configured():
            try:
                saver = await self._helper.create()
            except Exception as error:
                print(f"openeng: checkpointing disabled: {error}", file=sys.stderr)
        yield saver
