"""CLI entrypoint: parse argv, resolve the command from the container, run it."""

import argparse
import asyncio
import sys
from collections.abc import Sequence

from openeng.config import Settings
from openeng.errors import OpenEngError
from openeng.modules.coding.commands.apply_code_coding_command import ApplyCodeCodingCommand
from openeng.modules.coding.usecases.apply_code_coding_use_case import ApplyCodeCodingUseCase
from openeng.modules.developer.commands.list_questions_developer_command import (
    ListQuestionsDeveloperCommand,
)
from openeng.modules.enrichment.commands.enrich_project_enrichment_command import (
    EnrichProjectEnrichmentCommand,
)
from openeng.modules.enrichment.usecases.enrich_project_enrichment_use_case import (
    EnrichProjectEnrichmentUseCase,
)
from openeng.modules.pipeline.commands.run_pipeline_pipeline_command import (
    RunPipelinePipelineCommand,
)
from openeng.modules.pipeline.usecases.run_pipeline_pipeline_use_case import (
    RunPipelinePipelineUseCase,
)
from openeng.modules.planning.commands.create_plan_planning_command import (
    CreatePlanPlanningCommand,
)
from openeng.modules.planning.usecases.create_plan_planning_use_case import (
    CreatePlanPlanningUseCase,
)
from openeng.modules.providers.application_provider import build_container


def build_parser(container) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="openeng", description="three-phase coding agent")
    commands = parser.add_subparsers(dest="command", required=True)

    builders = {
        "run": (
            "enrich, plan and code in one go, reviewing between phases",
            RunPipelinePipelineCommand(container.resolve(RunPipelinePipelineUseCase)),
        ),
        "enrich": (
            "scan a workspace and write .openeng/enrichment.json",
            EnrichProjectEnrichmentCommand(container.resolve(EnrichProjectEnrichmentUseCase)),
        ),
        "plan": (
            "write .openeng/plan.json for a task",
            CreatePlanPlanningCommand(container.resolve(CreatePlanPlanningUseCase)),
        ),
        "code": (
            "execute the persisted plan and write .openeng/code-result.json",
            ApplyCodeCodingCommand(container.resolve(ApplyCodeCodingUseCase)),
        ),
        "questions": (
            "list the questions the agent asked the developer",
            container.resolve(ListQuestionsDeveloperCommand),
        ),
    }

    for name, (help_text, command) in builders.items():
        subparser = commands.add_parser(name, help=help_text)
        command.configure(subparser)
        subparser.set_defaults(handler=command.handle)

    return parser


async def _dispatch(argv: Sequence[str] | None) -> int:
    container = build_container(Settings.from_env())
    parser = build_parser(container)
    args = parser.parse_args(argv)
    return int(await args.handler(args))


def main(argv: Sequence[str] | None = None) -> int:
    try:
        return asyncio.run(_dispatch(argv))
    except OpenEngError as error:
        print(f"openeng: {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
