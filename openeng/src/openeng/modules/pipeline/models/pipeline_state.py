"""Shared state for the phase pipeline."""

from typing import TypedDict


class PipelineState(TypedDict, total=False):
    workspace: str
    task: str
    enrichment_brief: str
    plan_markdown: str
    code_summary: str
    touched_files: list[str]
    phase: str
    feedback: str
    auto: bool
    approval: str
    current_phase: str
