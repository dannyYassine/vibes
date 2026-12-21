"""CLI delivery for the enrichment phase."""

import argparse

from openeng.modules.enrichment.dtos.enrich_project_enrichment_dto import (
    EnrichProjectEnrichmentDto,
)
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)


class EnrichProjectEnrichmentCommand:
    def __init__(self, usecase: EnrichProjectEnrichmentUseCase) -> None:
        self._usecase = usecase

    def configure(self, parser: argparse.ArgumentParser) -> None:
        parser.add_argument("workspace", help="path to the project to enrich")

    async def handle(self, args: argparse.Namespace) -> int:
        enrichment = await self._usecase.execute(
            EnrichProjectEnrichmentDto(workspace=args.workspace)
        )
        print(f"enriched {enrichment.workspace}")
        print(f"languages: {', '.join(enrichment.languages) or 'unknown'}")
        print(f"files scanned: {len(enrichment.tree.files)}")
        print("wrote .openeng/enrichment.json")
        return 0
