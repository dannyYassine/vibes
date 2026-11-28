"""Coding usecase: one intent, delegates to the phase service."""

from openeng.modules.coding.dtos.apply_code_coding_dto import ApplyCodeCodingDto
from openeng.modules.coding.models.code_result import CodeResult
from openeng.modules.coding.services.coding_phase_service import CodingPhaseService


class ApplyCodeCodingUseCase:
    def __init__(self, phase_service: CodingPhaseService) -> None:
        self._phase_service = phase_service

    def execute(self, dto: ApplyCodeCodingDto) -> CodeResult:
        return self._phase_service.run(dto.workspace)
