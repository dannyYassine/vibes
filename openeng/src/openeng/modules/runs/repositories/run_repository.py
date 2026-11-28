"""Repository contract for phase run history."""

from abc import ABC, abstractmethod

from openeng.modules.runs.models.run import Run


class RunRepository(ABC):
    @abstractmethod
    def save(self, run: Run) -> None: ...
