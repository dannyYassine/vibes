"""Application provider: registers every module provider. Binds nothing itself."""

from openeng.config import Settings
from openeng.container import Container
from openeng.modules.providers.agent_provider import register_agent
from openeng.modules.providers.browser_provider import register_browser
from openeng.modules.providers.checkpoint_provider import register_checkpoint
from openeng.modules.providers.coding_provider import register_coding
from openeng.modules.providers.developer_provider import register_developer
from openeng.modules.providers.enrichment_provider import register_enrichment
from openeng.modules.providers.pipeline_provider import register_pipeline
from openeng.modules.providers.planning_provider import register_planning
from openeng.modules.providers.runs_provider import register_runs
from openeng.modules.providers.workspace_provider import register_workspace


def build_container(settings: Settings) -> Container:
    container = Container()
    register_workspace(container, settings)
    register_checkpoint(container, settings)
    register_runs(container, settings)
    register_agent(container, settings)
    register_browser(container, settings)
    register_developer(container)
    register_enrichment(container)
    register_planning(container)
    register_coding(container)
    register_pipeline(container)
    return container
