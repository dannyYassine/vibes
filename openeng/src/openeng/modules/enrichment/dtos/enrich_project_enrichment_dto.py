"""Input for the enrichment usecase."""

from dataclasses import dataclass


@dataclass(frozen=True)
class EnrichProjectEnrichmentDto:
    workspace: str
