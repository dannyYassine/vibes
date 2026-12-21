"""Enrichment usecase: one intent, delegates to the phase service."""

from openeng.modules.enrichment.dtos.enrich_project_enrichment_dto import (
    EnrichProjectEnrichmentDto,
)
from openeng.modules.enrichment.models.enrichment import Enrichment
from openeng.modules.enrichment.services.enrichment_phase_service import (
    EnrichmentPhaseService,
)


class EnrichProjectEnrichmentUseCase:
    def __init__(self, phase_service: EnrichmentPhaseService) -> None:
        self._phase_service = phase_service

    async def execute(self, dto: EnrichProjectEnrichmentDto) -> Enrichment:
        return await self._phase_service.run(dto.workspace)
