"""Checkpoint module bindings: Redis checkpointer helper + service-helper."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService


def register_checkpoint(container: Container, settings: Settings) -> None:
    container.bind(RedisCheckpointHelper, lambda _: RedisCheckpointHelper(settings))
    container.bind(
        CheckpointService,
        lambda c: CheckpointService(c.resolve(RedisCheckpointHelper)),
    )
