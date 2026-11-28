"""Type-keyed DI registry. Bind a class to a factory, resolve a singleton.

shortcut: no scopes and no lazy rebinding; every binding is a singleton, which is
enough for stateless services, repositories, factories and usecases here.
"""

from collections.abc import Callable
from typing import Any, TypeVar

T = TypeVar("T")


class Container:
    def __init__(self) -> None:
        self._factories: dict[type[Any], Callable[[Container], Any]] = {}
        self._instances: dict[type[Any], Any] = {}

    def bind(self, key: type[T], factory: Callable[["Container"], T]) -> None:
        self._factories[key] = factory
        self._instances.pop(key, None)

    def resolve(self, key: type[T]) -> T:
        if key not in self._instances:
            if key not in self._factories:
                raise LookupError(f"no binding for {key.__name__}")
            self._instances[key] = self._factories[key](self)
        return self._instances[key]  # type: ignore[return-value]
