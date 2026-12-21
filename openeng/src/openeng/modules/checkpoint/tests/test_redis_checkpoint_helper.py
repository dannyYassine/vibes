"""Redis checkpointer, opt in with: uv run pytest -m integration_db"""

import os

import pytest

from openeng.config import Settings
from openeng.modules.checkpoint.helpers.redis_checkpoint_helper import (
    RedisCheckpointHelper,
)

pytestmark = pytest.mark.integration_db


@pytest.mark.skipif(not os.getenv("REDIS_URL"), reason="needs REDIS_URL")
async def test_redis_checkpointer_is_created_and_set_up():
    helper = RedisCheckpointHelper(Settings(redis_url=os.environ["REDIS_URL"]))

    saver = await helper.create()

    assert saver is not None
