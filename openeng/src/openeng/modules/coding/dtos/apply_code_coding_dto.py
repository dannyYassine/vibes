"""Input for the coding usecase."""

from dataclasses import dataclass


@dataclass(frozen=True)
class ApplyCodeCodingDto:
    workspace: str
