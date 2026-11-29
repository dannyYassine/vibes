"""CheckpointService unit tests: it must degrade, never fail a phase."""

from openeng.config import Settings
from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)
from openeng.modules.checkpoint.services.checkpoint_service import CheckpointService


class ExplodingHelper(RedisCheckpointHelper):
    def create(self):
        raise ConnectionError("redis down")


def test_no_redis_url_yields_none():
    service = CheckpointService(RedisCheckpointHelper(Settings(redis_url=None)))

    with service.checkpointer() as saver:
        assert saver is None


def test_redis_outage_degrades_to_none(capsys):
    service = CheckpointService(ExplodingHelper(Settings(redis_url="redis://nope:6379")))

    with service.checkpointer() as saver:
        assert saver is None

    assert "checkpointing disabled" in capsys.readouterr().err
