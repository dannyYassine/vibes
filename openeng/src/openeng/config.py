"""Application settings, read from the environment once at startup."""

import os
from dataclasses import dataclass

from dotenv import load_dotenv

DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash-1017"


@dataclass(frozen=True)
class Settings:
    model: str = DEFAULT_MODEL
    openrouter_api_key: str | None = None
    max_files: int = 2000
    max_file_bytes: int = 262_144
    summary_chars: int = 20_000
    database_url: str | None = None
    redis_url: str | None = None

    @classmethod
    def from_env(cls) -> "Settings":
        load_dotenv()
        return cls(
            model=os.getenv("OPENENG_MODEL", DEFAULT_MODEL),
            openrouter_api_key=os.getenv("OPENROUTER_API_KEY"),
            max_files=int(os.getenv("OPENENG_MAX_FILES", "2000")),
            max_file_bytes=int(os.getenv("OPENENG_MAX_FILE_BYTES", "262144")),
            summary_chars=int(os.getenv("OPENENG_SUMMARY_CHARS", "20000")),
            database_url=os.getenv("DATABASE_URL"),
            redis_url=os.getenv("REDIS_URL"),
        )
